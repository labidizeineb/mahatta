import json
import socket
import threading
import time
from donnees import PORTS
from communication.messages import creerMessage, encoder, decoder
from communication.reseau import envoyerTout, recevoirTout, envoyer
from communication.diffusion import diffuser
from modele.louage import Louage, DISPOSITIONS
from sync.vente import traiterMessage, libererExpirees, afficher, DUREE_RETENUE
from sync.depart import traiterControle

DELAI_REDIFFUSION = 2
# réponses aux lectures des écrans : ni rediffusées ni affichées au terminal ;
# une lecture peut seulement libérer une retenue expirée, qui ne change pas le tableau UDP
REPONSES_LECTURE = ["louages", "evenements", "arrivees", "etat"]

class ServeurStation () :
    def __init__(self, station, port, dureeRetenue = DUREE_RETENUE, bavard = True, ports = PORTS, fichierFlotte = None):
        self.station = station
        self.port = port
        self.dureeRetenue = dureeRetenue
        self.bavard = bavard
        self.ports = ports
        self.verrouFlotte = threading.Lock()
        # les louages inscrits par les chauffeurs sont gardés dans un fichier : ils survivent au redémarrage
        self.fichierFlotte = fichierFlotte
        self.inscrits = []
        self.chargerFlotte()

    # au démarrage, avant tout thread : la station reprend les louages inscrits
    def chargerFlotte(self):
        if (self.fichierFlotte == None):
            return
        try:
            f = open(self.fichierFlotte, "r", encoding="utf-8")
            self.inscrits = json.load(f)
            f.close()
        except FileNotFoundError:
            return
        for l in self.inscrits:
            self.station.ajouterLouage(Louage(l["numero"], l["immatriculation"], l["chauffeur"], self.station.code, l["destination"], l["quai"], l["disposition"]))

    # toujours appelée sous verrouFlotte : deux ajouts n'écrivent jamais le fichier en même temps
    def sauverFlotte(self):
        if (self.fichierFlotte == None):
            return
        f = open(self.fichierFlotte, "w", encoding="utf-8")
        json.dump(self.inscrits, f, ensure_ascii=False, indent=2)
        f.close()

    # un louage inscrit par son chauffeur rejoint la flotte (section critique : numéro et quai uniques)
    def ajouterLouage(self, msg):
        reponse = {"source": msg.get("source")}
        destination = msg.get("destination")
        numero = msg.get("numero")
        if (destination not in self.ports or destination == self.station.code):
            reponse["raison"] = "destination_inconnue"
            return creerMessage("refus", reponse)
        if (msg.get("disposition") not in DISPOSITIONS or type(numero) != str or numero == ""):
            reponse["raison"] = "louage_invalide"
            return creerMessage("refus", reponse)
        # section critique : un seul parcours vérifie le numéro et cherche le quai libre suivant, puis on ajoute
        with self.verrouFlotte:
            quai = 1
            for louage in self.station.listeLouages():
                if (louage.numero == numero):
                    reponse["raison"] = "louage_existe"
                    return creerMessage("refus", reponse)
                quai = max(quai, louage.quai + 1)
            self.station.ajouterLouage(Louage(numero, msg["immatriculation"], msg["chauffeur"], self.station.code, destination, quai, msg["disposition"]))
            self.inscrits.append({"numero": numero, "immatriculation": msg["immatriculation"], "chauffeur": msg["chauffeur"], "destination": destination, "quai": quai, "disposition": msg["disposition"]})
            self.sauverFlotte()
        reponse["louage"] = numero
        reponse["quai"] = quai
        return creerMessage("louage_ajoute", reponse)

    # une retenue dont le délai est passé est libérée dès qu'on lit le louage, et le fil « En direct » l'annonce
    def lireLouage(self, louage):
        for num, voyageur in libererExpirees(louage):
            self.station.ajouterEvenement(creerMessage("retenue_expiree", {"louage": louage.numero, "place": num, "voyageur": voyageur, "source": "station"}))
        return louage.versDictionnaire()

    def etatLouages(self, destination):
        louages = []
        for louage in self.station.listeLouages():
            if (destination == None or louage.destination == destination):
                louages.append(self.lireLouage(louage))
        return louages

    # le tableau envoyé en UDP aux écrans publics en terminal (clients/ecran_public.py) ;
    # un résumé de chaque louage, pour que le datagramme reste petit
    def diffuserTableau(self):
        ecrans = self.station.listeEcrans()
        if (len(ecrans) > 0):
            departs = []
            for etat in self.etatLouages(None):
                departs.append({"numero": etat["numero"], "destination": etat["destination"], "quai": etat["quai"], "vendues": etat["vendues"], "heureDepart": etat["heureDepart"]})
            contenu = {
                "station": self.station.code,
                "nom": self.station.nom,
                "nomArabe": self.station.nomArabe,
                "louages": departs,
                "arrivees": self.station.listeArrivees()
            }
            diffuser(ecrans, creerMessage("tableau", contenu))

    # toutes les 2 secondes : si un datagramme s'est perdu, le suivant corrige l'écran
    def rediffuser(self):
        while True:
            time.sleep(DELAI_REDIFFUSION)
            self.diffuserTableau()

    # prévenir la station d'arrivée qu'un louage vient de partir
    def annoncerArrivee(self, louage):
        etat = louage.versDictionnaire()
        contenu = {
            "louage": etat["numero"],
            "chauffeur": etat["chauffeur"],
            "depart": etat["depart"],
            "voyageurs": etat["vendues"],
            "heureDepart": etat["heureDepart"],
            "source": "station " + self.station.code
        }
        try:
            envoyer(("localhost", self.ports[etat["destination"]]), creerMessage("arrivee_prevue", contenu))
        except socket.error:
            afficher(self.station.nom + " : la station " + etat["destination"] + " ne répond pas, arrivée non annoncée")

    # choisir la fonction qui traite le message
    def aiguiller(self, msg):
        reponse = {"source": msg["source"]}
        if (msg["type"] == "liste_louages"):
            destination = None
            if ("destination" in msg):
                destination = msg["destination"]
            reponse["louages"] = self.etatLouages(destination)
            return creerMessage("louages", reponse)
        if (msg["type"] == "evenements"):
            reponse["evenements"] = self.station.evenementsDepuis(msg["depuis"])
            return creerMessage("evenements", reponse)
        if (msg["type"] == "arrivees"):
            reponse["arrivees"] = self.station.listeArrivees()
            return creerMessage("arrivees", reponse)
        if (msg["type"] == "abonner_ecran"):
            # un numéro de port venu du réseau n'est jamais utilisé sans vérification
            if (type(msg.get("port")) != int or msg["port"] < 1 or msg["port"] > 65535):
                reponse["raison"] = "port_invalide"
                return creerMessage("refus", reponse)
            self.station.ajouterEcran(("localhost", msg["port"]))
            return creerMessage("ecran_abonne", reponse)
        if (msg["type"] == "arrivee_prevue"):
            self.station.ajouterArrivee(dict(msg))
            return creerMessage("arrivee_notee", reponse)
        if (msg["type"] == "ajouter_louage"):
            return self.ajouterLouage(msg)
        if (msg["type"] == "louage_arrive"):
            if (self.station.marquerArrive(msg["louage"], msg["depart"])):
                return creerMessage("arrivee_confirmee", reponse)
            reponse["raison"] = "arrivee_inconnue"
            return creerMessage("refus", reponse)
        louage = self.station.chercherLouage(msg["louage"])
        if (louage == None):
            reponse["raison"] = "louage_inconnu"
            return creerMessage("refus", reponse)
        if (msg["type"] == "etat_louage"):
            reponse["louage"] = self.lireLouage(louage)
            return creerMessage("etat", reponse)
        if (msg["type"] == "valider" or msg["type"] == "depart"):
            reponse = traiterControle(louage, msg)
            if (reponse["type"] == "louage_parti"):
                threading.Thread(target=self.annoncerArrivee, args=(louage,)).start()
        else:
            reponse = traiterMessage(louage, msg, self.dureeRetenue)
        self.station.ajouterEvenement(dict(reponse))
        return reponse

    # un thread par client : lire la demande, répondre, fermer
    def traiterClient(self, client):
        demande = "message illisible"
        try:
            msg = decoder(recevoirTout(client))
            demande = msg["type"]
            reponse = self.aiguiller(msg)
        except Exception:
            # message mal formé ou incomplet : la station répond quand même, le client n'attend pas
            reponse = creerMessage("refus", {"raison": "message_invalide"})
        try:
            envoyerTout(client, encoder(reponse))
        except socket.error:
            pass
        client.close()
        # les lectures des écrans (une par seconde) ne sont ni rediffusées ni affichées au terminal
        if (reponse["type"] not in REPONSES_LECTURE):
            self.diffuserTableau()
            if (self.bavard):
                afficher(self.station.nom + " : " + str(demande) + " -> " + reponse["type"])

    def demarrer(self):
        serveur = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        serveur.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        serveur.bind(("localhost", self.port))
        serveur.listen(5)
        if (self.bavard):
            afficher(self.station.nom + " à l'écoute sur le port " + str(self.port))
        threading.Thread(target=self.rediffuser, daemon=True).start()
        # boucle du veilleur : un nouveau thread pour chaque client
        while True:
            client, adresse = serveur.accept()
            threading.Thread(target=self.traiterClient, args=(client,)).start()

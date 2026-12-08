import json
import socket
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from donnees import PORTS
from communication.reseau import envoyer
from communication.messages import creerMessage
from modele.louage import DISPOSITIONS
from passerelle.comptes import Comptes, motDePasseSolide

PORT_PASSERELLE = 8000
LONGUEUR_NOM = 40
# en octets : une demande normale n'en fait que quelques centaines
TAILLE_MAX = 100000

# messages que chaque rôle a le droit d'envoyer à une station ; les lectures sont libres
LECTURES = ["liste_louages", "etat_louage", "evenements", "arrivees"]
AUTORISATIONS = {
    "voyageur": ["retenir", "payer", "annuler"],
    "agent": ["vendre", "valider"],
    "chauffeur": ["valider", "depart", "louage_arrive"]
}
# messages traités par la passerelle elle-même, sans session
COMPTES_LIBRES = ["inscription", "confirmer_inscription", "connexion", "deconnexion", "mot_de_passe_oublie", "reinitialiser_mot_de_passe", "inscription_chauffeur"]

comptes = Comptes()

# un champ venu du navigateur : "" s'il manque ou si ce n'est pas du texte
def texte(msg, cle):
    valeur = msg.get(cle)
    if (type(valeur) != str):
        return ""
    return valeur.strip()

# entre nbMin et nbMax chiffres de 0 à 9 (isdigit() accepterait aussi « ² » ou le chiffre arabe « ١ »)
def queDesChiffres(valeur, nbMin, nbMax):
    if (len(valeur) < nbMin or len(valeur) > nbMax):
        return False
    for c in valeur:
        if (c not in "0123456789"):
            return False
    return True

# la plaque tunisienne donne le numéro du louage : « 187 تونس 4521 » est le louage 187
def lireLouage(msg):
    serie = texte(msg, "serie")
    numeroPlaque = texte(msg, "numeroPlaque")
    if (not queDesChiffres(serie, 1, 3) or not queDesChiffres(numeroPlaque, 1, 4) or int(serie) == 0):
        return None, "plaque_invalide"
    disposition = texte(msg, "disposition")
    if (disposition not in DISPOSITIONS):
        return None, "disposition_invalide"
    louage = {
        # int() enlève les zéros devant : la série « 087 » donne le louage 87
        "numero": str(int(serie)),
        "plaque": serie + " تونس " + numeroPlaque,
        "disposition": disposition
    }
    return louage, None

def refus(raison):
    return {"type": "refus", "raison": raison}

def traiterCompte(msg):
    if (msg["type"] == "inscription"):
        telephone = texte(msg, "telephone")
        nom = texte(msg, "nom")
        if (not queDesChiffres(telephone, 8, 8) or nom == "" or len(nom) > LONGUEUR_NOM):
            return refus("champs_invalides")
        if (not motDePasseSolide(msg.get("motDePasse"))):
            return refus("mot_de_passe_faible")
        email = texte(msg, "email")
        code, raison = comptes.demanderInscription(telephone, nom, msg["motDePasse"], email if email != "" else None)
        if (code == None):
            return refus(raison)
        return {"type": "code_envoye", "code": code}
    if (msg["type"] == "confirmer_inscription"):
        if (comptes.confirmerInscription(texte(msg, "telephone"), texte(msg, "code"))):
            return {"type": "compte_cree"}
        return refus("code_faux")
    if (msg["type"] == "connexion"):
        if (type(msg.get("motDePasse")) != str):
            return refus("mauvais_identifiants")
        jeton, raison = comptes.connecter(texte(msg, "identifiant"), msg["motDePasse"], msg.get("guichet"))
        if (jeton == None):
            return refus(raison)
        reponse = comptes.session(jeton)
        reponse["type"] = "connecte"
        reponse["jeton"] = jeton
        return reponse
    if (msg["type"] == "mot_de_passe_oublie"):
        identifiant, code = comptes.demanderReinitialisation(texte(msg, "identifiant"))
        if (code != None):
            print("[SMS et e-mail simulés] compte " + identifiant + " : code de réinitialisation " + code, flush=True)
        # même réponse que le compte existe ou non : le code ne part que vers le téléphone ou l'e-mail du compte
        return {"type": "code_envoye"}
    if (msg["type"] == "reinitialiser_mot_de_passe"):
        if (not motDePasseSolide(msg.get("motDePasse"))):
            return refus("mot_de_passe_faible")
        raison = comptes.reinitialiser(texte(msg, "identifiant"), texte(msg, "code"), msg["motDePasse"])
        if (raison != None):
            return refus(raison)
        return {"type": "mot_de_passe_change"}
    if (msg["type"] == "inscription_chauffeur"):
        return inscrireChauffeur(msg)
    comptes.deconnecter(texte(msg, "jeton"))
    return {"type": "deconnecte"}

# 1) réserver le téléphone sous verrou ; 2) la station ajoute le louage sous son propre verrou ;
# 3) le compte reçoit son louage, ou bien il est annulé si la station refuse
def inscrireChauffeur(msg):
    telephone = texte(msg, "telephone")
    nom = texte(msg, "nom")
    station = texte(msg, "station")
    destination = texte(msg, "destination")
    if (not queDesChiffres(telephone, 8, 8) or nom == "" or len(nom) > LONGUEUR_NOM or station not in PORTS):
        return refus("champs_invalides")
    if (destination not in PORTS or destination == station):
        return refus("destination_inconnue")
    if (not motDePasseSolide(msg.get("motDePasse"))):
        return refus("mot_de_passe_faible")
    louage, raison = lireLouage(msg)
    if (louage == None):
        return refus(raison)
    raison = comptes.inscrireChauffeur(telephone, nom, msg["motDePasse"], station)
    if (raison != None):
        return refus(raison)
    contenu = {
        "numero": louage["numero"],
        "immatriculation": louage["plaque"],
        "chauffeur": nom,
        "destination": destination,
        "disposition": louage["disposition"],
        "source": "chauffeur " + nom
    }
    try:
        reponse = envoyer(("localhost", PORTS[station]), creerMessage("ajouter_louage", contenu))
    except socket.error:
        comptes.annulerInscription(telephone)
        return refus("station_hors_ligne")
    if (reponse["type"] != "louage_ajoute"):
        comptes.annulerInscription(telephone)
        return refus(reponse["raison"])
    comptes.affecterLouage(telephone, louage["numero"])
    return {"type": "louage_inscrit", "louage": louage["numero"], "quai": reponse["quai"]}

# c'est la session qui dit qui parle, jamais l'écran ; renvoie la raison d'un refus
def verifierDroits(msg):
    if (msg["type"] in LECTURES):
        return None
    session = comptes.session(texte(msg, "jeton"))
    if (session == None):
        return "session_expiree"
    if (msg["type"] not in AUTORISATIONS.get(session["role"], [])):
        return "interdit"
    if (session["role"] == "voyageur"):
        # le numéro de client, pas le téléphone : les écrans lisent les billets sans session
        msg["voyageur"] = session["nom"] + " (client " + session["client"] + ")"
        msg["source"] = "en ligne"
    elif (session["role"] == "agent"):
        if (msg.get("station") != session["station"]):
            return "interdit"
        msg["source"] = "guichet " + str(session["guichet"])
    else:
        # le chauffeur ne gère que son louage, dans sa station ; son arrivée se confirme à la station d'arrivée
        if (session.get("louage") == None or msg.get("louage") != session["louage"]):
            return "interdit"
        if (msg["type"] == "louage_arrive"):
            msg["depart"] = session["station"]
        elif (msg.get("station") != session["station"]):
            return "interdit"
        msg["source"] = "chauffeur " + session["nom"]
    return None

# traduit entre le navigateur (HTTP et JSON) et les stations (TCP et pickle)
class Passerelle(BaseHTTPRequestHandler):
    def repondre(self, reponse):
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(json.dumps(reponse).encode("utf-8"))

    def do_OPTIONS(self):
        self.repondre({})

    def do_POST(self):
        msg = None
        try:
            # sans Content-Length, ou avec une longueur négative ou trop grande, on ne lit pas de corps
            # (si un très gros corps est vraiment envoyé, le client peut voir la connexion coupée au lieu du refus)
            taille = int(self.headers.get("Content-Length", "0"))
            if (taille > 0 and taille <= TAILLE_MAX):
                msg = json.loads(self.rfile.read(taille))
        except ValueError:
            msg = None
        if (type(msg) != dict or type(msg.get("type")) != str):
            self.repondre(refus("message_invalide"))
            return
        if (msg["type"] in COMPTES_LIBRES):
            self.repondre(traiterCompte(msg))
            return
        raison = verifierDroits(msg)
        if (raison != None):
            self.repondre(refus(raison))
            return
        station = texte(msg, "station")
        msg.pop("station", None)
        msg.pop("jeton", None)
        if (station not in PORTS):
            self.repondre(refus("station_inconnue"))
            return
        try:
            self.repondre(envoyer(("localhost", PORTS[station]), msg))
        except socket.error:
            self.repondre(refus("station_hors_ligne"))

    def log_message(self, *args):
        pass

if __name__ == '__main__':
    serveur = ThreadingHTTPServer(("localhost", PORT_PASSERELLE), Passerelle)
    print("Passerelle à l'écoute sur http://localhost:" + str(PORT_PASSERELLE))
    serveur.serve_forever()

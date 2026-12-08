import threading
import time
from modele.billet import Billet
from modele.louage import NB_PLACES
from communication.messages import creerMessage

# durées en secondes
DUREE_RETENUE = 300
verrouAffichage = threading.Lock()

# un seul thread à la fois écrit au terminal
def afficher(texte):
    with verrouAffichage:
        print(texte)

def creerBillet(louage, num, voyageur, source):
    return Billet("MH-" + louage.numero + "-" + str(num), num, voyageur, source)

# renvoie True si la retenue vient d'expirer
def libererSiExpiree(louage, num):
    retenue = louage.chercherRetenue(num)
    if (retenue != None and time.time() >= retenue[1]):
        louage.libererPlace(num)
        afficher("place " + str(num) + " : délai de paiement dépassé pour " + retenue[0])
        return True
    return False

# la raison est lue au même moment que le test
def raisonRefus(louage, num):
    if (louage.etatPlace(num) == "en_paiement"):
        return "en_paiement"
    return "deja_vendue"

# renvoie (billet, raison du refus)
def vendre(louage, num, voyageur, source):
    verrou = louage.verrou
    with verrou:
        libererSiExpiree(louage, num)
        billet = None
        raison = None
        if (louage.etatPlace(num) == "libre"):
            billet = creerBillet(louage, num, voyageur, source)
            louage.marquerVendue(num, billet)
            verrou.notify_all()
        else:
            raison = raisonRefus(louage, num)
    return billet, raison

# la place est retenue pendant le paiement en ligne ; renvoie None, ou la raison du refus
def retenir(louage, num, voyageur, duree):
    verrou = louage.verrou
    with verrou:
        libererSiExpiree(louage, num)
        raison = None
        if (louage.etatPlace(num) == "libre"):
            louage.marquerEnPaiement(num, voyageur, time.time() + duree)
        else:
            raison = raisonRefus(louage, num)
    return raison

# paiement accepté seulement si la retenue existe encore et appartient au voyageur
def payer(louage, num, voyageur, source):
    verrou = louage.verrou
    with verrou:
        retenue = louage.chercherRetenue(num)
        aLui = retenue != None and retenue[0] == voyageur
        expiree = libererSiExpiree(louage, num)
        billet = None
        raison = None
        if (aLui and not expiree):
            billet = creerBillet(louage, num, voyageur, source)
            louage.marquerVendue(num, billet)
            verrou.notify_all()
        elif (aLui):
            raison = "delai_depasse"
        else:
            raison = "aucune_retenue"
    return billet, raison

def annulerRetenue(louage, num, voyageur):
    verrou = louage.verrou
    with verrou:
        retenue = louage.chercherRetenue(num)
        ok = retenue != None and retenue[0] == voyageur
        if (ok):
            louage.libererPlace(num)
    return ok

# quand on lit un louage : les retenues dont le délai est passé redeviennent libres
def libererExpirees(louage):
    liberees = []
    with louage.verrou:
        for num in range(1, NB_PLACES + 1):
            retenue = louage.chercherRetenue(num)
            if (libererSiExpiree(louage, num)):
                liberees.append((num, retenue[0]))
    return liberees

def repondre(typeReponse, louage, msg, contenu):
    contenu["louage"] = louage.numero
    contenu["place"] = msg.get("place")
    contenu["source"] = msg.get("source")
    return creerMessage(typeReponse, contenu)

# un numéro de place venu du réseau n'est jamais utilisé sans vérification
def placeValide(num):
    return type(num) == int and num >= 1 and num <= NB_PLACES

# point d'entrée de la station pour la vente
def traiterMessage(louage, msg, dureeRetenue = DUREE_RETENUE):
    num = msg.get("place")
    if (not placeValide(num)):
        return repondre("refus", louage, msg, {"raison": "place_inconnue"})
    if (msg["type"] == "vendre"):
        billet, raison = vendre(louage, num, msg["voyageur"], msg["source"])
        if (billet != None):
            return repondre("place_vendue", louage, msg, {"billet": billet.code})
        return repondre("refus", louage, msg, {"raison": raison})
    if (msg["type"] == "retenir"):
        raison = retenir(louage, num, msg["voyageur"], dureeRetenue)
        if (raison == None):
            return repondre("place_retenue", louage, msg, {"voyageur": msg["voyageur"], "duree": dureeRetenue})
        return repondre("refus", louage, msg, {"raison": raison})
    if (msg["type"] == "payer"):
        billet, raison = payer(louage, num, msg["voyageur"], msg["source"])
        if (billet != None):
            return repondre("place_vendue", louage, msg, {"billet": billet.code})
        return repondre("refus", louage, msg, {"raison": raison})
    if (msg["type"] == "annuler"):
        if (annulerRetenue(louage, num, msg["voyageur"])):
            return repondre("place_liberee", louage, msg, {})
        return repondre("refus", louage, msg, {"raison": "aucune_retenue"})
    return repondre("refus", louage, msg, {"raison": "type_inconnu"})

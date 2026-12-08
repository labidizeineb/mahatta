import threading
import time
from communication.messages import creerMessage
from sync.vente import afficher

# un billet n'est validé qu'une seule fois
def validerBillet(louage, code, par):
    condition = louage.verrou
    with condition:
        billet = louage.chercherBillet(code)
        raison = None
        if (billet == None):
            raison = "inconnu"
        elif (billet.estValide()):
            raison = "deja_valide"
        else:
            billet.valider(par, time.time())
            condition.notify_all()
    return billet, raison

def attendreDepart(louage, nom):
    condition = louage.verrou
    with condition:
        # while et pas if : être réveillé ne veut pas dire que le louage est prêt
        while (not louage.estPret()):
            afficher(nom + " attend : " + str(louage))
            condition.wait()

# le départ n'est accepté que si le louage est prêt
def confirmerDepart(louage):
    condition = louage.verrou
    with condition:
        ok = louage.estPret() and not louage.estParti()
        if (ok):
            louage.marquerParti(time.time())
    return ok

def traiterControle(louage, msg):
    contenu = {"louage": louage.numero, "source": msg["source"]}
    if (msg["type"] == "depart"):
        if (confirmerDepart(louage)):
            return creerMessage("louage_parti", contenu)
        contenu["raison"] = "pas_pret"
        return creerMessage("refus", contenu)
    billet, raison = validerBillet(louage, msg["billet"], msg["source"])
    contenu["billet"] = msg["billet"]
    if (raison == None):
        contenu["place"] = billet.place
        contenu["voyageur"] = billet.voyageur
        return creerMessage("billet_valide", contenu)
    contenu["raison"] = raison
    if (raison == "deja_valide"):
        contenu["validePar"] = billet.validePar
        contenu["heureValidation"] = billet.heureValidation
    return creerMessage("refus", contenu)

# le chauffeur attend que le louage soit prêt, puis part
class Chauffeur(threading.Thread):
    def __init__(self, louage, nom):
        threading.Thread.__init__(self)
        self.louage = louage
        self.nom = nom
        self.parti = False

    def run(self):
        attendreDepart(self.louage, self.nom)
        self.parti = confirmerDepart(self.louage)
        afficher(self.nom + " : tout le monde est à bord, départ -> " + str(self.parti))

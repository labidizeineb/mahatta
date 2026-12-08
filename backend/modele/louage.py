import threading

NB_PLACES = 8

# C = chauffeur, None = emplacement sans siège
DISPOSITIONS = {
    "2_devant": [["C", 1, 2], [3, 4, 5], [6, 7, 8]],
    "1_devant": [["C", None, 1], [2, 3, None], [4, 5, None], [6, 7, 8]]
}

class Louage () :
    def __init__(self, numero, immatriculation, chauffeur, depart, destination, quai, disposition):
        self.__numero = numero
        self.__immatriculation = immatriculation
        self.__chauffeur = chauffeur
        self.__depart = depart
        self.__destination = destination
        self.__quai = quai
        self.__disposition = disposition
        self.__places = {}
        for num in range(1, NB_PLACES + 1):
            self.__places[num] = "libre"
        self.__retenues = {}
        self.__billets = {}
        self.__heureDepart = None
        # verrou et condition du louage
        self.__verrou = threading.Condition()

    # propriétés en lecture seule (sans setter) : elles ne changent plus après la création du louage
    @property
    def numero(self):
        return self.__numero

    @property
    def destination(self):
        return self.__destination

    @property
    def quai(self):
        return self.__quai

    @property
    def verrou(self):
        return self.__verrou

    def etatPlace(self, num):
        return self.__places[num]

    def chercherRetenue(self, num):
        if (num in self.__retenues):
            return self.__retenues[num]
        return None

    def chercherBillet(self, code):
        if (code in self.__billets):
            return self.__billets[code]
        return None

    def marquerVendue(self, num, billet):
        self.__places[num] = "vendue"
        self.__billets[billet.code] = billet
        if (num in self.__retenues):
            del self.__retenues[num]

    def marquerEnPaiement(self, num, voyageur, heureFin):
        self.__places[num] = "en_paiement"
        self.__retenues[num] = (voyageur, heureFin)

    def libererPlace(self, num):
        self.__places[num] = "libre"
        del self.__retenues[num]

    def marquerParti(self, heure):
        self.__heureDepart = heure

    def nbVendues(self):
        n = 0
        for num in self.__places:
            if (self.__places[num] == "vendue"):
                n += 1
        return n

    def nbABord(self):
        n = 0
        for code in self.__billets:
            if (self.__billets[code].estValide()):
                n += 1
        return n

    # 8 places vendues et 8 passagers à bord
    def estPret(self):
        return self.nbVendues() == NB_PLACES and self.nbABord() == NB_PLACES

    def estParti(self):
        return self.__heureDepart != None

    # copie simple de l'état, prise sous le verrou, pour l'envoyer dans un message
    def versDictionnaire(self):
        with self.__verrou:
            billets = []
            for code in self.__billets:
                b = self.__billets[code]
                billets.append({"code": code, "place": b.place, "voyageur": b.voyageur, "source": b.source, "valide": b.estValide()})
            etat = {
                "numero": self.__numero,
                "immatriculation": self.__immatriculation,
                "chauffeur": self.__chauffeur,
                "depart": self.__depart,
                "destination": self.__destination,
                "quai": self.__quai,
                "disposition": self.__disposition,
                "places": dict(self.__places),
                "billets": billets,
                "vendues": self.nbVendues(),
                "aBord": self.nbABord(),
                "heureDepart": self.__heureDepart
            }
        return etat

    def __str__(self):
        texte = "Louage " + self.__numero + " vers " + self.__destination + " : " + str(self.nbVendues()) + "/8 vendues, " + str(self.nbABord()) + " à bord"
        if (self.estParti()):
            texte += ", parti"
        return texte

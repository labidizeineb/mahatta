import threading
import time

class Station () :
    def __init__(self, code, nom, nomArabe):
        self.__code = code
        self.__nom = nom
        self.__nomArabe = nomArabe
        self.__louages = []
        self.__verrouLouages = threading.Lock()
        self.__evenements = []
        self.__verrouEvenements = threading.Lock()
        self.__arrivees = []
        self.__verrouArrivees = threading.Lock()
        self.__ecrans = []
        self.__verrouEcrans = threading.Lock()

    # propriétés en lecture seule (sans setter) : une station ne change ni de code ni de nom
    @property
    def code(self):
        return self.__code

    @property
    def nom(self):
        return self.__nom

    @property
    def nomArabe(self):
        return self.__nomArabe

    # une copie de la liste : un louage peut être ajouté pendant qu'un autre thread la parcourt
    def listeLouages(self):
        with self.__verrouLouages:
            liste = list(self.__louages)
        return liste

    def ajouterLouage(self, louage):
        with self.__verrouLouages:
            self.__louages.append(louage)

    def chercherLouage(self, numero):
        for louage in self.listeLouages():
            if (louage.numero == numero):
                return louage
        return None

    # le fil des événements est partagé entre les threads des clients
    def ajouterEvenement(self, evenement):
        with self.__verrouEvenements:
            evenement["heure"] = time.time()
            self.__evenements.append(evenement)

    def evenementsDepuis(self, n):
        with self.__verrouEvenements:
            liste = self.__evenements[n:]
        return liste

    # louages partis d'une autre station et attendus ici
    def ajouterArrivee(self, arrivee):
        with self.__verrouArrivees:
            arrivee["arrive"] = False
            self.__arrivees.append(arrivee)

    def listeArrivees(self):
        with self.__verrouArrivees:
            liste = []
            for arrivee in self.__arrivees:
                liste.append(dict(arrivee))
        return liste

    # le chauffeur confirme son arrivée : on prend la dernière annonce de son louage parti de sa station
    # (son voyage en cours) ; une arrivée déjà notée n'est pas notée deux fois
    def marquerArrive(self, numero, depart):
        with self.__verrouArrivees:
            for arrivee in reversed(self.__arrivees):
                if (arrivee["louage"] == numero and arrivee["depart"] == depart):
                    if (arrivee["arrive"]):
                        return False
                    arrivee["arrive"] = True
                    return True
        return False

    # adresses UDP des écrans publics en terminal (clients/ecran_public.py) abonnés à cette station
    def ajouterEcran(self, adresse):
        with self.__verrouEcrans:
            if (adresse not in self.__ecrans):
                self.__ecrans.append(adresse)

    def listeEcrans(self):
        with self.__verrouEcrans:
            liste = list(self.__ecrans)
        return liste

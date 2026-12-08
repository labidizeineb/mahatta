class Billet () :
    def __init__(self, code, place, voyageur, source):
        self.__code = code
        self.__place = place
        self.__voyageur = voyageur
        self.__source = source
        self.__validePar = None
        self.__heureValidation = None

    # propriétés en lecture seule (sans setter) : un billet ne change que par valider()
    @property
    def code(self):
        return self.__code

    @property
    def place(self):
        return self.__place

    @property
    def voyageur(self):
        return self.__voyageur

    @property
    def source(self):
        return self.__source

    @property
    def validePar(self):
        return self.__validePar

    @property
    def heureValidation(self):
        return self.__heureValidation

    def estValide(self):
        return self.__validePar != None

    def valider(self, par, heure):
        self.__validePar = par
        self.__heureValidation = heure

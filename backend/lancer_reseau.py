import multiprocessing
import os
from donnees import creerReseau, PORTS
from serveur import ServeurStation

DOSSIER_FLOTTES = "flottes"

def demarrerStation(code, ports = PORTS, bavard = True, fichierFlotte = None):
    station = creerReseau()[code]
    ServeurStation(station, ports[code], bavard = bavard, ports = ports, fichierFlotte = fichierFlotte).demarrer()

if __name__ == '__main__':
    os.makedirs(DOSSIER_FLOTTES, exist_ok = True)
    processus = []
    for code in PORTS:
        # chaque station garde ses louages inscrits dans son propre fichier
        fichier = os.path.join(DOSSIER_FLOTTES, code + ".json")
        p = multiprocessing.Process(target=demarrerStation, args=(code, PORTS, True, fichier))
        processus.append(p)
        p.start()
    for p in processus:
        p.join()

import socket
from donnees import PORTS, STATIONS
from communication.messages import creerMessage, decoder
from communication.reseau import envoyer

def afficherDeparts(tableau):
    print("\n=== Départs " + tableau["nom"] + " / " + tableau["nomArabe"] + " ===")
    for l in tableau["louages"]:
        nom, nomArabe = STATIONS[l["destination"]]
        etat = str(l["vendues"]) + "/8"
        if (l["heureDepart"] != None):
            etat = "parti"
        print("  " + nom + " / " + nomArabe + "   quai " + str(l["quai"]) + "   " + etat)
    for a in tableau["arrivees"]:
        etat = "attendu"
        if (a["arrive"]):
            etat = "arrivé"
        print("  arrivée : louage " + a["louage"] + " de " + a["depart"] + ", " + str(a["voyageurs"]) + " voyageurs, " + etat)

def abonner(station, port):
    try:
        envoyer(("localhost", PORTS[station]), creerMessage("abonner_ecran", {"port": port, "source": "écran"}))
    except socket.error:
        pass

if __name__ == '__main__':
    station = input("Station : ").strip().lower()
    while (station not in PORTS):
        station = input("Station inconnue, choisir parmi " + ", ".join(PORTS) + " : ").strip().lower()
    ecran = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    # port 0 : le système donne un port libre, on peut ouvrir plusieurs écrans en même temps
    ecran.bind(("localhost", 0))
    port = ecran.getsockname()[1]
    ecran.settimeout(5)
    abonner(station, port)
    while True:
        try:
            donnees, expediteur = ecran.recvfrom(65535)
            afficherDeparts(decoder(donnees))
        except socket.timeout:
            print("\n=== Station hors ligne ===")
            abonner(station, port)

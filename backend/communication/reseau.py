import socket
from communication.messages import encoder, decoder

TAILLE = 4096

def envoyerTout(connexion, donnees):
    total = 0
    while (total < len(donnees)):
        envoye = connexion.send(donnees[total:])
        total += envoye

def recevoirTout(connexion):
    donnees = b""
    fini = False
    while (not fini):
        morceau = connexion.recv(TAILLE)
        donnees = donnees + morceau
        fini = morceau == b""
    return donnees

def envoyer(adresse, msg):
    client = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    client.connect(adresse)
    envoyerTout(client, encoder(msg))
    client.shutdown(socket.SHUT_WR)
    donnees = recevoirTout(client)
    client.close()
    # la station a fermé sans répondre : même traitement qu'une station hors ligne
    if (donnees == b""):
        raise ConnectionError("la station n'a pas répondu")
    return decoder(donnees)
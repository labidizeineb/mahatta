import socket
from communication.messages import encoder

def diffuser(adresses, msg):
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    donnees = encoder(msg)
    for adresse in adresses:
        # un écran injoignable ou un datagramme refusé ne prive pas les autres écrans du tableau
        try:
            s.sendto(donnees, adresse)
        except socket.error:
            pass
    s.close()

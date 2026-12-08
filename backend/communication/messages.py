import pickle

def creerMessage(typeMessage, contenu):
    msg = {"type": typeMessage}
    for cle in contenu:
        msg[cle] = contenu[cle]
    return msg

def encoder(msg):
    return pickle.dumps(msg)

def decoder(msgBytes):
    return pickle.loads(msgBytes)

import hashlib
import json
import re
import secrets
import threading
import time

FICHIER = "passerelle/comptes.json"
DUREE_SESSION = 8 * 3600
MAX_ESSAIS = 5
DUREE_BLOCAGE = 300
DUREE_CODE = 600
ESSAIS_CODE = 3
FORMAT_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

# le mot de passe n'est jamais gardé : seulement son empreinte, calculée avec un sel
def empreinte(motDePasse, sel):
    return hashlib.pbkdf2_hmac("sha256", motDePasse.encode("utf-8"), bytes.fromhex(sel), 100000).hex()

# 8 caractères minimum, dont au moins un chiffre
def motDePasseSolide(motDePasse):
    return type(motDePasse) == str and len(motDePasse) >= 8 and re.search(r"[0-9]", motDePasse) != None

def emailValide(email):
    return type(email) == str and FORMAT_EMAIL.match(email) != None

def nouveauCode():
    return str(100000 + secrets.randbelow(900000))

class Comptes () :
    def __init__(self, fichier = FICHIER, dureeSession = DUREE_SESSION):
        self.fichier = fichier
        self.dureeSession = dureeSession
        self.comptes = {}
        self.sessions = {}
        self.inscriptions = {}
        self.reinitialisations = {}
        self.echecs = {}
        # les threads de la passerelle partagent ces dictionnaires
        self.verrou = threading.Lock()
        try:
            f = open(fichier, "r", encoding="utf-8")
            self.comptes = json.load(f)
            f.close()
        except FileNotFoundError:
            pass

    def sauver(self):
        f = open(self.fichier, "w", encoding="utf-8")
        json.dump(self.comptes, f, ensure_ascii=False, indent=2)
        f.close()

    # toujours appelée sous le verrou : un e-mail donne le téléphone (ou matricule) du compte
    def identifiantDe(self, identifiant):
        if (type(identifiant) != str):
            return None
        if ("@" not in identifiant):
            return identifiant
        cible = identifiant.strip().lower()
        for ident in self.comptes:
            if (self.comptes[ident].get("email") == cible):
                return ident
        for telephone in self.inscriptions:
            if (self.inscriptions[telephone][1].get("email") == cible):
                return telephone
        return None

    def creerCompte(self, identifiant, motDePasse, role, nom, autres = None):
        sel = secrets.token_hex(16)
        compte = {"role": role, "nom": nom, "sel": sel, "empreinte": empreinte(motDePasse, sel)}
        if (autres != None):
            compte.update(autres)
        with self.verrou:
            self.comptes[identifiant] = compte
            self.sauver()

    # inscription d'un voyageur, avec un code de vérification simulé ; renvoie (code, raison du refus)
    def demanderInscription(self, telephone, nom, motDePasse, email = None):
        if (email != None):
            email = email.strip().lower()
            if (not emailValide(email)):
                return None, "email_invalide"
        sel = secrets.token_hex(16)
        compte = {"role": "voyageur", "nom": nom, "sel": sel, "empreinte": empreinte(motDePasse, sel)}
        if (email != None):
            compte["email"] = email
        with self.verrou:
            if (telephone in self.comptes):
                return None, "compte_existe"
            if (email != None and self.identifiantDe(email) not in [None, telephone]):
                return None, "email_existe"
            code = nouveauCode()
            self.inscriptions[telephone] = (code, compte)
        return code, None

    def confirmerInscription(self, telephone, code):
        with self.verrou:
            demande = self.inscriptions.get(telephone)
            ok = demande != None and demande[0] == code and telephone not in self.comptes
            if (ok):
                del self.inscriptions[telephone]
                self.comptes[telephone] = demande[1]
                self.sauver()
        return ok

    def connecter(self, identifiant, motDePasse, guichet = None):
        with self.verrou:
            maintenant = time.time()
            ident = self.identifiantDe(identifiant)
            cle = ident if ident != None else identifiant
            nb, finBlocage = self.echecs.get(cle, (0, 0))
            compte = self.comptes.get(ident)
            jeton = None
            if (finBlocage > maintenant):
                raison = "compte_bloque"
            elif (compte == None or empreinte(motDePasse, compte["sel"]) != compte["empreinte"]):
                raison = "mauvais_identifiants"
                nb += 1
                if (nb >= MAX_ESSAIS):
                    self.echecs[cle] = (0, maintenant + DUREE_BLOCAGE)
                else:
                    self.echecs[cle] = (nb, 0)
            else:
                raison = None
                self.echecs.pop(cle, None)
                jeton = secrets.token_hex(16)
                # un voyageur reçoit à sa première connexion un numéro de client, affiché à la place de son téléphone
                if (compte["role"] == "voyageur" and "client" not in compte):
                    compte["client"] = secrets.token_hex(3)
                    self.sauver()
                session = {"identifiant": ident, "role": compte["role"], "nom": compte["nom"], "fin": maintenant + self.dureeSession, "guichet": guichet}
                for champ in ["station", "louage", "client"]:
                    if (champ in compte):
                        session[champ] = compte[champ]
                self.sessions[jeton] = session
        return jeton, raison

    # renvoie une copie : le thread appelant peut la modifier sans toucher aux sessions partagées
    def session(self, jeton):
        with self.verrou:
            session = self.sessions.get(jeton)
            if (session != None and session["fin"] < time.time()):
                del self.sessions[jeton]
                session = None
            if (session != None):
                session = dict(session)
        return session

    def deconnecter(self, jeton):
        with self.verrou:
            self.sessions.pop(jeton, None)

    # mot de passe oublié : renvoie (identifiant, code) ; (None, None) si le compte n'existe pas
    def demanderReinitialisation(self, identifiant):
        with self.verrou:
            ident = self.identifiantDe(identifiant)
            if (ident == None or ident not in self.comptes):
                return None, None
            code = nouveauCode()
            self.reinitialisations[ident] = {"code": code, "fin": time.time() + DUREE_CODE, "essais": 0}
        return ident, code

    # renvoie la raison du refus, ou None si le mot de passe a changé
    def reinitialiser(self, identifiant, code, nouveauMotDePasse):
        sel = secrets.token_hex(16)
        nouvelle = empreinte(nouveauMotDePasse, sel)
        with self.verrou:
            ident = self.identifiantDe(identifiant)
            demande = self.reinitialisations.get(ident)
            if (demande == None or demande["fin"] < time.time()):
                self.reinitialisations.pop(ident, None)
                return "code_expire"
            if (demande["code"] != code):
                demande["essais"] += 1
                if (demande["essais"] >= ESSAIS_CODE):
                    del self.reinitialisations[ident]
                    return "code_expire"
                return "code_faux"
            del self.reinitialisations[ident]
            compte = self.comptes[ident]
            compte["sel"] = sel
            compte["empreinte"] = nouvelle
            self.echecs.pop(ident, None)
            for jeton in list(self.sessions):
                if (self.sessions[jeton]["identifiant"] == ident):
                    del self.sessions[jeton]
            self.sauver()
        return None

    # un nouveau chauffeur s'inscrit : son compte est réservé sous verrou, sans louage tant que la station ne l'a pas ajouté
    def inscrireChauffeur(self, telephone, nom, motDePasse, station):
        sel = secrets.token_hex(16)
        compte = {"role": "chauffeur", "nom": nom, "sel": sel, "empreinte": empreinte(motDePasse, sel), "station": station, "louage": None}
        with self.verrou:
            if (telephone in self.comptes or telephone in self.inscriptions):
                return "compte_existe"
            self.comptes[telephone] = compte
            self.sauver()
        return None

    # la station a ajouté le louage à sa flotte : le compte du chauffeur le reçoit
    def affecterLouage(self, telephone, louage):
        with self.verrou:
            self.comptes[telephone]["louage"] = louage
            self.sauver()

    # la station a refusé le louage : on libère le numéro de téléphone
    def annulerInscription(self, telephone):
        with self.verrou:
            compte = self.comptes.get(telephone)
            if (compte != None and compte["role"] == "chauffeur" and compte["louage"] == None):
                del self.comptes[telephone]
                self.sauver()

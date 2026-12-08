from passerelle.comptes import Comptes

MOT_DE_PASSE = "mahatta2026"

AGENTS = [
    ("A101", "Amine", "tunis"),
    ("A102", "Rim", "tunis"),
    ("A201", "Wassim", "sousse")
]

CHAUFFEURS = [
    ("98111187", "Hédi", "tunis", "187"),
    ("98111203", "Mourad K.", "tunis", "203"),
    ("98111211", "Sami B.", "tunis", "211"),
    ("98111195", "Karim T.", "tunis", "195"),
    ("98111160", "Nizar H.", "sousse", "160")
]

# comptes de démonstration ; un nouveau chauffeur peut aussi inscrire lui-même son louage
if __name__ == '__main__':
    comptes = Comptes()
    for matricule, nom, station in AGENTS:
        comptes.creerCompte(matricule, MOT_DE_PASSE, "agent", nom, {"station": station})
        print("Agent", matricule, nom, "(" + station + ")")
    for telephone, nom, station, louage in CHAUFFEURS:
        comptes.creerCompte(telephone, MOT_DE_PASSE, "chauffeur", nom, {"station": station, "louage": louage})
        print("Chauffeur", telephone, nom, "louage", louage)
    comptes.creerCompte("20111222", MOT_DE_PASSE, "voyageur", "Salma", {"email": "salma@mahatta.test"})
    print("Voyageur de démonstration 20111222 Salma")
    print("Mot de passe de tous ces comptes :", MOT_DE_PASSE)

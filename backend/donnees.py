from modele.station import Station
from modele.louage import Louage

STATIONS = {
    "tunis": ("Tunis, Moncef Bey", "تونس، محطة المنصف باي"),
    "sousse": ("Sousse", "سوسة"),
    "sfax": ("Sfax", "صفاقس"),
    "monastir": ("Monastir", "المنستير"),
    "nabeul": ("Nabeul", "نابل"),
    "bizerte": ("Bizerte", "بنزرت"),
    "kairouan": ("Kairouan", "القيروان")
}

LOUAGES = [
    ("187", "187 تونس 4521", "Hédi", "tunis", "sousse", 4, "2_devant"),
    ("203", "203 تونس 1187", "Mourad K.", "tunis", "sousse", 3, "1_devant"),
    ("211", "211 تونس 0932", "Sami B.", "tunis", "sousse", 8, "2_devant"),
    ("195", "195 تونس 3310", "Karim T.", "tunis", "monastir", 5, "1_devant"),
    ("160", "160 تونس 7702", "Nizar H.", "sousse", "monastir", 2, "2_devant")
]

PORTS = {
    "tunis": 50001,
    "sousse": 50002,
    "sfax": 50003,
    "monastir": 50004,
    "nabeul": 50005,
    "bizerte": 50006,
    "kairouan": 50007
}

def creerReseau():
    reseau = {}
    for code in STATIONS:
        nom, nomArabe = STATIONS[code]
        reseau[code] = Station(code, nom, nomArabe)
    for numero, immat, chauffeur, depart, destination, quai, dispo in LOUAGES:
        reseau[depart].ajouterLouage(Louage(numero, immat, chauffeur, depart, destination, quai, dispo))
    return reseau

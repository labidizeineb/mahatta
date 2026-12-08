export const NB_PLACES = 8;

export const DISPOSITIONS = {
  "2_devant": [["C", 1, 2], [3, 4, 5], [6, 7, 8]],
  "1_devant": [["C", null, 1], [2, 3, null], [4, 5, null], [6, 7, 8]],
};

export const STATIONS = {
  tunis: { nom: "Tunis, Moncef Bey", nomCourt: "Tunis", lieu: "Moncef Bey", nomArabe: "تونس، محطة المنصف باي", arabeCourt: "تونس" },
  sousse: { nom: "Sousse", nomCourt: "Sousse", lieu: "Sousse", nomArabe: "سوسة", arabeCourt: "سوسة" },
  sfax: { nom: "Sfax", nomCourt: "Sfax", lieu: "Sfax", nomArabe: "صفاقس", arabeCourt: "صفاقس" },
  monastir: { nom: "Monastir", nomCourt: "Monastir", lieu: "Monastir", nomArabe: "المنستير", arabeCourt: "المنستير" },
  nabeul: { nom: "Nabeul", nomCourt: "Nabeul", lieu: "Nabeul", nomArabe: "نابل", arabeCourt: "نابل" },
  bizerte: { nom: "Bizerte", nomCourt: "Bizerte", lieu: "Bizerte", nomArabe: "بنزرت", arabeCourt: "بنزرت" },
  kairouan: { nom: "Kairouan", nomCourt: "Kairouan", lieu: "Kairouan", nomArabe: "القيروان", arabeCourt: "القيروان" },
};

export const TARIFS = {
  "tunis-sousse": 13500,
  "tunis-monastir": 15200,
  "tunis-sfax": 20000,
  "tunis-nabeul": 12000,
  "tunis-bizerte": 18000,
  "tunis-kairouan": 16000,
  "sousse-monastir": 14000,
};

// une ligne a le même tarif dans les deux sens ; undefined si la ligne n'existe pas
export function tarif(depart, destination) {
  return TARIFS[depart + "-" + destination] || TARIFS[destination + "-" + depart];
}

// les lignes qu'un chauffeur peut ouvrir depuis sa station : celles qui ont un tarif
export function destinationsPossibles(depart) {
  return Object.keys(STATIONS).filter((code) => tarif(depart, code) !== undefined);
}

// un numéro de quai tapé à la main : un entier à partir de 1
export function quaiValide(texte) {
  return /^[1-9][0-9]*$/.test(texte);
}

export function heure(ms) {
  return new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export function formaterPrix(millimes) {
  if (millimes === null || millimes === undefined) {
    return "prix à confirmer";
  }
  const dinars = Math.floor(millimes / 1000);
  const reste = String(millimes % 1000).padStart(3, "0");
  return dinars + "," + reste + " DT";
}

export function compter(places) {
  let vendues = 0;
  let enPaiement = 0;
  for (const num in places) {
    if (places[num] === "vendue") vendues++;
    if (places[num] === "en_paiement") enPaiement++;
  }
  return { vendues, enPaiement };
}

export function nbABord(louage) {
  let n = 0;
  for (const code in louage.billets) {
    if (louage.billets[code].valide) n++;
  }
  return n;
}

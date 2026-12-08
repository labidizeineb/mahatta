import { useEffect, useRef, useState } from "react";

const PASSERELLE = "http://localhost:8000";

function adapterLouage(louage) {
  const billets = {};
  for (const billet of louage.billets) {
    billets[billet.code] = billet;
  }
  return { ...louage, billets, heureDepart: louage.heureDepart === null ? null : louage.heureDepart * 1000 };
}

function heureLisible(secondes) {
  return new Date(secondes * 1000).toLocaleTimeString("fr-FR");
}

export async function demander(station, msg) {
  try {
    const reponse = await fetch(PASSERELLE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...msg, station }),
    });
    const donnees = await reponse.json();
    if (donnees.heureValidation) donnees.heureValidation = donnees.heureValidation * 1000;
    return donnees;
  } catch {
    return { type: "refus", raison: "station_hors_ligne" };
  }
}

export function useStationReelle(station) {
  const [louages, setLouages] = useState(null);
  const [evenements, setEvenements] = useState([]);
  const [arrivees, setArrivees] = useState([]);
  const [horsLigne, setHorsLigne] = useState(false);
  const dejaLus = useRef(0);
  const enCours = useRef(false);
  const aRefaire = useRef(false);
  const stationLue = useRef(station);

  async function actualiser() {
    if (enCours.current) {
      aRefaire.current = true;
      return;
    }
    enCours.current = true;
    await lireStation();
    enCours.current = false;
    if (aRefaire.current) {
      aRefaire.current = false;
      actualiser();
    }
  }

  // après chaque réponse : si l'écran a changé de station entre-temps, la réponse est ignorée
  async function lireStation() {
    const liste = await demander(station, { type: "liste_louages", source: "écran" });
    if (station !== stationLue.current) return;
    if (liste.type !== "louages") {
      // une station éteinte repart d'un fil vide quand elle redémarre
      setHorsLigne(true);
      dejaLus.current = 0;
      setEvenements([]);
      return;
    }
    setHorsLigne(false);
    setLouages(liste.louages.map(adapterLouage));
    const fil = await demander(station, { type: "evenements", depuis: dejaLus.current, source: "écran" });
    if (station !== stationLue.current) return;
    if (fil.type === "evenements" && fil.evenements.length > 0) {
      dejaLus.current += fil.evenements.length;
      const nouveaux = fil.evenements.map((e) => ({ ...e, heure: heureLisible(e.heure), instant: e.heure * 1000 })).reverse();
      setEvenements((anciens) => [...nouveaux, ...anciens]);
    }
    const attendus = await demander(station, { type: "arrivees", source: "écran" });
    if (station !== stationLue.current) return;
    if (attendus.type === "arrivees") setArrivees(attendus.arrivees);
  }

  useEffect(() => {
    stationLue.current = station;
    dejaLus.current = 0;
    setEvenements([]);
    setArrivees([]);
    setLouages(null);
    actualiser();
    const minuteur = setInterval(actualiser, 1000);
    return () => clearInterval(minuteur);
  }, [station]);

  async function envoyer(msg) {
    const reponse = await demander(station, msg);
    actualiser();
    return reponse;
  }

  return { louages, evenements, arrivees, horsLigne, envoyer };
}

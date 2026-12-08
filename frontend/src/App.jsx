import { useEffect, useState } from "react";
import { STATIONS, quaiValide } from "./donnees.js";
import Accueil from "./ecrans/Accueil.jsx";
import AppVoyageur from "./ecrans/voyageur/AppVoyageur.jsx";
import AppGuichet from "./ecrans/guichet/AppGuichet.jsx";
import AppChauffeur from "./ecrans/chauffeur/AppChauffeur.jsx";
import ChoixEcran from "./ecrans/partages/ChoixEcran.jsx";
import TableauDeparts from "./ecrans/partages/TableauDeparts.jsx";
import EcranQuai from "./ecrans/partages/EcranQuai.jsx";
import TroisRoles from "./demo/TroisRoles.jsx";

function choisirEcran(adresse) {
  if (adresse === "#voyageur") return <AppVoyageur />;
  if (adresse === "#guichet") return <AppGuichet />;
  if (adresse === "#chauffeur") return <AppChauffeur />;
  if (adresse === "#ecran") return <ChoixEcran />;
  // l'adresse d'un écran partagé peut être tapée à la main : une station ou un quai inconnu ramène au choix de l'écran
  if (adresse.startsWith("#ecran-departs")) {
    const station = adresse.split("-")[2] || "tunis";
    if (!Object.keys(STATIONS).includes(station)) return <ChoixEcran />;
    return <TableauDeparts key={station} station={station} />;
  }
  if (adresse.startsWith("#ecran-quai")) {
    const morceaux = adresse.split("-");
    const quai = morceaux[2] || "4";
    const station = morceaux[3] || "tunis";
    if (!quaiValide(quai) || !Object.keys(STATIONS).includes(station)) return <ChoixEcran />;
    return <EcranQuai key={adresse} quai={Number(quai)} station={station} />;
  }
  if (adresse === "#direct") return <TroisRoles />;
  return <Accueil />;
}

export default function App() {
  const [adresse, setAdresse] = useState(window.location.hash);

  useEffect(() => {
    function changer() {
      setAdresse(window.location.hash);
    }
    window.addEventListener("hashchange", changer);
    return () => window.removeEventListener("hashchange", changer);
  }, []);

  return choisirEcran(adresse);
}

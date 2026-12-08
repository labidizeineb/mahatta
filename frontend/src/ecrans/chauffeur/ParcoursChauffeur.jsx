import { useState } from "react";
import Chargement from "./Chargement.jsx";
import Depart from "./Depart.jsx";

export default function ParcoursChauffeur({ louage, suivant, envoyer, envoyerArrivee, evenements }) {
  const [ecran, setEcran] = useState("chargement");

  if (ecran === "depart" || louage.heureDepart !== null) {
    return <Depart louage={louage} suivant={suivant} envoyer={envoyer} envoyerArrivee={envoyerArrivee} evenements={evenements} onRetour={() => setEcran("chargement")} />;
  }
  return <Chargement louage={louage} envoyer={envoyer} onDepart={() => setEcran("depart")} />;
}

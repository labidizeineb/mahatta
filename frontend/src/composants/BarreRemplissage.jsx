import { NB_PLACES, compter } from "../donnees.js";

// 8 segments, un par place ; des span pour pouvoir la placer aussi dans un bouton
export default function BarreRemplissage({ places, couleurVide = "bg-pris", hauteur = "h-2" }) {
  const { vendues, enPaiement } = compter(places);
  const complet = vendues === NB_PLACES;
  const segments = [];
  for (let i = 0; i < NB_PLACES; i++) {
    let couleur = couleurVide;
    if (complet) couleur = "bg-asphalte";
    else if (i < vendues) couleur = "bg-direct";
    else if (i < vendues + enPaiement) couleur = "bg-direct-clair";
    segments.push(<span key={i} className={"siege rounded-[3px] " + hauteur + " " + couleur} />);
  }
  return (
    <span aria-hidden="true" className="grid w-full grid-cols-8 gap-1">
      {segments}
    </span>
  );
}

import { demander, useStationReelle } from "../../station/stationReelle.js";
import { useSession } from "../../session.js";
import Connexion from "../connexion/Connexion.jsx";
import HorsLigne from "../../composants/HorsLigne.jsx";
import ParcoursChauffeur from "./ParcoursChauffeur.jsx";

function Poste({ compte }) {
  const session = compte.session;
  const station = useStationReelle(session.station);
  let contenu;
  if (station.horsLigne) {
    contenu = <div className="p-5"><HorsLigne texte="La station ne répond pas" /></div>;
  } else if (station.louages === null) {
    contenu = <p className="m-0 p-5 text-[15px] text-texte-doux">Chargement de votre louage…</p>;
  } else {
    const louage = station.louages.find((l) => l.numero === session.louage);
    if (!louage) {
      contenu = <p className="m-0 p-5 text-[15px] text-texte-doux">Le louage {session.louage} n’est pas inscrit à cette station.</p>;
    } else {
      const suivant = station.louages.find((l) => l.numero !== louage.numero && l.destination === louage.destination && l.heureDepart === null);
      // l'arrivée se confirme auprès de la station de destination
      const envoyerArrivee = compte.avecJeton((msg) => demander(louage.destination, msg));
      contenu = <ParcoursChauffeur louage={louage} suivant={suivant} envoyer={compte.avecJeton(station.envoyer)} envoyerArrivee={envoyerArrivee} evenements={station.evenements} />;
    }
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between bg-asphalte px-5 py-2 text-sm text-[#C9CED4]">
        <span>{session.nom}</span>
        <button type="button" onClick={compte.deconnecter} className="cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-semibold text-white">
          Se déconnecter
        </button>
      </div>
      <div className="min-h-0 flex-1">{contenu}</div>
    </div>
  );
}

export default function AppChauffeur() {
  const compte = useSession("session-chauffeur");
  let contenu;
  if (!compte.session || !compte.session.louage) {
    contenu = <Connexion role="chauffeur" onConnecte={compte.setSession} message={compte.message} />;
  } else {
    contenu = <Poste compte={compte} />;
  }
  return <div className="mx-auto h-dvh min-h-[720px] max-w-[480px] overflow-hidden bg-fond sm:border-x sm:border-bord">{contenu}</div>;
}

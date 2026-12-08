import { useState } from "react";
import { useStationReelle } from "../../station/stationReelle.js";
import { useSession } from "../../session.js";
import Connexion from "../connexion/Connexion.jsx";
import RechercheLouages from "./RechercheLouages.jsx";
import ParcoursVoyageur from "./ParcoursVoyageur.jsx";

export default function AppVoyageur() {
  const [depart, setDepart] = useState("tunis");
  const [destination, setDestination] = useState("sousse");
  const [numero, setNumero] = useState(null);
  const station = useStationReelle(depart);
  const compte = useSession("session-voyageur");

  let ecran;
  if (!compte.session) {
    ecran = <Connexion role="voyageur" onConnecte={compte.setSession} message={compte.message} />;
  } else {
    const louage = numero && station.louages ? station.louages.find((l) => l.numero === numero) : null;
    if (louage) {
      const suivant = station.louages.find((l) => l.numero !== louage.numero && l.destination === louage.destination && l.heureDepart === null);
      ecran = (
        <ParcoursVoyageur
          key={louage.numero}
          louage={louage}
          envoyer={compte.avecJeton(station.envoyer)}
          evenements={station.evenements}
          voyageur={compte.session.nom}
          client={compte.session.client}
          onRetour={() => setNumero(null)}
          onLouageSuivant={suivant ? () => setNumero(suivant.numero) : null}
        />
      );
    } else {
      ecran = (
        <RechercheLouages
          depart={depart}
          onDepart={(code) => setDepart(code)}
          destination={destination}
          onDestination={setDestination}
          louages={station.louages}
          horsLigne={station.horsLigne}
          onChoisir={setNumero}
          nom={compte.session.nom}
          onDeconnecter={compte.deconnecter}
        />
      );
    }
  }

  return <div className="mx-auto h-dvh min-h-[720px] max-w-[480px] overflow-hidden bg-fond sm:border-x sm:border-bord">{ecran}</div>;
}

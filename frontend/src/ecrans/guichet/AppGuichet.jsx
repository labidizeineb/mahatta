import { useState } from "react";
import { STATIONS } from "../../donnees.js";
import { useStationReelle } from "../../station/stationReelle.js";
import { useSession } from "../../session.js";
import Connexion from "../connexion/Connexion.jsx";
import VenteGuichet from "./VenteGuichet.jsx";
import ValidationGuichet from "./ValidationGuichet.jsx";
import HorsLigne from "../../composants/HorsLigne.jsx";
import { BarreHaut, BarreLaterale, ListeLouages } from "./CadrePoste.jsx";

function Poste({ compte }) {
  const session = compte.session;
  const station = useStationReelle(session.station);
  const [numero, setNumero] = useState(null);
  const source = "guichet " + session.guichet;
  const envoyer = compte.avecJeton(station.envoyer);

  let etat = "en_ligne";
  let contenu;
  if (station.horsLigne) {
    etat = "hors_ligne";
    contenu = <HorsLigne texte="La station ne répond pas : ventes et validations reprendront dès qu’elle répondra" />;
  } else if (station.louages === null) {
    etat = "connexion";
    contenu = <p className="m-0 text-[15px] text-texte-doux">Chargement des louages…</p>;
  } else {
    const enCharge = station.louages.filter((l) => l.heureDepart === null);
    // un louage parti quitte le poste, même s'il avait été choisi à la main
    const louage = enCharge.find((l) => l.numero === numero) || enCharge[0];
    contenu = (
      <>
        <ListeLouages louages={enCharge} actif={louage ? louage.numero : null} onChoisir={setNumero} lieu={STATIONS[session.station].lieu} />
        {louage && (
          <>
            <VenteGuichet key={louage.numero} louage={louage} envoyer={envoyer} evenements={station.evenements} source={source} agent={session.nom} />
            <ValidationGuichet louage={louage} envoyer={envoyer} source={source} />
          </>
        )}
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-fond font-sans text-asphalte md:flex-row">
      <BarreLaterale session={session} onDeconnecter={compte.deconnecter} />
      <div className="box-border flex min-w-0 flex-1 flex-col gap-6 px-5 pt-5 pb-10 md:px-8">
        <BarreHaut session={session} etat={etat} />
        <main className="flex flex-col gap-8">{contenu}</main>
      </div>
    </div>
  );
}

export default function AppGuichet() {
  const compte = useSession("session-guichet");

  if (!compte.session) return <Connexion role="agent" onConnecte={compte.setSession} message={compte.message} />;
  return <Poste compte={compte} />;
}

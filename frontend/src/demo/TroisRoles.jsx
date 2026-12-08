import { useState } from "react";
import { STATIONS } from "../donnees.js";
import { demander, useStationReelle } from "../station/stationReelle.js";
import { useSession } from "../session.js";
import HorsLigne from "../composants/HorsLigne.jsx";
import Connexion from "../ecrans/connexion/Connexion.jsx";
import ParcoursVoyageur from "../ecrans/voyageur/ParcoursVoyageur.jsx";
import ParcoursChauffeur from "../ecrans/chauffeur/ParcoursChauffeur.jsx";
import VenteGuichet from "../ecrans/guichet/VenteGuichet.jsx";
import ValidationGuichet from "../ecrans/guichet/ValidationGuichet.jsx";

function Titre({ texte, session, onDeconnecter }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="m-0 text-sm font-semibold text-texte-doux">
        {texte}
        {session ? " · " + session.nom : ""}
      </h2>
      {session && (
        <button type="button" onClick={onDeconnecter} className="cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-semibold text-bleu">
          Se déconnecter
        </button>
      )}
    </div>
  );
}

export default function TroisRoles() {
  const station = useStationReelle("tunis");
  const [numero, setNumero] = useState("187");
  const voyageur = useSession("direct-voyageur");
  const agent = useSession("direct-guichet");
  const chauffeur = useSession("direct-chauffeur");

  if (station.horsLigne || station.louages === null) {
    return (
      <main className="mx-auto flex max-w-[1320px] flex-col gap-4 px-5 py-8">
        <h1 className="m-0 text-[22px] font-bold">Station de Tunis, en direct</h1>
        <HorsLigne texte={station.horsLigne ? "Station hors ligne : lancez lancer_reseau.py et la passerelle" : "Connexion à la station…"} />
      </main>
    );
  }

  const louage = station.louages.find((l) => l.numero === numero);
  // cette page montre la station de Tunis : un agent ou un chauffeur d'une autre station n'y a pas de poste
  const agentIci = agent.session && agent.session.station === "tunis";
  const chauffeurIci = chauffeur.session && chauffeur.session.station === "tunis";
  const louageChauffeur = chauffeurIci ? station.louages.find((l) => l.numero === chauffeur.session.louage) : null;
  const suivant = louageChauffeur ? station.louages.find((l) => l.numero !== louageChauffeur.numero && l.destination === louageChauffeur.destination && l.heureDepart === null) : null;

  return (
    <main className="mx-auto flex max-w-[1680px] flex-col gap-6 px-5 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[22px] font-bold">Station de Tunis, en direct</h1>
          <p className="m-0 max-w-[90ch] text-sm text-texte-doux">
            Chaque rôle se connecte avec son compte de démonstration : voyageur 20111222, agent A101, chauffeur 98111187 (louage 187).
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          Louage
          <select value={numero} onChange={(e) => setNumero(e.target.value)} className="h-10 rounded-lg border border-bord bg-white px-3 font-sans text-sm">
            {station.louages.map((l) => (
              <option key={l.numero} value={l.numero}>{l.numero} vers {l.destination}, quai {l.quai}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <section className="flex w-full max-w-[390px] flex-col gap-2">
          <Titre texte="Téléphone du voyageur" session={voyageur.session} onDeconnecter={voyageur.deconnecter} />
          <div className="h-[844px] overflow-hidden rounded-[28px] border border-bord bg-fond">
            {voyageur.session ? (
              <ParcoursVoyageur key={numero} louage={louage} envoyer={voyageur.avecJeton(station.envoyer)} evenements={station.evenements} voyageur={voyageur.session.nom} client={voyageur.session.client} />
            ) : (
              <Connexion role="voyageur" onConnecte={voyageur.setSession} message={voyageur.message} />
            )}
          </div>
        </section>
        <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-5">
          <Titre texte="Guichet" session={agent.session} onDeconnecter={agent.deconnecter} />
          {agentIci ? (
            <>
              <VenteGuichet key={numero} louage={louage} envoyer={agent.avecJeton(station.envoyer)} evenements={station.evenements} source={"guichet " + agent.session.guichet} agent={agent.session.nom} />
              <ValidationGuichet louage={louage} envoyer={agent.avecJeton(station.envoyer)} source={"guichet " + agent.session.guichet} />
            </>
          ) : agent.session ? (
            <p className="m-0 rounded-xl border border-pris bg-white px-4 py-3.5 text-[15px] text-texte-doux">Ce compte d’agent travaille à la station {STATIONS[agent.session.station].nom}, pas à Tunis : déconnectez-vous et utilisez un agent de Tunis (A101).</p>
          ) : (
            <Connexion role="agent" compact onConnecte={agent.setSession} message={agent.message} />
          )}
        </div>
        <section className="flex w-full max-w-[390px] flex-col gap-2">
          <Titre texte="Téléphone du chauffeur" session={chauffeur.session} onDeconnecter={chauffeur.deconnecter} />
          <div className="h-[844px] overflow-hidden rounded-[28px] border border-bord bg-fond">
            {louageChauffeur ? (
              <ParcoursChauffeur
                louage={louageChauffeur}
                suivant={suivant}
                envoyer={chauffeur.avecJeton(station.envoyer)}
                envoyerArrivee={chauffeur.avecJeton((msg) => demander(louageChauffeur.destination, msg))}
                evenements={station.evenements}
              />
            ) : chauffeur.session ? (
              <div className="p-6 text-[15px] text-texte-doux">Le louage {chauffeur.session.louage} n’est pas inscrit à la station de Tunis.</div>
            ) : (
              <Connexion role="chauffeur" onConnecte={chauffeur.setSession} message={chauffeur.message} />
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

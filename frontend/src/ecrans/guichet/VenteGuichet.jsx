import { useState } from "react";
import { NB_PLACES, STATIONS, compter, formaterPrix, tarif } from "../../donnees.js";
import Immatriculation from "../../composants/Immatriculation.jsx";
import PlanPlaces from "../../composants/PlanPlaces.jsx";
import { messageErreur } from "../connexion/commun.jsx";

export default function VenteGuichet({ louage, envoyer, evenements, source, agent = null }) {
  const [selection, setSelection] = useState(null);
  const [resultat, setResultat] = useState(null);
  const [enCours, setEnCours] = useState(false);

  const destination = STATIONS[louage.destination];
  const prix = tarif(louage.depart, louage.destination);
  const { vendues } = compter(louage.places);
  const complet = vendues === NB_PLACES;

  const libres = [];
  for (let num = 1; num <= NB_PLACES; num++) {
    if (louage.places[num] === "libre") libres.push(num);
  }
  let aVendre = selection;
  if (aVendre === null || louage.places[aVendre] === "vendue") {
    aVendre = libres.length > 0 ? libres[0] : null;
  }
  const enPaiement = aVendre !== null && louage.places[aVendre] === "en_paiement";

  // « À l'instant » sous la place de la dernière vente, seulement pendant une minute
  const ventes = evenements.filter((e) => e.type === "place_vendue" && e.louage === louage.numero);
  const recente = ventes.length > 0 && Date.now() - ventes[0].instant < 60000 ? ventes[0].place : null;

  async function vendre() {
    if (enCours) return;
    setEnCours(true);
    try {
      const reponse = await envoyer({ type: "vendre", louage: louage.numero, place: aVendre, voyageur: "Client du guichet", source });
      setResultat(reponse);
      if (reponse.type === "place_vendue") setSelection(null);
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 text-asphalte">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 id="g-vente-titre" className="m-0 text-[30px] font-bold tracking-[-0.015em]">Vente rapide</h1>
        <span className="text-[15px] text-texte-doux">{source.charAt(0).toUpperCase() + source.slice(1)}, {STATIONS[louage.depart].lieu}{agent ? " · " + agent : ""}</span>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="g-louage" className="box-border flex min-w-0 flex-[1_1_380px] flex-col gap-4 rounded-[14px] border border-pris bg-white p-[22px]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <h2 id="g-louage" className="m-0 text-xl font-bold">
                {destination.nomCourt}, quai {louage.quai}
              </h2>
              <span className="text-sm text-texte-doux">Chauffeur : {louage.chauffeur}</span>
            </div>
            <Immatriculation texte={louage.immatriculation} />
          </div>
          <PlanPlaces
            disposition={louage.disposition}
            places={louage.places}
            choix={aVendre}
            onChoisir={(num) => setSelection(num)}
            recente={recente}
            vue="guichet"
            nomChauffeur={louage.chauffeur}
          />
        </section>

        <section aria-labelledby="g-vente" className="box-border flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-[14px] border border-pris bg-white p-[22px]">
          <h2 id="g-vente" className="m-0 text-xl font-bold">Vente</h2>
          {resultat && <Resultat resultat={resultat} prix={prix} complet={complet} parti={louage.heureDepart !== null} quai={louage.quai} />}
          {aVendre !== null ? (
            <>
              <dl className="m-0 flex flex-col gap-2.5 text-base">
                <div className="flex justify-between gap-4">
                  <dt className="text-texte-doux">Place</dt>
                  <dd className="m-0 text-right font-bold">{aVendre}{enPaiement ? ", en paiement en ligne" : libres.length === 1 ? ", dernière libre" : ""}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-texte-doux">Tarif</dt>
                  <dd className="m-0 text-right font-bold tabular-nums">{formaterPrix(prix)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-texte-doux">Paiement</dt>
                  <dd className="m-0 text-right font-bold">Espèces</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={vendre}
                aria-disabled={enCours}
                aria-busy={enCours}
                className={"flex h-14 items-center justify-center gap-2.5 rounded-xl border-0 bg-asphalte font-sans text-[17px] font-semibold text-white " + (enCours ? "cursor-progress" : "cursor-pointer")}
              >
                {enCours && (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" className="animate-spin motion-reduce:animate-none">
                    <path d="M21 12a9 9 0 11-6.2-8.6" />
                  </svg>
                )}
                {enCours ? "Vente en cours" : "Vendre la place " + aVendre}
              </button>
            </>
          ) : (
            <p className="m-0 text-[15px] text-texte-doux">Plus aucune place à vendre dans ce louage.</p>
          )}
        </section>

        <Direct evenements={evenements} louage={louage} source={source} />
      </div>
    </div>
  );
}

function Bandeau({ role = "status", ton, titre, texte }) {
  const couleurs = {
    info: ["bg-[#E7EEF8]", "text-[#163A69]", "text-bleu"],
    direct: ["bg-direct-fond", "text-[#8E0B21]", "text-[#6B1A28]"],
  }[ton];
  return (
    <div role={role} className={"flex flex-col gap-1 rounded-xl px-4 py-3.5 " + couleurs[0]}>
      <span className={"text-base font-bold " + couleurs[1]}>{titre}</span>
      <span className={"text-sm " + couleurs[2]}>{texte}</span>
    </div>
  );
}

function Resultat({ resultat, prix, complet, parti, quai }) {
  if (resultat.type === "place_vendue") {
    return (
      <>
        <Bandeau ton="info" titre={"Place " + resultat.place + " vendue, " + formaterPrix(prix) + " encaissés"} texte={"Code du billet : " + resultat.billet} />
        {complet && (
          <Bandeau
            ton="direct"
            titre={parti ? "Louage parti" : "Louage complet"}
            texte={parti ? "Le quai " + quai + " est libéré." : "Le chauffeur confirmera le départ quand les 8 voyageurs seront à bord."}
          />
        )}
      </>
    );
  }
  if (resultat.raison === "station_hors_ligne") {
    return <Bandeau role="alert" ton="direct" titre="La station ne répond pas" texte="Rien n’a été encaissé. Réessayez dans un instant." />;
  }
  if (resultat.raison === "en_paiement") {
    return <Bandeau ton="direct" titre={"Place " + resultat.place + " en cours de paiement en ligne"} texte="Rien n’a été encaissé. Elle sera libérée si le voyageur ne paie pas à temps." />;
  }
  if (resultat.raison === "deja_vendue") {
    return <Bandeau ton="direct" titre={"Place " + resultat.place + " déjà vendue"} texte="Rien n’a été encaissé. Choisissez une autre place." />;
  }
  return <Bandeau role="alert" ton="direct" titre="Vente refusée" texte={"Rien n’a été encaissé. " + messageErreur(resultat.raison)} />;
}

const RAISONS = {
  deja_vendue: "déjà vendue",
  en_paiement: "en cours de paiement",
  delai_depasse: "délai de paiement dépassé",
  aucune_retenue: "aucune retenue",
  inconnu: "code inconnu",
  deja_valide: "déjà validé",
  pas_pret: "louage pas prêt",
  place_inconnue: "place inconnue",
};

function styleEvenement(e) {
  if (e.type === "refus" || e.type === "retenue_expiree") return { fond: "bg-[#E7EEF8]", texte: "text-[#163A69]", heure: "text-bleu" };
  if (e.type === "louage_parti") return { fond: "bg-direct-fond", texte: "text-[#8E0B21]", heure: "text-direct-texte" };
  return { fond: "bg-white", texte: "text-asphalte", heure: "text-asphalte" };
}

function Direct({ evenements, louage, source }) {
  return (
    <section aria-labelledby="g-direct" className="box-border flex min-w-0 flex-[1_1_300px] flex-col overflow-hidden rounded-[14px] border border-pris bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-pris px-5 py-[18px]">
        <h2 id="g-direct" className="m-0 text-lg font-bold">En direct dans la station</h2>
        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-direct" />
      </div>
      {evenements.length === 0 ? (
        <p className="m-0 px-5 py-4 text-sm text-texte-doux">Rien pour l’instant.</p>
      ) : (
        <ol tabIndex={0} aria-labelledby="g-direct" className="m-0 max-h-[560px] list-none overflow-y-auto p-0 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-bleu">
          {evenements.map((e, i) => {
            const style = styleEvenement(e);
            return (
              <li key={evenements.length - i} className={"flex gap-3 border-b border-[#EEF0F2] px-5 py-3 last:border-b-0 " + style.fond}>
                <span className={"w-[62px] shrink-0 pt-px text-[13px] font-bold tabular-nums " + style.heure}>{e.heure}</span>
                <span className={"min-w-0 text-sm leading-[1.4] " + style.texte}>{texteEvenement(e, louage, source)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function texteEvenement(e, louage, source) {
  const ici = e.louage === louage.numero;
  const ailleurs = e.louage ? ", louage " + e.louage : "";
  if (e.type === "retenue_expiree") {
    return "Place " + e.place + (ici ? "" : ailleurs) + " : délai de paiement dépassé pour " + e.voyageur + ", place libérée";
  }
  const qui = e.source === source ? "Vous" : e.source === "en ligne" ? "En ligne" : e.source.charAt(0).toUpperCase() + e.source.slice(1);
  if (e.type === "place_vendue") {
    return qui + " : place " + e.place + " vendue " + (ici ? "pour " + STATIONS[louage.destination].nomCourt + ", quai " + louage.quai : "dans le louage " + e.louage);
  }
  if (e.type === "place_retenue") {
    return qui + " : place " + e.place + " retenue" + (ici ? "" : ailleurs) + ", paiement en cours";
  }
  if (e.type === "place_liberee") {
    return qui + " : retenue de la place " + e.place + " annulée" + (ici ? "" : ailleurs);
  }
  if (e.type === "billet_valide") {
    return qui + " : billet " + e.billet + " validé, place " + e.place + " à bord";
  }
  if (e.type === "louage_parti") {
    return qui + " : louage " + e.louage + " parti" + (ici ? ", quai " + louage.quai + " libéré" : "");
  }
  if (e.type === "refus" && e.billet) {
    return qui + " : billet " + e.billet + " refusé, " + (RAISONS[e.raison] || e.raison);
  }
  if (e.type === "refus" && e.place === undefined) {
    return qui + " : départ refusé" + (ici ? "" : ailleurs) + ", " + (RAISONS[e.raison] || e.raison);
  }
  return qui + " : place " + e.place + (ici ? "" : ailleurs) + " refusée, " + (RAISONS[e.raison] || e.raison);
}

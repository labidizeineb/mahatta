import { useEffect, useState } from "react";
import { DISPOSITIONS, STATIONS, formaterPrix, tarif } from "../../donnees.js";
import Immatriculation from "../../composants/Immatriculation.jsx";
import { messageErreur } from "../connexion/commun.jsx";

const MOYENS = [
  { nom: "Carte bancaire", note: "simulé" },
  { nom: "e-DINAR", note: "simulé" },
];

export default function Paiement({ louage, place, voyageur, heureFin, duree, envoyer, onPaye, onRetour, onRechoisir }) {
  const [maintenant, setMaintenant] = useState(Date.now());
  const [moyen, setMoyen] = useState(MOYENS[0].nom);
  const [refus, setRefus] = useState(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    const minuteur = setInterval(() => setMaintenant(Date.now()), 250);
    return () => clearInterval(minuteur);
  }, []);

  const reste = Math.max(0, Math.ceil((heureFin - maintenant) / 1000));
  // station hors ligne : la retenue existe peut-être encore, on peut réessayer de payer
  const horsLigne = refus === "station_hors_ligne";
  const expire = reste === 0 || (refus !== null && !horsLigne);
  const minutes = Math.floor(reste / 60);
  const secondes = reste % 60;
  const horloge = String(minutes).padStart(2, "0") + ":" + String(secondes).padStart(2, "0");
  const pourcentage = Math.round((reste / duree) * 100);
  const depart = STATIONS[louage.depart];
  const destination = STATIONS[louage.destination];
  const prix = tarif(louage.depart, louage.destination);

  async function payer() {
    if (enCours) return;
    setEnCours(true);
    setRefus(null);
    const reponse = await envoyer({ type: "payer", louage: louage.numero, place, voyageur, source: "en ligne" });
    setEnCours(false);
    if (reponse.type === "place_vendue") {
      onPaye(reponse.billet);
    } else {
      setRefus(reponse.raison);
    }
  }

  async function retour() {
    await envoyer({ type: "annuler", louage: louage.numero, place, voyageur, source: "en ligne" });
    onRetour();
  }

  async function rechoisir() {
    await envoyer({ type: "annuler", louage: louage.numero, place, voyageur, source: "en ligne" });
    onRechoisir();
  }

  let titreExpire = "Délai dépassé, la place " + place + " a été libérée";
  let texteExpire = "Rien n’a été débité. Elle est peut-être encore libre.";
  if (refus === "aucune_retenue") {
    titreExpire = "Votre retenue sur la place " + place + " n’existe plus";
    texteExpire = "Rien n’a été débité. Choisissez à nouveau une place.";
  } else if (refus !== null && refus !== "delai_depasse" && !horsLigne) {
    titreExpire = "Paiement refusé";
    texteExpire = "Rien n’a été débité. " + messageErreur(refus);
  }

  return (
    <div className="flex h-full flex-col bg-fond text-asphalte">
      <div aria-hidden="true" className="h-[5px] shrink-0 bg-direct" />
      <div className="flex items-center gap-1 bg-white px-3 py-2">
        <button type="button" onClick={retour} aria-label="Retour au choix de la place" className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-asphalte">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <h1 className="m-0 flex-1 text-[19px] font-bold">Paiement</h1>
      </div>

      <div className="flex flex-col gap-2.5 border-b border-pris bg-white px-5 pt-1 pb-[18px]">
        {!expire ? (
          <>
            <div className="flex items-end justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-[15px] font-semibold">Place {place} retenue pour vous</span>
                <span className="text-[13px] text-texte-doux">Personne d’autre ne peut la prendre pendant ce temps</span>
              </div>
              <span role="timer" aria-label={"Temps restant : " + minutes + " minutes " + secondes + " secondes"} className="text-[34px] font-bold tracking-[-0.01em] text-direct-texte tabular-nums">
                {horloge}
              </span>
            </div>
            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-[3px] bg-[#F4D3D9]">
              <div className="h-1.5 rounded-[3px] bg-direct transition-[width] duration-300 ease-linear" style={{ width: pourcentage + "%" }} />
            </div>
            {horsLigne && (
              <div role="alert" className="rounded-xl bg-direct-fond px-3.5 py-2.5 text-sm font-medium text-[#8E0B21]">
                La station ne répond pas. Rien n’a été débité : réessayez de payer dans un instant.
              </div>
            )}
          </>
        ) : (
          <div role="alert" className="flex flex-col gap-2.5">
            <span className="text-[17px] font-bold">{titreExpire}</span>
            <span className="text-sm leading-normal text-[#3A424B]">{texteExpire}</span>
            <button type="button" onClick={rechoisir} className="inline-flex h-11 cursor-pointer items-center self-start rounded-[10px] border-0 bg-asphalte px-4 font-sans text-[15px] font-semibold text-white">
              Choisir à nouveau
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 overflow-hidden px-5 pt-[18px]">
        <div className="flex flex-col gap-3 rounded-2xl bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-lg font-bold">{depart.nomCourt} → {destination.nomCourt}</span>
            <Immatriculation texte={louage.immatriculation} />
          </div>
          <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-2.5">
            <Info titre="Voyageur" valeur={voyageur} />
            <Info titre="Place" valeur={placeEtRang(louage.disposition, place)} />
            <Info titre="Départ" valeur={depart.lieu + ", quai " + louage.quai} />
            <Info titre="Quand" valeur="Dès 8/8" />
          </dl>
        </div>

        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <legend className="mb-2.5 p-0 text-[17px] font-semibold">Moyen de paiement</legend>
          {MOYENS.map((m) => (
            <label key={m.nom} className={"flex min-h-14 cursor-pointer items-center gap-3 rounded-[14px] border-2 bg-white px-4 " + (moyen === m.nom ? "border-asphalte" : "border-white")}>
              <input type="radio" name="moyen" checked={moyen === m.nom} onChange={() => setMoyen(m.nom)} className="h-5 w-5 accent-asphalte" />
              <span className="flex-1 text-[15px] font-semibold">{m.nom}</span>
              <span className="text-[13px] text-texte-doux">{m.note}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="flex flex-col gap-2.5 rounded-t-3xl bg-white px-5 pt-4 pb-[26px] shadow-[0_-8px_24px_rgba(29,35,42,0.08)]">
        <div className="flex justify-between text-[15px]">
          <span className="text-[#3A424B]">Total</span>
          <span className="font-bold tabular-nums">{formaterPrix(prix)}</span>
        </div>
        <button
          type="button"
          onClick={payer}
          disabled={expire || enCours}
          className={"h-[54px] rounded-xl border-0 font-sans text-[17px] font-semibold " + (expire || enCours ? "cursor-not-allowed bg-pris text-texte-pris" : "cursor-pointer bg-asphalte text-white")}
        >
          {enCours ? "Paiement en cours…" : "Payer " + formaterPrix(prix)}
        </button>
      </div>
    </div>
  );
}

function placeEtRang(disposition, place) {
  const rangs = DISPOSITIONS[disposition];
  const i = rangs ? rangs.findIndex((rang) => rang.includes(place)) : -1;
  if (i === -1) return String(place);
  let rang = i + 1 + "e rang";
  if (i === 0) rang = "rang avant";
  else if (i === rangs.length - 1) rang = "rang arrière";
  else if (rangs.length === 3) rang = "rang du milieu";
  return place + ", " + rang;
}

function Info({ titre, valeur }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[13px] text-texte-doux">{titre}</dt>
      <dd className="m-0 text-[15px] font-semibold">{valeur}</dd>
    </div>
  );
}

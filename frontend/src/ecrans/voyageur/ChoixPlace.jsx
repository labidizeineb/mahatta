import { useEffect, useState } from "react";
import { NB_PLACES, STATIONS, compter, formaterPrix, tarif } from "../../donnees.js";
import BarreRemplissage from "../../composants/BarreRemplissage.jsx";
import BandeauDirect from "../../composants/BandeauDirect.jsx";
import Immatriculation from "../../composants/Immatriculation.jsx";
import PlanPlaces from "../../composants/PlanPlaces.jsx";
import { messageErreur } from "../connexion/commun.jsx";

const SOURCE = "en ligne";

export default function ChoixPlace({ louage, envoyer, evenements, voyageur, onRetenue, onRetour, onLouageSuivant }) {
  const [choix, setChoix] = useState(null);
  const [conflit, setConflit] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false);

  const { vendues, enPaiement } = compter(louage.places);
  const occupees = vendues + enPaiement;
  const libres = NB_PLACES - occupees;
  const depart = STATIONS[louage.depart];
  const destination = STATIONS[louage.destination];
  const prix = tarif(louage.depart, louage.destination);

  const ventesDuLouage = evenements.filter((e) => e.type === "place_vendue" && e.louage === louage.numero);
  const derniereVente = ventesDuLouage.length > 0 ? ventesDuLouage[0] : null;
  const recente = derniereVente && Date.now() - derniereVente.instant < 60000 ? derniereVente.place : null;

  useEffect(() => {
    if (choix !== null && louage.places[choix] !== "libre") {
      setConflit({ place: choix, etat: louage.places[choix] });
      setChoix(null);
    }
  }, [louage.places]);

  let etat = libres + " places libres, départ à 8/8";
  let couleurEtat = "text-texte-doux";
  if (vendues === NB_PLACES) {
    etat = "Complet";
    couleurEtat = "text-asphalte";
  } else if (libres === 0) {
    etat = "Plus aucune place libre";
    couleurEtat = "text-direct-texte";
  } else if (libres === 1) {
    etat = "Plus qu’une place, départ à 8/8";
    couleurEtat = "text-direct-texte";
  } else if (libres <= 3) {
    etat = "Plus que " + libres + " places, départ à 8/8";
    couleurEtat = "text-direct-texte";
  }

  function choisir(num) {
    setChoix(choix === num ? null : num);
  }

  async function reserver() {
    if (enCours) return;
    setEnCours(true);
    const reponse = await envoyer({ type: "retenir", louage: louage.numero, place: choix, voyageur, source: SOURCE });
    setEnCours(false);
    setErreur(null);
    if (reponse.type === "place_retenue") {
      onRetenue(choix, reponse);
    } else if (reponse.raison === "deja_vendue" || reponse.raison === "en_paiement") {
      setConflit({ place: choix, etat: reponse.raison === "en_paiement" ? "en_paiement" : "vendue" });
      setChoix(null);
    } else if (reponse.raison === "station_hors_ligne") {
      setErreur("La station ne répond pas. Réessayez dans un instant.");
    } else {
      setErreur(messageErreur(reponse.raison));
    }
  }

  function prendre(num) {
    setConflit(null);
    setChoix(num);
  }

  let autrePlace = null;
  for (let num = 1; num <= NB_PLACES; num++) {
    if (autrePlace === null && louage.places[num] === "libre") autrePlace = num;
  }

  return (
    <div className="relative flex h-full flex-col bg-fond text-asphalte">
      <div aria-hidden="true" className="h-[5px] shrink-0 bg-direct" />
      <header className="flex items-center gap-1 pt-2 pr-4 pl-2">
        {onRetour ? (
          <button type="button" onClick={onRetour} aria-label="Retour aux louages" className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-asphalte">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        ) : (
          <span aria-hidden="true" className="w-3 shrink-0" />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="m-0 text-[19px] font-bold tracking-[-0.01em]">
            {depart.nomCourt} → {destination.nomCourt}
          </h1>
          <span className="text-[13px] text-texte-doux">
            {depart.lieu}, quai {louage.quai}, {louage.chauffeur}
          </span>
        </div>
        <Immatriculation texte={louage.immatriculation} />
      </header>

      <div className="mx-5 mt-3.5 flex items-center gap-3.5">
        <span className="text-[40px] leading-none font-bold tracking-[-0.03em] tabular-nums">
          {occupees}<span className="text-pointilles">/{NB_PLACES}</span>
        </span>
        <div className="flex flex-1 flex-col gap-[7px]">
          <BarreRemplissage places={louage.places} couleurVide="bg-bord" />
          <span className={"text-[13px] font-semibold " + couleurEtat}>{etat}</span>
        </div>
      </div>

      {derniereVente && (
        <div className="mx-5 mt-3">
          <BandeauDirect texte={"Place " + derniereVente.place + " vendue " + nomSource(derniereVente.source)} quand={derniereVente.heure} />
        </div>
      )}

      <div className="mt-1.5">
        <PlanPlaces
          disposition={louage.disposition}
          places={louage.places}
          choix={choix}
          onChoisir={choisir}
          recente={recente}
        />
      </div>

      {erreur && (
        <div role="alert" className="mx-5 mt-auto mb-3 rounded-xl bg-direct-fond px-3.5 py-2.5 text-sm text-[#8E0B21]">
          {erreur}
        </div>
      )}

      <div className={(erreur ? "" : "mt-auto ") + "flex items-center gap-4 rounded-t-3xl bg-white px-5 pt-4 pb-[26px] shadow-[0_-8px_24px_rgba(29,35,42,0.08)]"}>
        <div className="flex shrink-0 flex-col gap-0.5">
          <span className="text-[21px] font-bold tabular-nums">{formaterPrix(prix)}</span>
          <span className="text-[13px] text-texte-doux">
            {choix ? "Place " + choix + " choisie" : "Aucune place"}
          </span>
        </div>
        {choix ? (
          <button type="button" onClick={reserver} disabled={enCours} className={"flex h-[54px] flex-1 items-center justify-center rounded-[14px] border-0 bg-asphalte font-sans text-base font-semibold text-white " + (enCours ? "cursor-progress" : "cursor-pointer")}>
            {enCours ? "Un instant…" : "Réserver la place " + choix}
          </button>
        ) : (
          <span className="flex h-[54px] flex-1 items-center justify-center rounded-[14px] bg-pris text-[15px] font-semibold text-texte-pris">
            Touchez une place libre
          </span>
        )}
      </div>

      {conflit && (
        <FeuilleConflit
          conflit={conflit}
          vente={ventesDuLouage.find((e) => e.place === conflit.place)}
          autrePlace={autrePlace}
          onPrendre={prendre}
          onFermer={() => setConflit(null)}
          onLouageSuivant={onLouageSuivant}
        />
      )}
    </div>
  );
}

function nomSource(source) {
  if (source === SOURCE) return "en ligne";
  return "au " + source;
}

function FeuilleConflit({ conflit, vente, autrePlace, onPrendre, onFermer, onLouageSuivant }) {
  const par = vente ? vente.source : null;
  const retenue = conflit.etat === "en_paiement";
  let titre = "La place " + conflit.place + " vient d’être vendue";
  let explication = "Elle a été vendue pendant que vous choisissiez.";
  if (retenue) {
    titre = "La place " + conflit.place + " vient d’être retenue";
    explication = "Un autre voyageur est en train de la payer.";
  } else if (par === SOURCE) {
    explication = "Un autre voyageur l’a réservée en ligne pendant que vous choisissiez.";
  } else if (par !== null) {
    explication = "Un agent l’a vendue au " + par + " pendant que vous choisissiez.";
  }
  explication += " Rien n’a été débité.";
  if (autrePlace !== null) {
    explication += " La place " + autrePlace + " est encore libre dans ce louage.";
  } else {
    explication += " Ce louage n’a plus de place libre.";
  }

  return (
    <div className="voile absolute inset-0 flex flex-col justify-end bg-[rgba(29,35,42,0.55)]">
      <div role="alertdialog" aria-modal="true" aria-labelledby="conflit-titre" aria-describedby="conflit-texte" className="feuille flex flex-col gap-3.5 rounded-t-[28px] bg-white px-[22px] pt-3 pb-[30px]">
        <div aria-hidden="true" className="h-1 w-10 self-center rounded-sm bg-[#C9CED4]" />
        <span className="inline-flex h-7 items-center gap-2 self-start rounded-full bg-direct-fond px-2.5 text-[13px] font-semibold text-[#8E0B21]">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-direct" />
          À l’instant, {retenue ? "en ligne" : par === null ? "déjà vendue" : par}
        </span>
        <h2 id="conflit-titre" className="m-0 text-[26px] leading-[1.15] font-bold tracking-[-0.02em]">
          {titre}
        </h2>
        <p id="conflit-texte" className="m-0 text-[15px] leading-[1.55] text-[#3A424B]">
          {explication}
        </p>
        {autrePlace !== null && (
          <button type="button" onClick={() => onPrendre(autrePlace)} className="h-[54px] cursor-pointer rounded-[14px] border-0 bg-asphalte font-sans text-base font-semibold text-white">
            Prendre la place {autrePlace}
          </button>
        )}
        <button type="button" onClick={onLouageSuivant ? onLouageSuivant : onFermer} className="h-[54px] cursor-pointer rounded-[14px] border-[1.5px] border-asphalte bg-white font-sans text-base font-semibold text-asphalte">
          {onLouageSuivant ? "Voir le louage suivant" : "Fermer"}
        </button>
      </div>
    </div>
  );
}

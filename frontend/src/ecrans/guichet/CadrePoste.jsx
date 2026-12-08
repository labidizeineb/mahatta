import { useEffect, useState } from "react";
import { NB_PLACES, STATIONS, compter } from "../../donnees.js";
import BarreRemplissage from "../../composants/BarreRemplissage.jsx";

const ICONES = {
  vente: "M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z",
  valider: "M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3M4 12h16",
};

const HACHURES = "repeating-linear-gradient(135deg, #FFFFFF 0 6px, #F4F5F7 6px 12px)";

function initiales(nom) {
  return nom
    .split(" ")
    .filter((mot) => mot !== "")
    .slice(0, 2)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join("");
}

function useMaintenant() {
  const [maintenant, setMaintenant] = useState(() => new Date());
  useEffect(() => {
    const minuteur = setInterval(() => setMaintenant(new Date()), 15000);
    return () => clearInterval(minuteur);
  }, []);
  return maintenant;
}

// un bouton et pas un lien : changer l'adresse (#...) ferait quitter le poste du guichet
function LienPage({ cible, icone, children }) {
  function allerA() {
    const section = document.getElementById(cible);
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <button
      type="button"
      onClick={allerA}
      className="flex h-[42px] cursor-pointer items-center gap-3 rounded-[10px] border-0 bg-transparent px-2.5 text-left font-sans text-[15px] font-medium text-[#C9CED4] hover:bg-[#262E37] hover:text-white"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
        <path d={icone} />
      </svg>
      <span className="flex-1">{children}</span>
    </button>
  );
}

export function BarreLaterale({ session, onDeconnecter }) {
  return (
    <aside className="box-border flex w-full shrink-0 flex-col bg-asphalte px-3.5 pb-5 text-[#E9EDF1] md:sticky md:top-0 md:h-screen md:w-[264px] md:overflow-y-auto">
      <div aria-hidden="true" className="-mx-3.5 h-[5px] shrink-0 bg-direct" />
      <div className="flex items-baseline gap-2 px-2 pt-[22px] pb-[18px]">
        <span className="text-[22px] font-bold tracking-[-0.02em] text-white">Mahatta</span>
        <span lang="ar" dir="rtl" className="font-arabe text-[17px] font-bold text-white">محطة</span>
      </div>
      <div className="mb-5 flex items-center gap-3 rounded-xl bg-[#262E37] p-3">
        <span aria-hidden="true" className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-white text-[13px] font-bold text-asphalte">
          G{session.guichet}
        </span>
        <span className="flex min-w-0 flex-col gap-px">
          <span className="text-sm font-semibold text-white">Guichet {session.guichet}</span>
          <span className="text-xs text-[#A9B3BE]">{STATIONS[session.station].nom}</span>
        </span>
      </div>
      <nav aria-label="Sections du poste" className="flex flex-col gap-0.5">
        <span className="px-2.5 pb-1.5 text-xs font-semibold text-[#8C97A3]">Vente</span>
        <LienPage cible="g-vente-titre" icone={ICONES.vente}>Vente rapide</LienPage>
        <LienPage cible="g-valider" icone={ICONES.valider}>Valider un billet</LienPage>
      </nav>
      <div className="mt-auto flex items-center gap-2.5 px-0.5 pt-6">
        <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E9EDF1] text-[13px] font-bold text-asphalte">
          {initiales(session.nom)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{session.nom}</span>
          <span className="text-xs text-[#A9B3BE]">Agent de guichet</span>
        </span>
        <button
          type="button"
          onClick={onDeconnecter}
          aria-label="Se déconnecter"
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border-0 bg-transparent text-[#A9B3BE] hover:bg-[#262E37] hover:text-white"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
          </svg>
        </button>
      </div>
    </aside>
  );
}

function EtatStation({ etat }) {
  if (etat === "hors_ligne") {
    return (
      <span role="status" className="inline-flex h-9 items-center gap-2 rounded-full border border-pointilles px-3 text-[13px] font-semibold text-asphalte" style={{ backgroundImage: HACHURES }}>
        <span aria-hidden="true" className="box-border h-2 w-2 rounded-full border-2 border-asphalte" />
        Station hors ligne
      </span>
    );
  }
  if (etat === "connexion") {
    return (
      <span role="status" className="inline-flex h-9 items-center gap-2 rounded-full border-[1.5px] border-bleu bg-white px-3 text-[13px] font-semibold text-[#163A69]">
        <span aria-hidden="true" className="box-border h-2 w-2 rounded-full border-2 border-bleu" />
        Connexion à la station…
      </span>
    );
  }
  return (
    <span role="status" className="inline-flex h-9 items-center gap-2 rounded-full bg-[#E7EEF8] px-3 text-[13px] font-semibold text-[#163A69]">
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-bleu" />
      Station jointe
    </span>
  );
}

function dateCourte(date) {
  const jour = date.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
  const heure = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return jour.charAt(0).toUpperCase() + jour.slice(1) + ", " + heure;
}

export function BarreHaut({ session, etat }) {
  const maintenant = useMaintenant();
  return (
    <header className="box-border flex min-h-16 flex-wrap items-center gap-x-3.5 gap-y-2.5 rounded-2xl border border-pris bg-white py-[9px] pr-3 pl-4">
      <span className="min-w-0 flex-[1_1_220px] text-[15px] font-semibold">
        {STATIONS[session.station].nom}
        <span className="font-normal text-texte-doux">, guichet {session.guichet}</span>
      </span>
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <EtatStation etat={etat} />
        {session.fondCaisse ? (
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-pris px-3 text-[13px] font-bold tabular-nums">
            <span className="font-medium text-texte-doux">Fond de caisse</span>
            {session.fondCaisse} DT
          </span>
        ) : null}
        <time dateTime={maintenant.toISOString()} className="px-1 text-[13px] text-texte-doux tabular-nums">
          {dateCourte(maintenant)}
        </time>
      </div>
    </header>
  );
}

function CarteLouage({ louage, actif, onChoisir }) {
  const { vendues, enPaiement } = compter(louage.places);
  const complet = vendues === NB_PLACES;
  const restantes = NB_PLACES - vendues;
  let note = "Quai " + louage.quai;
  if (complet) note = "Complet, quai " + louage.quai;
  else if (restantes === 1) note += ", dernière place";
  else if (restantes === 2) note += ", plus que 2";
  return (
    <button
      type="button"
      aria-current={actif ? "true" : undefined}
      onClick={() => onChoisir(louage.numero)}
      className={
        "box-border flex min-h-[104px] w-full cursor-pointer flex-col gap-2 rounded-xl bg-white text-left font-sans text-asphalte " +
        (actif ? "border-2 border-asphalte px-[15px] py-[13px]" : "border border-pris px-4 py-3.5 hover:border-pointilles")
      }
    >
      <span className="flex w-full items-baseline justify-between gap-2">
        <span className="text-lg font-bold">{STATIONS[louage.destination].nomCourt}</span>
        <span className={"text-[15px] font-bold tabular-nums " + (vendues >= 6 && !complet ? "text-direct-texte" : "text-asphalte")}>
          {vendues}/{NB_PLACES}
          <span className="sr-only"> places vendues</span>
        </span>
      </span>
      <BarreRemplissage places={louage.places} hauteur="h-1.5" />
      <span className="flex flex-col text-[13px] text-texte-doux">
        <span>{note}</span>
        <span>Louage {louage.numero}{enPaiement > 0 ? ", " + enPaiement + " en paiement" : ""}</span>
      </span>
    </button>
  );
}

export function ListeLouages({ louages, actif, onChoisir, lieu }) {
  return (
    <nav aria-label={"Louages en chargement à " + lieu}>
      {louages.length === 0 ? (
        <p className="m-0 rounded-xl border border-pris bg-white px-4 py-3.5 text-[15px] text-texte-doux">Aucun louage en chargement.</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(176px,1fr))] gap-3 p-0">
          {louages.map((l) => (
            <li key={l.numero} className="flex">
              <CarteLouage louage={l} actif={l.numero === actif} onChoisir={onChoisir} />
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}

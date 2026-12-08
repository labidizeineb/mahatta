import { useId } from "react";
import { NB_PLACES, STATIONS, compter, formaterPrix, tarif } from "../../donnees.js";
import BarreRemplissage from "../../composants/BarreRemplissage.jsx";
import Immatriculation from "../../composants/Immatriculation.jsx";
import HorsLigne from "../../composants/HorsLigne.jsx";

export default function RechercheLouages({ depart, onDepart, destination, onDestination, louages, horsLigne, onChoisir, nom, onDeconnecter }) {
  const idListe = useId();
  const destinations = [];
  if (louages) {
    for (const l of louages) {
      if (!destinations.includes(l.destination)) destinations.push(l.destination);
    }
  }
  const choisie = destinations.includes(destination) ? destination : destinations[0];
  const proposes = louages ? louages.filter((l) => l.destination === choisie && l.heureDepart === null) : [];

  function inverser() {
    onDepart(choisie);
    onDestination(depart);
  }

  return (
    <div className="flex h-full flex-col bg-fond text-asphalte">
      <div aria-hidden="true" className="h-[5px] shrink-0 bg-direct" />
      <header className="flex items-center justify-between gap-3 px-5 pt-3.5">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm text-texte-doux">Bonjour {nom}</span>
          <span className="text-xl font-bold tracking-[-0.01em]">Mahatta</span>
        </div>
        <button type="button" onClick={onDeconnecter} className="-mr-3 h-11 cursor-pointer rounded-[10px] border-0 bg-transparent px-3 font-sans text-[15px] font-semibold text-bleu">
          Se déconnecter
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-[22px] overflow-y-auto px-5 pt-[22px] pb-6">
        <h1 className="m-0 text-[32px] leading-[1.1] font-bold tracking-[-0.02em]">Où allez-vous ?</h1>

        <div className="relative flex flex-col gap-3.5 rounded-2xl bg-white p-4">
          <ChampStation libelle="Départ" valeur={depart} onChange={onDepart}>
            {Object.keys(STATIONS).map((code) => (
              <option key={code} value={code}>{STATIONS[code].nom}</option>
            ))}
          </ChampStation>
          <button
            type="button"
            onClick={inverser}
            disabled={!choisie}
            aria-label="Inverser départ et arrivée"
            className="absolute top-[84px] right-[30px] flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-bord bg-white text-asphalte enabled:cursor-pointer disabled:cursor-not-allowed disabled:text-pointilles"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 4v16" />
              <path d="M3 8l4-4 4 4" />
              <path d="M17 20V4" />
              <path d="M21 16l-4 4-4-4" />
            </svg>
          </button>
          <ChampStation libelle="Arrivée" valeur={choisie || ""} onChange={onDestination} disabled={destinations.length === 0}>
            {destinations.map((code) => (
              <option key={code} value={code}>{STATIONS[code].nomCourt}</option>
            ))}
          </ChampStation>
        </div>

        <section aria-labelledby={idListe} className="flex flex-col gap-3">
          <h2 id={idListe} className="m-0 text-[17px] font-semibold">
            {choisie ? STATIONS[depart].nomCourt + " → " + STATIONS[choisie].nomCourt : "Louages au départ de " + STATIONS[depart].nomCourt}
          </h2>
          {horsLigne ? (
            <HorsLigne texte="Cette station ne répond pas" />
          ) : louages === null ? (
            <p className="m-0 text-[15px] text-texte-doux">Chargement des louages…</p>
          ) : proposes.length === 0 ? (
            <p className="m-0 text-[15px] text-texte-doux">Aucun louage au départ de {STATIONS[depart].nomCourt} pour l’instant.</p>
          ) : (
            <>
              <p className="m-0 flex items-center gap-2.5 text-sm text-[#3A424B]">
                <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-direct" />
                Mis à jour en direct. Le plus rempli part en premier.
              </p>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {proposes.map((l) => (
                  <CarteLouage key={l.numero} louage={l} onChoisir={() => onChoisir(l.numero)} />
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function ChampStation({ libelle, valeur, onChange, disabled = false, children }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-[#3A424B]">{libelle}</label>
      <select
        id={id}
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="h-[52px] rounded-[10px] border-[1.5px] border-pointilles bg-white px-3 font-sans text-[17px] font-medium text-asphalte disabled:bg-fond disabled:text-texte-doux"
      >
        {children}
      </select>
    </div>
  );
}

function CarteLouage({ louage, onChoisir }) {
  const { vendues, enPaiement } = compter(louage.places);
  const complet = vendues === NB_PLACES;
  const libres = NB_PLACES - vendues - enPaiement;
  const urgent = !complet && libres <= 2;

  let note = libres + " places libres";
  if (complet) note = "Complet";
  else if (libres === 0) note = "Plus aucune place libre";
  else if (libres === 1) note = "Plus qu’une place";
  else if (libres === 2) note = "Plus que 2 places";

  let couleurNote = "text-[#3A424B]";
  if (complet) couleurNote = "text-asphalte";
  else if (urgent) couleurNote = "text-direct-texte";

  return (
    <li
      className={
        "relative flex flex-col gap-3 rounded-[18px] border-[1.5px] bg-white p-4 shadow-[0_1px_2px_rgba(29,35,42,0.06)] transition-colors duration-300 " +
        (urgent ? "border-[#E8B4BD] " : "border-white ") +
        (complet ? "" : "hover:border-asphalte")
      }
    >
      <div className="flex items-center justify-between gap-2">
        <Immatriculation texte={louage.immatriculation} />
        <span className="truncate text-[13px] text-texte-doux">Quai {louage.quai}, {louage.chauffeur}</span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[26px] font-bold tracking-[-0.01em] tabular-nums">{vendues}/{NB_PLACES}</span>
        <span className={"text-sm font-semibold " + couleurNote}>{note}</span>
      </div>
      <BarreRemplissage places={louage.places} />
      <div className="flex items-center justify-between gap-3">
        <span className="text-base font-bold tabular-nums">{formaterPrix(tarif(louage.depart, louage.destination))}</span>
        {complet ? (
          <span className="inline-flex h-11 items-center rounded-[10px] bg-[#EEF0F2] px-3.5 text-sm font-semibold text-texte-pris">Complet, départ</span>
        ) : (
          <button
            type="button"
            onClick={onChoisir}
            aria-label={"Choisir une place dans le louage du quai " + louage.quai}
            className="inline-flex h-11 cursor-pointer items-center rounded-[10px] border-0 bg-asphalte px-[18px] font-sans text-[15px] font-semibold text-white after:absolute after:inset-0 after:rounded-[18px] after:content-['']"
          >
            Choisir une place
          </button>
        )}
      </div>
    </li>
  );
}

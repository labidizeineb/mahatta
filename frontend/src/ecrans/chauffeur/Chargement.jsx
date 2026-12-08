import { useId, useState } from "react";
import { DISPOSITIONS, NB_PLACES, STATIONS, compter, heure, nbABord } from "../../donnees.js";
import Immatriculation from "../../composants/Immatriculation.jsx";
import { messageErreur } from "../connexion/commun.jsx";

function libelleSource(billet) {
  if (billet.source === "en ligne") return "Réservé en ligne, " + billet.code;
  return billet.source.charAt(0).toUpperCase() + billet.source.slice(1) + ", " + billet.code;
}

export default function Chargement({ louage, envoyer, onDepart }) {
  const [resultat, setResultat] = useState(null);
  const [scanOuvert, setScanOuvert] = useState(false);
  const [code, setCode] = useState("");
  const [enCours, setEnCours] = useState(false);
  const idCode = useId();

  const { vendues, enPaiement } = compter(louage.places);
  const aBord = nbABord(louage);
  const depart = STATIONS[louage.depart];
  const destination = STATIONS[louage.destination];
  const source = "chauffeur " + louage.chauffeur;
  const refusSaisie = resultat !== null && resultat.type === "refus";

  const billetsParPlace = {};
  for (const c in louage.billets) {
    billetsParPlace[louage.billets[c].place] = louage.billets[c];
  }

  // un seul envoi à la fois : un double appui ne valide pas deux fois le même billet
  async function valider(codeBillet) {
    if (enCours) return null;
    setEnCours(true);
    const reponse = await envoyer({ type: "valider", louage: louage.numero, billet: codeBillet, source });
    setEnCours(false);
    setResultat(reponse);
    return reponse;
  }

  async function validerScan() {
    const reponse = await valider(code.trim().toUpperCase());
    if (reponse && reponse.type === "billet_valide") {
      setCode("");
      setScanOuvert(false);
    }
  }

  const mini = [];
  DISPOSITIONS[louage.disposition].forEach((rang) => rang.forEach((c) => mini.push(c)));

  return (
    <div className="relative flex h-full flex-col bg-fond text-asphalte">
      <div className="flex flex-col gap-3 bg-asphalte px-5 pb-[18px] text-white">
        <div aria-hidden="true" className="-mx-5 h-[5px] bg-direct" />
        <div className="flex items-center justify-between pt-1.5">
          <span className="text-sm text-[#C9CED4]">Quai {louage.quai}, {depart.lieu}</span>
          <Immatriculation texte={louage.immatriculation} contour />
        </div>
        <h1 className="m-0 text-[30px] font-bold tracking-[-0.02em]">{depart.nomCourt} → {destination.nomCourt}</h1>
        <div className="flex items-stretch gap-3">
          <div
            role="img"
            aria-label={aBord + " voyageurs à bord sur " + vendues + " places vendues" + (enPaiement > 0 ? ", " + enPaiement + " en cours de paiement" : "")}
            className="grid w-24 shrink-0 grid-cols-3 content-start gap-1 rounded-t-[28px] rounded-b-[10px] border-2 border-texte-doux px-2 pt-4 pb-2"
          >
            {mini.map((c, i) => {
              let style = "border-[1.5px] border-[#3A424B]";
              if (c === "C") style = "bg-texte-doux";
              else if (c === null) style = "";
              else if (louage.places[c] === "en_paiement") style = "border-[1.5px] border-dashed border-pointilles";
              else if (billetsParPlace[c] && billetsParPlace[c].valide) style = "bg-white";
              else if (louage.places[c] === "vendue") style = "border-[1.5px] border-white";
              return <span key={i} className={"siege h-5 rounded-t-md rounded-b-[3px] " + style} />;
            })}
          </div>
          <div className="grid flex-1 grid-cols-3 gap-2">
            <Tuile valeur={vendues + "/" + NB_PLACES} nom="vendues" />
            <Tuile valeur={String(aBord)} nom="à bord" />
            <Tuile valeur={String(enPaiement)} nom="en paiement" />
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 px-5 pt-4">
        {resultat && <Resultat resultat={resultat} />}
        <h2 className="m-0 mb-0.5 text-[17px] font-semibold">Passagers</h2>
        <ul className="m-0 min-h-0 list-none overflow-auto rounded-[14px] bg-white p-0">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
            <Passager
              key={num}
              num={num}
              etat={louage.places[num]}
              billet={billetsParPlace[num]}
              enCours={enCours}
              onValider={(c) => valider(c)}
            />
          ))}
        </ul>
      </div>

      <div className="flex gap-2.5 bg-fond px-5 pt-3.5 pb-[26px]">
        <button type="button" onClick={() => setScanOuvert(true)} className="flex h-14 flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl border-0 bg-asphalte font-sans text-base font-semibold text-white">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4z" /><path d="M9 6v12" strokeDasharray="2 2.5" />
          </svg>
          Saisir un billet
        </button>
        <button type="button" onClick={onDepart} aria-label="Préparer le départ" className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-xl border-[1.5px] border-asphalte bg-white text-asphalte">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" /><path d="M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      {scanOuvert && (
        <div className="voile absolute inset-0 flex flex-col justify-end bg-[rgba(29,35,42,0.55)]">
          <div role="dialog" aria-modal="true" aria-labelledby="scan-titre" className="feuille flex flex-col gap-3.5 rounded-t-[28px] bg-white px-[22px] pt-3 pb-[30px]">
            <div aria-hidden="true" className="h-1 w-10 self-center rounded-sm bg-[#C9CED4]" />
            <h2 id="scan-titre" className="m-0 text-[22px] font-bold">Saisir un billet</h2>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={idCode} className="text-sm font-semibold text-asphalte">Code du billet</label>
              <input
                id={idCode}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && code.trim() !== "" && !enCours) validerScan(); }}
                placeholder={"MH-" + louage.numero + "-1"}
                autoFocus
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={refusSaisie ? "true" : undefined}
                aria-describedby={idCode + "-aide" + (refusSaisie ? " " + idCode + "-refus" : "")}
                className={"box-border h-14 w-full rounded-[10px] bg-white px-3.5 font-sans text-[22px] font-bold text-asphalte uppercase tabular-nums placeholder:font-medium placeholder:text-texte-doux " + (refusSaisie ? "border-2 border-direct-texte" : "border-[1.5px] border-pointilles")}
              />
              <span id={idCode + "-aide"} className="text-[13px] text-texte-doux">Imprimé sous le QR code du billet.</span>
            </div>
            {refusSaisie && <Resultat id={idCode + "-refus"} resultat={resultat} />}
            <button type="button" disabled={code.trim() === "" || enCours} onClick={validerScan} className={"h-[60px] rounded-[14px] border-0 font-sans text-lg font-bold " + (code.trim() === "" || enCours ? "cursor-not-allowed bg-pris text-texte-pris" : "cursor-pointer bg-asphalte text-white")}>
              Valider l’embarquement
            </button>
            <button type="button" onClick={() => setScanOuvert(false)} className="h-14 cursor-pointer rounded-[14px] border-[1.5px] border-asphalte bg-white font-sans text-base font-semibold text-asphalte">
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Tuile({ valeur, nom }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-[10px] bg-[#2A323B] px-3 py-2.5">
      <span className="text-[22px] font-bold tabular-nums">{valeur}</span>
      <span className="text-xs text-[#C9CED4]">{nom}</span>
    </div>
  );
}

function Passager({ num, etat, billet, enCours, onValider }) {
  if (etat === "en_paiement") {
    return (
      <li className="flex min-h-[54px] items-center gap-3 border-b border-[#EEF0F2] last:border-b-0 bg-fond px-3.5 py-1.5">
        <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-pointilles text-sm font-bold">{num}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-px">
          <span className="text-[15px] font-semibold">Place en paiement</span>
          <span className="text-xs text-texte-doux">Réservation en ligne en cours</span>
        </span>
      </li>
    );
  }
  if (!billet) {
    return (
      <li className="flex min-h-[54px] items-center gap-3 border-b border-[#EEF0F2] last:border-b-0 px-3.5 py-1.5 text-texte-doux">
        <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border-2 border-pris text-sm font-bold">{num}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-px">
          <span className="text-[15px] font-semibold">Place libre</span>
          <span className="text-xs">Pas encore vendue</span>
        </span>
      </li>
    );
  }
  return (
    <li className="flex min-h-[54px] items-center gap-3 border-b border-[#EEF0F2] last:border-b-0 px-3.5 py-1.5">
      <span className={"flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg text-sm font-bold " + (billet.valide ? "bg-asphalte text-white" : "border-2 border-asphalte")}>{num}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="text-[15px] font-semibold">{billet.voyageur}</span>
        <span className="truncate text-xs text-texte-doux">{libelleSource(billet)}</span>
      </span>
      {billet.valide ? (
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#163A69]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 6L9 17l-5-5" />
          </svg>
          À bord
        </span>
      ) : (
        <button type="button" disabled={enCours} onClick={() => onValider(billet.code)} aria-label={"Valider l’embarquement de " + billet.voyageur + ", place " + num} className="h-11 min-w-11 shrink-0 cursor-pointer rounded-[10px] border-[1.5px] border-asphalte bg-white px-3.5 font-sans text-sm font-semibold text-asphalte">
          Valider
        </button>
      )}
    </li>
  );
}

function Resultat({ resultat, id }) {
  if (resultat.type === "billet_valide") {
    return (
      <div id={id} role="status" className="rounded-xl bg-[#E7EEF8] px-3.5 py-2.5 text-sm text-[#163A69]">
        <strong>{resultat.billet}</strong> validé : {resultat.voyageur}, place {resultat.place}, à bord.
      </div>
    );
  }
  let texte = messageErreur(resultat.raison);
  if (resultat.raison === "inconnu") {
    texte = "Aucun billet ne porte le code " + resultat.billet + ". Vérifiez les caractères.";
  } else if (resultat.raison === "deja_valide") {
    texte = "Billet " + resultat.billet + " déjà validé par " + resultat.validePar + " à " + heure(resultat.heureValidation) + ". Ne pas valider une seconde fois.";
  } else if (resultat.raison === "station_hors_ligne") {
    texte = "La station ne répond pas. Réessayez dans un instant.";
  }
  return (
    <div id={id} role="alert" className="rounded-xl bg-direct-fond px-3.5 py-2.5 text-sm text-[#8E0B21]">
      {texte}
    </div>
  );
}

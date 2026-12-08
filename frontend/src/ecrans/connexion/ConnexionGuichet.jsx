import { useEffect, useId, useState } from "react";
import { STATIONS } from "../../donnees.js";
import { demander } from "../../station/stationReelle.js";
import { Alerte, BoutonPrincipal, Champ, ChampMotDePasse, Logo, seConnecter, seDeconnecter } from "./commun.jsx";

const GUICHETS = ["1", "2", "3"];

function Liste({ libelle, valeur, onChange, options }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{libelle}</label>
      <select id={id} value={valeur} onChange={(e) => onChange(e.target.value)} className="h-12 min-w-0 rounded-[10px] border-[1.5px] border-pointilles bg-white px-2.5 font-sans text-base text-asphalte">
        {options.map(([v, texte]) => (
          <option key={v} value={v}>{texte}</option>
        ))}
      </select>
    </div>
  );
}

function useEtatStations() {
  const [etats, setEtats] = useState({});
  useEffect(() => {
    let actif = true;
    async function verifier() {
      const resultats = await Promise.all(
        Object.keys(STATIONS).map(async (code) => {
          const reponse = await demander(code, { type: "liste_louages", source: "écran" });
          return [code, reponse.type === "louages"];
        })
      );
      if (actif) setEtats(Object.fromEntries(resultats));
    }
    verifier();
    const minuteur = setInterval(verifier, 5000);
    return () => {
      actif = false;
      clearInterval(minuteur);
    };
  }, []);
  return etats;
}

function heureOuverture() {
  const texte = new Date().toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return texte.charAt(0).toUpperCase() + texte.slice(1).replace(" à ", ", ");
}

function Carte({ onConnecte, message }) {
  const [etape, setEtape] = useState(1);
  const [station, setStation] = useState("tunis");
  const [guichet, setGuichet] = useState("1");
  const [matricule, setMatricule] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [fond, setFond] = useState("");
  const [session, setSession] = useState(null);
  const [erreur, setErreur] = useState(message);
  const [enCours, setEnCours] = useState(false);
  const pret = matricule.trim() !== "" && motDePasse !== "";
  const deux = etape === 2;

  async function connecter() {
    setEnCours(true);
    setErreur(null);
    // les matricules s'écrivent en majuscules : « a101 » est accepté comme « A101 »
    const resultat = await seConnecter("agent", matricule.trim().toUpperCase(), motDePasse, { guichet: Number(guichet) });
    setEnCours(false);
    if (resultat.erreur) {
      setErreur(resultat.erreur);
    } else if (resultat.session.station !== station) {
      seDeconnecter(resultat.session.jeton);
      setErreur("Ce compte est rattaché à la station " + STATIONS[resultat.session.station].nom + ", pas à celle-ci.");
    } else {
      setSession({ ...resultat.session, ouverture: heureOuverture() });
      setEtape(2);
    }
  }

  function changer() {
    if (session) seDeconnecter(session.jeton);
    setSession(null);
    setMotDePasse("");
    setEtape(1);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (deux) onConnecte({ ...session, fondCaisse: fond.trim() });
        else if (pret) connecter();
      }}
      className="box-border flex w-full max-w-[440px] flex-col gap-5 rounded-2xl border border-pris bg-white p-8 text-asphalte"
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-texte-doux">Étape {etape} sur 2</span>
        <h2 className="m-0 text-[28px] font-bold tracking-[-0.01em]">{deux ? "Ouvrir la caisse" : "Connexion"}</h2>
      </div>
      <div aria-hidden="true" className="grid grid-cols-2 gap-1.5">
        <span className="h-1 rounded-sm bg-asphalte" />
        <span className={"h-1 rounded-sm " + (deux ? "bg-asphalte" : "bg-pris")} />
      </div>

      {deux ? (
        <>
          <div role="status" className="flex items-center gap-2.5 rounded-xl bg-[#E7EEF8] px-3.5 py-3">
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-bleu" />
            <span className="text-sm font-semibold text-[#163A69]">Connecté à la station {STATIONS[session.station].nom}, guichet {session.guichet}</span>
          </div>
          <Champ
            libelle="Fond de caisse compté"
            value={fond}
            onChange={(e) => setFond(e.target.value)}
            inputMode="decimal"
            placeholder="0,000"
            aide="Montant remis en début de service. Noté sur ce poste uniquement."
            grand
            droite={<span className="absolute top-3.5 right-4 text-lg font-semibold text-texte-doux">DT</span>}
            className="tabular-nums"
          />
          <dl className="m-0 flex flex-col gap-2 text-[15px]">
            <div className="flex justify-between gap-4">
              <dt className="text-texte-doux">Agent</dt>
              <dd className="m-0 font-semibold">{session.nom}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-texte-doux">Ouverture</dt>
              <dd className="m-0 text-right font-semibold tabular-nums">{session.ouverture}</dd>
            </div>
          </dl>
          <BoutonPrincipal actif>Ouvrir la caisse</BoutonPrincipal>
          <button type="button" onClick={changer} className="h-11 cursor-pointer border-0 bg-transparent font-sans text-[15px] font-semibold text-bleu">
            Changer de guichet
          </button>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5">
            <Liste libelle="Station" valeur={station} onChange={setStation} options={Object.entries(STATIONS).map(([code, s]) => [code, s.nom])} />
            <Liste libelle="Guichet" valeur={guichet} onChange={setGuichet} options={GUICHETS.map((g) => [g, "Guichet " + g])} />
          </div>
          <Champ libelle="Matricule" value={matricule} onChange={(e) => setMatricule(e.target.value)} autoComplete="username" />
          <ChampMotDePasse libelle="Mot de passe" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} autoComplete="current-password" />
          <Alerte texte={erreur} />
          <BoutonPrincipal actif={pret} enCours={enCours}>Se connecter</BoutonPrincipal>
        </>
      )}
    </form>
  );
}

export default function ConnexionGuichet({ onConnecte, compact = false, message = null }) {
  if (compact) return <Carte onConnecte={onConnecte} message={message} />;
  return (
    <div className="flex min-h-screen flex-wrap bg-fond font-sans text-asphalte">
      <Panneau />
      <main className="box-border flex flex-[1_1_480px] items-center justify-center px-8 py-12">
        <Carte onConnecte={onConnecte} message={message} />
      </main>
    </div>
  );
}

function Panneau() {
  const etats = useEtatStations();
  return (
    <section aria-label="Mahatta, espace professionnel" className="box-border flex flex-[1_1_420px] flex-col bg-asphalte px-14 pb-12 text-white">
      <div aria-hidden="true" className="-mx-14 h-2 bg-direct" />
      <div className="pt-12">
        <Logo taille="grande" />
      </div>
      <div className="mt-auto flex flex-col gap-5 pt-16">
        <h1 className="m-0 max-w-[14ch] text-[44px] leading-[1.08] font-bold tracking-[-0.02em]">Espace guichet</h1>
        <p className="m-0 max-w-[38ch] text-[17px] leading-[1.55] text-[#C9CED4]">Votre poste se connecte au serveur de votre station. Les ventes des autres guichets et des voyageurs en ligne y arrivent en direct.</p>
        <ul aria-label="État des stations" className="m-0 mt-2 flex list-none flex-col gap-2.5 p-0">
          {Object.entries(STATIONS).map(([code, s]) => {
            const connu = code in etats;
            const enLigne = etats[code];
            return (
              <li key={code} className="flex items-center gap-3 text-[15px]">
                <span aria-hidden="true" className={"box-border h-2.5 w-2.5 rounded-full " + (enLigne ? "bg-[#6FA3E8]" : "border-2 border-[#C9CED4]")} />
                <span className="flex-1">{s.nom}</span>
                <span className="text-[#C9CED4]">{!connu ? "…" : enLigne ? "en ligne" : "hors ligne"}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

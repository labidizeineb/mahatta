import { useId, useState } from "react";
import { STATIONS, destinationsPossibles } from "../../donnees.js";
import { Alerte, BoutonPrincipal, BoutonRetour, Champ, ChampMotDePasse, Logo, Prefixe, ReglesMotDePasse, chiffresTelephone, demanderCompte, messageErreur, motDePasseSolide, seConnecter } from "./commun.jsx";
import { ChampsLouage, LIBELLES_DISPOSITION, PlanMini } from "./ChampsLouage.jsx";
import Immatriculation from "../../composants/Immatriculation.jsx";

function Choix({ libelle, valeur, onChange, codes }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{libelle}</label>
      <select id={id} value={valeur} onChange={(e) => onChange(e.target.value)} className="h-[50px] rounded-[10px] border-[1.5px] border-pointilles bg-white px-2.5 font-sans text-base text-asphalte">
        {codes.map((code) => (
          <option key={code} value={code}>{STATIONS[code].nom}</option>
        ))}
      </select>
    </div>
  );
}

function LouageInscrit({ inscrit, onContinuer }) {
  return (
    <div className="flex h-full flex-col bg-fond text-asphalte">
      <div aria-hidden="true" className="h-[5px] shrink-0 bg-direct" />
      <div className="flex flex-1 flex-col gap-[18px] px-5 pt-14">
        <span className="inline-flex h-[30px] items-center gap-2 self-start rounded-full bg-[#E7EEF8] px-3 text-[13px] font-semibold text-[#163A69]">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-bleu" />
          Louage inscrit
        </span>
        <h1 className="m-0 text-[34px] leading-[1.08] font-bold tracking-[-0.025em]">Louage {inscrit.louage} au quai {inscrit.quai}</h1>
        <p className="m-0 text-base leading-[1.55] text-[#3A424B]">
          Votre louage a rejoint la flotte de {STATIONS[inscrit.station].nom}, sur la ligne vers {STATIONS[inscrit.destination].nom}. Les voyageurs et les guichets le voient déjà.
        </p>
        <div className="flex items-center gap-4 rounded-2xl bg-white p-4">
          <PlanMini disposition={inscrit.disposition} />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="flex self-start">
              <Immatriculation texte={inscrit.plaque} />
            </span>
            <span className="text-[15px] font-semibold">{LIBELLES_DISPOSITION[inscrit.disposition].titre}</span>
          </div>
        </div>
      </div>
      <div className="flex flex-col px-5 pt-3.5 pb-[26px]">
        <button type="button" onClick={onContinuer} className="flex h-[54px] cursor-pointer items-center justify-center rounded-xl border-0 bg-asphalte font-sans text-[17px] font-semibold text-white">
          Gérer mon louage
        </button>
      </div>
    </div>
  );
}

function InscriptionLouage({ onRetour, onConnecte }) {
  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [station, setStation] = useState("tunis");
  const [destination, setDestination] = useState("sousse");
  const [serie, setSerie] = useState("");
  const [numeroPlaque, setNumeroPlaque] = useState("");
  const [disposition, setDisposition] = useState("2_devant");
  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false);
  const [inscrit, setInscrit] = useState(null);
  const numero = chiffresTelephone(telephone);
  const codes = Object.keys(STATIONS);
  // seulement les lignes qui ont un tarif : le voyageur voit toujours le prix de son billet
  const lignes = destinationsPossibles(station);
  const plaque = serie + " تونس " + numeroPlaque;
  const pret = nom.trim() !== "" && numero.length === 8 && motDePasseSolide(motDePasse) && serie !== "" && numeroPlaque !== "" && lignes.includes(destination);

  function changerStation(code) {
    setStation(code);
    const possibles = destinationsPossibles(code);
    if (!possibles.includes(destination)) setDestination(possibles[0]);
  }

  async function envoyer() {
    setEnCours(true);
    setErreur(null);
    const reponse = await demanderCompte({ type: "inscription_chauffeur", telephone: numero, nom: nom.trim(), motDePasse, station, destination, serie, numeroPlaque, disposition });
    if (reponse.type !== "louage_inscrit") {
      setEnCours(false);
      setErreur(messageErreur(reponse.raison));
      return;
    }
    const resultat = await seConnecter("chauffeur", numero, motDePasse);
    setEnCours(false);
    if (resultat.erreur) setErreur(resultat.erreur);
    else setInscrit({ ...reponse, session: resultat.session, station, destination, disposition, plaque });
  }

  if (inscrit) return <LouageInscrit inscrit={inscrit} onContinuer={() => onConnecte(inscrit.session)} />;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (pret) envoyer();
      }}
      className="flex h-full flex-col bg-fond text-asphalte"
    >
      <div aria-hidden="true" className="h-[5px] shrink-0 bg-direct" />
      <header className="flex items-center gap-1 pt-2 pr-4 pl-2">
        <BoutonRetour onClick={onRetour} libelle="Retour à la connexion" />
        <div className="flex flex-1 flex-col">
          <h1 className="m-0 text-xl font-bold tracking-[-0.01em]">Inscrire mon louage</h1>
          <span className="text-[13px] text-texte-doux">Nouveau chauffeur</span>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto px-5 pt-3.5 pb-2">
        <Champ libelle="Nom complet" value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" maxLength={40} />
        <Champ libelle="Téléphone" gauche={<Prefixe surFond />} value={telephone} onChange={(e) => setTelephone(e.target.value)} type="tel" inputMode="numeric" autoComplete="tel-national" className="tabular-nums" aide="Il servira d’identifiant pour vous connecter." />
        <div className="flex flex-col gap-2">
          <ChampMotDePasse libelle="Mot de passe" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} autoComplete="new-password" />
          <ReglesMotDePasse motDePasse={motDePasse} />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Choix libelle="Station de départ" valeur={station} onChange={changerStation} codes={codes} />
          <Choix libelle="Ligne vers" valeur={destination} onChange={setDestination} codes={lignes} />
        </div>
        <ChampsLouage serie={serie} setSerie={setSerie} numero={numeroPlaque} setNumero={setNumeroPlaque} disposition={disposition} setDisposition={setDisposition} />
        <Alerte texte={erreur} />
      </div>
      <div className="flex flex-col px-5 pt-3.5 pb-[26px]">
        <BoutonPrincipal actif={pret} enCours={enCours}>Inscrire mon louage</BoutonPrincipal>
      </div>
    </form>
  );
}

export default function ConnexionChauffeur({ onConnecte, message = null }) {
  const [inscription, setInscription] = useState(false);
  const [telephone, setTelephone] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState(message);
  const [enCours, setEnCours] = useState(false);
  const numero = chiffresTelephone(telephone);
  const pret = numero.length > 0 && motDePasse !== "";

  if (inscription) return <InscriptionLouage onRetour={() => setInscription(false)} onConnecte={onConnecte} />;

  async function connecter() {
    setEnCours(true);
    setErreur(null);
    const resultat = await seConnecter("chauffeur", numero, motDePasse);
    setEnCours(false);
    if (resultat.erreur) setErreur(resultat.erreur);
    else onConnecte(resultat.session);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (pret) connecter();
      }}
      className="flex h-full flex-col bg-asphalte text-white"
    >
      <div aria-hidden="true" className="h-[5px] shrink-0 bg-direct" />
      <div className="flex flex-col gap-2.5 px-6 pt-14">
        <Logo />
        <h1 className="mt-6 mb-0 text-[34px] leading-[1.1] font-bold tracking-[-0.02em]">Espace chauffeur</h1>
        <p className="m-0 text-[15px] leading-normal text-[#C9CED4]">Votre louage, son chargement et son départ, dans votre main.</p>
      </div>
      <div className="flex flex-1 flex-col gap-[18px] px-6 pt-7">
        <Champ sombre libelle="Numéro de téléphone" value={telephone} onChange={(e) => setTelephone(e.target.value)} type="tel" inputMode="numeric" autoComplete="username" className="tabular-nums" />
        <ChampMotDePasse sombre libelle="Mot de passe" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} autoComplete="current-password" />
        <Alerte sombre texte={erreur} />
      </div>
      <div className="flex flex-col gap-2 px-6 pt-3.5 pb-[30px]">
        <BoutonPrincipal clair actif={pret} enCours={enCours}>Se connecter</BoutonPrincipal>
        <button type="button" onClick={() => setInscription(true)} className="mt-2 flex min-h-11 cursor-pointer items-center justify-center border-0 bg-transparent font-sans text-[15px] font-semibold text-[#E9EDF1] underline">
          Nouveau chauffeur ? Inscrire mon louage
        </button>
      </div>
    </form>
  );
}

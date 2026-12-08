import { useId, useState } from "react";
import { demander } from "../../station/stationReelle.js";

const MESSAGES = {
  mauvais_identifiants: "Identifiant ou mot de passe incorrect.",
  compte_bloque: "Trop d’essais : ce compte est bloqué pendant 5 minutes.",
  compte_existe: "Un compte existe déjà avec ce numéro.",
  email_existe: "Un compte existe déjà avec cet e-mail.",
  email_invalide: "Cet e-mail n’est pas valide.",
  mot_de_passe_faible: "Le mot de passe doit faire 8 caractères et contenir un chiffre.",
  champs_invalides: "Vérifiez les champs : le téléphone compte 8 chiffres et le nom 40 caractères au plus.",
  code_faux: "Ce code n’est pas le bon.",
  code_expire: "Ce code a expiré ou a déjà servi. Demandez-en un nouveau.",
  plaque_invalide: "La série doit être un nombre de 1 à 999 et le numéro compter 1 à 4 chiffres.",
  disposition_invalide: "Choisissez la disposition des places.",
  destination_inconnue: "La ligne doit aller vers une autre station que la vôtre.",
  louage_existe: "Un louage porte déjà ce numéro (la série de la plaque) dans cette station.",
  louage_inconnu: "Ce louage n’est pas inscrit à cette station.",
  place_inconnue: "Cette place n’existe pas dans le louage.",
  arrivee_inconnue: "La station d’arrivée n’a pas reçu l’annonce de ce départ.",
  message_invalide: "La demande était mal formée. Rechargez la page.",
  interdit: "Ce compte n’a pas le droit de faire cette action.",
  session_expiree: "Votre session a expiré. Reconnectez-vous.",
  station_hors_ligne: "Le service ne répond pas. Réessayez dans un instant.",
};

const TITRES = {
  voyageur: "voyageur",
  agent: "agent de guichet",
  chauffeur: "chauffeur",
};

export function demanderCompte(msg) {
  return demander("tunis", msg);
}

// un téléphone tapé avec l'indicatif (+216 20 111 222) garde ses 8 chiffres
export function chiffresTelephone(texte) {
  const n = chiffres(texte);
  return n.length === 11 && n.startsWith("216") ? n.slice(3) : n;
}

export function identifiantSaisi(texte) {
  return texte.includes("@") ? texte.trim().toLowerCase() : chiffresTelephone(texte);
}

export function motDePasseSolide(motDePasse) {
  return motDePasse.length >= 8 && /[0-9]/.test(motDePasse);
}

function Regle({ ok, texte, sombre }) {
  return (
    <li className={"inline-flex items-center gap-1.5 text-[13px] font-medium " + (ok ? (sombre ? "text-white" : "text-[#163A69]") : sombre ? "text-[#C9CED4]" : "text-texte-doux")}>
      <span aria-hidden="true" className={"box-border flex h-4 w-4 items-center justify-center rounded-full " + (ok ? "bg-bleu" : "border-2 border-pointilles " + (sombre ? "bg-transparent" : "bg-white"))}>
        {ok && (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5 9-10" />
          </svg>
        )}
      </span>
      {texte}
      <span className="sr-only">{ok ? " : respecté" : " : pas encore"}</span>
    </li>
  );
}

export function ReglesMotDePasse({ motDePasse, sombre = false }) {
  return (
    <ul aria-label="Règles du mot de passe" className="m-0 flex list-none gap-4 p-0">
      <Regle sombre={sombre} ok={motDePasse.length >= 8} texte="8 caractères minimum" />
      <Regle sombre={sombre} ok={/[0-9]/.test(motDePasse)} texte="Un chiffre" />
    </ul>
  );
}

export function Prefixe({ surFond = false }) {
  return <span className={"box-border flex h-[50px] items-center rounded-[10px] px-3 text-base font-semibold text-asphalte " + (surFond ? "bg-white" : "bg-fond")}>+216</span>;
}

export function Info({ children }) {
  return (
    <div role="status" className="flex items-center gap-2.5 rounded-xl bg-[#E7EEF8] px-3.5 py-3">
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-bleu" />
      <span className="text-sm font-semibold text-[#163A69]">{children}</span>
    </div>
  );
}

export function messageErreur(raison) {
  return MESSAGES[raison] || "Une erreur est survenue (" + raison + ").";
}

export function chiffres(texte) {
  return texte.replace(/\D/g, "");
}

export async function seConnecter(role, identifiant, motDePasse, autres = {}) {
  const reponse = await demander("tunis", { type: "connexion", identifiant, motDePasse, ...autres });
  if (reponse.type !== "connecte") return { erreur: messageErreur(reponse.raison) };
  if (reponse.role !== role) {
    demander("tunis", { type: "deconnexion", jeton: reponse.jeton });
    return { erreur: "Ce compte n’est pas un compte " + TITRES[role] + "." };
  }
  return { session: reponse };
}

export function seDeconnecter(jeton) {
  demander("tunis", { type: "deconnexion", jeton });
}

export function Logo({ taille = "normale" }) {
  const grand = taille === "grande";
  return (
    <span className="flex items-baseline gap-2.5">
      <span className={(grand ? "text-[30px]" : "text-[26px]") + " font-bold tracking-[-0.02em]"}>Mahatta</span>
      <span lang="ar" dir="rtl" className={(grand ? "text-2xl" : "text-[21px]") + " font-arabe font-bold"}>محطة</span>
    </span>
  );
}

export function Champ({ libelle, aide, sombre = false, grand = false, droite = null, gauche = null, className = "", ...props }) {
  const id = useId();
  const idAide = aide ? id + "-aide" : undefined;
  const couleurs = sombre ? "border-[#5A636D] bg-[#2A323B] text-white" : "border-pointilles bg-white text-asphalte";
  const taille = grand ? "h-14 text-[22px] font-bold" : sombre ? "h-[54px] text-lg font-medium" : "h-[50px] text-base";
  const bordure = couleurs + " " + taille;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{libelle}</label>
      <div className="flex gap-2">
        {gauche}
        <div className="relative min-w-0 flex-1">
          <input id={id} aria-describedby={idAide} className={"box-border w-full rounded-[10px] border-[1.5px] px-3.5 font-sans " + bordure + " " + (droite ? "pr-14 " : "") + className} {...props} />
          {droite}
        </div>
      </div>
      {aide && <span id={idAide} className={"text-[13px] " + (sombre ? "text-[#C9CED4]" : "text-texte-doux")}>{aide}</span>}
    </div>
  );
}

export function ChampMotDePasse({ sombre = false, ...props }) {
  const [visible, setVisible] = useState(false);
  const bouton = (
    <button
      type="button"
      onClick={() => setVisible(!visible)}
      aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
      aria-pressed={visible}
      className={"absolute top-[3px] right-[3px] flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent " + (sombre ? "text-[#C9CED4]" : "text-[#3A424B]")}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
        <circle cx="12" cy="12" r="3" />
        {visible && <path d="M3 3l18 18" />}
      </svg>
    </button>
  );
  return <Champ sombre={sombre} type={visible ? "text" : "password"} droite={bouton} {...props} />;
}

export function Alerte({ texte, sombre = false }) {
  if (!texte) return null;
  return (
    <div role="alert" className={"rounded-xl px-3.5 py-2.5 text-sm font-medium " + (sombre ? "bg-[#4A1B24] text-[#FFD4DA]" : "bg-direct-fond text-[#8E0B21]")}>
      {texte}
    </div>
  );
}

export function BoutonPrincipal({ actif, enCours, children, clair = false }) {
  const couleurs = clair ? "bg-white text-asphalte" : "bg-asphalte text-white";
  const inactif = clair ? "bg-[#2A323B] text-[#A9B1BA]" : "bg-pris text-texte-pris";
  return (
    <button
      type="submit"
      disabled={!actif || enCours}
      className={"flex items-center justify-center border-0 font-sans font-semibold " + (clair ? "h-[58px] rounded-[14px] text-lg " : "h-[54px] rounded-xl text-[17px] ") + (actif && !enCours ? "cursor-pointer " + couleurs : "cursor-not-allowed " + inactif)}
    >
      {enCours ? "Un instant…" : children}
    </button>
  );
}

export function BoutonRetour({ onClick, libelle }) {
  return (
    <button type="button" onClick={onClick} aria-label={libelle} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-asphalte">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </button>
  );
}

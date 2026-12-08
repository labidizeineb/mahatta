import { useState } from "react";
import { Alerte, BoutonPrincipal, BoutonRetour, Champ, ChampMotDePasse, Info, Logo, Prefixe, ReglesMotDePasse, chiffres, chiffresTelephone, demanderCompte, identifiantSaisi, messageErreur, motDePasseSolide, seConnecter } from "./commun.jsx";

function Ecran({ onSubmit, retour, children, pied }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex h-full flex-col overflow-y-auto bg-white text-asphalte"
    >
      <div aria-hidden="true" className="h-[5px] shrink-0 bg-direct" />
      {retour ? (
        <div className="flex px-3 pt-2">
          <BoutonRetour onClick={retour.onClick} libelle={retour.libelle} />
        </div>
      ) : (
        <div className="px-6 pt-14">
          <Logo />
        </div>
      )}
      <div className={"flex flex-1 flex-col gap-[18px] px-6 " + (retour ? "pt-2" : "pt-10")}>{children}</div>
      {pied}
    </form>
  );
}

function Titre({ children, sous }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="m-0 text-[32px] leading-[1.1] font-bold tracking-[-0.02em]">{children}</h1>
      {sous && <p className="m-0 text-[15px] leading-normal text-[#3A424B]">{sous}</p>}
    </div>
  );
}

function Lien({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="cursor-pointer border-0 bg-transparent p-0 font-sans text-[15px] font-semibold text-bleu underline">
      {children}
    </button>
  );
}

export default function ConnexionVoyageur({ onConnecte, message = null }) {
  const [vue, setVue] = useState("connexion");
  const [identifiant, setIdentifiant] = useState("");
  const [telephone, setTelephone] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [nom, setNom] = useState("");
  const [code, setCode] = useState("");
  const [codeRecu, setCodeRecu] = useState(null);
  const [erreur, setErreur] = useState(message);
  const [info, setInfo] = useState(null);
  const [enCours, setEnCours] = useState(false);

  const numero = chiffresTelephone(telephone);

  function aller(nouvelle) {
    setVue(nouvelle);
    setErreur(null);
    setInfo(null);
    setCode("");
  }

  async function executer(action) {
    setEnCours(true);
    setErreur(null);
    await action();
    setEnCours(false);
  }

  function connecter() {
    return executer(async () => {
      const resultat = await seConnecter("voyageur", identifiantSaisi(identifiant), motDePasse);
      if (resultat.erreur) setErreur(resultat.erreur);
      else onConnecte(resultat.session);
    });
  }

  function inscrire() {
    return executer(async () => {
      const msg = { type: "inscription", telephone: numero, nom: nom.trim(), motDePasse };
      if (email.trim() !== "") msg.email = email.trim();
      const reponse = await demanderCompte(msg);
      if (reponse.type === "code_envoye") {
        setCodeRecu(reponse.code);
        setCode("");
        setVue("code");
      } else {
        setErreur(messageErreur(reponse.raison));
      }
    });
  }

  function confirmer() {
    return executer(async () => {
      const reponse = await demanderCompte({ type: "confirmer_inscription", telephone: numero, code: chiffres(code) });
      if (reponse.type !== "compte_cree") {
        setErreur(messageErreur(reponse.raison));
        return;
      }
      const resultat = await seConnecter("voyageur", numero, motDePasse);
      if (resultat.erreur) setErreur(resultat.erreur);
      else onConnecte(resultat.session);
    });
  }

  function demanderCode() {
    return executer(async () => {
      const reponse = await demanderCompte({ type: "mot_de_passe_oublie", identifiant: identifiantSaisi(identifiant) });
      if (reponse.type === "code_envoye") {
        setMotDePasse("");
        setVue("reinitialisation");
      } else {
        setErreur(messageErreur(reponse.raison));
      }
    });
  }

  function reinitialiser() {
    return executer(async () => {
      const reponse = await demanderCompte({ type: "reinitialiser_mot_de_passe", identifiant: identifiantSaisi(identifiant), code: chiffres(code), motDePasse });
      if (reponse.type === "mot_de_passe_change") {
        setMotDePasse("");
        setCode("");
        setVue("connexion");
        setInfo("Mot de passe changé. Connectez-vous avec le nouveau.");
      } else {
        setErreur(messageErreur(reponse.raison));
      }
    });
  }

  if (vue === "inscription") {
    const emailOk = email.trim() === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
    const pret = nom.trim() !== "" && numero.length === 8 && emailOk && motDePasseSolide(motDePasse);
    return (
      <Ecran
        onSubmit={() => pret && inscrire()}
        retour={{ onClick: () => aller("connexion"), libelle: "Retour à la connexion" }}
        pied={
          <div className="flex flex-col gap-3 px-6 pt-3.5 pb-7">
            <BoutonPrincipal actif={pret} enCours={enCours}>Créer mon compte</BoutonPrincipal>
            <p className="m-0 text-center text-[15px] text-[#3A424B]">
              Déjà un compte ? <Lien onClick={() => aller("connexion")}>Se connecter</Lien>
            </p>
          </div>
        }
      >
        <Titre sous="Pour réserver votre place depuis votre téléphone, sans faire la queue.">Créer un compte</Titre>
        <Champ libelle="Nom complet" value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" maxLength={40} />
        <Champ libelle="Téléphone" gauche={<Prefixe />} value={telephone} onChange={(e) => setTelephone(e.target.value)} type="tel" inputMode="numeric" autoComplete="tel-national" aide="8 chiffres. Un code de vérification y sera envoyé." className="tabular-nums" />
        <Champ libelle="E-mail (facultatif)" value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" aide={emailOk ? "Pour vous connecter avec votre e-mail et retrouver votre compte." : "Cet e-mail n’est pas valide."} />
        <div className="flex flex-col gap-2">
          <ChampMotDePasse libelle="Mot de passe" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} autoComplete="new-password" />
          <ReglesMotDePasse motDePasse={motDePasse} />
        </div>
        <Alerte texte={erreur} />
      </Ecran>
    );
  }

  if (vue === "code") {
    const pret = chiffres(code).length === 6;
    return (
      <Ecran onSubmit={() => pret && confirmer()} retour={{ onClick: () => aller("inscription"), libelle: "Revenir à l’inscription" }}>
        <Titre>Vérifier le numéro</Titre>
        <p className="m-0 text-[15px] leading-normal text-[#3A424B]">
          Saisissez le code à 6 chiffres envoyé au <span className="font-semibold tabular-nums">+216 {numero}</span>.
        </p>
        <Info>
          SMS simulé dans ce projet : votre code est <span className="tabular-nums">{codeRecu}</span>
        </Info>
        <Champ libelle="Code à 6 chiffres" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} grand className="tracking-[0.3em] tabular-nums" />
        <Alerte texte={erreur} />
        <BoutonPrincipal actif={pret} enCours={enCours}>Valider le code</BoutonPrincipal>
      </Ecran>
    );
  }

  if (vue === "oubli") {
    const pret = identifiantSaisi(identifiant) !== "";
    return (
      <Ecran onSubmit={() => pret && demanderCode()} retour={{ onClick: () => aller("connexion"), libelle: "Retour à la connexion" }}>
        <Titre sous="Indiquez votre téléphone ou votre e-mail : nous vous envoyons un code pour choisir un nouveau mot de passe.">Mot de passe oublié</Titre>
        <Champ libelle="Téléphone ou e-mail" value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} autoComplete="username" />
        <Alerte texte={erreur} />
        <BoutonPrincipal actif={pret} enCours={enCours}>Recevoir un code</BoutonPrincipal>
      </Ecran>
    );
  }

  if (vue === "reinitialisation") {
    const pret = chiffres(code).length === 6 && motDePasseSolide(motDePasse);
    return (
      <Ecran onSubmit={() => pret && reinitialiser()} retour={{ onClick: () => aller("oubli"), libelle: "Revenir" }}>
        <Titre>Nouveau mot de passe</Titre>
        <Info>Si un compte existe pour « {identifiantSaisi(identifiant)} », un code vient d’être envoyé. SMS et e-mail sont simulés : le code s’affiche dans le terminal de la passerelle.</Info>
        <Champ libelle="Code à 6 chiffres" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} grand className="tracking-[0.3em] tabular-nums" />
        <div className="flex flex-col gap-2">
          <ChampMotDePasse libelle="Nouveau mot de passe" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} autoComplete="new-password" />
          <ReglesMotDePasse motDePasse={motDePasse} />
        </div>
        <Alerte texte={erreur} />
        <BoutonPrincipal actif={pret} enCours={enCours}>Changer le mot de passe</BoutonPrincipal>
      </Ecran>
    );
  }

  const pret = identifiantSaisi(identifiant) !== "" && motDePasse !== "";
  return (
    <Ecran
      onSubmit={() => pret && connecter()}
      pied={
        <p className="m-0 px-6 pt-4 pb-[34px] text-center text-[15px] text-[#3A424B]">
          Pas encore de compte ? <Lien onClick={() => aller("inscription")}>Créer un compte</Lien>
        </p>
      }
    >
      <h1 className="m-0 text-[34px] leading-[1.1] font-bold tracking-[-0.02em]">Bon retour</h1>
      {info && <Info>{info}</Info>}
      <Champ libelle="Téléphone ou e-mail" value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} autoComplete="username" />
      <div className="flex flex-col">
        <ChampMotDePasse libelle="Mot de passe" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} autoComplete="current-password" />
        <button type="button" onClick={() => aller("oubli")} className="h-11 cursor-pointer self-start border-0 bg-transparent p-0 font-sans text-[15px] font-semibold text-bleu">
          Mot de passe oublié ?
        </button>
      </div>
      <Alerte texte={erreur} />
      <BoutonPrincipal actif={pret} enCours={enCours}>Se connecter</BoutonPrincipal>
    </Ecran>
  );
}

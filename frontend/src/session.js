import { useState } from "react";
import { demander } from "./station/stationReelle.js";

export function useSession(cle) {
  const [session, setSessionInterne] = useState(() => {
    const texte = sessionStorage.getItem(cle);
    return texte ? JSON.parse(texte) : null;
  });
  // pourquoi la session s'est fermée toute seule : l'écran de connexion l'explique
  const [message, setMessage] = useState(null);

  function setSession(nouvelle) {
    if (nouvelle) sessionStorage.setItem(cle, JSON.stringify(nouvelle));
    else sessionStorage.removeItem(cle);
    setSessionInterne(nouvelle);
    setMessage(null);
  }

  function avecJeton(envoyerStation) {
    return async (msg) => {
      const reponse = await envoyerStation({ ...msg, jeton: session.jeton });
      if (reponse.raison === "session_expiree") {
        setSession(null);
        setMessage("Votre session a expiré. Reconnectez-vous.");
      }
      return reponse;
    };
  }

  function deconnecter() {
    demander("tunis", { type: "deconnexion", jeton: session.jeton });
    setSession(null);
  }

  return { session, setSession, message, avecJeton, deconnecter };
}

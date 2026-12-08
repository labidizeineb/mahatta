import { useState } from "react";
import ChoixPlace from "./ChoixPlace.jsx";
import Paiement from "./Paiement.jsx";
import Billet from "./Billet.jsx";

// le dernier billet payé dans ce louage, gardé dans l'onglet : on le retrouve après « Retour » ou un rechargement
function billetGarde(cle, louage, client) {
  const texte = sessionStorage.getItem(cle);
  const garde = texte ? JSON.parse(texte) : null;
  const billet = garde ? louage.billets[garde.code] : undefined;
  // le code d'un billet ne dépend que du louage et de la place : après un redémarrage de la station,
  // le même code peut appartenir à un autre voyageur. La passerelle écrit « nom (client xxx) » dans chaque billet en ligne.
  if (billet && billet.voyageur.endsWith("(client " + client + ")")) return { ecran: "billet", place: garde.place, code: garde.code };
  if (garde) sessionStorage.removeItem(cle);
  return { ecran: "choix" };
}

export default function ParcoursVoyageur({ louage, envoyer, evenements, voyageur, client, onRetour = null, onLouageSuivant = null }) {
  const cle = "billet-" + client + "-" + louage.depart + "-" + louage.numero;
  const [etape, setEtape] = useState(() => billetGarde(cle, louage, client));

  function paye(code) {
    sessionStorage.setItem(cle, JSON.stringify({ place: etape.place, code }));
    setEtape({ ecran: "billet", place: etape.place, code });
  }

  if (etape.ecran === "paiement") {
    return (
      <Paiement
        louage={louage}
        place={etape.place}
        voyageur={voyageur}
        heureFin={etape.heureFin}
        duree={etape.duree}
        envoyer={envoyer}
        onPaye={paye}
        onRetour={() => setEtape({ ecran: "choix" })}
        onRechoisir={() => setEtape({ ecran: "choix" })}
      />
    );
  }

  if (etape.ecran === "billet") {
    return <Billet louage={louage} place={etape.place} code={etape.code} voyageur={voyageur} onRetour={onRetour} onAutrePlace={() => setEtape({ ecran: "choix" })} />;
  }

  return (
    <ChoixPlace
      louage={louage}
      envoyer={envoyer}
      evenements={evenements}
      voyageur={voyageur}
      onRetour={onRetour}
      onLouageSuivant={onLouageSuivant}
      onRetenue={(place, reponse) => setEtape({ ecran: "paiement", place, duree: reponse.duree, heureFin: Date.now() + reponse.duree * 1000 })}
    />
  );
}

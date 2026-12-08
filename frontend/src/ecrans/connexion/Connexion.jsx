import ConnexionVoyageur from "./ConnexionVoyageur.jsx";
import ConnexionGuichet from "./ConnexionGuichet.jsx";
import ConnexionChauffeur from "./ConnexionChauffeur.jsx";

// message : la raison d'une déconnexion imposée (session expirée), affichée sur l'écran de connexion
export default function Connexion({ role, onConnecte, compact = false, message = null }) {
  if (role === "agent") return <ConnexionGuichet onConnecte={onConnecte} compact={compact} message={message} />;
  if (role === "chauffeur") return <ConnexionChauffeur onConnecte={onConnecte} message={message} />;
  return <ConnexionVoyageur onConnecte={onConnecte} message={message} />;
}

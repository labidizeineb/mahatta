import { DISPOSITIONS } from "../donnees.js";

export default function PlanPlaces({ disposition, places, choix = null, onChoisir = null, recente = null, vue = "voyageur", nomChauffeur = "Chauffeur" }) {
  const rangs = DISPOSITIONS[disposition];
  const hauteur = rangs.length > 3 ? "h-16" : "h-[86px]";
  return (
    <div className="relative mx-auto h-[470px] w-[320px] shrink-0">
      <svg aria-hidden="true" width="320" height="470" viewBox="0 0 320 470" className="absolute inset-0">
        <rect x="14" y="100" width="18" height="28" rx="7" fill="#1D232A" />
        <rect x="288" y="100" width="18" height="28" rx="7" fill="#1D232A" />
        <path d="M30 80 C30 30 82 12 160 12 C238 12 290 30 290 80 L290 432 C290 452 276 462 256 462 L64 462 C44 462 30 452 30 432 Z" fill="#FFFFFF" stroke="#1D232A" strokeWidth="2.5" />
        <path d="M72 50 C110 38 210 38 248 50" fill="none" stroke="#D5D9DE" strokeWidth="2" strokeLinecap="round" />
        <path d="M52 94 C92 74 228 74 268 94 L258 120 C220 108 100 108 62 120 Z" fill="#DCE3EA" />
        <rect x="30" y="140" width="6" height="292" fill="#C8102E" />
        <rect x="284" y="140" width="6" height="292" fill="#C8102E" />
        <path d="M70 448 L250 448" stroke="#DCE3EA" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <div className="absolute top-[132px] right-[46px] left-[46px] flex flex-col gap-3.5">
        {rangs.map((rang, i) => (
          <div key={i} className="grid grid-cols-3 gap-2.5">
            {rang.map((valeur, j) => (
              <Case
                key={j}
                valeur={valeur}
                etat={typeof valeur === "number" ? places[valeur] : null}
                hauteur={hauteur}
                choisie={choix === valeur}
                recente={recente === valeur}
                onChoisir={onChoisir}
                vue={vue}
                nomChauffeur={nomChauffeur}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Case({ valeur, etat, hauteur, choisie, recente, onChoisir, vue, nomChauffeur }) {
  if (valeur === "C") {
    return (
      <div className={"flex flex-col items-center justify-center gap-1.5 text-texte-doux " + hauteur}>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M3.5 10.5h6M14.5 10.5h6M12 14.5v6.5" />
        </svg>
        <span className="text-xs font-medium">{nomChauffeur}</span>
      </div>
    );
  }
  if (valeur === null) {
    return <div aria-hidden="true" className={hauteur} />;
  }

  let style = "border-asphalte bg-white text-asphalte";
  let appui = "bg-bord";
  let sousTitre = "Libre";
  let description = "libre";
  if (choisie) {
    style = "border-asphalte bg-asphalte text-white";
    appui = "bg-direct";
    sousTitre = vue === "guichet" ? "À vendre" : "Votre place";
    description = "sélectionnée";
  } else if (etat === "vendue") {
    style = "border-pris bg-pris text-texte-pris";
    appui = "bg-[#C9CED4]";
    sousTitre = recente ? "À l’instant" : vue === "guichet" ? "Vendue" : "Prise";
    description = "déjà vendue";
  } else if (etat === "en_paiement") {
    style = "border-dashed border-pointilles bg-white text-texte-doux";
    sousTitre = "En paiement";
    description = "en cours de paiement par un autre voyageur";
  }

  const occupee = etat === "vendue" || etat === "en_paiement";
  const cliquable = onChoisir !== null && (etat === "libre" || (vue === "guichet" && etat === "en_paiement"));

  return (
    <button
      type="button"
      disabled={!cliquable}
      aria-pressed={choisie}
      aria-label={"Place " + valeur + ", " + description}
      onClick={() => onChoisir(valeur)}
      className={
        "siege flex w-full flex-col items-center justify-center gap-1 rounded-t-[18px] rounded-b-[10px] border-2 p-0 font-sans " +
        hauteur + " " + style + " " +
        (recente && !choisie ? "siege-recent " : "") +
        (cliquable ? "cursor-pointer" : occupee ? "cursor-not-allowed" : "cursor-default")
      }
    >
      <span aria-hidden="true" className={"mb-1 h-1 w-[26px] rounded-sm " + appui} />
      <span className="text-2xl leading-none font-bold">{valeur}</span>
      <span className="text-xs leading-none font-medium">{sousTitre}</span>
    </button>
  );
}

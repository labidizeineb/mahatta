import { useEffect, useState } from "react";
import { NB_PLACES, STATIONS, compter, heure, nbABord } from "../../donnees.js";
import { demander } from "../../station/stationReelle.js";
import BarreRemplissage from "../../composants/BarreRemplissage.jsx";
import Immatriculation from "../../composants/Immatriculation.jsx";
import { messageErreur } from "../connexion/commun.jsx";

export default function Depart({ louage, suivant, envoyer, envoyerArrivee, evenements, onRetour }) {
  const [refus, setRefus] = useState(null);
  const [enCours, setEnCours] = useState(false);
  // arrivée : null, "confirmee", ou la raison du refus de la station d'arrivée
  const [arrivee, setArrivee] = useState(null);
  const parti = louage.heureDepart !== null;
  const arrive = arrivee === "confirmee";
  const { vendues } = compter(louage.places);
  const aBord = nbABord(louage);
  const pret = vendues === NB_PLACES && aBord === NB_PLACES;
  const depart = STATIONS[louage.depart];
  const destination = STATIONS[louage.destination];
  const derniereVente = evenements.find((e) => e.type === "place_vendue" && e.louage === louage.numero);

  async function confirmer() {
    if (enCours) return;
    setEnCours(true);
    const reponse = await envoyer({ type: "depart", louage: louage.numero, source: "chauffeur " + louage.chauffeur });
    setEnCours(false);
    setRefus(reponse.type === "refus" ? reponse.raison || "pas_pret" : null);
  }

  // la station d'arrivée a-t-elle déjà noté ce voyage-ci ? (même louage, même départ, même heure de départ)
  async function dejaArrive() {
    const reponse = await demander(louage.destination, { type: "arrivees", source: "chauffeur" });
    if (reponse.type !== "arrivees") return false;
    return reponse.arrivees.some((a) => a.louage === louage.numero && a.depart === louage.depart && a.heureDepart * 1000 === louage.heureDepart && a.arrive);
  }

  // après un rechargement : la station d'arrivée sait peut-être déjà que ce louage est arrivé
  useEffect(() => {
    if (!parti) return;
    dejaArrive().then((oui) => {
      if (oui) setArrivee("confirmee");
    });
  }, [parti]);

  // le message part vers la station d'arrivée, pas vers celle du départ
  async function confirmerArrivee() {
    if (enCours) return;
    setEnCours(true);
    const reponse = await envoyerArrivee({ type: "louage_arrive", louage: louage.numero });
    let resultat = reponse.type === "arrivee_confirmee" ? "confirmee" : reponse.raison;
    // refus « arrivee_inconnue » : l'arrivée a peut-être déjà été confirmée, depuis un autre écran par exemple
    if (resultat === "arrivee_inconnue" && (await dejaArrive())) resultat = "confirmee";
    setEnCours(false);
    setArrivee(resultat);
  }

  const verifications = [
    {
      ok: vendues === NB_PLACES,
      titre: vendues + "/" + NB_PLACES + " places vendues",
      detail: derniereVente ? "Dernière vente : " + derniereVente.source + ", " + derniereVente.heure : "Aucune vente récente",
    },
    {
      ok: aBord === NB_PLACES,
      titre: aBord + "/" + NB_PLACES + " voyageurs à bord",
      detail: aBord === NB_PLACES ? "Tous les billets contrôlés" : "Billets à contrôler : " + (vendues - aBord),
    },
  ];

  return (
    <div className="flex h-full flex-col bg-white text-asphalte">
      <div aria-hidden="true" className="h-[5px] shrink-0 bg-direct" />
      <div className="flex items-center gap-1 px-3 pt-2">
        {louage.heureDepart === null && (
          <button type="button" onClick={onRetour} aria-label="Retour à la liste des passagers" className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-asphalte">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        )}
        <span className="flex-1 pl-2 text-[15px] text-texte-doux">Quai {louage.quai}, {depart.nomCourt} → {destination.nomCourt}</span>
        <span className="mr-2">
          <Immatriculation texte={louage.immatriculation} />
        </span>
      </div>

      {!parti ? (
        <>
          <div className="flex flex-1 flex-col gap-[22px] px-5 pt-6">
            <div className="flex flex-col gap-1.5">
              <span className={"inline-flex h-[30px] items-center gap-2 self-start rounded-full px-3 text-[13px] font-semibold " + (pret ? "bg-asphalte text-white" : "bg-direct-fond text-[#8E0B21]")}>
                <span aria-hidden="true" className={"h-2 w-2 rounded-full " + (pret ? "bg-white" : "bg-direct")} />
                {pret ? "Complet" : "En chargement"}
              </span>
              <h1 className="m-0 text-[40px] leading-[1.05] font-bold tracking-[-0.025em]">{pret ? "Prêt à partir" : "Pas encore prêt"}</h1>
              <p className="m-0 text-base leading-normal text-[#3A424B]">
                {pret
                  ? "Les 8 places sont vendues et les 8 voyageurs sont à bord. Plus aucune place ne peut être vendue."
                  : "Le départ se confirme quand les 8 places sont vendues et que les 8 voyageurs sont à bord."}
              </p>
            </div>
            <BarreRemplissage places={louage.places} hauteur="h-3" />
            <ul className="m-0 flex list-none flex-col overflow-hidden rounded-[14px] border border-pris p-0">
              {verifications.map((v) => (
                <li key={v.titre} className="flex min-h-14 items-center gap-3 border-b border-[#EEF0F2] px-4 py-2.5 last:border-b-0">
                  <span aria-hidden="true" className={"flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full " + (v.ok ? "bg-bleu text-white" : "border-2 border-bord")}>
                    {v.ok && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    )}
                  </span>
                  <span className="flex flex-col gap-px">
                    <span className="text-[15px] font-semibold">{v.titre}</span>
                    <span className="text-[13px] text-texte-doux">{v.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            {refus && (
              <div role="alert" className="rounded-xl bg-direct-fond px-3.5 py-2.5 text-sm font-medium text-[#8E0B21]">
                {refus === "station_hors_ligne" ? "La station ne répond pas. Le départ n’est pas enregistré, réessayez dans un instant." : "Départ refusé par la station : le louage n’est pas prêt."}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2.5 px-5 pt-3.5 pb-[26px]">
            <button
              type="button"
              onClick={confirmer}
              disabled={!pret || enCours}
              className={"h-[60px] rounded-[14px] border-0 font-sans text-lg font-bold " + (pret && !enCours ? "cursor-pointer bg-asphalte text-white" : "cursor-not-allowed bg-pris text-texte-pris")}
            >
              Confirmer le départ
            </button>
            <p className="m-0 text-center text-[13px] leading-[1.45] text-texte-doux">À confirmer quand le louage quitte réellement le quai.</p>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col gap-[22px] px-5 pt-6">
          <div role="status" className="flex flex-col gap-1.5">
            <span className="inline-flex h-[30px] items-center gap-2 self-start rounded-full bg-direct-fond px-3 text-[13px] font-semibold text-[#8E0B21]">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-direct" />
              Parti à {heure(louage.heureDepart)}
            </span>
            <h1 className="m-0 text-[40px] leading-[1.05] font-bold tracking-[-0.025em]">{arrive ? "Arrivé à " : "En route vers "}{destination.nomCourt}</h1>
            <p className="m-0 text-base leading-normal text-[#3A424B]">
              {arrive ? "La station de " + destination.nomCourt + " a enregistré votre arrivée : son tableau l’affiche dans les arrivées." : "Bon voyage. Le départ est enregistré par la station."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-base font-bold">{depart.nomCourt}</span>
            <div aria-hidden="true" className="relative h-[18px] flex-1">
              <div className="absolute top-[7px] right-0 left-0 h-1 rounded-sm bg-pris" />
              <div className={"absolute top-[7px] left-0 h-1 rounded-sm bg-direct " + (arrive ? "w-full" : "w-[6%]")} />
              <div className={"absolute top-0 -ml-[9px] h-[18px] w-[18px] rounded-full border-4 border-direct bg-white " + (arrive ? "left-full" : "left-[6%]")} />
            </div>
            <span className="text-base font-bold">{destination.nomCourt}</span>
          </div>
          <div className="flex flex-col gap-1 rounded-[14px] bg-fond p-4">
            <span className="text-[15px] font-semibold">Quai {louage.quai} libéré</span>
            <span className="text-sm leading-normal text-[#3A424B]">
              {suivant
                ? "Le louage suivant pour " + destination.nomCourt + " peut se placer : louage " + suivant.numero + ", " + compter(suivant.places).vendues + "/" + NB_PLACES + "."
                : "Aucun autre louage n’attend pour " + destination.nomCourt + "."}
            </span>
          </div>
          {!arrive && (
            <div className="mt-auto flex flex-col gap-2.5 pb-[26px]">
              {arrivee && (
                <div role="alert" className="rounded-xl bg-direct-fond px-3.5 py-2.5 text-sm font-medium text-[#8E0B21]">
                  {arrivee === "station_hors_ligne" ? "La station de " + destination.nomCourt + " ne répond pas. Réessayez dans un instant." : messageErreur(arrivee)}
                </div>
              )}
              <button
                type="button"
                onClick={confirmerArrivee}
                disabled={enCours}
                className={"h-[60px] rounded-[14px] border-0 bg-asphalte font-sans text-lg font-bold text-white " + (enCours ? "cursor-progress" : "cursor-pointer")}
              >
                Je suis arrivé à {destination.nomCourt}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

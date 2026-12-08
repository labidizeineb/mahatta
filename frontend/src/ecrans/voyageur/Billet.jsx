import { NB_PLACES, STATIONS, compter, formaterPrix, tarif } from "../../donnees.js";
import BarreRemplissage from "../../composants/BarreRemplissage.jsx";
import Immatriculation from "../../composants/Immatriculation.jsx";

const TAILLE = 21;

function motif(code) {
  let graine = 7;
  for (let i = 0; i < code.length; i++) graine = (graine * 31 + code.charCodeAt(i)) % 2147483648;
  const repere = (x, y, ox, oy) => {
    const dx = x - ox;
    const dy = y - oy;
    if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null;
    if (dx === 0 || dy === 0 || dx === 6 || dy === 6) return true;
    return dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
  };
  const cases = [];
  for (let y = 0; y < TAILLE; y++) {
    for (let x = 0; x < TAILLE; x++) {
      let plein = repere(x, y, 0, 0);
      if (plein === null) plein = repere(x, y, 14, 0);
      if (plein === null) plein = repere(x, y, 0, 14);
      if (plein === null) {
        if ((x === 7 && y < 8) || (y === 7 && x < 8) || (x === 13 && y < 8) || (y === 13 && x < 8)) {
          plein = false;
        } else {
          graine = (graine * 1103515245 + 12345 + x * 31 + y * 17) % 2147483648;
          plein = (graine >> 7) % 2 === 0;
        }
      }
      cases.push(plein);
    }
  }
  return cases;
}

export default function Billet({ louage, place, code, voyageur, onRetour = null, onAutrePlace = null }) {
  const depart = STATIONS[louage.depart];
  const destination = STATIONS[louage.destination];
  const prix = tarif(louage.depart, louage.destination);
  const { vendues } = compter(louage.places);
  const libres = NB_PLACES - vendues;
  let remplissage = vendues + "/" + NB_PLACES;
  if (vendues === NB_PLACES) remplissage += ", complet";
  else if (libres === 1) remplissage += ", plus qu’une place";
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="flex h-full flex-col bg-fond text-asphalte">
      <div aria-hidden="true" className="h-[5px] shrink-0 bg-direct" />
      <div role="status" className="flex items-center gap-3 px-5 pt-[18px] pb-3.5">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bleu text-white">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </span>
        <div className="flex flex-col gap-px">
          <h1 className="m-0 text-xl font-bold">Réservation confirmée</h1>
          <span className="text-sm text-[#3A424B]">Paiement de {formaterPrix(prix)} reçu</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[26px]">
        <article aria-label={"Billet " + depart.nomCourt + " vers " + destination.nomCourt} className="overflow-hidden rounded-[22px] bg-white shadow-[0_12px_32px_rgba(29,35,42,0.10)]">
          <div className="flex flex-col gap-1 px-5 pt-[18px] pb-4">
            <span className="text-[28px] font-bold tracking-[-0.02em]">{depart.nomCourt} → {destination.nomCourt}</span>
            <span lang="ar" dir="rtl" className="text-left font-arabe text-base font-semibold text-[#3A424B]">
              {depart.arabeCourt} ← {destination.arabeCourt}
            </span>
          </div>
          <div className="flex items-center gap-[18px] px-5 pb-[18px]">
            <div role="img" aria-label={"QR code du billet " + code} className="grid h-[148px] w-[148px] shrink-0 grid-cols-[repeat(21,minmax(0,1fr))] grid-rows-[repeat(21,minmax(0,1fr))] rounded-[10px] border border-bord p-2">
              {motif(code).map((plein, i) => (
                <span key={i} className={plein ? "bg-asphalte" : "bg-white"} />
              ))}
            </div>
            <dl className="m-0 flex flex-col gap-2.5">
              <div className="flex flex-col gap-px">
                <dt className="text-[13px] text-texte-doux">Place</dt>
                <dd className="m-0 text-[26px] leading-none font-bold">{place}</dd>
              </div>
              <div className="flex flex-col gap-px">
                <dt className="text-[13px] text-texte-doux">Quai</dt>
                <dd className="m-0 text-[26px] leading-none font-bold">{louage.quai}</dd>
              </div>
              <div className="flex flex-col gap-px">
                <dt className="text-[13px] text-texte-doux">Billet</dt>
                <dd className="m-0 text-sm font-semibold tabular-nums">{code}</dd>
              </div>
            </dl>
          </div>
          <div aria-hidden="true" className="relative flex h-6 items-center">
            <span className="absolute top-0 -left-3 h-6 w-6 rounded-full bg-fond" />
            <span className="mx-5 flex-1 border-t-2 border-dashed border-bord" />
            <span className="absolute top-0 -right-3 h-6 w-6 rounded-full bg-fond" />
          </div>
          <div className="flex flex-col gap-3 px-5 pt-4 pb-[18px]">
            <div className="flex items-center justify-between gap-3">
              <Immatriculation texte={louage.immatriculation} />
              <span className={"text-sm font-bold tabular-nums " + (libres <= 3 && vendues < NB_PLACES ? "text-direct-texte" : "text-asphalte")}>{remplissage}</span>
            </div>
            <BarreRemplissage places={louage.places} />
            <p className="m-0 text-sm leading-normal text-[#3A424B]">
              Rendez-vous au quai {louage.quai} de {depart.lieu}. Le louage part dès qu’il est complet.
            </p>
            <p className="m-0 text-[13px] text-texte-doux">{voyageur}, {date}</p>
          </div>
        </article>
        <div className="flex flex-col gap-2.5 pt-3.5">
          {onAutrePlace && vendues < NB_PLACES && (
            <button type="button" onClick={onAutrePlace} className="h-12 w-full cursor-pointer rounded-xl border-0 bg-asphalte font-sans text-[15px] font-semibold text-white">
              Réserver une autre place
            </button>
          )}
          {onRetour && (
            <button type="button" onClick={onRetour} className="h-12 w-full cursor-pointer rounded-xl border-[1.5px] border-asphalte bg-white font-sans text-[15px] font-semibold text-asphalte">
              Retour aux louages
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

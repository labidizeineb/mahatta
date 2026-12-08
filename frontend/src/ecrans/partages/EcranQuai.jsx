import { DISPOSITIONS, NB_PLACES, STATIONS, compter, formaterPrix, tarif } from "../../donnees.js";
import { useStationReelle } from "../../station/stationReelle.js";
import HorsLigne from "../../composants/HorsLigne.jsx";
import { u } from "./echelle.js";

const PIED_MAHATTA = { fr: "Réservez votre place depuis votre téléphone avec Mahatta", ar: "احجز مقعدك من هاتفك مع محطة" };

function Cadre({ quai, bandeau = null, pied, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#14191F] text-white">
      <div aria-hidden="true" className="shrink-0 bg-direct" style={{ height: u(12) }} />
      <div className="flex flex-1" style={{ gap: u(72), padding: u(56) + " " + u(80) + " " + u(40) }}>
        <div className="flex shrink-0 flex-col border-r-2 border-[#2A323B]" style={{ minWidth: u(440), paddingRight: u(40), gap: u(8) }}>
          <span className="font-semibold text-[#C9CED4]" style={{ fontSize: u(40) }}>
            Quai <span lang="ar" className="font-arabe">الرصيف</span>
          </span>
          <span className="font-bold tracking-[-0.04em] tabular-nums" style={{ fontSize: u(420), lineHeight: 0.85 }}>{quai}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col" style={{ gap: u(28) }}>{children}</div>
      </div>
      {bandeau}
      <div className="flex items-center justify-between text-[#C9CED4]" style={{ padding: u(22) + " " + u(80) + " " + u(30), fontSize: u(28), gap: u(32) }}>
        <span>{pied.fr}</span>
        <span lang="ar" dir="rtl" className="font-arabe">{pied.ar}</span>
      </div>
    </div>
  );
}

function Siege({ valeur, etat, complet }) {
  if (valeur === null) return <div />;
  const forme = { borderRadius: u(12) + " " + u(16) + " " + u(16) + " " + u(12), fontSize: u(36) };
  if (valeur === "C") return <div className="border-[3px] border-dashed border-[#3A424B]" style={forme} />;
  let style = "border-4 border-white text-white";
  if (etat === "vendue") style = complet ? "bg-white text-[#14191F]" : "bg-[#E0233F] text-white";
  else if (etat === "en_paiement") style = "border-4 border-dashed border-[#9AA2AB] text-[#C9CED4]";
  return (
    <div className={"siege flex items-center justify-center font-bold tabular-nums " + style} style={forme}>
      {valeur}
    </div>
  );
}

function Plan({ louage, complet, description }) {
  const colonnes = [...DISPOSITIONS[louage.disposition]].reverse();
  return (
    <div role="img" aria-label={description} className="relative shrink-0" style={{ width: u(760), height: u(330) }}>
      <svg aria-hidden="true" viewBox="0 0 760 330" className="absolute inset-0 h-full w-full">
        <rect x="588" y="6" width="32" height="20" rx="7" fill="#5A6672" />
        <rect x="588" y="304" width="32" height="20" rx="7" fill="#5A6672" />
        <path d="M40 28 L640 28 C706 28 738 80 738 165 C738 250 706 302 640 302 L40 302 C24 302 14 292 14 276 L14 54 C14 38 24 28 40 28 Z" fill="#1B222A" stroke="#5A6672" strokeWidth="3" />
        <path d="M604 54 C632 92 632 238 604 276 L580 260 C598 228 598 102 580 70 Z" fill="#2F3B47" />
        <rect x="70" y="28" width="480" height="8" fill="#C8102E" />
        <rect x="70" y="294" width="480" height="8" fill="#C8102E" />
        <path d="M32 76 L32 254" stroke="#2F3B47" strokeWidth="8" strokeLinecap="round" />
      </svg>
      <div className="absolute grid" style={{ left: u(64), top: u(54), width: u(500), height: u(222), columnGap: u(22), gridTemplateColumns: "repeat(" + colonnes.length + ", minmax(0, 1fr))" }}>
        {colonnes.map((rang, i) => (
          <div key={i} className="grid" style={{ rowGap: u(10), gridTemplateRows: "repeat(" + rang.length + ", minmax(0, 1fr))" }}>
            {rang.map((valeur, j) => (
              <Siege key={j} valeur={valeur} etat={typeof valeur === "number" ? louage.places[valeur] : null} complet={complet} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function EcranQuai({ station = "tunis", quai = 4 }) {
  const { louages, horsLigne } = useStationReelle(station);

  if (horsLigne || louages === null) {
    return (
      <Cadre quai={quai} pied={PIED_MAHATTA}>
        <HorsLigne sombre texte={horsLigne ? "Station hors ligne — المحطة غير متصلة" : "Connexion à la station… — جارٍ الاتصال بالمحطة"} />
      </Cadre>
    );
  }

  const louage = louages.find((l) => l.quai === quai && l.heureDepart === null);
  if (!louage) {
    return (
      <Cadre quai={quai} pied={PIED_MAHATTA}>
        <h1 className="m-0 leading-none font-bold tracking-[-0.03em]" style={{ fontSize: u(96) }}>Aucun louage pour l’instant</h1>
        <span lang="ar" dir="rtl" className="font-arabe font-bold text-[#DDE1E5]" style={{ fontSize: u(80), lineHeight: 1.1 }}>لا يوجد لواج حاليا</span>
      </Cadre>
    );
  }

  const destination = STATIONS[louage.destination];
  const { vendues } = compter(louage.places);
  const libres = NB_PLACES - vendues;
  const complet = libres === 0;
  const numeros = Object.keys(louage.places).map(Number).sort((a, b) => a - b);
  const placesLibres = numeros.filter((n) => louage.places[n] === "libre");
  const placesEnPaiement = numeros.filter((n) => louage.places[n] === "en_paiement");
  const suivant = louages.find((l) => l.numero !== louage.numero && l.destination === louage.destination && l.heureDepart === null);

  let etat = { fr: libres + " places libres", ar: "مقاعد شاغرة : " + libres };
  if (complet) etat = { fr: "Complet : départ", ar: "مكتمل : انطلاق" };
  else if (libres === 1) etat = { fr: "Plus qu’une place" + (placesLibres.length === 1 ? ", la " + placesLibres[0] : ""), ar: "بقي مقعد واحد" };
  else if (libres === 2) etat = { fr: "Plus que 2 places", ar: "بقي مقعدان" };

  let description = "Plan du louage : " + vendues + " places sur 8 vendues";
  if (placesLibres.length > 0) description += ", libres : " + placesLibres.join(", ");
  if (placesEnPaiement.length > 0) description += ", en cours de paiement : " + placesEnPaiement.join(", ");

  const pied = suivant
    ? {
        fr: "Louage suivant pour " + destination.nomCourt + " : quai " + suivant.quai + ", " + compter(suivant.places).vendues + "/8",
        ar: "اللواج الموالي إلى " + destination.arabeCourt + " : الرصيف " + suivant.quai,
      }
    : PIED_MAHATTA;

  const bandeau = (
    <div role="status" className={"flex items-center justify-between font-bold " + (complet ? "bg-[#8E0B21]" : "bg-[#2A323B]")} style={{ padding: u(30) + " " + u(80), gap: u(32), fontSize: u(54) }}>
      <span>{etat.fr}</span>
      <span lang="ar" dir="rtl" className="font-arabe">{etat.ar}</span>
    </div>
  );

  return (
    <Cadre quai={quai} bandeau={bandeau} pied={pied}>
      <div className="flex flex-wrap items-baseline justify-between" style={{ columnGap: u(24) }}>
        <h1 className="m-0 leading-none font-bold tracking-[-0.03em]" style={{ fontSize: u(120) }}>{destination.nomCourt}</h1>
        <span lang="ar" dir="rtl" className="font-arabe font-bold" style={{ fontSize: u(104), lineHeight: 1.1 }}>{destination.arabeCourt}</span>
      </div>
      <div className="flex flex-wrap items-center text-[#DDE1E5]" style={{ gap: u(24), fontSize: u(34) }}>
        <span lang="ar" className="flex border-2 border-[#5A636D] font-arabe font-semibold text-white" style={{ gap: "0.3em", borderRadius: u(8), padding: u(6) + " " + u(16) }}>
          {louage.immatriculation.split(" ").map((morceau, i) => (
            <span key={i} className="inline-block">{morceau}</span>
          ))}
        </span>
        <span className="tabular-nums">{formaterPrix(tarif(louage.depart, louage.destination))}</span>
      </div>
      <Plan louage={louage} complet={complet} description={description} />
    </Cadre>
  );
}

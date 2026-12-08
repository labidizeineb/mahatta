import { useEffect, useState } from "react";
import { NB_PLACES, STATIONS, compter } from "../../donnees.js";
import { useStationReelle } from "../../station/stationReelle.js";
import HorsLigne from "../../composants/HorsLigne.jsx";
import { heureCourte, u } from "./echelle.js";

const COLONNES = "minmax(0,520fr) minmax(0,220fr) minmax(0,268fr) minmax(0,220fr) minmax(0,420fr)";

function etatLouage(louage) {
  const { vendues } = compter(louage.places);
  const libres = NB_PLACES - vendues;
  if (louage.heureDepart !== null) return { fr: "Parti", ar: "انطلق", couleur: "text-[#9AA2AB]" };
  if (vendues === NB_PLACES) return { fr: "Départ", ar: "انطلاق", couleur: "text-white" };
  if (libres === 1) return { fr: "Plus qu’une place", ar: "بقي مقعد واحد", couleur: "text-[#FF8A9B]" };
  if (libres === 2) return { fr: "Plus que 2 places", ar: "بقي مقعدان", couleur: "text-[#FF8A9B]" };
  return { fr: "En chargement", ar: "قيد التعبئة", couleur: "text-[#DDE1E5]" };
}

function Ligne({ fond = "", children }) {
  return (
    <div role="row" className={"grid items-center border-b border-[#2A323B] " + fond} style={{ gridTemplateColumns: COLONNES, columnGap: u(32), minHeight: u(92) }}>
      {children}
    </div>
  );
}

function Entete({ children }) {
  return (
    <div role="row" className="grid items-end border-b-2 border-[#3A424B] font-semibold text-[#C9CED4]" style={{ gridTemplateColumns: COLONNES, columnGap: u(32), paddingBottom: u(14), fontSize: u(22) }}>
      {children}
    </div>
  );
}

function Ville({ station }) {
  return (
    <span role="cell" className="flex min-w-0 items-baseline" style={{ gap: u(20) }}>
      <span className="font-bold tracking-[-0.01em]" style={{ fontSize: u(44) }}>{station.nomCourt}</span>
      <span lang="ar" dir="rtl" className="font-arabe font-semibold text-[#DDE1E5]" style={{ fontSize: u(36) }}>{station.arabeCourt}</span>
    </span>
  );
}

function Etat({ fr, ar, couleur }) {
  return (
    <span role="cell" className="flex flex-col" style={{ gap: u(2) }}>
      <span className={"font-bold " + couleur} style={{ fontSize: u(30) }}>{fr}</span>
      <span lang="ar" dir="rtl" className={"text-left font-arabe font-semibold " + couleur} style={{ fontSize: u(28) }}>{ar}</span>
    </span>
  );
}

export default function TableauDeparts({ station = "tunis" }) {
  const { louages, arrivees, horsLigne } = useStationReelle(station);
  const [maintenant, setMaintenant] = useState(new Date());

  useEffect(() => {
    const minuteur = setInterval(() => setMaintenant(new Date()), 1000);
    return () => clearInterval(minuteur);
  }, []);

  const infos = STATIONS[station];
  const heure = heureCourte(maintenant);
  const jour = maintenant.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const date = jour.charAt(0).toUpperCase() + jour.slice(1);

  return (
    <div className="flex min-h-screen flex-col bg-[#14191F] text-white">
      <div aria-hidden="true" className="shrink-0 bg-direct" style={{ height: u(12) }} />
      <header className="grid grid-cols-3 items-center" style={{ padding: u(36) + " " + u(72) + " " + u(28) }}>
        <div className="flex flex-col" style={{ gap: u(4) }}>
          <h1 className="m-0 leading-none font-bold tracking-[-0.02em]" style={{ fontSize: u(72) }}>Départs</h1>
          <span className="text-[#C9CED4]" style={{ fontSize: u(26) }}>{infos.nom}</span>
        </div>
        <div className="flex flex-col items-center" style={{ gap: u(2) }}>
          <span className="leading-none font-bold tabular-nums" style={{ fontSize: u(88) }}>{heure}</span>
          <span className="text-[#C9CED4]" style={{ fontSize: u(22) }}>{date}</span>
        </div>
        <div lang="ar" dir="rtl" className="flex flex-col text-left font-arabe" style={{ gap: u(4) }}>
          <span className="leading-[1.1] font-bold" style={{ fontSize: u(72) }}>الانطلاقات</span>
          <span className="text-[#C9CED4]" style={{ fontSize: u(26) }}>{infos.nomArabe}</span>
        </div>
      </header>

      <main className="flex flex-1 flex-col" style={{ padding: "0 " + u(72) }}>
        {horsLigne || louages === null ? (
          <HorsLigne sombre texte={horsLigne ? "Station hors ligne — المحطة غير متصلة" : "Connexion à la station… — جارٍ الاتصال بالمحطة"} />
        ) : (
          <>
            <div role="table" aria-label="Louages en chargement et au départ" className="flex flex-col">
              <Entete>
                <span role="columnheader">Destination <span lang="ar" className="font-arabe">الوجهة</span></span>
                <span role="columnheader">Quai <span lang="ar" className="font-arabe">الرصيف</span></span>
                <span role="columnheader">Remplissage</span>
                <span role="columnheader">Places <span lang="ar" className="font-arabe">المقاعد</span></span>
                <span role="columnheader">État <span lang="ar" className="font-arabe">الحالة</span></span>
              </Entete>
              {louages.map((louage) => {
                const { vendues } = compter(louage.places);
                const complet = vendues === NB_PLACES && louage.heureDepart === null;
                return (
                  <Ligne key={louage.numero} fond={complet ? "bg-[#8E0B21]" : ""}>
                    <Ville station={STATIONS[louage.destination]} />
                    <span role="cell" className="font-bold tabular-nums" style={{ fontSize: u(48) }}>{louage.quai}</span>
                    <span role="cell" aria-label={vendues + " places occupées sur 8"} className="grid grid-cols-8" style={{ gap: u(8) }}>
                      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                        <span key={i} className={"siege " + (i < vendues ? (vendues === NB_PLACES ? "bg-white" : "bg-[#E0233F]") : "bg-[#2F3842]")} style={{ height: u(22), borderRadius: u(4) }} />
                      ))}
                    </span>
                    <span role="cell" className="font-bold tabular-nums" style={{ fontSize: u(44) }}>{vendues}/8</span>
                    <Etat {...etatLouage(louage)} />
                  </Ligne>
                );
              })}
            </div>

            {arrivees.length > 0 && (
              <div className="flex flex-col" style={{ marginTop: u(48), gap: u(14) }}>
                <h2 className="m-0 flex items-baseline font-bold" style={{ fontSize: u(44), gap: u(20) }}>
                  Arrivées <span lang="ar" dir="rtl" className="font-arabe" style={{ fontSize: u(40) }}>الوصول</span>
                </h2>
                <div role="table" aria-label="Louages attendus à cette station" className="flex flex-col">
                  <Entete>
                    <span role="columnheader">Provenance <span lang="ar" className="font-arabe">قادم من</span></span>
                    <span role="columnheader">Louage <span lang="ar" className="font-arabe">اللواج</span></span>
                    <span role="columnheader">Parti à <span lang="ar" className="font-arabe">ساعة الانطلاق</span></span>
                    <span role="columnheader">Voyageurs <span lang="ar" className="font-arabe">الركاب</span></span>
                    <span role="columnheader">État <span lang="ar" className="font-arabe">الحالة</span></span>
                  </Entete>
                  {arrivees.map((a, i) => (
                    <Ligne key={i}>
                      <Ville station={STATIONS[a.depart]} />
                      <span role="cell" className="font-bold tabular-nums" style={{ fontSize: u(40) }}>{a.louage}</span>
                      <span role="cell" className="font-bold tabular-nums" style={{ fontSize: u(40) }}>{a.heureDepart ? heureCourte(new Date(a.heureDepart * 1000)) : "—"}</span>
                      <span role="cell" className="font-bold tabular-nums" style={{ fontSize: u(40) }}>{a.voyageurs}</span>
                      <Etat {...(a.arrive ? { fr: "Arrivé", ar: "وصل", couleur: "text-[#9AA2AB]" } : { fr: "En route", ar: "في الطريق", couleur: "text-[#DDE1E5]" })} />
                    </Ligne>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="flex items-center justify-between text-[#C9CED4]" style={{ padding: u(22) + " " + u(72) + " " + u(30), fontSize: u(24), gap: u(32) }}>
        <span>Réservez votre place depuis votre téléphone avec Mahatta</span>
        <span lang="ar" dir="rtl" className="font-arabe">احجز مقعدك من هاتفك مع محطة</span>
      </footer>
    </div>
  );
}

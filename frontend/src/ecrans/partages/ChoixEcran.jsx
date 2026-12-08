import { useId, useState } from "react";
import { STATIONS, quaiValide } from "../../donnees.js";

const CHAMP = "box-border h-[54px] w-full rounded-[10px] border-[1.5px] border-[#5A636D] bg-[#2A323B] px-3.5 font-sans text-lg font-medium text-white focus-visible:ring-[3px] focus-visible:ring-white";
const LIEN = "flex h-[58px] items-center justify-center rounded-[14px] bg-white font-sans text-lg font-semibold text-asphalte no-underline focus-visible:ring-[3px] focus-visible:ring-white";

function Carte({ titre, titreArabe, texte, children }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-[#2A323B] bg-[#1B222A] p-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="m-0 flex flex-wrap items-baseline justify-between gap-x-4 text-2xl font-bold">
          {titre}
          <span lang="ar" dir="rtl" className="font-arabe text-[22px] font-semibold text-[#DDE1E5]">{titreArabe}</span>
        </h2>
        <p className="m-0 text-[15px] leading-normal text-[#C9CED4]">{texte}</p>
      </div>
      <div className="mt-auto flex flex-col gap-4">{children}</div>
    </section>
  );
}

export default function ChoixEcran() {
  const [station, setStation] = useState("tunis");
  const [quai, setQuai] = useState("4");
  const idStation = useId();
  const idQuai = useId();

  return (
    <div className="min-h-screen bg-[#14191F] text-white">
      <div aria-hidden="true" className="h-3 bg-direct" />
      <main className="mx-auto flex max-w-[880px] flex-col gap-8 px-6 py-12">
        <div className="flex flex-col gap-2">
          <span className="flex items-baseline gap-2.5 text-[#C9CED4]">
            <span className="text-base font-semibold">Mahatta</span>
            <span lang="ar" dir="rtl" className="font-arabe text-base font-semibold">محطة</span>
            <span className="text-sm">· Écrans partagés</span>
          </span>
          <h1 className="m-0 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[40px] leading-[1.1] font-bold tracking-[-0.02em]">
            Quel écran afficher ?
            <span lang="ar" dir="rtl" className="font-arabe text-[34px] tracking-normal">اختيار الشاشة</span>
          </h1>
          <p className="m-0 max-w-[60ch] text-base leading-normal text-[#C9CED4]">
            Choisissez la station, puis l’écran à afficher sur le téléviseur de la salle ou du quai.
          </p>
        </div>

        <div className="flex max-w-[420px] flex-col gap-1.5">
          <label htmlFor={idStation} className="text-sm font-semibold">Station</label>
          <select id={idStation} value={station} onChange={(e) => setStation(e.target.value)} className={CHAMP}>
            {Object.keys(STATIONS).map((code) => (
              <option key={code} value={code}>{STATIONS[code].nom}</option>
            ))}
          </select>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Carte titre="Tableau des départs" titreArabe="الانطلاقات" texte="Tous les louages de la station : quai, remplissage et état, en français et en arabe, avec les arrivées attendues.">
            <a href={"#ecran-departs-" + station} className={LIEN}>
              Afficher le tableau
            </a>
          </Carte>
          <Carte titre="Écran de quai" titreArabe="شاشة الرصيف" texte="Le louage placé au quai : sa destination, son plan de places et les places qui restent.">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={idQuai} className="text-sm font-semibold">Numéro du quai</label>
              <input id={idQuai} type="number" inputMode="numeric" min="1" max="12" value={quai} onChange={(e) => setQuai(e.target.value)} className={CHAMP + " tabular-nums"} />
            </div>
            {quaiValide(quai) ? (
              <a href={"#ecran-quai-" + quai + "-" + station} className={LIEN}>
                Afficher le quai {quai}
              </a>
            ) : (
              <span className="flex h-[58px] items-center justify-center rounded-[14px] bg-[#2A323B] font-sans text-lg font-semibold text-[#A9B1BA]">
                Saisissez un numéro de quai
              </span>
            )}
          </Carte>
        </div>
      </main>
    </div>
  );
}

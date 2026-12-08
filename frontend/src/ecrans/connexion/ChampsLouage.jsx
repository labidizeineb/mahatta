import { useId } from "react";
import { DISPOSITIONS } from "../../donnees.js";
import { chiffres } from "./commun.jsx";

export const LIBELLES_DISPOSITION = {
  "2_devant": { titre: "2 places à côté du chauffeur", legende: "Banquettes de 3 à l’arrière" },
  "1_devant": { titre: "1 place à côté du chauffeur", legende: "Passage sur le côté pour aller au fond" },
};

export function PlanMini({ disposition, actif = false }) {
  const rangs = DISPOSITIONS[disposition];
  return (
    <span aria-hidden="true" className="box-border flex w-[118px] flex-col gap-1 rounded-[26px_26px_10px_10px] border-2 border-asphalte px-2 pt-4 pb-2">
      {rangs.map((rang, i) => (
        <span key={i} className="grid grid-cols-3 gap-1">
          {rang.map((place, j) => {
            if (place === null) return <span key={j} />;
            if (place === "C")
              return (
                <span key={j} className="flex h-[22px] items-center justify-center rounded-[6px_6px_3px_3px] bg-pris text-[11px] font-bold text-[#3A424B]">
                  C
                </span>
              );
            return (
              <span key={j} className={"box-border flex h-[22px] items-center justify-center rounded-[6px_6px_3px_3px] text-[11px] font-bold " + (actif ? "bg-asphalte text-white" : "border-[1.5px] border-asphalte bg-white text-asphalte")}>
                {place}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

function ChoixDisposition({ valeur, onChange }) {
  const id = useId();
  return (
    <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
      <legend className="mb-2 p-0 text-[15px] font-bold">Disposition des 8 places</legend>
      <div className="grid grid-cols-2 gap-2.5">
        {Object.keys(LIBELLES_DISPOSITION).map((cle) => {
          const choisi = valeur === cle;
          return (
            <label key={cle} className={"box-border flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 bg-white px-2.5 pt-3 pb-2.5 " + (choisi ? "border-asphalte" : "border-white")}>
              <input type="radio" name={id} value={cle} checked={choisi} onChange={() => onChange(cle)} className="sr-only" />
              <PlanMini disposition={cle} actif={choisi} />
              <span className="text-center text-[15px] leading-[1.3] font-bold">{LIBELLES_DISPOSITION[cle].titre}</span>
              <span className="text-center text-xs leading-[1.35] text-texte-doux">{LIBELLES_DISPOSITION[cle].legende}</span>
            </label>
          );
        })}
      </div>
      <p className="m-0 text-[13px] leading-[1.45] text-[#3A424B]">Les voyageurs et les guichets verront ce plan, numéroté comme ici. C pour chauffeur.</p>
    </fieldset>
  );
}

// le chauffeur ne tape que des chiffres : « تونس » est fixe, comme sur la vraie plaque
function ChampPlaque({ serie, setSerie, numero, setNumero }) {
  const id = useId();
  const caseChiffres = "box-border h-[50px] rounded-[10px] border-[1.5px] border-pointilles bg-white px-3 text-center font-sans text-lg font-semibold text-asphalte tabular-nums";
  return (
    <fieldset aria-describedby={id + "-aide"} className="m-0 flex flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 p-0 text-sm font-semibold">Plaque d’immatriculation</legend>
      <div dir="ltr" className="flex items-center gap-2.5">
        <label htmlFor={id + "-serie"} className="sr-only">Série de la plaque</label>
        <input id={id + "-serie"} value={serie} onChange={(e) => setSerie(chiffres(e.target.value).slice(0, 3))} inputMode="numeric" placeholder="221" className={caseChiffres + " w-[84px]"} />
        <span lang="ar" dir="rtl" className="font-arabe text-lg font-bold">تونس</span>
        <label htmlFor={id + "-numero"} className="sr-only">Numéro de la plaque</label>
        <input id={id + "-numero"} value={numero} onChange={(e) => setNumero(chiffres(e.target.value).slice(0, 4))} inputMode="numeric" placeholder="3390" className={caseChiffres + " w-[100px]"} />
      </div>
      <span id={id + "-aide"} className="text-[13px] text-texte-doux">La série, à gauche, devient le numéro du louage.</span>
    </fieldset>
  );
}

export function ChampsLouage({ serie, setSerie, numero, setNumero, disposition, setDisposition }) {
  return (
    <>
      <ChampPlaque serie={serie} setSerie={setSerie} numero={numero} setNumero={setNumero} />
      <ChoixDisposition valeur={disposition} onChange={setDisposition} />
    </>
  );
}

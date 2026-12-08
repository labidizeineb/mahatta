import { useId, useState } from "react";
import { STATIONS, formaterPrix, heure, tarif } from "../../donnees.js";
import { messageErreur } from "../connexion/commun.jsx";

export default function ValidationGuichet({ louage, envoyer, source }) {
  const [code, setCode] = useState("");
  const [resultat, setResultat] = useState(null);
  const [enCours, setEnCours] = useState(false);
  const id = useId();
  const vide = code.trim() === "";
  const destination = STATIONS[louage.destination].nomCourt;

  async function valider() {
    if (enCours) return;
    setEnCours(true);
    try {
      const billet = code.trim().toUpperCase();
      const reponse = await envoyer({ type: "valider", louage: louage.numero, billet, source });
      setResultat({ reponse, louage, billet });
    } finally {
      setEnCours(false);
    }
  }

  return (
    <section aria-labelledby="g-valider" className="flex flex-col gap-4 text-asphalte">
      <h2 id="g-valider" className="m-0 text-[22px] leading-7 font-bold tracking-[-0.01em]">Valider un billet</h2>
      <div className="flex flex-wrap items-start gap-5">
        <div className="box-border flex min-w-0 flex-[1_1_380px] flex-col gap-1.5 rounded-[14px] border border-pris bg-white p-[22px]">
          <label htmlFor={id} className="text-sm font-semibold">Code du billet</label>
          <div className="flex gap-2.5">
            <input
              id={id}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !vide && !enCours) valider(); }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-describedby={id + "-aide"}
              className="box-border h-[52px] min-w-0 flex-1 rounded-[10px] border-[1.5px] border-pointilles bg-white px-3.5 font-sans text-lg font-semibold tracking-[0.04em] text-asphalte uppercase tabular-nums"
            />
            <button
              type="button"
              onClick={valider}
              disabled={vide}
              aria-disabled={enCours}
              aria-busy={enCours}
              className={
                "h-[52px] shrink-0 rounded-[10px] border-0 px-5 font-sans text-base font-semibold " +
                (enCours ? "cursor-progress bg-asphalte text-white" : vide ? "cursor-not-allowed bg-pris text-texte-pris" : "cursor-pointer bg-asphalte text-white")
              }
            >
              {enCours ? "Validation…" : "Valider"}
            </button>
          </div>
          <span id={id + "-aide"} className="text-[13px] leading-[1.45] text-texte-doux">
            Imprimé sous le QR code, au format MH-{louage.numero}-3. Vérifié sur le louage {louage.numero} vers {destination}, quai {louage.quai}.
          </span>
        </div>

        <div className="box-border flex min-w-0 flex-[1_1_380px] flex-col gap-4 rounded-[14px] border border-pris bg-white p-[22px]">
          <h3 className="m-0 text-xl font-bold">Résultat</h3>
          <div aria-live="polite" aria-atomic="true" className="flex flex-col gap-4">
            {resultat ? (
              <Resultat reponse={resultat.reponse} louage={resultat.louage} code={resultat.billet} />
            ) : (
              <p className="m-0 text-[15px] text-texte-doux">Saisissez un code pour valider l’embarquement.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function libelleVente(billet, prix) {
  const ou = billet.source === "en ligne" ? "En ligne" : billet.source.charAt(0).toUpperCase() + billet.source.slice(1);
  return ou + ", " + formaterPrix(prix);
}

function Detail({ terme, arabe = false, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[13px] text-texte-doux">{terme}</dt>
      <dd lang={arabe ? "ar" : undefined} className={"m-0 text-base font-semibold " + (arabe ? "font-arabe" : "")}>{children}</dd>
    </div>
  );
}

function Resultat({ reponse, louage, code }) {
  const billet = louage.billets[code];
  const depart = STATIONS[louage.depart].nomCourt;
  const destination = STATIONS[louage.destination].nomCourt;

  if (reponse.type === "billet_valide") {
    return (
      <>
        <div className="flex flex-col gap-0.5 rounded-xl bg-[#E7EEF8] px-4 py-3.5">
          <span className="text-lg font-bold text-[#163A69]">Billet {code} validé</span>
          <span className="text-sm text-bleu">Embarquement enregistré : le voyageur peut rejoindre le louage au quai {louage.quai}.</span>
        </div>
        <dl className="m-0 grid grid-cols-2 gap-x-[18px] gap-y-3.5">
          <Detail terme="Voyageur">{reponse.voyageur}</Detail>
          <Detail terme="Trajet">{depart} → {destination}</Detail>
          <Detail terme="Place">{reponse.place}, quai {louage.quai}</Detail>
          <Detail terme="Louage" arabe>{louage.immatriculation}</Detail>
          {billet && <Detail terme="Vente">{libelleVente(billet, tarif(louage.depart, louage.destination))}</Detail>}
        </dl>
      </>
    );
  }

  if (reponse.raison === "deja_valide") {
    return (
      <div className="flex flex-col gap-1 rounded-xl border border-pointilles px-4 py-3.5" style={{ backgroundImage: "repeating-linear-gradient(135deg, #F4F5F7 0 8px, #EEF0F2 8px 16px)" }}>
        <span className="text-lg font-bold">Billet {code} déjà validé</span>
        <span className="text-sm leading-[1.45] text-[#3A424B]">
          Validé par {reponse.validePar} à {heure(reponse.heureValidation)}{billet ? ", place " + billet.place + " pour " + destination : ""}. Ne pas valider une seconde fois.
        </span>
      </div>
    );
  }

  if (reponse.raison === "station_hors_ligne") {
    return (
      <div className="flex flex-col gap-1 rounded-xl bg-direct-fond px-4 py-3.5">
        <span className="text-lg font-bold text-[#8E0B21]">La station ne répond pas</span>
        <span className="text-sm text-[#6B1A28]">Le billet n’a pas été validé. Réessayez dans un instant.</span>
      </div>
    );
  }

  if (reponse.raison !== "inconnu") {
    return (
      <div role="alert" className="flex flex-col gap-1 rounded-xl bg-direct-fond px-4 py-3.5">
        <span className="text-lg font-bold text-[#8E0B21]">Validation refusée</span>
        <span className="text-sm text-[#6B1A28]">{messageErreur(reponse.raison)}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 rounded-xl border-2 border-direct-texte px-4 py-3.5">
      <span className="text-lg font-bold text-direct-texte">Aucun billet ne porte ce code</span>
      <span className="text-sm leading-[1.45] text-[#3A424B]">
        Le code {code} ne correspond à aucun billet du louage {louage.numero} vers {destination}. Vérifiez les caractères ou le louage choisi.
      </span>
    </div>
  );
}

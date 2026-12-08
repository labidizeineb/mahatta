const ROLES = [
  { adresse: "#voyageur", titre: "Voyageur", texte: "Choisir un louage, réserver sa place, payer et recevoir son billet." },
  { adresse: "#guichet", titre: "Agent de guichet", texte: "Vendre une place, valider un billet, suivre la station en direct." },
  { adresse: "#chauffeur", titre: "Chauffeur", texte: "Inscrire son louage, contrôler les billets et confirmer le départ." },
  { adresse: "#ecran", titre: "Écran partagé", texte: "Tableau des départs et écran de quai, en français et en arabe." },
];

export default function Accueil() {
  return (
    <div className="min-h-screen bg-fond text-asphalte">
      <div aria-hidden="true" className="h-[5px] bg-direct" />
      <main className="mx-auto flex max-w-[880px] flex-col gap-8 px-5 py-12">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 flex items-baseline gap-3 text-[40px] font-bold tracking-[-0.02em]">
            Mahatta <span lang="ar" className="font-arabe text-[32px] font-semibold text-texte-doux">محطة</span>
          </h1>
          <p className="m-0 max-w-[60ch] text-base text-[#3A424B]">
            Réservation de louages entre les stations. Une place ne se vend qu’une fois, même la dernière.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {ROLES.map((role) => (
            <a key={role.adresse} href={role.adresse} className="flex flex-col gap-2 rounded-2xl border border-bord bg-white p-5 text-asphalte no-underline hover:border-asphalte">
              <span className="text-xl font-bold">{role.titre}</span>
              <span className="text-[15px] leading-normal text-texte-doux">{role.texte}</span>
            </a>
          ))}
        </div>
        <a href="#direct" className="self-start text-[15px] font-semibold text-bleu">
          Démonstration : les trois rôles côte à côte
        </a>
      </main>
    </div>
  );
}

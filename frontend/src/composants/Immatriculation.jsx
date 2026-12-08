export default function Immatriculation({ texte, contour = false }) {
  const style = contour ? "border border-texte-doux text-white" : "bg-asphalte text-white";
  return (
    <span lang="ar" className={"flex shrink-0 gap-1 rounded-md px-[9px] py-1 font-arabe text-[13px] font-semibold " + style}>
      {texte.split(" ").map((morceau, i) => (
        <span key={i} className="inline-block">{morceau}</span>
      ))}
    </span>
  );
}

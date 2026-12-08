export default function BandeauDirect({ texte, quand }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-2.5 rounded-full bg-white px-3.5 py-2 shadow-[0_1px_2px_rgba(29,35,42,0.06)]">
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-direct" />
      <span className="flex-1 text-[13px] font-semibold">{texte}</span>
      <span className="text-xs text-texte-doux">{quand}</span>
    </div>
  );
}

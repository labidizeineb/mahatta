export default function HorsLigne({ texte = "Station hors ligne", sombre = false }) {
  return (
    <div
      role="status"
      className={"flex min-h-40 items-center justify-center rounded-2xl p-6 text-center " + (sombre ? "text-white" : "text-asphalte")}
      style={{
        backgroundImage: sombre
          ? "repeating-linear-gradient(135deg, #1D232A 0 10px, #2A323B 10px 20px)"
          : "repeating-linear-gradient(135deg, #EEF0F2 0 8px, #E3E6EA 8px 16px)",
      }}
    >
      <span className={"rounded-lg px-4 py-2 font-semibold " + (sombre ? "bg-asphalte text-2xl" : "bg-white text-base")}>{texte}</span>
    </div>
  );
}

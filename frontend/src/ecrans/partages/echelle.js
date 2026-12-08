export function u(px) {
  return "min(" + +(px / 19.2).toFixed(4) + "vw, " + +(px / 10.8).toFixed(4) + "vh)";
}

export function heureCourte(date) {
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

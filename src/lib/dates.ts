/** Dates « AAAA-MM-JJ » en heure locale (jamais via UTC, pour ne pas glisser d'un jour). */
export const toIso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const fromIso = (iso: string): Date => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** « Aujourd'hui », « Hier », « lundi 5 octobre », avec l'année si elle est différente. */
export const dayLabel = (iso: string, now = new Date(), style: "long" | "short" = "long"): string => {
  if (iso === toIso(now)) return "Aujourd'hui";
  if (iso === toIso(addDays(now, -1))) return "Hier";
  const d = fromIso(iso);
  const s = d.toLocaleDateString("fr-FR", {
    weekday: style,
    day: "numeric",
    month: style,
    ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

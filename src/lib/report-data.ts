// Contenu du rapport Kuna : types, période et totaux, sans mise en page. Copié avec report-pdf.ts dans le projet Jarvis
// (src/lib/jarvis/kuna-rapport/) : modifier les deux ensemble.
export interface ReportOperation {
  date: string;
  label: string;
  category: string;
  account: string;
  amount: number;
}
export interface ReportLine {
  name: string;
  amount: number;
  /** Teinte « #rrggbb » ; à défaut, une couleur de la palette selon le rang. */
  color?: string | undefined;
}
export interface ReportDebt {
  person: string;
  detail: string;
  amount: number;
  due: string | null;
}
export interface ReportTransfer {
  date: string;
  /** « Transfert vers Airtel Money » */
  label: string;
  /** Compte de départ. */
  account: string;
  amount: number;
}
/** Habillage choisi par l'utilisateur ; mêmes identifiants que `src/lib/skins.ts`. */
export type ReportTheme = "donut" | "bleu";
export interface ReportData {
  theme: ReportTheme;
  /** « Décembre 2026 », « 21 au 27 décembre 2026 » */
  period: string;
  owner?: string | undefined;
  generatedAt: string;
  /** Jour du rapport (AAAA-MM-JJ), pour repérer les retards. */
  today: string;
  income: number;
  spent: number;
  /** Solde de tous les comptes à la date du rapport ; absent si inconnu. */
  balance?: number | undefined;
  categories: ReportLine[];
  accounts: ReportLine[];
  /** De la plus récente à la plus ancienne. */
  operations: ReportOperation[];
  toPay?: ReportDebt[] | undefined;
  toReceive?: ReportDebt[] | undefined;
  /** Entre ses propres comptes : montrés à part, jamais comptés en reçu ni en dépensé. */
  transfers?: ReportTransfer[] | undefined;
}
/** Données de départ, les mêmes dans l'application et chez l'assistant WhatsApp ; transferts internes exclus. */
export interface ReportSource {
  theme?: string | null | undefined;
  owner?: string | undefined;
  balance: number;
  operations: (ReportOperation & { color?: string | undefined })[];
  toPay: ReportDebt[];
  toReceive: ReportDebt[];
  transfers?: ReportTransfer[] | undefined;
}
/** Teintes des rubriques de l'application (`--cat-*`). */
const COLORS: Record<ReportTheme, Record<string, string>> = {
  donut: {
    red: "#D73B30", orange: "#E8562A", amber: "#F59A1E", yellow: "#FFC21A", green: "#66A02C", emerald: "#0B6B43",
    blue: "#2D4BB8", indigo: "#6B5CD6", violet: "#8E43AD", rose: "#C23B78", gray: "#7C9284",
  },
  bleu: {
    red: "#E8392A", orange: "#F0783A", amber: "#F5A524", yellow: "#FACC47", green: "#7BB342", emerald: "#20A282",
    blue: "#4D74E1", indigo: "#1B2A6B", violet: "#7B4EB6", rose: "#D25380", gray: "#A7B0CE",
  },
};
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** « Décembre 2026 » pour un mois entier, sinon « 21 au 27 décembre 2026 ». */
export function periodLabel(from: string, to: string): string {
  const [y1, m1, d1] = from.split("-").map(Number) as [number, number, number];
  const [y2, m2, d2] = to.split("-").map(Number) as [number, number, number];
  const month = (m: number) => MONTHS[m - 1] ?? "";
  const day = (d: number) => (d === 1 ? "1er" : String(d));
  const same = y1 === y2 && m1 === m2;
  if (same && d1 === 1 && d2 === new Date(Date.UTC(y1, m1, 0)).getUTCDate()) return `${month(m1).charAt(0).toUpperCase()}${month(m1).slice(1)} ${y1}`;
  if (from === to) return `${day(d1)} ${month(m1)} ${y1}`;
  return `${day(d1)}${same ? "" : ` ${month(m1)}${y1 === y2 ? "" : ` ${y1}`}`} au ${day(d2)} ${month(m2)} ${y2}`;
}

/** Totaux et regroupements du rapport : le seul endroit où ils sont calculés. */
export function composeReport(source: ReportSource, period: string, generatedAt: string, today: string): ReportData {
  const theme: ReportTheme = source.theme === "bleu" ? "bleu" : "donut";
  const group = (key: "category" | "account"): ReportLine[] => {
    const m = new Map<string, ReportLine>();
    for (const o of source.operations) {
      if (o.amount >= 0) continue;
      const l = m.get(o[key]) ?? { name: o[key], amount: 0, color: key === "category" ? COLORS[theme][o.color ?? ""] : undefined };
      l.amount -= o.amount;
      m.set(o[key], l);
    }
    return [...m.values()].sort((a, b) => b.amount - a.amount);
  };
  const { operations, ...rest } = source;
  return {
    ...rest,
    theme,
    period,
    generatedAt,
    today,
    income: operations.reduce((s, o) => (o.amount > 0 ? s + o.amount : s), 0),
    spent: operations.reduce((s, o) => (o.amount < 0 ? s - o.amount : s), 0),
    categories: group("category"),
    accounts: group("account"),
    operations: [...operations].sort((a, b) => b.date.localeCompare(a.date)),
  };
}

/** Nom de fichier sans accent, accepté partout. */
export const reportFilename = (period: string): string =>
  `Kuna Finance - ${period.normalize("NFD").replace(/[\u0300-\u036f]/g, "")}.pdf`;

const sum = (list: { amount: number }[] | undefined): number => (list ?? []).reduce((s, d) => s + d.amount, 0);

/** Ce qu'il restera une fois tout encaissé et tout payé ; null sans dette ni créance. */
export const forecast = (d: Pick<ReportData, "balance" | "toPay" | "toReceive">) =>
  d.balance === undefined || (!d.toPay?.length && !d.toReceive?.length)
    ? null
    : { balance: d.balance, toReceive: sum(d.toReceive), toPay: sum(d.toPay), result: d.balance + sum(d.toReceive) - sum(d.toPay) };

export const isLate = (d: ReportDebt, today: string): boolean => !!d.due && d.due < today;

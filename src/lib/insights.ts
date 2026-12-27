import type { Category, Transaction } from "@/lib/types";
import { formatXAF } from "@/lib/currency";
import { CATEGORY_COLOR_NAMES } from "@/lib/category-visuals";
import { addDays, fromIso, toIso } from "@/lib/dates";

export const isTransfer = (category?: Category): boolean => category?.name === "Transfert interne";

/** Un transfert entre ses propres comptes n'est ni une dépense ni un revenu. */
export const withoutTransfers = (transactions: Transaction[], categories: Category[]): Transaction[] => {
  const transfers = new Set(categories.filter(isTransfer).map((c) => c.id));
  return transactions.filter((t) => !transfers.has(t.category_id));
};

const spentOn = (transactions: Transaction[], from: string, to: string): number =>
  transactions.reduce((s, t) => (t.amount < 0 && t.date >= from && t.date <= to ? s - t.amount : s), 0);

export interface WeekSpending {
  days: { iso: string; letter: string; amount: number; isFuture: boolean }[];
  total: number;
  /** Même nombre de jours la semaine précédente, pour comparer ce qui est comparable. */
  previous: number;
  topIndex: number;
}

/** Dépenses de la semaine en cours, du lundi au dimanche. */
export const weekSpending = (transactions: Transaction[], now = new Date()): WeekSpending => {
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const today = toIso(now);
  const days = ["L", "M", "M", "J", "V", "S", "D"].map((letter, i) => {
    const iso = toIso(addDays(monday, i));
    return { iso, letter, amount: spentOn(transactions, iso, iso), isFuture: iso > today };
  });
  const total = spentOn(transactions, toIso(monday), today);
  const previous = spentOn(transactions, toIso(addDays(monday, -7)), toIso(addDays(now, -7)));
  const max = Math.max(...days.map((d) => (d.isFuture ? 0 : d.amount)));
  return { days, total, previous, topIndex: max > 0 ? days.findIndex((d) => !d.isFuture && d.amount === max) : -1 };
};

export interface Insight {
  text: string;
  to?: string;
  action?: string;
}

/** Une seule phrase utile, la plus importante d'abord ; null s'il n'y a rien à dire. */
export const pickInsight = (input: {
  accounts: { id: string; name: string; method_type: string; is_active: boolean; currentBalance: number }[];
  transactions: Transaction[];
  categories: Category[];
  now?: Date;
}): Insight | null => {
  const now = input.now ?? new Date();
  const today = toIso(now);
  const month = today.slice(0, 7);
  const txs = withoutTransfers(input.transactions, input.categories).filter((t) => t.date <= today);

  // Un porte-monnaie ne peut pas être négatif : il manque une entrée ou le solde de départ est faux.
  const negative = input.accounts
    .filter((a) => a.is_active && a.currentBalance < 0 && (a.method_type === "cash" || a.method_type === "mobile_money"))
    .sort((a, b) => a.currentBalance - b.currentBalance)[0];
  if (negative) {
    return {
      text: `Le solde ${negative.name} est négatif : il manque sûrement une entrée d'argent.`,
      to: `/accounts?edit=${negative.id}`,
      action: "Ajuster",
    };
  }

  const ofMonth = txs.filter((t) => t.date.startsWith(month));
  const income = ofMonth.reduce((s, t) => (t.amount > 0 ? s + t.amount : s), 0);
  const expenses = ofMonth.filter((t) => t.amount < 0);
  const spent = expenses.reduce((s, t) => s - t.amount, 0);
  if (income > 0 && spent > income) {
    return { text: `Vous avez dépensé ${formatXAF(spent - income)} de plus que vos revenus ce mois-ci.`, to: "/budget", action: "Voir le budget" };
  }

  const last = txs.reduce((m, t) => (t.date > m ? t.date : m), "");
  if (last) {
    const idle = Math.round((fromIso(today).getTime() - fromIso(last).getTime()) / 86_400_000);
    if (idle >= 3) return { text: `Rien noté depuis ${idle} jours. Une dépense oubliée ?` };
  }

  if (expenses.length >= 3) {
    const byCat = new Map<string, number>();
    expenses.forEach((t) => byCat.set(t.category_id, (byCat.get(t.category_id) ?? 0) - t.amount));
    const [catId, amount] = [...byCat].sort((a, b) => b[1] - a[1])[0];
    const name = input.categories.find((c) => c.id === catId)?.name;
    const share = Math.round((amount / spent) * 100);
    if (name && share >= 40) return { text: `${name} représente ${share} % de vos dépenses du mois.`, to: "/report", action: "Voir le rapport" };
  }
  return null;
};

export type BreakdownMode = "category" | "family";

export interface Slice {
  key: string;
  name: string;
  /** Nom de teinte (`red`, `blue`…) à passer à `categoryColor`. */
  color: string;
  amount: number;
  /** Pourcentage entier ; la somme fait 100. */
  share: number;
}

const FAMILIES: Record<string, { name: string; color: string }> = {
  Essential: { name: "Essentiel", color: "emerald" },
  Desire: { name: "Désir", color: "amber" },
  Savings: { name: "Épargne", color: "blue" },
};

const MAX_SLICES = 6;

/** Dépenses regroupées par rubrique ou par famille, la plus grosse d'abord ; au-delà de six, le reste devient « Autres ». */
export const spendingBreakdown = (transactions: Transaction[], categories: Category[], mode: BreakdownMode): Slice[] => {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const groups = new Map<string, Omit<Slice, "share">>();
  transactions.forEach((t) => {
    if (t.amount >= 0) return;
    const cat = catMap.get(t.category_id);
    const family = cat && FAMILIES[cat.nature];
    const [key, name, color] =
      mode === "family"
        ? [cat?.nature ?? "none", family?.name ?? "Sans famille", family?.color ?? "gray"]
        : [cat?.id ?? "none", cat?.name ?? "Sans rubrique", cat?.color ?? "gray"];
    const g = groups.get(key) ?? { key, name, color, amount: 0 };
    g.amount -= t.amount;
    groups.set(key, g);
  });

  const sorted = [...groups.values()].sort((a, b) => b.amount - a.amount);
  const kept = sorted.length > MAX_SLICES ? sorted.slice(0, MAX_SLICES - 1) : sorted;
  const rest = sorted.slice(kept.length).reduce((s, g) => s + g.amount, 0);

  // Deux rubriques de même teinte seraient illisibles côte à côte : la plus petite prend une teinte libre.
  const used = new Set<string>(rest > 0 ? ["gray"] : []);
  const slices = kept.map((g) => {
    const color = used.has(g.color)
      ? CATEGORY_COLOR_NAMES.find((c) => !used.has(c) && !kept.some((k) => k.color === c)) ?? g.color
      : g.color;
    used.add(color);
    return { ...g, color, share: 0 };
  });
  if (rest > 0) slices.push({ key: "others", name: "Autres", color: "gray", amount: rest, share: 0 });

  const total = slices.reduce((s, g) => s + g.amount, 0);
  const exact = slices.map((g) => (g.amount / total) * 100);
  slices.forEach((g, i) => (g.share = Math.floor(exact[i])));
  const missing = 100 - slices.reduce((s, g) => s + g.share, 0);
  exact
    .map((e, i) => [e - Math.floor(e), i])
    .sort((a, b) => b[0] - a[0])
    .slice(0, total > 0 ? missing : 0)
    .forEach(([, i]) => slices[i].share++);
  return slices;
};

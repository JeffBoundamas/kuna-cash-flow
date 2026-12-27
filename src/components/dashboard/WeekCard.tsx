import Money from "@/components/Money";
import { cn } from "@/lib/utils";
import type { WeekSpending } from "@/lib/insights";
import { fromIso } from "@/lib/dates";
import { formatXAF } from "@/lib/currency";

const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

const comparison = ({ total, previous }: WeekSpending): string | null => {
  if (previous === 0 || total === 0) return null;
  const pct = Math.round(((total - previous) / previous) * 100);
  if (pct === 0) return "Autant que la semaine dernière à ce stade";
  // Au-delà du double, un pourcentage ne parle plus.
  if (pct >= 100) return `${formatXAF(total - previous)} de plus que la semaine dernière à ce stade`;
  return `${Math.abs(pct)} % de ${pct < 0 ? "moins" : "plus"} que la semaine dernière à ce stade`;
};

const WeekCard = ({ week }: { week: WeekSpending }) => {
  const max = Math.max(...week.days.map((d) => d.amount), 1);
  const note =
    comparison(week) ??
    (week.topIndex >= 0 ? `Plus grosse journée : ${DAYS[week.topIndex]}` : "Rien de noté cette semaine.");
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-sm font-medium text-muted-foreground font-sans">Dépenses de la semaine</h2>
      <p className="mt-0.5 text-3xl"><Money amount={week.total} unit /></p>
      <ul className="mt-5 grid grid-cols-7 gap-2">
        {week.days.map((d, i) => (
          <li key={d.iso} className="flex flex-col items-center gap-2">
            <span className="sr-only">
              {DAYS[i]} {fromIso(d.iso).getDate()} : {d.isFuture ? "à venir" : formatXAF(d.amount)}
            </span>
            <div className="flex h-24 w-full items-end justify-center" aria-hidden>
              <div
                className={cn("w-full max-w-[30px] rounded-md", i === week.topIndex ? "bg-primary" : d.amount > 0 ? "bg-chart-soft" : "bg-muted")}
                style={{ height: d.amount > 0 && !d.isFuture ? `${Math.max(10, (d.amount / max) * 100)}%` : "4px" }}
              />
            </div>
            <span className={cn("text-xs", i === week.topIndex ? "font-semibold text-foreground" : "text-muted-foreground")} aria-hidden>
              {d.letter}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">{note}</p>
    </section>
  );
};

export default WeekCard;

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Money from "@/components/Money";
import BreakdownToggle from "@/components/dashboard/BreakdownToggle";
import MonthPicker from "@/components/dashboard/MonthPicker";
import SpendingDonut from "@/components/dashboard/SpendingDonut";
import { accountIcon, fitted, type HomeProps } from "@/components/dashboard/home";
import { categoryColor } from "@/lib/category-visuals";
import { cn } from "@/lib/utils";

/** Accueil « Grand donut » : ce qu'on a, ce qui est entré et sorti, puis où part l'argent. */
const HomeDonut = (p: HomeProps) => {
  const [selected, setSelected] = useState<string | null>(null);
  const slice = p.slices.find((s) => s.key === selected);
  const shown = slice?.amount ?? p.spent;
  // Une seule colonne quand un montant à sept chiffres ne laisserait plus de place au nom.
  const twoColumns = p.slices.every((s) => s.amount < 1_000_000);

  return (
    <>
      <section className="px-5 text-center" aria-label="Solde total">
        <p className="text-[15px] text-muted-foreground">J'ai en tout</p>
        <Money amount={p.totalBalance} unit className={cn("block text-[2.7rem] leading-[1.05]", p.totalBalance < 0 && "text-destructive")} />
      </section>

      <section className="px-5 pt-2" aria-label="Entrées et dépenses du mois">
        <div className="-mb-1 grid grid-cols-2 divide-x divide-border border-y border-border">
          {([["income", "Reçu", p.income, ArrowDownLeft, "text-income"], ["expense", "Dépensé", p.spent, ArrowUpRight, "text-destructive"]] as const).map(
            ([nature, label, amount, Icon, color]) => (
              <button key={nature} onClick={() => p.onOpenMovements(nature)} className="flex min-h-[58px] flex-col items-center justify-center">
                <span className="flex items-center gap-1 text-sm">
                  <Icon className={cn("h-4 w-4", color)} strokeWidth={2.5} />
                  {label}
                </span>
                <Money amount={nature === "income" ? amount : -amount} signed className={cn("text-[1.35rem] leading-tight", color)} />
              </button>
            )
          )}
        </div>
        <MonthPicker month={p.month} max={p.currentMonth} onChange={p.onMonthChange} />
        <div className="mt-1">
          <SpendingDonut slices={p.slices} size={326} thickness={56} selected={slice?.key ?? null} onSelect={setSelected} icons>
            <span className="text-[15px] text-muted-foreground">{slice?.name ?? "Dépensé ce mois"}</span>
            <Money amount={shown} className={cn("leading-none", fitted(shown, ["text-[3.3rem]", "text-[2.7rem]", "text-[2.2rem]"]))} />
            <span className="mt-1 text-[15px] font-medium">
              {slice ? `${slice.share} % des dépenses` : "FCFA"}
            </span>
          </SpendingDonut>
        </div>
        <div className="mt-4"><BreakdownToggle mode={p.mode} onChange={p.onModeChange} /></div>
        {p.slices.length === 0 ? (
          <p className="py-5 text-center text-[15px] text-muted-foreground">Aucune dépense notée ce mois-ci.</p>
        ) : (
          <ul className={cn("mt-2 grid gap-x-6", twoColumns && "min-[370px]:grid-cols-2")}>
            {p.slices.map((s, i) => (
              <li key={s.key} className={cn(i > 0 && "border-t border-border", i === 1 && twoColumns && "min-[370px]:border-t-0")}>
                <button
                  onClick={() => setSelected(selected === s.key ? null : s.key)}
                  aria-pressed={selected === s.key}
                  className="flex min-h-11 w-full items-center gap-2 text-left"
                >
                  <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ backgroundColor: categoryColor(s.color) }} />
                  <span className="min-w-0 flex-1 text-sm leading-tight">{s.name}</span>
                  <Money amount={s.amount} className="text-base" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-5 bg-hero text-hero-foreground md:mx-5 md:overflow-hidden md:rounded-xl" aria-label="Mes comptes">
        <svg className="block h-3.5 w-full bg-action" aria-hidden>
          <defs>
            <pattern id="kuna-dents" width="20" height="14" patternUnits="userSpaceOnUse">
              <path d="M0 14L10 0L20 14Z" fill="hsl(var(--hero))" />
            </pattern>
          </defs>
          <rect width="100%" height="14" fill="url(#kuna-dents)" />
        </svg>
        <div className="px-5 pb-4 pt-3">
          <h2 className="pb-1 text-2xl font-semibold">Mes comptes</h2>
          <ul>
            {p.accounts.map((a) => {
              const Icon = accountIcon(a.method_type);
              return (
                <li key={a.id} className="border-t border-hero-foreground/20">
                  <button onClick={p.onOpenAccounts} className="flex min-h-11 w-full items-center gap-3 text-left text-base">
                    <Icon className="h-[18px] w-[18px] text-action" />
                    <span className="min-w-0 flex-1 truncate">{a.name}</span>
                    <Money amount={a.currentBalance} className={cn("text-lg", a.currentBalance < 0 && "text-hero-negative")} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
};

export default HomeDonut;

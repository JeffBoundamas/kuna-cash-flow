import { useState } from "react";
import Money from "@/components/Money";
import Teeth from "@/components/Teeth";
import { HeroFigures, QuickActions } from "@/components/dashboard/HomeHero";
import BreakdownToggle from "@/components/dashboard/BreakdownToggle";
import MonthPicker from "@/components/dashboard/MonthPicker";
import SpendingDonut from "@/components/dashboard/SpendingDonut";
import { accountIcon, fitted, type HomeProps } from "@/components/dashboard/home";
import { categoryColor } from "@/lib/category-visuals";
import { cn } from "@/lib/utils";

/** Accueil « Grand donut » : le solde et les gestes courants, puis la question de Kuna et sa réponse en grand. */
const HomeDonut = (p: HomeProps) => {
  const [selected, setSelected] = useState<string | null>(null);
  const slice = p.slices.find((s) => s.key === selected);
  const shown = slice?.amount ?? p.spent;
  // Une seule colonne quand un montant à sept chiffres ne laisserait plus de place au nom.
  const twoColumns = p.slices.every((s) => s.amount < 1_000_000);

  return (
    <>
      <section className="bg-hero px-5 pb-2 text-hero-foreground md:mx-5 md:rounded-t-xl" aria-label="Solde">
        <HeroFigures {...p} />
      </section>
      <div className="md:mx-5"><Teeth /></div>
      <div className="px-5 pt-4"><QuickActions onOpenReport={p.onOpenReport} /></div>

      <section className="px-5 pt-2" aria-label="Dépenses du mois">
        <h2 className="pt-4 text-center text-[1.75rem] font-semibold leading-tight text-primary">Où est passé l'argent ?</h2>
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

      <section className="mt-6 px-5" aria-labelledby="mes-comptes">
        <div className="flex items-center justify-between">
          <h2 id="mes-comptes" className="text-2xl font-semibold text-primary">Mes comptes</h2>
          <button onClick={p.onOpenAccounts} className="-mr-2 min-h-11 px-2 font-semibold text-primary">Tout voir</button>
        </div>
        <ul className="divide-y divide-border">
          {p.accounts.map((a) => {
            const Icon = accountIcon(a.method_type);
            return (
              <li key={a.id}>
                <button onClick={p.onOpenAccounts} className="flex min-h-12 w-full items-center gap-3 text-left text-base">
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="min-w-0 flex-1 truncate">{a.name}</span>
                  <Money amount={a.currentBalance} className={cn("text-lg", a.currentBalance < 0 && "text-destructive")} />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
};

export default HomeDonut;

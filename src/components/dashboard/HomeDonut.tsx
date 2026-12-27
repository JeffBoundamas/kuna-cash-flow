import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Money from "@/components/Money";
import BreakdownToggle from "@/components/dashboard/BreakdownToggle";
import MonthPicker from "@/components/dashboard/MonthPicker";
import SpendingDonut from "@/components/dashboard/SpendingDonut";
import { accountIcon, fitted, type HomeProps } from "@/components/dashboard/home";
import { categoryColor } from "@/lib/category-visuals";
import { cn } from "@/lib/utils";

/** Accueil « Grand donut » : d'abord où part l'argent, puis ce qu'il en reste et où. */
const HomeDonut = (p: HomeProps) => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string | null>(null);
  const slice = p.slices.find((s) => s.key === selected);
  const shown = slice?.amount ?? p.spent;
  // Une seule colonne quand un montant à sept chiffres ne laisserait plus de place au nom.
  const twoColumns = p.slices.every((s) => s.amount < 1_000_000);

  return (
    <>
      <section className="px-5 pt-1" aria-label="Dépenses du mois">
        <MonthPicker month={p.month} max={p.currentMonth} onChange={p.onMonthChange} />
        <div className="mt-1">
          <SpendingDonut slices={p.slices} size={326} thickness={56} selected={slice?.key ?? null} onSelect={setSelected} icons>
            <span className="text-[15px] text-muted-foreground">{slice?.name ?? "Dépensé ce mois"}</span>
            <Money amount={shown} className={cn("leading-none", fitted(shown, ["text-[3.3rem]", "text-[2.7rem]", "text-[2.2rem]"]))} />
            <span className="mt-1 text-[15px] font-medium">
              {slice ? `${slice.share} % des dépenses` : p.income > 0 ? <>sur <Money amount={p.income} className="font-sans font-medium" /> reçus</> : "FCFA"}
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
          <p>J'ai en tout</p>
          <Money amount={p.totalBalance} unit className="block text-[2.7rem] leading-tight" />
          <ul className="mt-2">
            {p.accounts.map((a) => {
              const Icon = accountIcon(a.method_type);
              return (
                <li key={a.id} className="border-t border-hero-foreground/20">
                  <button onClick={() => navigate("/portfolio")} className="flex min-h-11 w-full items-center gap-3 text-left text-base">
                    <Icon className="h-[18px] w-[18px] text-action" />
                    <span className="min-w-0 flex-1 truncate">{a.name}</span>
                    <Money amount={a.currentBalance} className="text-lg" />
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

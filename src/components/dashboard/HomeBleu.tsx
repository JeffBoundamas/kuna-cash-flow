import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChartColumn, Minus, Plus } from "lucide-react";
import BrandPattern from "@/components/BrandPattern";
import Money from "@/components/Money";
import BreakdownToggle from "@/components/dashboard/BreakdownToggle";
import MonthPicker from "@/components/dashboard/MonthPicker";
import SpendingDonut from "@/components/dashboard/SpendingDonut";
import { accountIcon, fitted, type HomeProps } from "@/components/dashboard/home";
import { useQuickAdd } from "@/contexts/QuickAddContext";
import { categoryColor } from "@/lib/category-visuals";
import { cn } from "@/lib/utils";

/** Accueil « Bleu et corail » : le solde et les gestes courants d'abord, puis la répartition. */
const HomeBleu = (p: HomeProps) => {
  const navigate = useNavigate();
  const quickAdd = useQuickAdd();
  const [selected, setSelected] = useState<string | null>(null);
  const slice = p.slices.find((s) => s.key === selected);
  const shown = slice?.amount ?? p.spent;

  const actions = [
    { label: "Dépense", icon: Minus, onClick: () => quickAdd("expense"), strong: true },
    { label: "Revenu", icon: Plus, onClick: () => quickAdd("income") },
    { label: "Transfert", icon: ArrowLeftRight, onClick: () => quickAdd("transfer") },
    { label: "Rapport", icon: ChartColumn, onClick: () => navigate("/report") },
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-hero px-5 pb-11 pt-2 text-hero-foreground md:mx-5 md:rounded-xl" aria-label="Solde">
        <BrandPattern className="absolute inset-y-0 right-0 opacity-[0.16]" />
        <div className="relative">
          <p className="text-[17px] font-semibold">Bonjour{p.firstName ? ` ${p.firstName}` : ""}</p>
          <p className="mt-3 text-[15px] opacity-85">Solde total</p>
          <Money amount={p.totalBalance} unit className="block text-[3.3rem] leading-[1.05]" />
          <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
            <span className="flex items-center gap-1.5">
              <ArrowDownLeft className="h-4 w-4" strokeWidth={2.5} />
              <Money amount={p.income} className="font-sans" /> reçus
            </span>
            <span className="flex items-center gap-1.5">
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
              <Money amount={p.spent} className="font-sans" /> dépensés
            </span>
          </p>
        </div>
      </section>

      <div className="relative -mt-6 rounded-t-[22px] bg-background px-5 pt-4 md:mt-4">
        <ul className="grid grid-cols-4">
          {actions.map(({ label, icon: Icon, onClick, strong }) => (
            <li key={label}>
              <button onClick={onClick} className="mx-auto flex w-full flex-col items-center gap-1.5 text-sm font-medium">
                <span className={cn("grid h-[54px] w-[54px] place-items-center rounded-2xl", strong ? "bg-action text-action-foreground" : "bg-secondary text-primary")}>
                  <Icon className="h-6 w-6" />
                </span>
                {label}
              </button>
            </li>
          ))}
        </ul>

        <section className="mt-6" aria-labelledby="ou-part">
          <h2 id="ou-part" className="text-2xl font-semibold text-primary">Où part l'argent</h2>
          <div className="-mx-3"><MonthPicker month={p.month} max={p.currentMonth} onChange={p.onMonthChange} /></div>
          <BreakdownToggle mode={p.mode} onChange={p.onModeChange} />
          <div className="mt-4 flex items-center gap-4">
            <div className="w-[44%] max-w-[190px] flex-shrink-0">
              <SpendingDonut slices={p.slices} size={158} thickness={27} selected={slice?.key ?? null} onSelect={setSelected}>
                <Money amount={shown} className={cn("leading-none", fitted(shown, ["text-2xl", "text-xl", "text-[17px]"]))} />
                <span className="mx-auto max-w-[5.5rem] text-xs leading-tight text-muted-foreground">{slice?.name ?? "dépensés"}</span>
              </SpendingDonut>
            </div>
            {p.slices.length === 0 ? (
              <p className="text-[15px] text-muted-foreground">Aucune dépense notée ce mois-ci.</p>
            ) : (
              <ul className="min-w-0 flex-1">
                {p.slices.map((s) => (
                  <li key={s.key}>
                    <button
                      onClick={() => setSelected(selected === s.key ? null : s.key)}
                      aria-pressed={selected === s.key}
                      className="flex min-h-[30px] w-full items-center gap-2 text-left text-[14.5px] leading-tight"
                    >
                      <span className="h-[11px] w-[11px] flex-shrink-0 rounded-[3px]" style={{ backgroundColor: categoryColor(s.color) }} />
                      <span className="min-w-0 flex-1">{s.name}</span>
                      <span className="whitespace-nowrap font-semibold">{s.share} %</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="mt-5" aria-labelledby="mes-comptes">
          <div className="flex items-center justify-between">
            <h2 id="mes-comptes" className="text-2xl font-semibold text-primary">Mes comptes</h2>
            <button onClick={() => navigate("/portfolio")} className="-mr-2 min-h-11 px-2 font-semibold text-primary">Tout voir</button>
          </div>
          <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 scrollbar-hide">
            {p.accounts.map((a) => {
              const Icon = accountIcon(a.method_type);
              return (
                <button key={a.id} onClick={() => navigate("/portfolio")} className="min-w-[128px] flex-shrink-0 rounded-[14px] bg-secondary p-3 text-left">
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="mt-2 block text-sm">{a.name}</span>
                  <Money amount={a.currentBalance} className={cn("text-xl", a.currentBalance < 0 && "text-destructive")} />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
};

export default HomeBleu;

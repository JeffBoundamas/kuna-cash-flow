import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChartColumn, Minus, Plus } from "lucide-react";
import Money from "@/components/Money";
import type { HomeProps } from "@/components/dashboard/home";
import { useQuickAdd } from "@/contexts/QuickAddContext";
import { cn } from "@/lib/utils";

/** Ce qu'on veut savoir en arrivant, dans tous les habillages : combien j'ai, combien j'ai reçu, combien j'ai dépensé. */
export const HeroFigures = (p: HomeProps) => (
  <div className="relative">
    {p.firstName && <p className="text-[17px] font-semibold">Bonjour {p.firstName}</p>}
    <p className="pt-2 text-[15px] opacity-85">Solde total</p>
    <Money amount={p.totalBalance} unit className="block text-[3.3rem] leading-[1.05]" />
    <div className="-ml-2 mt-1 flex flex-wrap gap-x-3">
      <button onClick={() => p.onOpenMovements("income")} className="flex min-h-11 items-center gap-1.5 px-2 text-[15px]">
        <ArrowDownLeft className="h-[18px] w-[18px]" strokeWidth={2.5} />
        <Money amount={p.income} className="text-xl" /> reçus
      </button>
      <button onClick={() => p.onOpenMovements("expense")} className="flex min-h-11 items-center gap-1.5 px-2 text-[15px]">
        <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
        <Money amount={p.spent} className="text-xl" /> dépensés
      </button>
    </div>
  </div>
);

export const QuickActions = ({ onOpenReport }: Pick<HomeProps, "onOpenReport">) => {
  const quickAdd = useQuickAdd();
  const actions = [
    { label: "Dépense", icon: Minus, onClick: () => quickAdd("expense"), strong: true },
    { label: "Revenu", icon: Plus, onClick: () => quickAdd("income") },
    { label: "Transfert", icon: ArrowLeftRight, onClick: () => quickAdd("transfer") },
    { label: "Rapport", icon: ChartColumn, onClick: onOpenReport },
  ];
  return (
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
  );
};

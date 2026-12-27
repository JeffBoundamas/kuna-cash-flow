import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Money from "@/components/Money";

interface BalanceCardProps {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
}

const BalanceCard = ({ totalBalance, monthlyIncome, monthlyExpenses }: BalanceCardProps) => (
  <section className="rounded-3xl bg-forest p-6 text-forest-foreground animate-fade-in">
    <p className="text-sm opacity-75">Solde total</p>
    <p className="mt-1 text-[2.35rem] font-semibold leading-tight tracking-tight">
      <Money amount={totalBalance} />
    </p>
    <dl className="mt-6 grid grid-cols-2 gap-2 border-t border-forest-foreground/15 pt-4">
      <div>
        <dt className="flex items-center gap-1.5 text-xs opacity-75">
          <ArrowDownLeft className="h-3.5 w-3.5" />
          Entrées du mois
        </dt>
        <dd className="mt-0.5 text-base font-semibold"><Money amount={monthlyIncome} /></dd>
      </div>
      <div>
        <dt className="flex items-center gap-1.5 text-xs opacity-75">
          <ArrowUpRight className="h-3.5 w-3.5" />
          Dépenses du mois
        </dt>
        <dd className="mt-0.5 text-base font-semibold"><Money amount={monthlyExpenses} /></dd>
      </div>
    </dl>
  </section>
);

export default BalanceCard;

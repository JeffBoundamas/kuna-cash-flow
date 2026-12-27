import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import EditTransactionSheet from "@/components/transactions/EditTransactionSheet";
import TransactionRow from "@/components/transactions/TransactionRow";
import { dayLabel } from "@/lib/dates";
import type { Transaction, Category } from "@/lib/types";

interface Props {
  transactions: Transaction[];
  categories: Category[];
}

const RecentTransactions = ({ transactions, categories }: Props) => {
  const navigate = useNavigate();
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const recent = transactions.slice(0, 5);

  return (
    <section className="min-w-0 animate-fade-in">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Derniers mouvements</h2>
        <button onClick={() => navigate("/transactions")} className="-mr-2 inline-flex min-h-11 items-center gap-0.5 px-2 text-sm font-semibold text-primary">
          Tout voir
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      {recent.length === 0 ? (
        <p className="rounded-3xl bg-card p-6 text-sm text-muted-foreground">
          Aucun mouvement pour l'instant. Touchez + pour noter votre première dépense.
        </p>
      ) : (
        <div className="divide-y divide-border/70 overflow-hidden rounded-3xl bg-card">
          {recent.map((tx) => (
            <button key={tx.id} onClick={() => setEditTx(tx)} className="block w-full text-left transition-colors active:bg-muted/60">
              <TransactionRow tx={tx} category={catMap.get(tx.category_id)} detail={dayLabel(tx.date, undefined, "short")} />
            </button>
          ))}
        </div>
      )}
      <EditTransactionSheet open={!!editTx} onOpenChange={(o) => { if (!o) setEditTx(null); }} transaction={editTx} />
    </section>
  );
};

export default RecentTransactions;

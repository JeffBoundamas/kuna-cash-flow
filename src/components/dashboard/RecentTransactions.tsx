import { useState } from "react";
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
  // Dans l'ordre de saisie : ce qu'on vient de noter se voit tout de suite, même avec une date plus ancienne.
  const recent = [...transactions]
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <section className="min-w-0">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-primary">Notés récemment</h2>
        <button onClick={() => navigate("/transactions")} className="-mr-2 min-h-11 px-2 font-semibold text-primary">
          Tout voir
        </button>
      </div>
      {recent.length === 0 ? (
        <p className="py-4 text-[15px] text-muted-foreground">
          Aucun mouvement pour l'instant. Touchez + pour noter votre première dépense.
        </p>
      ) : (
        <div className="divide-y divide-border">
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

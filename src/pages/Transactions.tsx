import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ChartColumn, MessageSquare, Search } from "lucide-react";
import Money from "@/components/Money";
import TransactionRow from "@/components/transactions/TransactionRow";
import { dayLabel } from "@/lib/dates";
import { useAllTransactions, useDeleteTransaction } from "@/hooks/use-transactions";
import { useCategories } from "@/hooks/use-categories";
import { usePaymentMethodsWithBalance } from "@/hooks/use-payment-methods-with-balance";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import AddTransactionSheet from "@/components/transactions/AddTransactionSheet";
import { usePendingSmsCount } from "@/hooks/use-sms-imports";
import EditTransactionSheet from "@/components/transactions/EditTransactionSheet";
import SwipeableRow from "@/components/transactions/SwipeableRow";
import TransactionFilterBar, { emptyFilters, type TransactionFilters } from "@/components/transactions/TransactionFilterBar";
import { toast } from "@/hooks/use-toast";
import type { Transaction } from "@/lib/types";

/** Compte d'une opération ; `account_id` ne sert plus que pour les anciennes. */
const accountOf = (t: Transaction): string => t.payment_method_id ?? t.account_id ?? "";

const Transactions = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState<TransactionFilters>(emptyFilters);

  const { data: transactions = [], isLoading } = useAllTransactions();
  const { data: categories = [] } = useCategories();
  const { data: accounts = [] } = usePaymentMethodsWithBalance();
  const deleteTx = useDeleteTransaction();
  const { data: pendingSmsCount = 0 } = usePendingSmsCount();

  const catMap = useMemo(() => new Map(categories.map(c => [c.id, c])), [categories]);
  const activeAccounts = useMemo(() => accounts.filter((a) => a.is_active).sort((a, b) => a.sort_order - b.sort_order), [accounts]);
  const transferIds = useMemo(() => new Set(categories.filter((c) => c.name === "Transfert interne").map((c) => c.id)), [categories]);
  const accMap = useMemo(() => new Map(accounts.map(a => [a.id, a])), [accounts]);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      // Nature filter
      if (filters.nature === "income" && t.amount <= 0) return false;
      if (filters.nature === "expense" && t.amount >= 0) return false;

      // Search by label, note, amount, or category
      if (search) {
        const q = search.toLowerCase();
        const cat = catMap.get(t.category_id);
        const matchesSearch =
          t.label.toLowerCase().includes(q) ||
          cat?.name.toLowerCase().includes(q) ||
          (t.sms_reference && t.sms_reference.toLowerCase().includes(q)) ||
          String(Math.abs(t.amount)).includes(q);
        if (!matchesSearch) return false;
      }

      // Date range filter
      if (filters.dateFrom && t.date < filters.dateFrom) return false;
      if (filters.dateTo && t.date > filters.dateTo) return false;

      // Category filter
      if (filters.categoryId && t.category_id !== filters.categoryId) return false;

      // Account filter
      if (filters.accountId && accountOf(t) !== filters.accountId) return false;

      return true;
    });
  }, [search, transactions, catMap, filters]);

  const sorted = useMemo(() =>
    [...filtered].sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)),
    [filtered]
  );

  const grouped = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    sorted.forEach((t) => {
      if (!groups[t.date]) groups[t.date] = [];
      groups[t.date].push(t);
    });
    return groups;
  }, [sorted]);

  const handleDelete = useCallback(async (tx: Transaction) => {
    try {
      await deleteTx.mutateAsync({ id: tx.id });
      toast({ title: "Transaction supprimée" });
    } catch {
      toast({ title: "Erreur lors de la suppression", variant: "destructive" });
    }
  }, [deleteTx]);

  const isFiltered = !!search || filters.nature !== "all" || !!filters.accountId;

  return (
    <div className="px-4 lg:px-6 pt-2 space-y-4 pb-24 lg:pb-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Mouvements</h1>
        <div className="-mr-2 flex items-center">
          <button
            onClick={() => navigate("/sms-import")}
            aria-label={pendingSmsCount > 0 ? `Importer des SMS, ${pendingSmsCount} en attente` : "Importer des SMS"}
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-primary active:bg-muted"
          >
            <MessageSquare className="h-5 w-5" />
            {pendingSmsCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                {pendingSmsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => navigate("/report")}
            aria-label="Rapports"
            className="flex h-11 w-11 items-center justify-center rounded-full text-primary active:bg-muted"
          >
            <ChartColumn className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Comptes : toucher pour n'afficher que ses mouvements */}
      {activeAccounts.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
          {activeAccounts.map((acc) => {
            const selected = filters.accountId === acc.id;
            return (
              <button
                key={acc.id}
                aria-pressed={selected}
                onClick={() => setFilters({ ...filters, accountId: selected ? "" : acc.id })}
                className={cn(
                  "min-w-[132px] flex-shrink-0 rounded-2xl px-4 py-3 text-left transition-colors",
                  selected ? "bg-forest text-forest-foreground" : "bg-card"
                )}
              >
                <span className={cn("block truncate text-xs", selected ? "opacity-75" : "text-muted-foreground")}>{acc.name}</span>
                <Money
                  amount={acc.currentBalance}
                  className={cn("text-[15px] font-semibold", !selected && acc.currentBalance < 0 && "text-destructive")}
                />
              </button>
            );
          })}
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <input
          type="search"
          aria-label="Rechercher un mouvement"
          placeholder="Libellé, montant, catégorie"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-input bg-card py-3 pl-12 pr-4 text-base placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <TransactionFilterBar filters={filters} onChange={setFilters} />

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 w-full rounded-3xl" />)}
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-3xl bg-card p-6 text-center">
          <p className="text-[15px]">
            {transactions.length === 0 ? "Aucun mouvement pour l'instant." : "Aucun mouvement ne correspond."}
          </p>
          {transactions.length === 0 ? (
            <button onClick={() => setShowAdd(true)} className="mt-2 min-h-11 text-sm font-semibold text-primary">Noter une dépense</button>
          ) : (
            <button onClick={() => { setSearch(""); setFilters(emptyFilters); }} className="mt-2 min-h-11 text-sm font-semibold text-primary">
              Tout afficher
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {isFiltered && (
            <p className="text-sm text-muted-foreground">
              {sorted.length} mouvement{sorted.length > 1 ? "s" : ""}
            </p>
          )}
          {Object.entries(grouped).map(([date, txs]) => {
            const expenses = txs.filter((t) => t.amount < 0 && !transferIds.has(t.category_id));
            const spent = expenses.reduce((s, t) => s + t.amount, 0);
            return (
              <section key={date}>
                <div className="mb-2 flex items-baseline justify-between px-1">
                  <h2 className="text-sm font-semibold font-sans">{dayLabel(date)}</h2>
                  {expenses.length > 1 && <Money amount={spent} className="text-sm text-muted-foreground" />}
                </div>
                <div className="divide-y divide-border/70 overflow-hidden rounded-3xl bg-card">
                  {txs.map((tx) => (
                    <SwipeableRow key={tx.id} onDelete={() => handleDelete(tx)} onTap={() => setEditTx(tx)}>
                      <TransactionRow tx={tx} category={catMap.get(tx.category_id)} detail={accMap.get(accountOf(tx))?.name} />
                    </SwipeableRow>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <AddTransactionSheet open={showAdd} onOpenChange={setShowAdd} />
      <EditTransactionSheet
        open={!!editTx}
        onOpenChange={(open) => { if (!open) setEditTx(null); }}
        transaction={editTx}
      />
    </div>
  );
};

export default Transactions;

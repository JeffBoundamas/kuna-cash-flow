import { useState, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChartColumn, MessageSquare, Search, X } from "lucide-react";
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
import BrandPattern from "@/components/BrandPattern";
import Teeth from "@/components/Teeth";
import TransactionFilterBar, { emptyFilters, type TransactionFilters } from "@/components/transactions/TransactionFilterBar";
import { spendingBreakdown, withoutTransfers } from "@/lib/insights";
import { categoryColor } from "@/lib/category-visuals";
import { toIso } from "@/lib/dates";
import { useSkin } from "@/lib/skins";
import { toast } from "@/hooks/use-toast";
import type { Transaction } from "@/lib/types";

/** Compte d'une opération ; `account_id` ne sert plus que pour les anciennes. */
const accountOf = (t: Transaction): string => t.payment_method_id ?? t.account_id ?? "";

const iconButton = "flex h-11 w-11 items-center justify-center rounded-full";

const Transactions = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const skin = useSkin();
  const blue = skin === "bleu";
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState<TransactionFilters>(() => {
    const type = params.get("type");
    return type === "income" || type === "expense" ? { ...emptyFilters, nature: type } : emptyFilters;
  });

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

  const currentMonth = toIso(new Date()).slice(0, 7);
  const monthTxs = useMemo(
    () => withoutTransfers(transactions, categories).filter((t) => t.date.startsWith(currentMonth)),
    [transactions, categories, currentMonth]
  );
  const slices = useMemo(() => spendingBreakdown(monthTxs, categories, "category"), [monthTxs, categories]);
  const monthSpent = slices.reduce((sum, x) => sum + x.amount, 0);
  const monthIncome = monthTxs.reduce((sum, t) => (t.amount > 0 ? sum + t.amount : sum), 0);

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
    <div className="pb-24 lg:mx-auto lg:max-w-2xl lg:pb-8">
      <div className={cn("relative overflow-hidden bg-hero px-5 pt-1 text-hero-foreground md:mx-5 md:rounded-t-xl", blue ? "pb-5" : "pb-4")}>
        {blue && <BrandPattern className="absolute inset-y-0 right-0 opacity-[0.16]" />}
        <header className="relative flex items-center justify-between">
          <h1 className="text-[2.1rem] font-semibold leading-tight">Mouvements</h1>
          <div className="-mr-2.5 flex items-center">
            <button
              onClick={() => { if (searching) setSearch(""); setSearching(!searching); }}
              aria-label={searching ? "Fermer la recherche" : "Rechercher"}
              aria-expanded={searching}
              className={iconButton}
            >
              {searching ? <X className="h-[22px] w-[22px]" /> : <Search className="h-[22px] w-[22px]" />}
            </button>
            <button
              onClick={() => navigate("/sms-import")}
              aria-label={pendingSmsCount > 0 ? `Importer des SMS, ${pendingSmsCount} en attente` : "Importer des SMS"}
              className={cn(iconButton, "relative")}
            >
              <MessageSquare className="h-[22px] w-[22px]" />
              {pendingSmsCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold text-destructive-foreground">
                  {pendingSmsCount}
                </span>
              )}
            </button>
            <button onClick={() => navigate("/report")} aria-label="Rapport" className={iconButton}>
              <ChartColumn className="h-[22px] w-[22px]" />
            </button>
          </div>
        </header>

        {searching && (
          <input
            type="search"
            autoFocus
            aria-label="Rechercher un mouvement"
            placeholder="Libellé, montant, rubrique"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="relative mt-2 w-full rounded-lg border border-input bg-background px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        )}

        <div className="relative mt-3"><TransactionFilterBar filters={filters} onChange={setFilters} /></div>
      </div>

      {!blue && <div className="md:mx-5"><Teeth /></div>}

      <div className="px-5 pt-4">
        {slices.length > 0 && (
          <div className="mb-4">
            <div className="flex h-5 gap-0.5" aria-hidden>
              {slices.map((x) => <div key={x.key} style={{ flex: x.amount, backgroundColor: categoryColor(x.color) }} />)}
            </div>
            <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-[15px]">
              <span>Ce mois-ci</span>
              <span>
                <Money amount={monthSpent} className="font-sans text-destructive" /> dépensés, <Money amount={monthIncome} className="font-sans text-income" /> reçus
              </span>
            </p>
          </div>
        )}

      {/* Comptes : toucher pour n'afficher que ses mouvements */}
      {activeAccounts.length > 0 && (
        <div className="-mx-5 mb-5 flex gap-2 overflow-x-auto px-5 scrollbar-hide">
          {activeAccounts.map((acc) => {
            const selected = filters.accountId === acc.id;
            return (
              <button
                key={acc.id}
                aria-pressed={selected}
                onClick={() => setFilters({ ...filters, accountId: selected ? "" : acc.id })}
                className={cn("min-w-[112px] flex-shrink-0 rounded-lg px-3 py-2 text-left", selected ? "bg-hero text-hero-foreground" : "bg-secondary")}
              >
                <span className="block truncate text-[13px]">{acc.name}</span>
                <Money amount={acc.currentBalance} className={cn("text-lg leading-tight", !selected && acc.currentBalance < 0 && "text-destructive")} />
              </button>
            );
          })}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
        </div>
      ) : sorted.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-[15px]">
            {transactions.length === 0 ? "Aucun mouvement pour l'instant." : "Aucun mouvement ne correspond."}
          </p>
          {transactions.length === 0 ? (
            <button onClick={() => setShowAdd(true)} className="mt-2 min-h-11 text-sm font-semibold text-primary">Noter une dépense</button>
          ) : (
            <button onClick={() => { setSearch(""); setSearching(false); setFilters(emptyFilters); }} className="mt-2 min-h-11 text-sm font-semibold text-primary">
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
                <div className="flex items-baseline justify-between border-b border-border pb-1.5">
                  <h2 className="text-[1.3rem] font-semibold text-primary">{dayLabel(date)}</h2>
                  {expenses.length > 1 && <Money amount={spent} className="font-sans font-medium text-muted-foreground" />}
                </div>
                <div className="divide-y divide-border">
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
      </div>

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

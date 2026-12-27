import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import HomeBleu from "@/components/dashboard/HomeBleu";
import HomeDonut from "@/components/dashboard/HomeDonut";
import TransactionRow from "@/components/transactions/TransactionRow";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ToastAction } from "@/components/ui/toast";
import { QuickAddContext, type QuickAddKind } from "@/contexts/QuickAddContext";
import { toast } from "@/hooks/use-toast";
import { categoryColor } from "@/lib/category-visuals";
import { dayLabel, toIso } from "@/lib/dates";
import { DEMO_PROFILES, demoAccounts, demoCategories, demoTransactions, newDemoEntry, type DemoProfileId } from "@/lib/demo";
import { spendingBreakdown, type BreakdownMode } from "@/lib/insights";
import { useSkin } from "@/lib/skins";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/lib/types";

const SIGN_UP = "/auth?mode=register";
const catMap = new Map(demoCategories.map((c) => [c.id, c]));

/** Essai sans compte : tout vit dans l'état de cette page et disparaît quand on la quitte. */
const DemoHome = ({ profile }: { profile: DemoProfileId }) => {
  const navigate = useNavigate();
  const skin = useSkin();
  const currentMonth = toIso(new Date()).slice(0, 7);
  const [transactions, setTransactions] = useState<Transaction[]>(() => demoTransactions(profile));
  const [month, setMonth] = useState(currentMonth);
  const [mode, setMode] = useState<BreakdownMode>("category");
  const [adding, setAdding] = useState<"expense" | "income" | null>(null);
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [category, setCategory] = useState("Alimentation");
  const [accountId, setAccountId] = useState("a0");

  const accounts = useMemo(() => demoAccounts(profile, transactions), [profile, transactions]);
  const ofMonth = useMemo(() => transactions.filter((t) => t.date.startsWith(month)), [transactions, month]);
  const slices = useMemo(() => spendingBreakdown(ofMonth, demoCategories, mode), [ofMonth, mode]);
  const recent = useMemo(
    () => [...transactions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5),
    [transactions]
  );

  const needsAccount = useCallback(() => {
    toast({
      title: "Cette partie s'ouvre avec un compte.",
      action: <ToastAction altText="Créer mon compte" onClick={() => navigate(SIGN_UP)}>Créer mon compte</ToastAction>,
    });
  }, [navigate]);

  const quickAdd = useCallback(
    (kind?: QuickAddKind) => {
      if (kind === "transfer") return needsAccount();
      setAmount("");
      setLabel("");
      setAdding(kind ?? "expense");
    },
    [needsAccount]
  );

  const value = Number(amount);
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!(value > 0)) return;
    const income = adding === "income";
    const cat = income ? "Revenus" : category;
    const id = `z${String(transactions.length).padStart(4, "0")}`;
    setTransactions([...transactions, newDemoEntry(toIso(new Date()), label.trim() || cat, income ? value : -value, cat, accountId, id)]);
    setMonth(currentMonth);
    setAdding(null);
  };

  const Home = skin === "bleu" ? HomeBleu : HomeDonut;
  const chip = (on: boolean) => cn("min-h-11 rounded-lg px-3 text-[15px] font-medium", on ? "bg-primary text-primary-foreground" : "bg-secondary");

  return (
    <QuickAddContext.Provider value={quickAdd}>
      <Home
        firstName=""
        totalBalance={accounts.reduce((s, a) => s + a.currentBalance, 0)}
        accounts={accounts}
        month={month}
        currentMonth={currentMonth}
        onMonthChange={setMonth}
        income={ofMonth.reduce((s, t) => (t.amount > 0 ? s + t.amount : s), 0)}
        spent={ofMonth.reduce((s, t) => (t.amount < 0 ? s - t.amount : s), 0)}
        slices={slices}
        mode={mode}
        onModeChange={setMode}
        onOpenAccounts={needsAccount}
        onOpenReport={needsAccount}
        onOpenMovements={needsAccount}
      />
      <section className="px-5 pt-6">
        <h2 className="text-2xl font-semibold text-primary">Notés récemment</h2>
        <div className="divide-y divide-border">
          {recent.map((t) => <TransactionRow key={t.id} tx={t} category={catMap.get(t.category_id)} detail={dayLabel(t.date, undefined, "short")} />)}
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background safe-area-bottom">
        <div className="mx-auto flex max-w-lg gap-3 px-5 py-3">
          <button onClick={() => quickAdd("expense")} className="flex min-h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-action font-semibold text-action-foreground">
            <Plus className="h-5 w-5" /> Dépense
          </button>
          <Button asChild className="min-h-12 flex-1 rounded-xl text-base font-semibold"><Link to={SIGN_UP}>Créer mon compte</Link></Button>
        </div>
      </div>

      <Sheet open={!!adding} onOpenChange={(o) => { if (!o) setAdding(null); }}>
        <SheetContent side="bottom" className="mx-auto max-h-[90vh] max-w-lg overflow-y-auto rounded-t-2xl">
          <SheetHeader className="text-left">
            <SheetTitle className="font-display text-2xl">{adding === "income" ? "Noter un revenu" : "Noter une dépense"}</SheetTitle>
            <SheetDescription>Pour essayer : rien n'est enregistré.</SheetDescription>
          </SheetHeader>
          <form onSubmit={save} className="mt-4 space-y-4">
            <label className="block">
              <span className="text-sm font-medium">Montant (FCFA)</span>
              <input
                inputMode="numeric"
                autoFocus
                value={amount.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0")}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9))}
                placeholder="5 000"
                className="mt-1 w-full rounded-xl border border-input bg-background px-4 py-3 font-display text-3xl font-semibold focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium">Libellé (facultatif)</span>
              <input
                value={label}
                maxLength={60}
                onChange={(e) => setLabel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-input bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            {adding !== "income" && (
              <fieldset>
                <legend className="text-sm font-medium">Rubrique</legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {demoCategories.filter((c) => c.type === "Expense").map((c) => (
                    <button type="button" key={c.id} aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={cn(chip(category === c.id), "flex items-center gap-2")}>
                      <span className="h-3 w-3 rounded-full ring-1 ring-white" style={{ backgroundColor: categoryColor(c.color) }} />
                      {c.name}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset>
              <legend className="text-sm font-medium">Compte</legend>
              <div className="mt-1 flex flex-wrap gap-2">
                {accounts.map((a) => (
                  <button type="button" key={a.id} aria-pressed={accountId === a.id} onClick={() => setAccountId(a.id)} className={chip(accountId === a.id)}>{a.name}</button>
                ))}
              </div>
            </fieldset>
            <Button type="submit" disabled={!(value > 0)} className="min-h-12 w-full rounded-xl text-base font-semibold">Ajouter</Button>
          </form>
        </SheetContent>
      </Sheet>
    </QuickAddContext.Provider>
  );
};

const Demo = () => {
  const [params, setParams] = useSearchParams();
  const profile = DEMO_PROFILES.find((p) => p.id === params.get("profil"))?.id ?? "salarie";
  const blue = useSkin() === "bleu";
  return (
    <div className="min-h-screen bg-background">
      <h1 className="sr-only">Essayer Kuna Finance</h1>
      <div className={cn(blue && "bg-hero text-hero-foreground")}>
        <div className="mx-auto max-w-lg px-5 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-medium">Chiffres fictifs, rien n'est enregistré</p>
            <Link to="/auth" className="-mr-2 flex min-h-11 items-center px-2 font-semibold">Quitter</Link>
          </div>
          <div className="mt-1 flex gap-2" role="group" aria-label="Profil d'essai">
            {DEMO_PROFILES.map((p) => (
              <button
                key={p.id}
                aria-pressed={p.id === profile}
                onClick={() => setParams({ profil: p.id }, { replace: true })}
                className={cn(
                  "min-h-11 flex-1 rounded-lg text-[15px] font-semibold",
                  p.id === profile ? (blue ? "bg-white text-primary" : "bg-primary text-primary-foreground") : blue ? "bg-white/15" : "bg-secondary"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <main className="mx-auto max-w-lg pb-28">
        <DemoHome key={profile} profile={profile} />
      </main>
    </div>
  );
};

export default Demo;

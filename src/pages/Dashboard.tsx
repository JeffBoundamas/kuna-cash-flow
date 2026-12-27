import { useMemo, useState, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import Money from "@/components/Money";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";
import TontineDashboardCard from "@/components/tontines/TontineDashboardCard";
import { calculateResteAVivre } from "@/lib/currency";
import { usePaymentMethodsWithBalance } from "@/hooks/use-payment-methods-with-balance";
import { useAllTransactions } from "@/hooks/use-transactions";
import { useCategories } from "@/hooks/use-categories";
import { useMonthlySummary } from "@/hooks/use-monthly-summary";
import { useMonthlySavings } from "@/hooks/use-monthly-savings";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import WeekCard from "@/components/dashboard/WeekCard";
import InsightCard from "@/components/dashboard/InsightCard";
import { pickInsight, weekSpending, withoutTransfers } from "@/lib/insights";
import { toIso } from "@/lib/dates";
import BalanceCard from "@/components/dashboard/BalanceCard";
import SavingsRate from "@/components/dashboard/SavingsRate";
import ExpensesByCategoryDonut from "@/components/dashboard/ExpensesByCategoryDonut";
import IncomeExpenseChart from "@/components/dashboard/IncomeExpenseChart";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import TresorerieCard from "@/components/dashboard/TresorerieCard";
import ChargesDuMoisWidget from "@/components/dashboard/ChargesDuMoisWidget";
import { cn } from "@/lib/utils";

const DETAILS_KEY = "kuna_home_details";

const Dashboard = () => {
  const { user } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);
  const [firstName, setFirstName] = useState<string>("");
  const { data: methods = [], isLoading: loadingPM } = usePaymentMethodsWithBalance();
  const { data: allTransactions = [], isLoading: loadingTx } = useAllTransactions();
  const { data: categories = [] } = useCategories();
  const { data: monthlySummary = [] } = useMonthlySummary(6);
  const { data: monthlySavings = 0 } = useMonthlySavings();
  const [showDetails, setShowDetails] = useState(() => localStorage.getItem(DETAILS_KEY) === "1");
  const now = new Date();
  const today = toIso(now);
  const monthKey = today.slice(0, 7);

  const toggleDetails = () => {
    setShowDetails((open) => {
      localStorage.setItem(DETAILS_KEY, open ? "0" : "1");
      return !open;
    });
  };

  // Check onboarding status from DB
  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("onboarding_done, full_name")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        setShowOnboarding(data ? !data.onboarding_done : true);
        if (data?.full_name) {
          setFirstName(data.full_name.split(" ")[0]);
        }
      });
  }, [user]);

  const handleOnboardingComplete = async () => {
    setShowOnboarding(false);
    if (user) {
      await supabase
        .from("profiles")
        .update({ onboarding_done: true } as any)
        .eq("user_id", user.id);
    }
  };

  const totalBalance = useMemo(() => methods.filter(m => m.is_active).reduce((sum, m) => sum + m.currentBalance, 0), [methods]);
  const real = useMemo(() => withoutTransfers(allTransactions, categories), [allTransactions, categories]);
  const monthTransactions = useMemo(() => real.filter((t) => t.date.startsWith(monthKey)), [real, monthKey]);
  // Le jour fait partie des dépendances : l'app peut rester ouverte passé minuit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const week = useMemo(() => weekSpending(real), [real, today]);
  const insight = useMemo(
    () => pickInsight({ accounts: methods, transactions: allTransactions, categories }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [methods, allTransactions, categories, today]
  );
  const monthlyIncome = useMemo(() => monthTransactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0), [monthTransactions]);
  const monthlyExpenses = useMemo(() => monthTransactions.filter(t => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0), [monthTransactions]);

  const resteAVivre = calculateResteAVivre(monthlyIncome, monthlyExpenses, now.getDate());
  const isLoading = loadingPM || loadingTx;

  if (showOnboarding === null || showOnboarding) {
    if (showOnboarding === null) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      );
    }
    return <OnboardingFlow onComplete={handleOnboardingComplete} />;
  }

  if (isLoading) {
    return (
      <div className="px-4 pt-6 space-y-5">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-48 w-full rounded-3xl" />
        <Skeleton className="h-56 w-full rounded-3xl" />
        <Skeleton className="h-72 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="px-4 lg:px-6 pt-2 pb-4 space-y-4">
      <header className="pb-1">
        <h1 className="text-2xl font-semibold">Bonjour{firstName ? ` ${firstName}` : ""}</h1>
        <p className="text-sm text-muted-foreground first-letter:uppercase">
          {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="min-w-0 space-y-4">
          <BalanceCard totalBalance={totalBalance} monthlyIncome={monthlyIncome} monthlyExpenses={monthlyExpenses} />
          <WeekCard week={week} />
          {insight && <InsightCard insight={insight} />}
        </div>
        <RecentTransactions transactions={allTransactions} categories={categories} />
      </div>

      <button
        onClick={toggleDetails}
        aria-expanded={showDetails}
        className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-border px-5 text-sm font-semibold text-foreground"
      >
        {showDetails ? "Masquer le détail du mois" : "Voir le détail du mois"}
        <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform duration-200", showDetails && "rotate-180")} />
      </button>

      {showDetails && (
        <div className="space-y-4 animate-fade-in">
          {monthlyIncome === 0 ? (
            <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
              Ajoutez votre revenu du mois pour voir votre reste à vivre.
            </p>
          ) : (
            <div className="flex items-center justify-between rounded-2xl bg-card p-4">
              <span className="text-sm text-muted-foreground">Reste à vivre par jour</span>
              <Money amount={resteAVivre} className={cn("text-lg font-semibold", resteAVivre < 0 && "text-destructive")} />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <TresorerieCard totalBalance={totalBalance} />
            <ChargesDuMoisWidget />
            <TontineDashboardCard />
            <SavingsRate monthlyIncome={monthlyIncome} monthlySavings={monthlySavings} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ExpensesByCategoryDonut transactions={monthTransactions} categories={categories} />
            <IncomeExpenseChart data={monthlySummary} />
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
import { pickInsight, spendingBreakdown, weekSpending, withoutTransfers, type BreakdownMode } from "@/lib/insights";
import { useSkin } from "@/lib/skins";
import { toIso } from "@/lib/dates";
import HomeBleu from "@/components/dashboard/HomeBleu";
import HomeDonut from "@/components/dashboard/HomeDonut";
import SavingsRate from "@/components/dashboard/SavingsRate";
import IncomeExpenseChart from "@/components/dashboard/IncomeExpenseChart";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import TresorerieCard from "@/components/dashboard/TresorerieCard";
import ChargesDuMoisWidget from "@/components/dashboard/ChargesDuMoisWidget";
import { cn } from "@/lib/utils";

const DETAILS_KEY = "kuna_home_details";

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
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
  const currentMonth = today.slice(0, 7);
  const skin = useSkin();
  const [pickedMonth, setPickedMonth] = useState<string | null>(null);
  const month = pickedMonth ?? currentMonth;
  const [mode, setMode] = useState<BreakdownMode>("category");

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

  const accounts = useMemo(() => methods.filter((m) => m.is_active).sort((a, b) => a.sort_order - b.sort_order), [methods]);
  const totalBalance = useMemo(() => accounts.reduce((sum, m) => sum + m.currentBalance, 0), [accounts]);
  const real = useMemo(() => withoutTransfers(allTransactions, categories), [allTransactions, categories]);
  const monthTransactions = useMemo(() => real.filter((t) => t.date.startsWith(month)), [real, month]);
  const slices = useMemo(() => spendingBreakdown(monthTransactions, categories, mode), [monthTransactions, categories, mode]);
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

  // « Reste à vivre » et taux d'épargne parlent du mois en cours, quel que soit le mois affiché au-dessus.
  const ofCurrentMonth = useMemo(() => real.filter((t) => t.date.startsWith(currentMonth)), [real, currentMonth]);
  const currentIncome = ofCurrentMonth.reduce((s, t) => (t.amount > 0 ? s + t.amount : s), 0);
  const currentExpenses = ofCurrentMonth.reduce((s, t) => (t.amount < 0 ? s - t.amount : s), 0);
  const resteAVivre = calculateResteAVivre(currentIncome, currentExpenses, now.getDate());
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

  const Home = skin === "bleu" ? HomeBleu : HomeDonut;

  return (
    <div className="pb-4 lg:mx-auto lg:max-w-2xl">
      <h1 className="sr-only">Accueil</h1>
      <Home
        firstName={firstName}
        totalBalance={totalBalance}
        accounts={accounts}
        month={month}
        currentMonth={currentMonth}
        onMonthChange={(m) => setPickedMonth(m === currentMonth ? null : m)}
        income={monthlyIncome}
        spent={monthlyExpenses}
        slices={slices}
        mode={mode}
        onModeChange={setMode}
        onOpenAccounts={() => navigate("/portfolio")}
        onOpenReport={() => navigate("/report")}
        onOpenMovements={(nature) => navigate(`/transactions?type=${nature}`)}
      />

      <div className="space-y-5 px-5 pt-5">
        {insight && <InsightCard insight={insight} />}
        <RecentTransactions transactions={allTransactions} categories={categories} />

      <button
        onClick={toggleDetails}
        aria-expanded={showDetails}
        className="flex min-h-12 w-full items-center justify-between border-y border-border text-base font-semibold text-primary"
      >
        {showDetails ? "Masquer le détail" : "Semaine, épargne et 6 derniers mois"}
        <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform duration-200", showDetails && "rotate-180")} />
      </button>

      {showDetails && (
        <div className="space-y-4">
          <WeekCard week={week} />
          {currentIncome === 0 ? (
            <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
              Ajoutez votre revenu du mois pour voir votre reste à vivre.
            </p>
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
              <span className="text-sm text-muted-foreground">Reste à vivre par jour</span>
              <Money amount={resteAVivre} className={cn("text-xl", resteAVivre < 0 && "text-destructive")} />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TresorerieCard totalBalance={totalBalance} />
            <ChargesDuMoisWidget />
            <TontineDashboardCard />
            <SavingsRate monthlyIncome={currentIncome} monthlySavings={monthlySavings} />
          </div>
          <IncomeExpenseChart data={monthlySummary} />
        </div>
      )}
      </div>
    </div>
  );
};

export default Dashboard;

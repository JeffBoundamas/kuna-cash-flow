import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, FileDown, Loader2 } from "lucide-react";
import Money from "@/components/Money";
import MonthPicker from "@/components/dashboard/MonthPicker";
import SpendingDonut from "@/components/dashboard/SpendingDonut";
import { fitted } from "@/components/dashboard/home";
import TransactionRow from "@/components/transactions/TransactionRow";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToastAction } from "@/components/ui/toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useCategories } from "@/hooks/use-categories";
import { useObligations } from "@/hooks/use-obligations";
import { usePaymentMethodsWithBalance } from "@/hooks/use-payment-methods-with-balance";
import { toast } from "@/hooks/use-toast";
import { useAllTransactions } from "@/hooks/use-transactions";
import { categoryColor } from "@/lib/category-visuals";
import { dayLabel, fromIso, toIso } from "@/lib/dates";
import { deliver, reportFile } from "@/lib/export-report";
import { isTransfer, spendingBreakdown, withoutTransfers } from "@/lib/insights";
import type { Obligation } from "@/lib/obligation-types";
import { composeReport, forecast, isLate, periodLabel, type ReportDebt } from "@/lib/report-data";
import { useSkin } from "@/lib/skins";
import { cn } from "@/lib/utils";

const debt = (o: Obligation): ReportDebt => ({ person: o.person_name, detail: o.description ?? "", amount: o.remaining_amount, due: o.due_date });
const quoted = (v: string | number) => `"${String(v).replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;

const downloadCsv = (filename: string, header: string[], rows: (string | number)[][]) => {
  const line = (r: (string | number)[]) => r.map((v) => (typeof v === "number" ? v : quoted(v))).join(";");
  const url = URL.createObjectURL(new Blob([`\uFEFF${[header, ...rows].map(line).join("\n")}`], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const Report = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const skin = useSkin();
  const { data: transactions = [], isLoading } = useAllTransactions();
  const { data: categories = [] } = useCategories();
  const { data: accounts = [] } = usePaymentMethodsWithBalance();
  const { data: obligations = [] } = useObligations();

  const { data: owner } = useQuery({
    queryKey: ["profile-name", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("full_name").eq("user_id", user!.id).maybeSingle()).data?.full_name ?? null,
  });

  const currentMonth = toIso(new Date()).slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const txs = useMemo(
    () => withoutTransfers(transactions, categories).filter((t) => t.status === "Realized" && t.date.startsWith(month)),
    [transactions, categories, month]
  );
  const slices = useMemo(() => spendingBreakdown(txs, categories, "category"), [txs, categories]);

  const data = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    const now = new Date();
    const open = obligations
      .filter((o) => o.status === "active" || o.status === "partially_paid")
      .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"));
    return composeReport(
      {
        theme: skin,
        owner: owner || undefined,
        balance: accounts.filter((a) => a.is_active).reduce((s, a) => s + a.currentBalance, 0),
        operations: txs.map((t) => ({
          date: t.date,
          label: t.label,
          amount: t.amount,
          category: catMap.get(t.category_id)?.name ?? "Sans rubrique",
          color: catMap.get(t.category_id)?.color,
          account: accMap.get(t.payment_method_id ?? t.account_id ?? "")?.name ?? "Non précisé",
        })),
        toPay: open.filter((o) => o.type === "engagement").map(debt),
        toReceive: open.filter((o) => o.type === "creance").map(debt),
        transfers: transactions
          .filter((t) => t.status === "Realized" && t.amount < 0 && t.date.startsWith(month) && isTransfer(catMap.get(t.category_id)))
          .map((t) => ({ date: t.date, label: t.label, amount: -t.amount, account: accMap.get(t.payment_method_id ?? t.account_id ?? "")?.name ?? "Non précisé" })),
      },
      periodLabel(`${month}-01`, toIso(new Date(y, m, 0))),
      `${now.toLocaleDateString("fr-FR")} à ${now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`,
      toIso(now)
    );
  }, [month, transactions, txs, accounts, obligations, catMap, accMap, owner, skin]);

  const exportPdf = async () => {
    setBuilding(true);
    try {
      const file = await reportFile(data);
      if ((await deliver(file)) === "retry") {
        toast({
          title: "Votre rapport est prêt.",
          action: <ToastAction altText="Ouvrir le rapport" onClick={() => void deliver(file)}>Ouvrir</ToastAction>,
        });
      }
    } catch {
      toast({ title: "Le rapport n'a pas pu être créé. Vérifiez votre connexion et réessayez.", variant: "destructive" });
    } finally {
      setBuilding(false);
    }
  };

  const debtsCsv = (name: string, list: ReportDebt[]) =>
    downloadCsv(`kuna-${name}-${month}.csv`, ["Personne", "Description", "Reste", "Échéance"], list.map((d) => [d.person, d.detail, d.amount, d.due ?? ""]));

  const slice = slices.find((s) => s.key === selected);
  const shown = slice?.amount ?? data.spent;
  const net = data.income - data.spent;
  const maxAccount = Math.max(...data.accounts.map((a) => a.amount), 1);
  const plan = forecast(data);
  const debts = [
    { title: "À payer", list: data.toPay ?? [], color: "text-destructive", type: "engagement" },
    { title: "À recevoir", list: data.toReceive ?? [], color: "text-income", type: "creance" },
  ].filter((d) => d.list.length > 0);

  return (
    <div className="px-5 pb-24 pt-1 lg:mx-auto lg:max-w-2xl">
      <header className="-ml-2.5 flex items-center gap-1">
        <button onClick={() => navigate(-1)} aria-label="Retour" className="grid h-11 w-11 place-items-center rounded-full">
          <ArrowLeft className="h-[22px] w-[22px]" />
        </button>
        <h1 className="flex-1 text-[2.1rem] font-semibold leading-tight">Rapport</h1>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button aria-label="Exporter les données" className="grid h-11 w-11 place-items-center rounded-full">
              <Download className="h-[22px] w-[22px]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() =>
                downloadCsv(`kuna-operations-${month}.csv`, ["Date", "Opération", "Rubrique", "Compte", "Montant"], data.operations.map((o) => [o.date, o.label, o.category, o.account, o.amount]))
              }
            >
              Opérations (CSV)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => debtsCsv("creances", data.toReceive ?? [])}>À recevoir (CSV)</DropdownMenuItem>
            <DropdownMenuItem onClick={() => debtsCsv("engagements", data.toPay ?? [])}>À payer (CSV)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <MonthPicker month={month} max={currentMonth} onChange={(m) => { setMonth(m); setSelected(null); }} />

      <Button onClick={exportPdf} disabled={building || isLoading} className="mt-2 min-h-12 w-full gap-2 rounded-xl text-base font-semibold">
        {building ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileDown className="h-5 w-5" />}
        {building ? "Préparation du PDF" : "Partager le rapport en PDF"}
      </Button>

      <dl className="mt-5 grid grid-cols-3 divide-x divide-border border-y border-border py-3 text-center">
        <div><dt className="text-sm">Reçu</dt><dd><Money amount={data.income} signed className="text-lg text-income" /></dd></div>
        <div><dt className="text-sm">Dépensé</dt><dd><Money amount={-data.spent} className="text-lg text-destructive" /></dd></div>
        <div><dt className="text-sm">Différence</dt><dd><Money amount={net} signed className={cn("text-lg", net < 0 && "text-destructive")} /></dd></div>
      </dl>

      {txs.length === 0 && !isLoading && (
        <p className="py-6 text-center text-[15px] text-muted-foreground">Aucune opération notée ce mois-ci.</p>
      )}

      {slices.length > 0 && (
        <section className="mt-6" aria-labelledby="r-ou">
          <h2 id="r-ou" className="text-2xl font-semibold text-primary">Où est passé l'argent ?</h2>
          <div className="mx-auto mt-3 max-w-[230px]">
            <SpendingDonut slices={slices} size={230} thickness={40} selected={slice?.key ?? null} onSelect={setSelected}>
              <Money amount={shown} className={cn("leading-none", fitted(shown, ["text-4xl", "text-3xl", "text-2xl"]))} />
              <span className="mx-auto mt-1 max-w-[8rem] text-sm leading-tight text-muted-foreground">{slice?.name ?? "dépensés"}</span>
            </SpendingDonut>
          </div>
          <ul className="mt-3 divide-y divide-border">
            {slices.map((s) => (
              <li key={s.key} className="flex min-h-11 items-center gap-2.5">
                <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ backgroundColor: categoryColor(s.color) }} />
                <span className="min-w-0 flex-1 text-[15px]">{s.name}</span>
                <Money amount={s.amount} className="text-lg" />
                <span className="w-11 text-right text-sm text-muted-foreground">{s.share} %</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.accounts.length > 0 && (
        <section className="mt-6" aria-labelledby="r-compte">
          <h2 id="r-compte" className="text-2xl font-semibold text-primary">Avec quel compte</h2>
          <ul className="mt-2 space-y-3">
            {data.accounts.map((a) => (
              <li key={a.name}>
                <div className="flex justify-between text-[15px]"><span>{a.name}</span><Money amount={a.amount} className="text-lg leading-none" /></div>
                <div className="mt-1.5 h-2.5 bg-muted"><div className="h-full bg-primary" style={{ width: `${(a.amount / maxAccount) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {plan && (
        <section className="mt-6" aria-labelledby="r-prevision">
          <h2 id="r-prevision" className="text-2xl font-semibold text-primary">Prévision, une fois tout réglé</h2>
          <dl className="divide-y divide-border text-[15px]">
            <div className="flex min-h-11 items-center justify-between"><dt>Solde à ce jour</dt><dd><Money amount={plan.balance} className={cn("text-lg", plan.balance < 0 && "text-destructive")} /></dd></div>
            <div className="flex min-h-11 items-center justify-between"><dt>À recevoir</dt><dd><Money amount={plan.toReceive} signed className="text-lg text-income" /></dd></div>
            <div className="flex min-h-11 items-center justify-between"><dt>À payer</dt><dd><Money amount={-plan.toPay} className="text-lg text-destructive" /></dd></div>
            <div className="flex min-h-12 items-center justify-between font-semibold"><dt>Solde prévisionnel</dt><dd><Money amount={plan.result} className={cn("text-2xl", plan.result < 0 ? "text-destructive" : "text-income")} /></dd></div>
          </dl>
        </section>
      )}

      {debts.map((d) => (
        <section key={d.type} className="mt-6">
          <h2 className="text-2xl font-semibold text-primary">{d.title}</h2>
          <ul className="divide-y divide-border">
            {d.list.map((o, i) => (
              <li key={i}>
                <button onClick={() => navigate(`/portfolio?tab=creances&type=${d.type}`)} className="flex min-h-14 w-full items-center justify-between gap-3 text-left">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{o.person}</span>
                    <span className="block truncate text-[13.5px] text-muted-foreground">
                      {o.detail}
                      {o.due && (
                        <span className={cn(isLate(o, data.today) && "text-destructive")}>
                          {o.detail && ", "}{isLate(o, data.today) ? "en retard depuis le" : "pour le"} {fromIso(o.due).toLocaleDateString("fr-FR")}
                        </span>
                      )}
                    </span>
                  </span>
                  <Money amount={o.amount} className={cn("text-lg", d.color)} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {(data.transfers?.length ?? 0) > 0 && (
        <section className="mt-6">
          <h2 className="text-2xl font-semibold text-primary">Transferts entre vos comptes</h2>
          <p className="text-sm text-muted-foreground">Ils ne comptent ni en reçu ni en dépensé.</p>
          <ul className="divide-y divide-border">
            {data.transfers!.map((t, i) => (
              <li key={i} className="flex min-h-14 items-center justify-between gap-3">
                <span className="min-w-0"><span className="block truncate font-semibold">{t.label}</span><span className="block text-[13.5px] text-muted-foreground">depuis {t.account}, {dayLabel(t.date, undefined, "short")}</span></span>
                <Money amount={t.amount} className="text-lg text-muted-foreground" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {txs.length > 0 && (
        <section className="mt-6">
          <h2 className="text-2xl font-semibold text-primary">Les opérations ({txs.length})</h2>
          <div className="divide-y divide-border">
            {txs.map((t) => <TransactionRow key={t.id} tx={t} category={catMap.get(t.category_id)} detail={dayLabel(t.date, undefined, "short")} />)}
          </div>
        </section>
      )}
    </div>
  );
};

export default Report;

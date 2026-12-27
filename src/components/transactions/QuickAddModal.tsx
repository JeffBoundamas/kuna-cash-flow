import { useState, useEffect, useMemo } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCategories } from "@/hooks/use-categories";
import { useAddTransaction } from "@/hooks/use-transactions";
import { useAddRecurringTransaction, type RecurringFrequency } from "@/hooks/use-recurring-transactions";
import { useActivePaymentMethodsWithBalance, checkBalanceSufficiency } from "@/hooks/use-payment-methods-with-balance";
import PaymentMethodPicker from "@/components/payment-methods/PaymentMethodPicker";
import { toast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import CalculatorKeypad from "./CalculatorKeypad";
import CategoryListPicker from "./CategoryListPicker";
import RecurringToggle from "./RecurringToggle";

const STORAGE_KEY = "quickadd_defaults";

function getDefaults(): { categoryId: string; pmId: string; type: "expense" | "income" } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { categoryId: "", pmId: "", type: "expense" };
}

function saveDefaults(data: { categoryId: string; pmId: string; type: "expense" | "income" }) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

interface QuickAddModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Type demandé par un bouton « Dépense » ou « Revenu » ; sinon, le dernier utilisé. */
  initialType?: "expense" | "income";
}

const QuickAddModal = ({ open, onOpenChange, initialType }: QuickAddModalProps) => {
  const defaults = getDefaults();
  const [type, setType] = useState<"expense" | "income">(defaults.type);
  const navigate = useNavigate();
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [pmId, setPmId] = useState(defaults.pmId);
  const [categoryId, setCategoryId] = useState(defaults.categoryId);
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const { data: paymentMethods = [] } = useActivePaymentMethodsWithBalance();
  const { data: categories = [] } = useCategories();
  const addTransaction = useAddTransaction();
  const addRecurring = useAddRecurringTransaction();

  const filteredCategories = useMemo(
    () => categories.filter((c) => (type === "income" ? c.type === "Income" : c.type === "Expense")),
    [categories, type]
  );

  useEffect(() => {
    if (open) {
      const d = getDefaults();
      setType(initialType ?? d.type);
      setPmId(d.pmId);
      setCategoryId(d.categoryId);
      setAmount("");
      setLabel("");
      setNote("");
      setIsRecurring(false);
      setFrequency("monthly");
      setDate(new Date().toISOString().slice(0, 10));
    }
  }, [open, initialType]);

  // Validate stored defaults
  useEffect(() => {
    if (pmId && paymentMethods.length > 0 && !paymentMethods.find((p) => p.id === pmId)) {
      setPmId(paymentMethods[0]?.id || "");
    }
  }, [paymentMethods, pmId]);

  useEffect(() => {
    if (categoryId && filteredCategories.length > 0 && !filteredCategories.find((c) => c.id === categoryId)) {
      setCategoryId("");
    }
  }, [filteredCategories, categoryId]);

  const handleSubmit = async () => {
    const selectedPM = pmId || paymentMethods[0]?.id;
    if (!amount || !categoryId || !selectedPM) {
      toast({ title: "Remplissez montant, catégorie et compte", variant: "destructive" });
      return;
    }

    const numAmount = parseInt(amount);
    const finalAmount = type === "expense" ? -Math.abs(numAmount) : Math.abs(numAmount);

    // Balance validation
    const pm = paymentMethods.find((p) => p.id === selectedPM);
    if (pm && finalAmount < 0) {
      const err = checkBalanceSufficiency(pm, finalAmount);
      const allowNegative = pm.method_type === "cash" || pm.method_type === "mobile_money";
      if (err && !allowNegative) {
        toast({ title: "Solde insuffisant", description: err, variant: "destructive" });
        return;
      }
    }
    const negativeAfter = pm && finalAmount < 0 && pm.currentBalance + finalAmount < 0 ? pm.currentBalance + finalAmount : null;

    try {
      await addTransaction.mutateAsync({
        payment_method_id: selectedPM,
        category_id: categoryId,
        amount: finalAmount,
        label: label || "Transaction",
        date,
        sms_reference: note || undefined,
      });

      if (isRecurring) {
        await addRecurring.mutateAsync({
          payment_method_id: selectedPM,
          category_id: categoryId,
          amount: finalAmount,
          label: label || "Transaction",
          frequency,
        });
      }

      saveDefaults({ categoryId, pmId: selectedPM, type });

      toast({
        title: "Transaction ajoutée ✓",
        description: `${label || "Transaction"} — ${parseInt(amount).toLocaleString("fr-FR")} XAF`,
      });
      if (pm && negativeAfter !== null) {
        const pmId = pm.id;
        toast({
          title: `Votre solde ${pm.name} passe à \u2212${Math.abs(negativeAfter).toLocaleString("fr-FR")} FCFA. Ajuster mon solde de départ ?`,
          action: (
            <ToastAction altText="Ajuster" onClick={() => navigate(`/accounts?edit=${pmId}`)}>
              Ajuster
            </ToastAction>
          ),
        });
      }
      onOpenChange(false);
    } catch {
      toast({ title: "Erreur lors de l'ajout", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto overflow-x-hidden p-3 scrollbar-hide w-[calc(100vw-2rem)] sm:w-full !block">
        <DialogHeader className="pb-1">
          <DialogTitle className="font-display text-base text-center">Ajout rapide</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-2.5 w-full min-w-0 overflow-hidden">

        {/* Type toggle */}
        <div className="flex overflow-hidden rounded-xl bg-muted">
          <button
            onClick={() => { setType("expense"); setCategoryId(""); }}
            className={cn(
              "min-h-11 flex-1 py-1.5 text-sm font-medium transition-all",
              type === "expense" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            )}
          >
            Dépense
          </button>
          <button
            onClick={() => { setType("income"); setCategoryId(""); }}
            className={cn(
              "min-h-11 flex-1 py-1.5 text-sm font-medium transition-all",
              type === "income" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            )}
          >
            Revenu
          </button>
        </div>

        <CalculatorKeypad value={amount} onChange={setAmount} />

        <input
          type="text"
          placeholder="Libellé (optionnel)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-ring"
        />

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-ring"
        />

        <PaymentMethodPicker
          methods={paymentMethods}
          selectedId={pmId || paymentMethods[0]?.id || ""}
          onSelect={setPmId}
        />

        <CategoryListPicker
          categories={filteredCategories}
          selectedId={categoryId}
          onSelect={setCategoryId}
        />

        <textarea
          placeholder="Note (optionnel)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />

        <RecurringToggle
          enabled={isRecurring}
          onToggle={setIsRecurring}
          frequency={frequency}
          onFrequencyChange={setFrequency}
        />

        <Button
          onClick={handleSubmit}
          disabled={addTransaction.isPending || !amount}
          className="w-full rounded-xl py-5 text-base font-semibold"
          size="lg"
        >
          {addTransaction.isPending ? "Enregistrement..." : "Enregistrer"}
        </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QuickAddModal;

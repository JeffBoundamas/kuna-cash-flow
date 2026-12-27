import { Banknote, Landmark, Smartphone, Wallet, type LucideIcon } from "lucide-react";
import type { PaymentMethodWithBalance } from "@/hooks/use-payment-methods-with-balance";
import type { BreakdownMode, Slice } from "@/lib/insights";

/** Ce que les deux dispositions de l'accueil reçoivent : mêmes chiffres, présentés autrement. */
export interface HomeProps {
  firstName: string;
  totalBalance: number;
  accounts: PaymentMethodWithBalance[];
  month: string;
  currentMonth: string;
  onMonthChange: (month: string) => void;
  income: number;
  spent: number;
  slices: Slice[];
  mode: BreakdownMode;
  onModeChange: (mode: BreakdownMode) => void;
  onOpenAccounts: () => void;
  onOpenReport: () => void;
  onOpenMovements: (nature: "income" | "expense") => void;
}

export const accountIcon = (type: string): LucideIcon =>
  type === "cash" ? Banknote : type === "mobile_money" ? Smartphone : type === "bank_account" ? Landmark : Wallet;

/** Taille de chiffre qui tient au centre de l'anneau, même à sept chiffres. */
export const fitted = (amount: number, [short, medium, long]: [string, string, string]): string => {
  const n = String(Math.round(Math.abs(amount))).length;
  return n <= 6 ? short : n <= 7 ? medium : long;
};

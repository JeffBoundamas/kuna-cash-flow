import type { PaymentMethodWithBalance } from "@/hooks/use-payment-methods-with-balance";
import type { PaymentMethodType } from "@/lib/payment-method-types";
import type { Category, CategoryNature, Transaction } from "@/lib/types";
import { toIso } from "@/lib/dates";

/** Données fictives de l'essai sans compte : elles restent en mémoire et ne touchent jamais la base. */
export const DEMO_PROFILES = [
  { id: "etudiant", label: "Étudiant" },
  { id: "salarie", label: "Salarié" },
  { id: "commercant", label: "Commerçant" },
] as const;

export type DemoProfileId = (typeof DEMO_PROFILES)[number]["id"];

const CATEGORIES: [name: string, color: string, nature: CategoryNature, income?: boolean][] = [
  ["Alimentation", "emerald", "Essential"],
  ["Logement", "blue", "Essential"],
  ["Transport", "orange", "Essential"],
  ["Électricité", "yellow", "Essential"],
  ["Éducation", "indigo", "Essential"],
  ["Santé", "red", "Essential"],
  ["Charge familiale", "amber", "Essential"],
  ["Stock", "violet", "Essential"],
  ["Loisirs", "rose", "Desire"],
  ["Épargne", "green", "Savings"],
  ["Revenus", "emerald", "Essential", true],
];

export const demoCategories: Category[] = CATEGORIES.map(([name, color, nature, income]) => ({
  id: name, user_id: "", name, color, nature, type: income ? "Income" : "Expense", created_at: "",
}));

type Entry = [day: number, label: string, amount: number, category: string, account: number];

const PROFILES: Record<DemoProfileId, { accounts: [name: string, type: PaymentMethodType, initial: number][]; entries: Entry[] }> = {
  etudiant: {
    accounts: [["Espèces", "cash", 12000], ["Airtel Money", "mobile_money", 15000]],
    entries: [
      [3, "Bourse", 80000, "Revenus", 1],
      [10, "Cours particuliers", 25000, "Revenus", 0],
      [4, "Photocopies des cours", -12000, "Éducation", 1],
      [5, "Repas au campus", -14500, "Alimentation", 0],
      [6, "Taxi", -7500, "Transport", 0],
      [8, "Cinéma entre amis", -6000, "Loisirs", 0],
      [12, "Provisions", -11000, "Alimentation", 1],
    ],
  },
  salarie: {
    accounts: [["Espèces", "cash", 75000], ["Compte bancaire", "bank_account", 180000], ["Airtel Money", "mobile_money", 42000]],
    entries: [
      [1, "Salaire", 450000, "Revenus", 1],
      [2, "Loyer", -120000, "Logement", 1],
      [4, "Marché Mont-Bouët", -48000, "Alimentation", 0],
      [5, "Virement épargne", -50000, "Épargne", 1],
      [6, "Carburant", -25000, "Transport", 1],
      [8, "Unités EDAN", -20000, "Électricité", 2],
      [10, "Aide au petit frère", -20000, "Charge familiale", 2],
      [11, "Pharmacie", -8500, "Santé", 1],
      [13, "Sortie du week-end", -15000, "Loisirs", 1],
    ],
  },
  commercant: {
    accounts: [["Caisse", "cash", 95000], ["Compte bancaire", "bank_account", 720000], ["Airtel Money", "mobile_money", 185000], ["Moov Money", "mobile_money", 72000]],
    entries: [
      [1, "Loyer de la boutique", -150000, "Logement", 1],
      [3, "Réapprovisionnement", -280000, "Stock", 1],
      [5, "Scolarité des enfants", -60000, "Éducation", 1],
      [6, "Livraisons", -35000, "Transport", 2],
      [7, "Ventes de la semaine", 450000, "Revenus", 0],
      [8, "Courses de la famille", -65000, "Alimentation", 0],
      [9, "Unités EDAN", -30000, "Électricité", 3],
      [12, "Épargne du mois", -100000, "Épargne", 1],
      [14, "Ventes de la semaine", 380000, "Revenus", 0],
    ],
  },
};

export interface DemoState {
  accounts: PaymentMethodWithBalance[];
  transactions: Transaction[];
}

export const newDemoEntry = (date: string, label: string, amount: number, category: string, accountId: string, id: string): Transaction => ({
  id, user_id: "", account_id: null, category_id: category, payment_method_id: accountId, amount, label,
  status: "Realized", date, sms_reference: null, created_at: id.startsWith("z") ? id : `${date}T${id}`, updated_at: "",
});

/** Mois en cours, jamais de date à venir. */
export const demoTransactions = (profile: DemoProfileId, now = new Date()): Transaction[] =>
  PROFILES[profile].entries.map(([day, label, amount, category, account], i) =>
    newDemoEntry(toIso(new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()))), label, amount, category, `a${account}`, `d${String(i).padStart(2, "0")}`)
  );

export const demoAccounts = (profile: DemoProfileId, transactions: Transaction[]): PaymentMethodWithBalance[] =>
  PROFILES[profile].accounts.map(([name, method_type, initial_balance], i) => ({
    id: `a${i}`, user_id: "", name, method_type, initial_balance, icon: "", color: "", category: "", allow_negative_balance: false,
    is_active: true, sort_order: i, created_at: "", updated_at: "",
    currentBalance: transactions.reduce((s, t) => (t.payment_method_id === `a${i}` ? s + t.amount : s), initial_balance),
  }));

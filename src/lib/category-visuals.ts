import {
  ArrowDownLeft, ArrowLeftRight, Briefcase, Car, Fuel, GraduationCap, HandCoins, HeartPulse, House, Laptop, PiggyBank,
  Receipt, ShoppingBag, ShoppingBasket, Smartphone, Sprout, Ticket, Undo2, Users, UsersRound, Utensils, Wifi, Zap, type LucideIcon,
} from "lucide-react";

/** Teintes assorties au fond crème, assez foncées pour rester lisibles en icône. */
export const CATEGORY_COLORS: Record<string, string> = {
  red: "hsl(8, 65%, 45%)",
  orange: "hsl(22, 75%, 44%)",
  amber: "hsl(35, 80%, 38%)",
  yellow: "hsl(44, 85%, 35%)",
  green: "hsl(130, 38%, 34%)",
  emerald: "hsl(160, 58%, 25%)",
  blue: "hsl(205, 50%, 38%)",
  indigo: "hsl(232, 36%, 46%)",
  violet: "hsl(275, 32%, 45%)",
  rose: "hsl(342, 48%, 45%)",
  gray: "hsl(160, 7%, 40%)",
};

export const categoryColor = (color?: string): string => CATEGORY_COLORS[color ?? ""] ?? CATEGORY_COLORS.gray;

const ICONS: [RegExp, LucideIcon][] = [
  [/transfert/, ArrowLeftRight],
  [/carburant|essence/, Fuel],
  [/transport|taxi|voiture/, Car],
  [/restaurant|repas/, Utensils],
  [/aliment|course|marche/, ShoppingBasket],
  [/loyer|logement|maison/, House],
  [/electricite|\beau\b|energie/, Zap],
  [/internet|telephone/, Wifi],
  [/sante|pharmacie/, HeartPulse],
  [/education|ecole|scolar/, GraduationCap],
  [/famil/, UsersRound],
  [/loisir|sortie/, Ticket],
  [/shopping|vetement/, ShoppingBag],
  [/epargne/, PiggyBank],
  [/invest/, Sprout],
  [/tontine/, Users],
  [/mobile money/, Smartphone],
  [/salaire/, Briefcase],
  [/freelance/, Laptop],
  [/rembours/, Undo2],
  [/argent/, HandCoins],
];

export const categoryIcon = (name: string | undefined, isIncome: boolean): LucideIcon => {
  const n = (name ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return ICONS.find(([re]) => re.test(n))?.[1] ?? (isIncome ? ArrowDownLeft : Receipt);
};

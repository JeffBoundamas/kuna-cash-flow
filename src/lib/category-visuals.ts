import {
  ArrowDownLeft, ArrowLeftRight, Briefcase, Car, Fuel, GraduationCap, HandCoins, HeartPulse, House, Laptop, PiggyBank,
  Receipt, ShoppingBag, ShoppingBasket, Smartphone, Sprout, Ticket, Undo2, Users, UsersRound, Utensils, Wifi, Zap, type LucideIcon,
} from "lucide-react";

export const CATEGORY_COLOR_NAMES = [
  "emerald", "red", "blue", "yellow", "rose", "violet", "orange", "green", "amber", "indigo", "gray",
] as const;

const known = (color?: string): string => ((CATEGORY_COLOR_NAMES as readonly string[]).includes(color ?? "") ? color! : "gray");

/** Teinte selon l'habillage (`--cat-*` dans `index.css`). */
export const categoryColor = (color?: string): string => `hsl(var(--cat-${known(color)}))`;

/** Icône lisible sur la teinte : sombre sur les jaunes et le gris, blanche ailleurs. */
export const onCategoryColor = (color?: string): string =>
  ["yellow", "amber", "gray"].includes(known(color)) ? "hsl(var(--foreground))" : "#fff";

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
  [/reglement/, Receipt],
  [/argent/, HandCoins],
];

export const categoryIcon = (name: string | undefined, isIncome: boolean): LucideIcon => {
  const n = (name ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return ICONS.find(([re]) => re.test(n))?.[1] ?? (isIncome ? ArrowDownLeft : Receipt);
};

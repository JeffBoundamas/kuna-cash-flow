import { cn } from "@/lib/utils";

interface MoneyProps {
  amount: number;
  /** Affiche « + » devant les entrées. */
  signed?: boolean;
  /** Ajoute « FCFA » en retrait ; à réserver aux grands chiffres, les listes s'en passent. */
  unit?: boolean;
  className?: string;
}

/** Montant lisible : chiffres alignés, vrai signe moins, jamais coupé en fin de ligne. */
const Money = ({ amount, signed, unit, className }: MoneyProps) => {
  const n = Math.round(amount);
  const digits = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  return (
    <span className={cn("relative font-display whitespace-nowrap font-semibold tabular-nums", className)}>
      {n < 0 ? "\u2212" : signed && n > 0 ? "+" : ""}
      {digits}
      {unit ? <span className="ml-[0.3em] text-[0.42em] font-medium">FCFA</span> : <span className="sr-only"> FCFA</span>}
    </span>
  );
};

export default Money;

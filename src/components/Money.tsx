import { cn } from "@/lib/utils";

interface MoneyProps {
  amount: number;
  /** Affiche « + » devant les entrées. */
  signed?: boolean;
  className?: string;
}

/** Montant lisible : chiffres alignés, vrai signe moins, « FCFA » en retrait, jamais coupé en fin de ligne. */
const Money = ({ amount, signed, className }: MoneyProps) => {
  const n = Math.round(amount);
  const digits = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  return (
    <span className={cn("font-display whitespace-nowrap tabular-nums", className)}>
      {n < 0 ? "\u2212" : signed && n > 0 ? "+" : ""}
      {digits}
      <span className="ml-[0.3em] text-[0.62em] font-medium opacity-70">FCFA</span>
    </span>
  );
};

export default Money;

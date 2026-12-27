import Money from "@/components/Money";
import { categoryColor, categoryIcon } from "@/lib/category-visuals";
import { cn } from "@/lib/utils";
import type { Category, Transaction } from "@/lib/types";

interface TransactionRowProps {
  tx: Transaction;
  category?: Category;
  /** Ligne du dessous : compte utilisé, ou jour sur l'accueil. */
  detail?: string;
}

const TransactionRow = ({ tx, category, detail }: TransactionRowProps) => {
  const isIncome = tx.amount > 0;
  const Icon = categoryIcon(category?.name, isIncome);
  const color = categoryColor(category?.color);
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div
        className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
        style={{ color, backgroundColor: color.replace("hsl(", "hsla(").replace(")", ", 0.13)") }}
        aria-hidden
      >
        <Icon className="h-5 w-5" strokeWidth={1.9} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium leading-snug">{tx.label || category?.name || "Opération"}</p>
        <p className="truncate text-xs text-muted-foreground">
          {[category?.name, detail, tx.status === "Planned" ? "Prévu" : null].filter(Boolean).join(" · ")}
        </p>
      </div>
      <Money amount={tx.amount} signed className={cn("text-[15px] font-semibold", isIncome ? "text-primary" : "text-foreground")} />
    </div>
  );
};

export default TransactionRow;

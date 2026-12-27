import Money from "@/components/Money";
import { categoryColor, categoryIcon, onCategoryColor } from "@/lib/category-visuals";
import { isTransfer } from "@/lib/insights";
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
  return (
    <div className="flex items-center gap-3 py-2.5">
      <div
        className="flex h-[42px] w-[42px] flex-shrink-0 items-center justify-center rounded-tile"
        style={{ color: onCategoryColor(category?.color), backgroundColor: categoryColor(category?.color) }}
        aria-hidden
      >
        <Icon className="h-[21px] w-[21px]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold leading-snug">{tx.label || category?.name || "Opération"}</p>
        <p className="truncate text-[13.5px] text-muted-foreground">
          {[category?.name, detail, tx.status === "Planned" ? "prévu" : null].filter(Boolean).join(", ")}
        </p>
      </div>
      <Money amount={tx.amount} signed className={cn("text-lg", isTransfer(category) ? "text-muted-foreground" : isIncome ? "text-income" : "text-destructive")} />
    </div>
  );
};

export default TransactionRow;

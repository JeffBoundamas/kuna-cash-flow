import { cn } from "@/lib/utils";
import { useSkin } from "@/lib/skins";

export type NatureFilter = "all" | "income" | "expense";

export interface TransactionFilters {
  nature: NatureFilter;
  dateFrom: string;
  dateTo: string;
  categoryId: string;
  accountId: string;
}

const emptyFilters: TransactionFilters = {
  nature: "all",
  dateFrom: "",
  dateTo: "",
  categoryId: "",
  accountId: "",
};

interface TransactionFilterBarProps {
  filters: TransactionFilters;
  onChange: (f: TransactionFilters) => void;
}

const natureOptions: { value: NatureFilter; label: string }[] = [
  { value: "all", label: "Tout" },
  { value: "expense", label: "Dépenses" },
  { value: "income", label: "Revenus" },
];

const TransactionFilterBar = ({ filters, onChange }: TransactionFilterBarProps) => {
  const blue = useSkin() === "bleu";
  return (
    <div className={cn("flex", blue ? "gap-2" : "gap-6 border-b border-border")} role="group" aria-label="Type de mouvement">
      {natureOptions.map((opt) => {
        const on = filters.nature === opt.value;
        return (
          <button
            key={opt.value}
            aria-pressed={on}
            onClick={() => onChange({ ...filters, nature: opt.value, categoryId: "" })}
            className={cn(
              "min-h-11 text-base font-semibold",
              blue
                ? cn("rounded-[10px] px-4", on ? "bg-white text-primary" : "bg-white/15 text-white")
                : cn("-mb-px border-b-4", on ? "border-action" : "border-transparent text-muted-foreground")
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};

export { emptyFilters };
export default TransactionFilterBar;

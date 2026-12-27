import { cn } from "@/lib/utils";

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
  { value: "all", label: "Tous" },
  { value: "income", label: "Revenus" },
  { value: "expense", label: "Dépenses" },
];

const TransactionFilterBar = ({ filters, onChange }: TransactionFilterBarProps) => {
  return (
    <div>
      <div className="flex rounded-2xl bg-muted p-1" role="group" aria-label="Type de mouvement">
        {natureOptions.map((opt) => (
          <button
            key={opt.value}
            aria-pressed={filters.nature === opt.value}
            onClick={() => onChange({ ...filters, nature: opt.value, categoryId: "" })}
            className={cn(
              "min-h-10 flex-1 rounded-xl px-3 text-sm font-medium transition-colors",
              filters.nature === opt.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export { emptyFilters };
export default TransactionFilterBar;

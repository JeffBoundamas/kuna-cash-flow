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
  { value: "all", label: "Tout" },
  { value: "expense", label: "Dépenses" },
  { value: "income", label: "Revenus" },
];

const TransactionFilterBar = ({ filters, onChange }: TransactionFilterBarProps) => {
  return (
    <div className={"flex gap-2"} role="group" aria-label="Type de mouvement">
      {natureOptions.map((opt) => {
        const on = filters.nature === opt.value;
        return (
          <button
            key={opt.value}
            aria-pressed={on}
            onClick={() => onChange({ ...filters, nature: opt.value, categoryId: "" })}
            className={cn("min-h-11 rounded-[10px] px-4 text-base font-semibold", on ? "bg-white text-primary" : "bg-white/15 text-white")}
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

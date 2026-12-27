import { ChevronLeft, ChevronRight } from "lucide-react";

interface MonthPickerProps {
  /** « AAAA-MM » */
  month: string;
  max: string;
  onChange: (month: string) => void;
}

const shift = (month: string, by: number): string => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const label = (month: string): string => {
  const [y, m] = month.split("-").map(Number);
  const s = new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const arrow = "flex h-11 w-11 items-center justify-center rounded-full active:bg-muted disabled:opacity-25";

const MonthPicker = ({ month, max, onChange }: MonthPickerProps) => (
  <div className="flex items-center justify-center">
    <button className={arrow} onClick={() => onChange(shift(month, -1))} aria-label="Mois précédent">
      <ChevronLeft className="h-5 w-5" />
    </button>
    <span className="min-w-[8.5rem] text-center text-base font-semibold" aria-live="polite">{label(month)}</span>
    <button className={arrow} onClick={() => onChange(shift(month, 1))} disabled={month >= max} aria-label="Mois suivant">
      <ChevronRight className="h-5 w-5" />
    </button>
  </div>
);

export default MonthPicker;

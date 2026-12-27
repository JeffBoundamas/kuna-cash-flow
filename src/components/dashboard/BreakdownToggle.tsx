import { cn } from "@/lib/utils";
import type { BreakdownMode } from "@/lib/insights";

const OPTIONS: { value: BreakdownMode; label: string }[] = [
  { value: "category", label: "Par rubrique" },
  { value: "family", label: "Par famille" },
];

const BreakdownToggle = ({ mode, onChange }: { mode: BreakdownMode; onChange: (m: BreakdownMode) => void }) => (
  <div className="flex overflow-hidden rounded-lg bg-muted" role="group" aria-label="Regrouper les dépenses">
    {OPTIONS.map((o) => (
      <button
        key={o.value}
        aria-pressed={mode === o.value}
        onClick={() => onChange(o.value)}
        className={cn(
          "min-h-11 flex-1 text-sm font-semibold",
          mode === o.value ? "bg-primary text-primary-foreground" : "text-muted-foreground"
        )}
      >
        {o.label}
      </button>
    ))}
  </div>
);

export default BreakdownToggle;

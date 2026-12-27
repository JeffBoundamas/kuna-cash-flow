import { cn } from "@/lib/utils";
import type { BreakdownMode } from "@/lib/insights";

const OPTIONS: { value: BreakdownMode; label: string }[] = [
  { value: "category", label: "Par rubrique" },
  { value: "family", label: "Par famille" },
];

const BreakdownToggle = ({ mode, onChange }: { mode: BreakdownMode; onChange: (m: BreakdownMode) => void }) => (
  <div className="flex rounded-lg bg-muted p-[3px]" role="group" aria-label="Regrouper les dépenses">
    {OPTIONS.map((o) => (
      <button
        key={o.value}
        aria-pressed={mode === o.value}
        onClick={() => onChange(o.value)}
        className={cn(
          "min-h-10 flex-1 rounded-md text-sm font-semibold",
          mode === o.value ? "bg-background text-primary" : "text-muted-foreground"
        )}
      >
        {o.label}
      </button>
    ))}
  </div>
);

export default BreakdownToggle;

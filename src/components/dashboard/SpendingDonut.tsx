import { categoryColor, categoryIcon, onCategoryColor } from "@/lib/category-visuals";
import type { Slice } from "@/lib/insights";

interface SpendingDonutProps {
  slices: Slice[];
  size: number;
  thickness: number;
  selected: string | null;
  onSelect: (key: string | null) => void;
  /** Dessine l'icône de la rubrique sur les parts assez larges. */
  icons?: boolean;
  children: React.ReactNode;
}

/** Anneau des dépenses ; toucher une part la met en avant. La légende voisine donne les mêmes chiffres en texte. */
const SpendingDonut = ({ slices, size, thickness, selected, onSelect, icons, children }: SpendingDonutProps) => {
  const c = size / 2;
  const r = (size - thickness) / 2;
  const around = 2 * Math.PI * r;
  const total = slices.reduce((s, g) => s + g.amount, 0);
  const gap = slices.length > 1 ? 3 : 0;
  let start = 0;

  return (
    <div className="relative mx-auto aspect-square w-full" style={{ maxWidth: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="block w-full" aria-hidden>
        {total === 0 && <circle cx={c} cy={c} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={thickness} />}
        {slices.map((s) => {
          const part = s.amount / total;
          const from = start;
          start += part;
          const middle = (from + part / 2) * 2 * Math.PI - Math.PI / 2;
          const Icon = categoryIcon(s.name, false);
          return (
            <g
              key={s.key}
              onClick={() => onSelect(selected === s.key ? null : s.key)}
              className="cursor-pointer transition-opacity duration-200"
              opacity={selected && selected !== s.key ? 0.28 : 1}
            >
              <circle
                cx={c}
                cy={c}
                r={r}
                fill="none"
                stroke={categoryColor(s.color)}
                strokeWidth={thickness}
                strokeDasharray={`${Math.max(part * around - gap, 1.5)} ${around}`}
                strokeDashoffset={-(from * around + gap / 2)}
                transform={`rotate(-90 ${c} ${c})`}
              />
              {icons && part >= 0.09 && (
                <Icon x={c + r * Math.cos(middle) - 11} y={c + r * Math.sin(middle) - 11} width={22} height={22} color={onCategoryColor(s.color)} />
              )}
            </g>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
};

export default SpendingDonut;

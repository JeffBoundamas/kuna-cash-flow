import { Check } from "lucide-react";
import { useChooseSkin } from "@/hooks/use-skin-sync";
import { SKINS, useSkin, type SkinId } from "@/lib/skins";
import { cn } from "@/lib/utils";

const PARTS = [["emerald", 34], ["red", 27], ["blue", 19], ["amber", 11], ["gray", 9]] as const;

const Ring = ({ x, y, r, w }: { x: number; y: number; r: number; w: number }) => {
  let from = 0;
  return (
    <g transform={`rotate(-90 ${x} ${y})`}>
      {PARTS.map(([color, share]) => {
        const start = from;
        from += share;
        return (
          <circle key={color} cx={x} cy={y} r={r} fill="none" strokeWidth={w} pathLength={100}
            stroke={`hsl(var(--cat-${color}))`} strokeDasharray={`${share - 1} 100`} strokeDashoffset={-start} />
        );
      })}
    </g>
  );
};

/** Aperçu réduit de l'accueil, dessiné avec les couleurs de l'habillage lui-même. */
const Preview = ({ id }: { id: SkinId }) => (
  <svg data-habillage={id} viewBox="0 0 140 210" className="block w-full rounded-lg border border-border bg-background" aria-hidden>
    {id === "bleu" ? (
      <>
        <rect width="140" height="62" fill="hsl(var(--hero))" />
        <rect x="12" y="20" width="34" height="5" rx="2.5" fill="#fff" opacity=".7" />
        <rect x="12" y="31" width="70" height="14" rx="3" fill="#fff" />
        {[12, 43, 74, 105].map((x, i) => (
          <rect key={x} x={x} y="72" width="23" height="23" rx="7" fill={i ? "hsl(var(--secondary))" : "hsl(var(--action))"} />
        ))}
        <Ring x={42} y={137} r={24} w={11} />
        {[116, 128, 140, 152].map((y) => <rect key={y} x="82" y={y} width="44" height="5" rx="2.5" fill="hsl(var(--muted-foreground) / .3)" />)}
        {[12, 54, 96].map((x) => <rect key={x} x={x} y="176" width="37" height="24" rx="5" fill="hsl(var(--secondary))" />)}
      </>
    ) : (
      <>
        <rect width="140" height="50" fill="hsl(var(--hero))" />
        <rect y="50" width="140" height="4" fill="hsl(var(--action))" />
        <rect x="12" y="14" width="34" height="5" rx="2.5" fill="#fff" opacity=".7" />
        <rect x="12" y="25" width="70" height="14" rx="3" fill="#fff" />
        {[12, 43, 74, 105].map((x, i) => (
          <rect key={x} x={x} y="63" width="23" height="23" rx="7" fill={i ? "hsl(var(--secondary))" : "hsl(var(--action))"} />
        ))}
        <Ring x={70} y={146} r={39} w={17} />
        <rect x="50" y="140" width="40" height="12" rx="3" fill="hsl(var(--foreground))" />
      </>
    )}
  </svg>
);

const Skins = () => {
  const current = useSkin();
  const choose = useChooseSkin();
  return (
    <div className="px-5 pb-24 pt-4">
      <h1 className="text-3xl font-semibold">Habillage</h1>
      <p className="mt-1 text-muted-foreground">Touchez celui que vous préférez. Vos chiffres ne changent pas.</p>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:max-w-md" role="radiogroup" aria-label="Habillage de l'application">
        {SKINS.map((s) => (
          <button
            key={s.id}
            role="radio"
            aria-checked={current === s.id}
            onClick={() => choose(s.id)}
            className={cn("flex flex-col justify-start rounded-xl p-2 text-left ring-1 ring-inset ring-border", current === s.id && "ring-[3px] ring-primary")}
          >
            <Preview id={s.id} />
            <span className="mt-2 flex w-full items-center justify-between font-semibold">
              {s.name}
              {current === s.id && <Check className="h-5 w-5 text-primary" />}
            </span>
            <span className="block text-sm leading-snug text-muted-foreground">{s.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Skins;

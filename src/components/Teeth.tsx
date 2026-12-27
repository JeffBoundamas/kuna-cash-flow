/** Dents or sous le bandeau vert, reprises en tête du rapport PDF ; signature de l'habillage « Grand donut ». */
const Teeth = () => (
  <svg className="block h-3 w-full bg-action" aria-hidden>
    <defs>
      <pattern id="kuna-dents" width="18" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 0L9 12L18 0Z" fill="hsl(var(--hero))" />
      </pattern>
    </defs>
    <rect width="100%" height="12" fill="url(#kuna-dents)" />
  </svg>
);

export default Teeth;

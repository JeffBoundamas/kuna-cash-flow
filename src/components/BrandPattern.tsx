/** Cercles et chevrons, repris de la frise de JOBS Conseil ; décor du bandeau bleu uniquement. */
const BrandPattern = ({ className }: { className?: string }) => (
  <svg className={className} width="132" height="100%" aria-hidden>
    <defs>
      <pattern id="kuna-frise" width="88" height="88" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="currentColor" strokeWidth="2.5">
          {[[66, 22], [22, 66]].map(([x, y]) => [18, 11, 4].map((r) => <circle key={`${x}-${r}`} cx={x} cy={y} r={r} />))}
          {[[4, 0], [48, 44]].map(([x, y]) => [4, 15, 26].map((d) => <path key={`${x}-${d}`} d={`M${x} ${y + d}l18 14l18 -14`} />))}
        </g>
      </pattern>
    </defs>
    <rect width="132" height="100%" fill="url(#kuna-frise)" />
  </svg>
);

export default BrandPattern;

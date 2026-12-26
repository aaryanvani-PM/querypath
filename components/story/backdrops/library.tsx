type StoryBackdropArtProps = { label: string };

/** Original warm flat-vector backdrop: Riverbend sunlit civic library hall. */
export function LibraryBackdrop({ label }: StoryBackdropArtProps) {
  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      data-testid="story-backdrop"
      data-backdrop="library"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="lb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8f1f5" />
          <stop offset="100%" stopColor="#f5e9d3" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="#efe4d0" />
      {/* Arched civic windows */}
      {[120, 340, 560].map((x) => (
        <g key={x}>
          <path d={`M${x} 260 V130 A65 65 0 0 1 ${x + 130} 130 V260 Z`} fill="url(#lb-sky)" stroke="#2f5942" strokeWidth="7" />
          <path d={`M${x + 65} 68 V260 M${x} 175 H${x + 130}`} stroke="#2f5942" strokeWidth="4" opacity="0.7" />
        </g>
      ))}
      {/* Green banker lamps & reading tables */}
      <rect x="0" y="340" width="800" height="110" fill="#7a5130" />
      <rect x="0" y="340" width="800" height="12" fill="#9c6f46" />
      <rect x="190" y="310" width="44" height="30" rx="14" fill="#2f6b4d" />
      <rect x="570" y="310" width="44" height="30" rx="14" fill="#2f6b4d" />
    </svg>
  );
}

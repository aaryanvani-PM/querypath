type StoryBackdropArtProps = { label: string };

/** Original warm flat-vector backdrop: clean glass-walled SQL interview room. */
export function InterviewRoomBackdrop({ label }: StoryBackdropArtProps) {
  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      data-testid="story-backdrop"
      data-backdrop="interview-room"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="ir-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d9edf7" />
          <stop offset="100%" stopColor="#f3ecdc" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="#eef1f0" />
      <rect x="50" y="34" width="700" height="270" rx="14" fill="url(#ir-sky)" stroke="#23373d" strokeWidth="7" />
      {/* Distant city skyline */}
      <g fill="#9ab5be" opacity="0.55">
        <rect x="90" y="160" width="60" height="140" />
        <rect x="170" y="120" width="48" height="180" />
        <rect x="240" y="175" width="74" height="125" />
        <rect x="510" y="140" width="64" height="160" />
        <rect x="596" y="110" width="52" height="190" />
        <rect x="668" y="168" width="62" height="132" />
      </g>
      <path d="M280 34 V304 M520 34 V304" stroke="#23373d" strokeWidth="4" opacity="0.45" />
      {/* Conference table */}
      <rect x="0" y="340" width="800" height="110" fill="#d9c6a8" />
      <rect x="0" y="340" width="800" height="10" fill="#eadbc1" />
    </svg>
  );
}

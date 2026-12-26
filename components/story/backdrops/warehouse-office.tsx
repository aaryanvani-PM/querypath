type StoryBackdropArtProps = { label: string };

/** Original warm flat-vector backdrop: Harbor Goods bright analytics studio & warehouse window. */
export function WarehouseOfficeBackdrop({ label }: StoryBackdropArtProps) {
  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      data-testid="story-backdrop"
      data-backdrop="warehouse-office"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="wo-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#edf3ef" />
          <stop offset="100%" stopColor="#d7e4dc" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#wo-wall)" />
      {/* Large industrial studio window */}
      <rect x="44" y="38" width="320" height="240" rx="10" fill="#cfe6ef" stroke="#223e31" strokeWidth="8" />
      <path d="M204 38 V278 M44 158 H364" stroke="#223e31" strokeWidth="6" />
      {/* Shipping parcels silhouette outside window */}
      <rect x="86" y="216" width="54" height="54" rx="4" fill="#c99b6d" opacity="0.55" />
      <rect x="148" y="232" width="46" height="38" rx="4" fill="#b88858" opacity="0.55" />
      {/* Analytics wallboard */}
      <rect x="424" y="54" width="330" height="196" rx="12" fill="#fbfaf5" stroke="#223e31" strokeWidth="5" />
      <rect x="456" y="182" width="34" height="42" rx="4" fill="#2f5942" />
      <rect x="504" y="150" width="34" height="74" rx="4" fill="#7fa88b" />
      <rect x="552" y="122" width="34" height="102" rx="4" fill="#e9bd5e" />
      <rect x="600" y="96" width="34" height="128" rx="4" fill="#d47257" />
      <path d="M460 112 L520 130 L570 96 L640 82 L710 72" fill="none" stroke="#1f6a8f" strokeWidth="4" strokeLinecap="round" />
      {/* Studio desk */}
      <rect x="0" y="340" width="800" height="110" fill="#c09060" />
      <rect x="0" y="340" width="800" height="10" fill="#d7ab7e" />
    </svg>
  );
}

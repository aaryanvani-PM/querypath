type StoryBackdropArtProps = { label: string };

/** Original warm flat-vector backdrop: Readwell Bookstore timber shelves & reading lamp. */
export function BookstoreBackdrop({ label }: StoryBackdropArtProps) {
  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      data-testid="story-backdrop"
      data-backdrop="bookstore"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="bk-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5e6ca" />
          <stop offset="100%" stopColor="#e6cba5" />
        </linearGradient>
        <radialGradient id="bk-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbe08c" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#fbe08c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="450" fill="url(#bk-wall)" />
      {/* Tall bookshelves */}
      {[40, 220, 400, 580].map((x) => (
        <g key={x}>
          <rect x={x} y="30" width="150" height="330" rx="6" fill="#6b4428" />
          {[95, 165, 235, 305].map((y) => (
            <g key={y}>
              <rect x={x + 8} y={y} width="134" height="10" fill="#4f311c" />
              {[0, 18, 34, 52, 70, 88, 108].map((bx, i) => (
                <rect
                  key={bx}
                  x={x + 12 + bx}
                  y={y - 34 - ((i * 7 + x) % 16)}
                  width={13 + (i % 3) * 2}
                  height={34 + ((i * 7 + x) % 16)}
                  rx="2"
                  fill={["#2f5942", "#b9533b", "#d9a441", "#3f7fa3", "#7f9e79", "#8c4c3e"][(i + x) % 6]}
                />
              ))}
            </g>
          ))}
        </g>
      ))}
      <circle cx="400" cy="110" r="85" fill="url(#bk-glow)" className="story-glow" />
      <rect x="0" y="340" width="800" height="110" fill="#8b5a34" />
      <rect x="0" y="340" width="800" height="12" fill="#a87345" />
    </svg>
  );
}

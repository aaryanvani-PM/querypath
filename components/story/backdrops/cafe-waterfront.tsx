type StoryBackdropArtProps = {
  label: string;
};

/** Original flat-vector illustration: brick café storefronts along a harbor promenade. */
export function CafeWaterfrontBackdrop({ label }: StoryBackdropArtProps) {
  const upperWindows = [52, 152, 252, 352];

  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      data-testid="story-backdrop"
      data-backdrop="cafe-waterfront"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="waterfront-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8e3bc" />
          <stop offset="70%" stopColor="#f6d4a8" />
          <stop offset="100%" stopColor="#f1c69c" />
        </linearGradient>
        <linearGradient id="waterfront-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a6d1d8" />
          <stop offset="55%" stopColor="#7db4c2" />
          <stop offset="100%" stopColor="#5b94a7" />
        </linearGradient>
        <linearGradient id="waterfront-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe6a0" />
          <stop offset="100%" stopColor="#f4bf67" />
        </linearGradient>
        <radialGradient id="waterfront-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbe08c" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#fbe08c" stopOpacity="0" />
        </radialGradient>
        <pattern id="waterfront-brick" width="40" height="20" patternUnits="userSpaceOnUse">
          <rect width="40" height="20" fill="#c06a4c" />
          <path
            d="M0 10 H40 M20 0 V10 M0 10 V20 M40 10 V20"
            stroke="#ac5a3f"
            strokeWidth="2"
          />
        </pattern>
        <pattern id="waterfront-awning" width="44" height="10" patternUnits="userSpaceOnUse">
          <rect width="22" height="10" fill="#e7b657" />
          <rect x="22" width="22" height="10" fill="#fbf1dc" />
        </pattern>
      </defs>

      {/* Sky */}
      <rect width="800" height="450" fill="url(#waterfront-sky)" />
      <circle cx="662" cy="88" r="68" fill="#fbe3a0" opacity="0.4" />
      <circle cx="662" cy="88" r="44" fill="#f8d377" />
      <g fill="#fdf4e3" opacity="0.82">
        <g className="story-cloud">
          <ellipse cx="330" cy="58" rx="46" ry="15" />
          <ellipse cx="366" cy="48" rx="32" ry="13" />
        </g>
        <g className="story-cloud-slow">
          <ellipse cx="558" cy="52" rx="38" ry="12" />
          <ellipse cx="590" cy="44" rx="24" ry="10" />
        </g>
      </g>
      <g className="story-bird" fill="none" stroke="#7c6a58" strokeWidth="2.5" strokeLinecap="round" opacity="0.55">
        <path d="M492 96 q7 -7 14 0 q7 -7 14 0" />
        <path d="M548 122 q5 -5 10 0 q5 -5 10 0" />
        <path d="M462 128 q4 -4 8 0 q4 -4 8 0" />
      </g>

      {/* Distant skyline across the water */}
      <g fill="#c8d3c8">
        <rect x="468" y="188" width="30" height="62" />
        <rect x="502" y="172" width="24" height="78" />
        <rect x="532" y="198" width="42" height="52" />
        <rect x="578" y="180" width="26" height="70" />
        <rect x="614" y="192" width="44" height="58" />
        <rect x="668" y="168" width="28" height="82" />
        <rect x="702" y="190" width="38" height="60" />
        <rect x="746" y="176" width="30" height="74" />
        <path d="M220 250 V206 H244 V250 Z" />
        <path d="M262 250 V222 H292 V250 Z" />
      </g>
      <path
        d="M468 208 Q560 180 650 206"
        fill="none"
        stroke="#bcc9bf"
        strokeWidth="4"
      />
      <rect x="540" y="198" width="4" height="28" fill="#bcc9bf" />
      <rect x="616" y="196" width="4" height="30" fill="#bcc9bf" />

      {/* Water */}
      <rect x="0" y="232" width="800" height="160" fill="url(#waterfront-water)" />
      <rect x="0" y="232" width="800" height="4" fill="#f8e5c0" opacity="0.6" />
      <g className="story-ripple" fill="#fdf4e3">
        <rect x="486" y="256" width="42" height="4" rx="2" opacity="0.55" />
        <rect x="566" y="280" width="28" height="4" rx="2" opacity="0.5" />
        <rect x="654" y="262" width="46" height="4" rx="2" opacity="0.55" />
        <rect x="720" y="304" width="26" height="4" rx="2" opacity="0.5" />
        <rect x="538" y="322" width="38" height="4" rx="2" opacity="0.45" />
        <rect x="678" y="336" width="30" height="4" rx="2" opacity="0.45" />
        <rect x="470" y="286" width="24" height="3" rx="1.5" opacity="0.45" />
      </g>
      <g fill="none" stroke="#4f8799" strokeWidth="3" strokeLinecap="round" opacity="0.5">
        <path d="M506 306 q10 -6 20 0 q10 6 20 0" />
        <path d="M610 308 q9 -5 18 0 q9 5 18 0" />
        <path d="M712 322 q8 -5 16 0 q8 5 16 0" />
      </g>

      {/* Small sailboat */}
      <g className="story-boat-slow">
        <path d="M126 296 H186 L176 308 H136 Z" fill="#3e6a55" />
        <path d="M158 252 V296" stroke="#5b4632" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M161 258 L161 290 L184 290 Z" fill="#fbf2df" />
        <path d="M155 262 L155 290 L138 290 Z" fill="#f4dc9c" />
        <rect x="128" y="314" width="56" height="4" rx="2" fill="#fdf4e3" opacity="0.35" />
      </g>

      {/* Main sailboat */}
      <g className="story-boat">
        <path d="M570 332 H690 L666 358 H594 Z" fill="#2f5942" />
        <path d="M582 338 H678" stroke="#f3e6cf" strokeWidth="4" opacity="0.65" />
        <path d="M630 230 V334" stroke="#5b4632" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M630 230 L648 237 L630 244 Z" fill="#d9825c" />
        <path d="M636 238 L636 326 L690 326 Z" fill="#fbf2df" />
        <path d="M624 252 L624 326 L578 326 Z" fill="#f4dc9c" />
        <path d="M636 262 L636 318 L672 318 Z" fill="#f3d9a8" opacity="0.55" />
        <rect x="584" y="368" width="92" height="5" rx="2.5" fill="#fdf4e3" opacity="0.35" />
        <rect x="612" y="380" width="52" height="4" rx="2" fill="#fdf4e3" opacity="0.25" />
      </g>

      {/* Brick café building */}
      <rect x="20" y="84" width="430" height="278" fill="url(#waterfront-brick)" />
      <rect x="14" y="74" width="442" height="18" rx="4" fill="#8f4a37" />
      <rect x="14" y="92" width="442" height="5" fill="#75392a" opacity="0.55" />
      <rect x="20" y="214" width="430" height="132" fill="#2f5942" />
      <rect x="20" y="214" width="430" height="7" fill="#244936" />
      <rect x="20" y="340" width="430" height="22" fill="#8f4a37" />
      <rect x="20" y="340" width="430" height="4" fill="#75392a" opacity="0.6" />

      {/* Upper arched windows */}
      {upperWindows.map((x) => (
        <g key={x}>
          <path
            d={`M${x} 202 V154 A39 39 0 0 1 ${x + 78} 154 V202 Z`}
            fill="url(#waterfront-glass)"
            stroke="#fdf6e6"
            strokeWidth="5"
          />
          <path
            d={`M${x + 39} 118 V202 M${x} 170 H${x + 78}`}
            stroke="#8f4a37"
            strokeWidth="4"
            opacity="0.7"
          />
          <rect x={x - 4} y="202" width="86" height="8" rx="3" fill="#e8d6b8" />
        </g>
      ))}

      {/* Awning one */}
      <path d="M56 214 H206 L220 238 H42 Z" fill="url(#waterfront-awning)" />
      <path
        d="M42 238 q22.25 16 44.5 0 q22.25 16 44.5 0 q22.25 16 44.5 0 q22.25 16 44.5 0 Z"
        fill="url(#waterfront-awning)"
      />
      <path
        d="M42 238 q22.25 16 44.5 0 q22.25 16 44.5 0 q22.25 16 44.5 0 q22.25 16 44.5 0"
        fill="none"
        stroke="#b98a3c"
        strokeWidth="2.2"
        opacity="0.55"
      />
      {/* Awning two */}
      <path d="M254 214 H404 L418 238 H240 Z" fill="url(#waterfront-awning)" />
      <path
        d="M240 238 q22.25 16 44.5 0 q22.25 16 44.5 0 q22.25 16 44.5 0 q22.25 16 44.5 0 Z"
        fill="url(#waterfront-awning)"
      />
      <path
        d="M240 238 q22.25 16 44.5 0 q22.25 16 44.5 0 q22.25 16 44.5 0 q22.25 16 44.5 0"
        fill="none"
        stroke="#b98a3c"
        strokeWidth="2.2"
        opacity="0.55"
      />

      {/* Storefront windows and doors */}
      <rect
        x="52"
        y="252"
        width="124"
        height="72"
        rx="8"
        fill="url(#waterfront-glass)"
        stroke="#1f3d2d"
        strokeWidth="6"
      />
      <path d="M114 254 V322" stroke="#1f3d2d" strokeWidth="5" />
      <path d="M64 296 L96 264 L118 264 L78 318 L64 318 Z" fill="#ffffff" opacity="0.22" />
      <rect x="46" y="322" width="136" height="8" rx="4" fill="#d9c9a8" />
      <rect x="186" y="244" width="36" height="96" rx="6" fill="#1f3d2d" />
      <rect x="192" y="250" width="24" height="48" rx="4" fill="url(#waterfront-glass)" />
      <circle cx="214" cy="318" r="3" fill="#f4dc9c" />

      <rect
        x="250"
        y="252"
        width="124"
        height="72"
        rx="8"
        fill="url(#waterfront-glass)"
        stroke="#1f3d2d"
        strokeWidth="6"
      />
      <path d="M312 254 V322" stroke="#1f3d2d" strokeWidth="5" />
      <path d="M262 296 L294 264 L316 264 L276 318 L262 318 Z" fill="#ffffff" opacity="0.22" />
      <rect x="244" y="322" width="136" height="8" rx="4" fill="#d9c9a8" />
      <rect x="384" y="244" width="36" height="96" rx="6" fill="#1f3d2d" />
      <rect x="390" y="250" width="24" height="48" rx="4" fill="url(#waterfront-glass)" />
      <circle cx="412" cy="318" r="3" fill="#f4dc9c" />

      {/* Warm interior lamps behind the glass */}
      <circle cx="84" cy="282" r="14" fill="#fbe08c" opacity="0.55" />
      <circle cx="156" cy="282" r="14" fill="#fbe08c" opacity="0.4" />
      <circle cx="282" cy="282" r="14" fill="#fbe08c" opacity="0.55" />
      <circle cx="354" cy="282" r="14" fill="#fbe08c" opacity="0.4" />

      {/* Promenade and railing */}
      <rect x="0" y="362" width="800" height="88" fill="#eadbc1" />
      <rect x="0" y="362" width="800" height="8" fill="#d8c5a4" />
      <path
        d="M60 408 H740 M20 434 H780"
        stroke="#d6c3a3"
        strokeWidth="3"
        opacity="0.85"
      />
      <g fill="#2f473b">
        <rect x="458" y="318" width="342" height="9" rx="4" />
        <rect x="458" y="340" width="342" height="5" rx="2.5" opacity="0.85" />
        <rect x="466" y="318" width="8" height="44" rx="4" />
        <rect x="536" y="318" width="8" height="44" rx="4" />
        <rect x="606" y="318" width="8" height="44" rx="4" />
        <rect x="676" y="318" width="8" height="44" rx="4" />
        <rect x="746" y="318" width="8" height="44" rx="4" />
        <rect x="792" y="318" width="8" height="44" rx="4" />
      </g>

      {/* Lamp post */}
      <circle className="story-glow" cx="500" cy="238" r="34" fill="url(#waterfront-glow)" />
      <rect x="497" y="244" width="6" height="118" rx="3" fill="#2f473b" />
      <rect x="486" y="220" width="28" height="28" rx="6" fill="#f7d996" stroke="#2f473b" strokeWidth="4" />
      <path d="M482 220 L500 204 L518 220 Z" fill="#2f473b" />
      <path d="M500 224 V244" stroke="#2f473b" strokeWidth="4" />

      {/* Tree on the right */}
      <rect x="743" y="286" width="10" height="76" rx="4" fill="#6f4b32" />
      <g>
        <circle cx="748" cy="268" r="36" fill="#5c8a6b" />
        <circle cx="722" cy="284" r="22" fill="#7fa88b" />
        <circle cx="774" cy="280" r="24" fill="#6f9a7c" />
        <circle cx="748" cy="240" r="24" fill="#7fa88b" />
      </g>

      {/* Planter on the promenade */}
      <g>
        <rect x="132" y="372" width="104" height="22" rx="8" fill="#b9654a" />
        <g fill="#5c8a6b">
          <circle cx="152" cy="368" r="13" />
          <circle cx="178" cy="362" r="16" />
          <circle cx="206" cy="368" r="14" />
          <circle cx="226" cy="370" r="10" />
        </g>
        <circle cx="168" cy="358" r="4.5" fill="#f4dc9c" />
        <circle cx="198" cy="362" r="4.5" fill="#f19575" />
      </g>
    </svg>
  );
}

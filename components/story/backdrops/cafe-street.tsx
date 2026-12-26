type CafeStreetBackdropProps = {
  label: string;
};

/** Original flat-vector illustration: a corner café on a sunny morning street. */
export function CafeStreetBackdrop({ label }: CafeStreetBackdropProps) {
  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      data-testid="story-backdrop"
      data-backdrop="cafe-street"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="street-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f9e6bd" />
          <stop offset="60%" stopColor="#f7d7ab" />
          <stop offset="100%" stopColor="#f3c99a" />
        </linearGradient>
        <linearGradient id="street-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe8ad" />
          <stop offset="100%" stopColor="#f5c069" />
        </linearGradient>
        <pattern id="street-awning" width="46" height="10" patternUnits="userSpaceOnUse">
          <rect width="23" height="10" fill="#e7b657" />
          <rect x="23" width="23" height="10" fill="#fbf1dc" />
        </pattern>
      </defs>

      {/* Sky, sun, clouds */}
      <rect width="800" height="450" fill="url(#street-sky)" />
      <circle cx="646" cy="82" r="66" fill="#fbe3a0" opacity="0.4" />
      <circle cx="646" cy="82" r="42" fill="#f8d377" />
      <g fill="#fdf4e3" opacity="0.82">
        <g className="story-cloud">
          <ellipse cx="120" cy="70" rx="46" ry="16" />
          <ellipse cx="156" cy="58" rx="32" ry="15" />
          <ellipse cx="86" cy="62" rx="24" ry="12" />
        </g>
        <g className="story-cloud-slow">
          <ellipse cx="520" cy="44" rx="36" ry="12" />
          <ellipse cx="552" cy="36" rx="24" ry="10" />
        </g>
      </g>
      <g className="story-bird" fill="none" stroke="#7c6a58" strokeWidth="2.5" strokeLinecap="round" opacity="0.55">
        <path d="M420 82 q6 -6 12 0 q6 -6 12 0" />
        <path d="M470 104 q5 -5 10 0 q5 -5 10 0" />
      </g>

      {/* Neighboring buildings */}
      <rect x="0" y="128" width="132" height="276" fill="#dcb79c" />
      <rect x="0" y="128" width="132" height="18" fill="#c99d80" />
      <g fill="#f7e2bd">
        <rect x="22" y="168" width="26" height="38" rx="4" />
        <rect x="72" y="168" width="26" height="38" rx="4" />
        <rect x="22" y="228" width="26" height="38" rx="4" />
        <rect x="72" y="228" width="26" height="38" rx="4" />
      </g>
      <g fill="#c9a389">
        <rect x="22" y="168" width="26" height="10" rx="4" />
        <rect x="72" y="168" width="26" height="10" rx="4" />
        <rect x="22" y="228" width="26" height="10" rx="4" />
        <rect x="72" y="228" width="26" height="10" rx="4" />
      </g>
      <rect x="660" y="104" width="140" height="300" fill="#d6b198" />
      <rect x="660" y="104" width="140" height="16" fill="#bf967c" />
      <g fill="#f7e2bd">
        <rect x="686" y="146" width="28" height="40" rx="4" />
        <rect x="738" y="146" width="28" height="40" rx="4" />
        <rect x="686" y="210" width="28" height="40" rx="4" />
        <rect x="738" y="210" width="28" height="40" rx="4" />
      </g>
      <g fill="#c9a389">
        <rect x="686" y="146" width="28" height="10" rx="4" />
        <rect x="738" y="146" width="28" height="10" rx="4" />
        <rect x="686" y="210" width="28" height="10" rx="4" />
        <rect x="738" y="210" width="28" height="10" rx="4" />
      </g>

      {/* Corner café building */}
      <rect x="150" y="112" width="500" height="292" fill="#f6e8cf" />
      <rect x="150" y="112" width="500" height="20" fill="#d68862" />
      <rect x="150" y="132" width="500" height="6" fill="#c57456" />
      <rect x="150" y="224" width="500" height="180" fill="#2f5942" />
      <rect x="150" y="224" width="500" height="8" fill="#244936" />

      {/* Sign board with a cup emblem and abstract lettering */}
      <rect x="288" y="146" width="224" height="42" rx="12" fill="#244936" />
      <path d="M306 163 h16 v9 a6 6 0 0 1 -6 6 h-4 a6 6 0 0 1 -6 -6 z" fill="#f4dc9c" />
      <path
        d="M322 165 h4 a4 4 0 0 1 0 8 h-4"
        fill="none"
        stroke="#f4dc9c"
        strokeWidth="2.5"
      />
      <path
        className="story-steam"
        d="M311 154 q3 -5 0 -9 M318 154 q3 -5 0 -9"
        fill="none"
        stroke="#f4dc9c"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.8"
      />
      <rect x="342" y="160" width="98" height="5" rx="2.5" fill="#f8f3e6" opacity="0.9" />
      <rect x="342" y="171" width="62" height="4" rx="2" fill="#f8f3e6" opacity="0.55" />

      {/* Striped awning with scalloped valance */}
      <path d="M196 188 L604 188 L630 226 L170 226 Z" fill="url(#street-awning)" />
      <path d="M196 188 L604 188 L606 194 L194 194 Z" fill="#b5652f" opacity="0.35" />
      <path
        d="M170 226 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 Z"
        fill="url(#street-awning)"
      />
      <path
        d="M170 226 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0 q23 20 46 0"
        fill="none"
        stroke="#b98a3c"
        strokeWidth="2.5"
        opacity="0.55"
      />

      {/* Storefront windows and door */}
      <rect
        x="190"
        y="252"
        width="164"
        height="136"
        rx="10"
        fill="url(#street-glass)"
        stroke="#1f3d2d"
        strokeWidth="8"
      />
      <rect
        x="446"
        y="252"
        width="164"
        height="136"
        rx="10"
        fill="url(#street-glass)"
        stroke="#1f3d2d"
        strokeWidth="8"
      />
      <path
        d="M206 300 L262 260 L296 260 L222 346 L206 346 Z"
        fill="#ffffff"
        opacity="0.22"
      />
      <path
        d="M462 300 L518 260 L552 260 L478 346 L462 346 Z"
        fill="#ffffff"
        opacity="0.22"
      />
      <path
        d="M272 256 V384 M446 320 H606 M190 320 H350"
        fill="none"
        stroke="#1f3d2d"
        strokeWidth="6"
      />
      <rect x="372" y="250" width="56" height="162" rx="8" fill="#1f3d2d" />
      <rect x="381" y="258" width="38" height="86" rx="6" fill="url(#street-glass)" />
      <circle cx="412" cy="340" r="4.5" fill="#f4dc9c" />
      <rect
        x="382"
        y="358"
        width="36"
        height="42"
        rx="4"
        fill="#244936"
        stroke="#3c6b52"
        strokeWidth="2.5"
      />
      <rect x="358" y="404" width="84" height="10" rx="5" fill="#cdbfa6" />

      {/* Flower boxes */}
      <g>
        <rect x="188" y="384" width="168" height="22" rx="8" fill="#b9654a" />
        <g fill="#5c8a6b">
          <circle cx="208" cy="378" r="15" />
          <circle cx="236" cy="372" r="17" />
          <circle cx="266" cy="379" r="14" />
          <circle cx="294" cy="372" r="16" />
          <circle cx="324" cy="379" r="15" />
          <circle cx="344" cy="376" r="12" />
        </g>
        <g>
          <circle cx="222" cy="370" r="5" fill="#f19575" />
          <circle cx="280" cy="366" r="5" fill="#f4dc9c" />
          <circle cx="336" cy="370" r="5" fill="#f19575" />
          <circle cx="254" cy="378" r="4" fill="#fdfbf5" />
        </g>
      </g>
      <g>
        <rect x="444" y="384" width="168" height="22" rx="8" fill="#b9654a" />
        <g fill="#5c8a6b">
          <circle cx="464" cy="378" r="15" />
          <circle cx="492" cy="372" r="17" />
          <circle cx="522" cy="379" r="14" />
          <circle cx="550" cy="372" r="16" />
          <circle cx="580" cy="379" r="15" />
          <circle cx="600" cy="376" r="12" />
        </g>
        <g>
          <circle cx="478" cy="370" r="5" fill="#f4dc9c" />
          <circle cx="536" cy="366" r="5" fill="#f19575" />
          <circle cx="592" cy="370" r="5" fill="#f4dc9c" />
          <circle cx="510" cy="378" r="4" fill="#fdfbf5" />
        </g>
      </g>

      {/* Sidewalk */}
      <rect x="0" y="404" width="800" height="46" fill="#e9dcc3" />
      <rect x="0" y="404" width="800" height="5" fill="#cdbfa6" />
      <path
        d="M120 409 L96 450 M310 409 L296 450 M510 409 L524 450 M700 409 L724 450"
        stroke="#d6c6a8"
        strokeWidth="3"
        opacity="0.8"
      />

      {/* Potted plant on the left */}
      <g>
        <rect x="62" y="366" width="58" height="12" rx="6" fill="#b26345" />
        <path d="M68 378 H114 L108 422 Q90 428 74 422 Z" fill="#c57456" />
        <ellipse cx="74" cy="342" rx="12" ry="26" fill="#5c8a6b" transform="rotate(-24 74 342)" />
        <ellipse cx="102" cy="338" rx="12" ry="28" fill="#6f9a7c" transform="rotate(20 102 338)" />
        <ellipse cx="88" cy="324" rx="11" ry="30" fill="#3f7357" />
        <ellipse cx="88" cy="318" rx="7" ry="20" fill="#7fa88b" />
      </g>

      {/* Bicycle */}
      <g fill="none" stroke="#2b3a32" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="690" cy="402" r="26" strokeWidth="5" />
        <circle cx="764" cy="402" r="26" strokeWidth="5" />
        <circle cx="690" cy="402" r="4" fill="#2b3a32" stroke="none" />
        <circle cx="764" cy="402" r="4" fill="#2b3a32" stroke="none" />
        <path d="M722 402 L706 364 M706 364 L748 362 M722 402 L748 362" strokeWidth="4.5" />
        <path d="M690 402 L706 364 M690 402 L722 402 M748 362 L764 402" strokeWidth="4" />
        <path d="M748 362 L744 348 M736 348 H756" strokeWidth="4.5" />
        <path d="M696 360 H714" strokeWidth="6" />
        <circle cx="722" cy="402" r="6" strokeWidth="3" fill="#e9dcc3" />
      </g>
      <rect
        x="752"
        y="346"
        width="26"
        height="20"
        rx="4"
        fill="#e7b657"
        stroke="#8b5f38"
        strokeWidth="2.5"
      />
      <path d="M758 346 V366 M766 346 V366 M774 346 V366" stroke="#8b5f38" strokeWidth="2" />
    </svg>
  );
}

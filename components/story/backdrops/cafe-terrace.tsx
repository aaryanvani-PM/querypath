type StoryBackdropArtProps = {
  label: string;
};

const BULBS: Array<{ x: number; y: number }> = [
  { x: 44, y: 56 },
  { x: 104, y: 73 },
  { x: 166, y: 84 },
  { x: 228, y: 86 },
  { x: 290, y: 78 },
  { x: 350, y: 63 },
  { x: 398, y: 50 },
  { x: 456, y: 61 },
  { x: 518, y: 74 },
  { x: 580, y: 80 },
  { x: 642, y: 76 },
  { x: 704, y: 64 },
  { x: 766, y: 48 },
];

const CHAIRS = [
  { x: 142, fill: "#c96c4d", panel: "#dd8a6e" },
  { x: 280, fill: "#f3e6cf", panel: "#fbf4e6" },
  { x: 418, fill: "#35634a", panel: "#4d7d62" },
  { x: 534, fill: "#e0ae4e", panel: "#f0c66f" },
];

/** Original flat-vector illustration: a late-afternoon café terrace. */
export function CafeTerraceBackdrop({ label }: StoryBackdropArtProps) {
  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      data-testid="story-backdrop"
      data-backdrop="cafe-terrace"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="terrace-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fae0b0" />
          <stop offset="55%" stopColor="#f8cf9d" />
          <stop offset="100%" stopColor="#f4bd8a" />
        </linearGradient>
        <linearGradient id="terrace-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ecd3ad" />
          <stop offset="100%" stopColor="#dfbc8f" />
        </linearGradient>
        <linearGradient id="terrace-window" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe8a8" />
          <stop offset="100%" stopColor="#efb361" />
        </linearGradient>
        <pattern id="terrace-brick" width="48" height="20" patternUnits="userSpaceOnUse">
          <rect width="48" height="20" fill="#dfb28d" />
          <path
            d="M0 10 H48 M24 0 V10 M0 10 V20 M48 10 V20"
            stroke="#cd9f7a"
            strokeWidth="2"
          />
        </pattern>
      </defs>

      {/* Sky */}
      <rect width="800" height="450" fill="url(#terrace-sky)" />
      <circle cx="136" cy="104" r="88" fill="#fbe3a0" opacity="0.32" />
      <circle cx="136" cy="104" r="48" fill="#f8cf78" />
      <g fill="#fdf4e3" opacity="0.8">
        <g className="story-cloud">
          <ellipse cx="356" cy="64" rx="48" ry="15" />
          <ellipse cx="392" cy="54" rx="32" ry="13" />
        </g>
        <g className="story-cloud-slow">
          <ellipse cx="588" cy="96" rx="40" ry="12" />
          <ellipse cx="620" cy="88" rx="24" ry="10" />
        </g>
      </g>

      {/* Garden greenery behind the low wall */}
      <g>
        <circle cx="60" cy="244" r="44" fill="#6f9a7c" />
        <circle cx="122" cy="230" r="40" fill="#7fa88b" />
        <circle cx="184" cy="244" r="34" fill="#5f8d6f" />
        <circle cx="30" cy="252" r="30" fill="#5f8d6f" />
        <circle cx="548" cy="228" r="38" fill="#6f9a7c" />
        <circle cx="594" cy="242" r="30" fill="#7fa88b" />
      </g>

      {/* Low wall */}
      <rect x="0" y="252" width="640" height="88" fill="url(#terrace-brick)" />
      <rect x="0" y="244" width="642" height="12" rx="4" fill="#c99a74" />
      <rect x="0" y="256" width="640" height="5" fill="#b98a66" opacity="0.5" />

      {/* Right building with arched window */}
      <rect x="640" y="30" width="160" height="310" fill="#f0d8b6" />
      <rect x="640" y="44" width="6" height="296" fill="#dcbf99" />
      <rect x="632" y="30" width="168" height="14" fill="#c57456" />
      <path
        d="M668 286 V190 A44 44 0 0 1 756 190 V286 Z"
        fill="url(#terrace-window)"
        stroke="#b7834f"
        strokeWidth="8"
      />
      <path
        d="M712 150 V286 M672 218 H752"
        fill="none"
        stroke="#b7834f"
        strokeWidth="5"
      />
      <path
        d="M682 274 L706 240 L722 240 L694 284 Z"
        fill="#ffffff"
        opacity="0.24"
      />
      <rect x="658" y="286" width="110" height="10" rx="4" fill="#c99a74" />

      {/* Terrace floor */}
      <rect x="0" y="340" width="800" height="110" fill="url(#terrace-floor)" />
      <g stroke="#d2ad82" strokeWidth="2.5" opacity="0.85">
        <path d="M0 374 H800 M0 408 H800 M0 440 H800" />
        <path d="M120 340 V374 M280 340 V374 M440 340 V374 M600 340 V374" />
        <path d="M60 374 V408 M200 374 V408 M360 374 V408 M520 374 V408 M680 374 V408" />
        <path d="M120 408 V440 M280 408 V440 M440 408 V440 M600 408 V440" />
        <path d="M60 440 V450 M200 440 V450 M360 440 V450 M520 440 V450 M680 440 V450" />
      </g>

      {/* Climbing vines on the right building */}
      <g>
        <path
          d="M648 300 Q628 240 648 190 Q662 150 646 112"
          fill="none"
          stroke="#3f6b52"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <g fill="#6f9a7c">
          <ellipse cx="640" cy="272" rx="11" ry="6" transform="rotate(-32 640 272)" />
          <ellipse cx="636" cy="238" rx="11" ry="6" transform="rotate(28 636 238)" />
          <ellipse cx="648" cy="206" rx="11" ry="6" transform="rotate(-28 648 206)" />
          <ellipse cx="642" cy="170" rx="11" ry="6" transform="rotate(30 642 170)" />
          <ellipse cx="650" cy="138" rx="10" ry="6" transform="rotate(-24 650 138)" />
          <ellipse cx="658" cy="108" rx="10" ry="6" transform="rotate(26 658 108)" />
        </g>
        <g fill="#5c8a6b">
          <ellipse cx="648" cy="254" rx="9" ry="5" transform="rotate(34 648 254)" />
          <ellipse cx="644" cy="222" rx="9" ry="5" transform="rotate(-30 644 222)" />
          <ellipse cx="646" cy="188" rx="9" ry="5" transform="rotate(32 646 188)" />
          <ellipse cx="650" cy="152" rx="9" ry="5" transform="rotate(-28 650 152)" />
        </g>
        <path
          d="M800 70 Q760 110 774 170 Q782 210 762 246"
          fill="none"
          stroke="#3f6b52"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <g fill="#6f9a7c">
          <ellipse cx="774" cy="112" rx="11" ry="6" transform="rotate(30 774 112)" />
          <ellipse cx="772" cy="150" rx="11" ry="6" transform="rotate(-28 772 150)" />
          <ellipse cx="780" cy="190" rx="11" ry="6" transform="rotate(30 780 190)" />
          <ellipse cx="766" cy="226" rx="10" ry="6" transform="rotate(-26 766 226)" />
        </g>
      </g>

      {/* String lights */}
      <g fill="none" stroke="#3a4a3f" strokeWidth="3">
        <path d="M-10 38 Q200 106 412 54" />
        <path d="M412 54 Q610 100 810 38" />
      </g>
      {BULBS.map((bulb, index) => (
        <g
          key={`${bulb.x}-${bulb.y}`}
          className={index % 2 === 0 ? "story-twinkle" : "story-twinkle story-twinkle-alt"}
        >
          <circle cx={bulb.x} cy={bulb.y + 8} r="15" fill="#fbe08c" opacity="0.24" />
          <rect x={bulb.x - 3} y={bulb.y - 5} width="6" height="6" rx="2" fill="#3a4a3f" />
          <circle cx={bulb.x} cy={bulb.y + 7} r="6" fill="#fbe08c" />
        </g>
      ))}

      {/* Hanging vines in the top-left corner */}
      <g className="story-sway">
        <path
          d="M-4 12 Q46 76 26 140 Q16 182 34 214"
          fill="none"
          stroke="#3f6b52"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <g fill="#6f9a7c">
          <ellipse cx="32" cy="66" rx="12" ry="6" transform="rotate(34 32 66)" />
          <ellipse cx="34" cy="102" rx="12" ry="6" transform="rotate(-30 34 102)" />
          <ellipse cx="24" cy="144" rx="12" ry="6" transform="rotate(30 24 144)" />
          <ellipse cx="30" cy="184" rx="11" ry="6" transform="rotate(-26 30 184)" />
        </g>
        <g fill="#5c8a6b">
          <ellipse cx="16" cy="44" rx="10" ry="5" transform="rotate(-24 16 44)" />
          <ellipse cx="38" cy="84" rx="10" ry="5" transform="rotate(-30 38 84)" />
          <ellipse cx="22" cy="124" rx="10" ry="5" transform="rotate(28 22 124)" />
          <ellipse cx="26" cy="166" rx="10" ry="5" transform="rotate(-30 26 166)" />
        </g>
      </g>

      {/* Chairs behind the table */}
      {CHAIRS.map((chair) => (
        <g key={chair.x}>
          <rect
            x={chair.x}
            y="280"
            width="58"
            height="68"
            rx="15"
            fill={chair.fill}
          />
          <rect
            x={chair.x + 9}
            y="290"
            width="40"
            height="34"
            rx="9"
            fill={chair.panel}
          />
        </g>
      ))}

      {/* Long communal table */}
      <rect x="152" y="356" width="18" height="94" rx="4" fill="#7a5130" />
      <rect x="542" y="356" width="18" height="94" rx="4" fill="#7a5130" />
      <rect x="108" y="318" width="500" height="26" rx="6" fill="#b7834f" />
      <path d="M122 323 H594" stroke="#cf9d68" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
      <rect x="116" y="344" width="484" height="12" rx="5" fill="#8b5f38" />

      {/* Tabletop still life */}
      <g>
        {/* Cup one */}
        <ellipse cx="192" cy="314" rx="24" ry="5.5" fill="#f3e6cf" />
        <rect x="180" y="297" width="24" height="16" rx="5" fill="#fdfbf5" />
        <path
          d="M204 301 h4 a5 5 0 0 1 0 10 h-4"
          fill="none"
          stroke="#fdfbf5"
          strokeWidth="3.5"
        />
        <ellipse cx="192" cy="297" rx="10" ry="3" fill="#8b5f38" />

        {/* Cup two */}
        <ellipse cx="256" cy="314" rx="22" ry="5" fill="#f3e6cf" />
        <rect x="245" y="298" width="22" height="15" rx="5" fill="#d9825c" />
        <path
          d="M267 302 h4 a5 5 0 0 1 0 9 h-4"
          fill="none"
          stroke="#d9825c"
          strokeWidth="3.2"
        />

        {/* Herb pot */}
        <path d="M326 318 L330 298 H354 L358 318 Z" fill="#c57456" />
        <rect x="324" y="294" width="36" height="8" rx="3" fill="#b26345" />
        <g>
          <circle cx="340" cy="282" r="14" fill="#5c8a6b" />
          <circle cx="328" cy="286" r="10" fill="#7fa88b" />
          <circle cx="352" cy="286" r="10" fill="#3f7357" />
        </g>

        {/* Plates */}
        <ellipse cx="424" cy="314" rx="27" ry="5.5" fill="#f3e6cf" />
        <ellipse cx="424" cy="306" rx="24" ry="5" fill="#fdfbf5" />
        <ellipse cx="424" cy="299" rx="21" ry="4.5" fill="#f3e6cf" />

        {/* Glass carafe */}
        <path
          d="M472 318 L477 280 Q479 272 488 272 Q497 272 499 280 L504 318 Z"
          fill="#cfe6e6"
          opacity="0.8"
        />
        <rect x="483" y="260" width="10" height="14" rx="4" fill="#cfe6e6" opacity="0.8" />
        <path
          d="M475 302 Q488 298 501 302 L504 318 H472 Z"
          fill="#9dcbd4"
          opacity="0.75"
        />
        <path d="M480 286 L478 310" stroke="#ffffff" strokeWidth="3" opacity="0.6" strokeLinecap="round" />

        {/* Flower vase */}
        <path
          d="M542 318 Q538 296 551 288 H563 Q576 296 572 318 Z"
          fill="#f3e6cf"
          stroke="#d6c3a3"
          strokeWidth="2"
        />
        <g fill="none" stroke="#3f6b52" strokeWidth="2.5" strokeLinecap="round">
          <path d="M552 288 Q544 274 542 260" />
          <path d="M557 288 Q557 270 558 254" />
          <path d="M562 288 Q570 276 574 262" />
        </g>
        <circle cx="541" cy="259" r="7" fill="#f19575" />
        <circle cx="558" cy="251" r="7" fill="#f4dc9c" />
        <circle cx="575" cy="261" r="6" fill="#fdfbf5" />
      </g>

      {/* Big foreground planter on the left */}
      <g>
        <g fill="none" stroke="#3f6b52" strokeWidth="4" strokeLinecap="round">
          <path d="M70 384 Q50 346 44 322" />
          <path d="M72 384 Q72 334 74 306" />
          <path d="M76 384 Q94 342 104 322" />
          <path d="M68 384 Q38 364 26 352" />
        </g>
        <ellipse cx="42" cy="316" rx="15" ry="42" fill="#4f7d5f" transform="rotate(-28 42 316)" />
        <ellipse cx="73" cy="300" rx="16" ry="48" fill="#5f8f6e" transform="rotate(-4 73 300)" />
        <ellipse cx="104" cy="316" rx="15" ry="42" fill="#6f9a7c" transform="rotate(24 104 316)" />
        <ellipse cx="24" cy="348" rx="12" ry="30" fill="#6f9a7c" transform="rotate(-50 24 348)" />
        <path d="M70 302 V380 M42 320 V380 M104 320 V380" stroke="#3f6b52" strokeWidth="3" />
        <rect x="30" y="378" width="82" height="16" rx="6" fill="#b26345" />
        <path d="M36 394 L40 450 H104 L108 394 Z" fill="#c57456" />
      </g>
    </svg>
  );
}

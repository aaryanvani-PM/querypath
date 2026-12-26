type StoryBackdropArtProps = {
  label: string;
};

/** Original flat-vector illustration: a warm independent coffee shop counter. */
export function CafeCounterBackdrop({ label }: StoryBackdropArtProps) {
  const shelfCups = [
    { x: 496, fill: "#f3e6cd" },
    { x: 534, fill: "#d9825c" },
    { x: 682, fill: "#f3e6cd" },
    { x: 714, fill: "#7fa88b" },
  ];
  const shelfTwoCups = [
    { x: 496, fill: "#e9bd5e" },
    { x: 632, fill: "#f3e6cd" },
    { x: 664, fill: "#d9825c" },
  ];

  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      data-testid="story-backdrop"
      data-backdrop="cafe-counter"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="counter-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbe7bb" />
          <stop offset="70%" stopColor="#f7cf9d" />
          <stop offset="100%" stopColor="#eabf93" />
        </linearGradient>
        <radialGradient id="counter-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbe08c" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#fbe08c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="counter-machine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d47257" />
          <stop offset="100%" stopColor="#b9533b" />
        </linearGradient>
      </defs>

      {/* Wall */}
      <rect width="800" height="450" fill="#f3e4cc" />
      <g stroke="#e6d3b5" strokeWidth="2" opacity="0.9">
        <path d="M96 0 V334 M192 0 V334 M288 0 V334 M384 0 V334 M480 0 V334 M576 0 V334 M672 0 V334 M768 0 V334" />
      </g>

      {/* Window */}
      <rect x="28" y="36" width="268" height="264" rx="12" fill="#2f5942" />
      <rect x="42" y="50" width="240" height="236" rx="5" fill="url(#counter-sky)" />
      <circle cx="214" cy="106" r="28" fill="#f8d377" />
      <circle cx="214" cy="106" r="42" fill="#fbe3a0" opacity="0.35" />
      <g fill="#d6aa86">
        <rect x="42" y="212" width="50" height="74" />
        <rect x="100" y="190" width="40" height="96" />
        <rect x="150" y="220" width="64" height="66" />
        <rect x="222" y="202" width="42" height="84" />
      </g>
      <g fill="#e9c8a4">
        <rect x="54" y="232" width="12" height="16" rx="2" />
        <rect x="110" y="212" width="10" height="14" rx="2" />
        <rect x="164" y="240" width="12" height="16" rx="2" />
        <rect x="236" y="222" width="10" height="14" rx="2" />
      </g>
      <g fill="#5c8a6b">
        <circle cx="88" cy="196" r="22" />
        <circle cx="112" cy="182" r="18" />
        <circle cx="70" cy="184" r="14" />
      </g>
      <path
        d="M162 50 V286 M42 168 H282"
        fill="none"
        stroke="#2f5942"
        strokeWidth="8"
      />
      <rect x="18" y="292" width="288" height="14" rx="6" fill="#b7834f" />

      {/* Sun rays */}
      <path d="M196 62 L274 62 L628 450 L402 450 Z" fill="#fbe3a0" opacity="0.2" />
      <path d="M118 62 L156 62 L440 450 L332 450 Z" fill="#fbe3a0" opacity="0.14" />

      {/* Pendant lamps */}
      <path d="M404 0 V62 M622 0 V42" stroke="#3f3a32" strokeWidth="3" />
      <circle className="story-glow" cx="404" cy="112" r="58" fill="url(#counter-glow)" />
      <path d="M374 94 Q404 52 434 94 Z" fill="#d9825c" />
      <path d="M374 94 H434" stroke="#b9654a" strokeWidth="6" strokeLinecap="round" />
      <circle cx="404" cy="102" r="8" fill="#f9dc8a" />
      <circle className="story-glow" cx="622" cy="84" r="42" fill="url(#counter-glow)" />
      <path d="M600 70 Q622 40 644 70 Z" fill="#e9bd5e" />
      <path d="M600 70 H644" stroke="#c99b37" strokeWidth="5" strokeLinecap="round" />
      <circle cx="622" cy="76" r="6" fill="#f9dc8a" />

      {/* Hanging plant */}
      <g className="story-sway">
        <path d="M322 24 V44" stroke="#7c6a58" strokeWidth="2.5" />
        <path d="M308 44 H336 L332 62 H312 Z" fill="#c57456" />
        <g fill="none" stroke="#5c8a6b" strokeWidth="3.5" strokeLinecap="round">
          <path d="M310 60 Q292 96 300 150" />
          <path d="M318 62 Q318 104 306 176" />
          <path d="M330 62 Q346 94 340 138" />
        </g>
        <g fill="#6f9a7c">
          <ellipse cx="296" cy="88" rx="9" ry="5" transform="rotate(-32 296 88)" />
          <ellipse cx="304" cy="116" rx="10" ry="5" transform="rotate(28 304 116)" />
          <ellipse cx="296" cy="144" rx="9" ry="5" transform="rotate(-24 296 144)" />
          <ellipse cx="322" cy="96" rx="10" ry="5" transform="rotate(30 322 96)" />
          <ellipse cx="312" cy="132" rx="9" ry="5" transform="rotate(-26 312 132)" />
          <ellipse cx="302" cy="168" rx="9" ry="5" transform="rotate(22 302 168)" />
          <ellipse cx="342" cy="96" rx="9" ry="5" transform="rotate(28 342 96)" />
          <ellipse cx="344" cy="126" rx="9" ry="5" transform="rotate(-24 344 126)" />
        </g>
      </g>

      {/* Shelves */}
      {[112, 182, 252].map((shelfY) => (
        <g key={shelfY}>
          <rect x="474" y={shelfY} width="310" height="11" rx="4" fill="#a87345" />
          <path
            d={`M500 ${shelfY + 11} L500 ${shelfY + 25} M758 ${shelfY + 11} L758 ${shelfY + 25}`}
            stroke="#8b5f38"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* Shelf one items */}
      {shelfCups.map((cup) => (
        <g key={cup.x}>
          <rect x={cup.x} y={84} width="26" height="28" rx="7" fill={cup.fill} />
          <path
            d={`M${cup.x + 26} 92 h5 a7 7 0 0 1 0 14 h-5`}
            fill="none"
            stroke={cup.fill}
            strokeWidth="4"
          />
        </g>
      ))}
      <rect x="572" y="70" width="36" height="42" rx="8" fill="#f3e6cd" />
      <rect x="578" y="62" width="24" height="9" rx="3" fill="#b7834f" />
      <rect x="580" y="84" width="20" height="4" rx="2" fill="#d9825c" />
      <g>
        <path d="M744 112 L746 88 H772 L774 112 Z" fill="#c57456" />
        <ellipse cx="758" cy="72" rx="11" ry="20" fill="#5c8a6b" />
        <ellipse cx="748" cy="80" rx="8" ry="15" fill="#6f9a7c" transform="rotate(-26 748 80)" />
        <ellipse cx="770" cy="80" rx="8" ry="15" fill="#3f7357" transform="rotate(26 770 80)" />
      </g>

      {/* Shelf two items */}
      {shelfTwoCups.map((cup) => (
        <g key={cup.x}>
          <rect x={cup.x} y={154} width="26" height="28" rx="7" fill={cup.fill} />
          <path
            d={`M${cup.x + 26} 162 h5 a7 7 0 0 1 0 14 h-5`}
            fill="none"
            stroke={cup.fill}
            strokeWidth="4"
          />
        </g>
      ))}
      <rect x="572" y="146" width="12" height="36" rx="3" fill="#b9654a" />
      <rect x="586" y="152" width="10" height="30" rx="3" fill="#7fa88b" />
      <rect x="598" y="142" width="12" height="40" rx="3" fill="#e9bd5e" />
      <rect x="702" y="152" width="26" height="30" rx="6" fill="#f3e6cd" opacity="0.9" />
      <rect x="706" y="146" width="18" height="8" rx="3" fill="#b7834f" />

      {/* Shelf three items */}
      <rect x="494" y="218" width="38" height="34" rx="6" fill="#b9654a" />
      <rect x="500" y="228" width="26" height="4" rx="2" fill="#f8f3e6" opacity="0.85" />
      <rect x="540" y="224" width="32" height="28" rx="6" fill="#e9bd5e" />
      <rect x="580" y="214" width="44" height="38" rx="6" fill="#8b5f38" />
      <path d="M590 226 H614 M590 236 H614" stroke="#f3e6cd" strokeWidth="3" strokeLinecap="round" />
      <rect x="636" y="220" width="34" height="32" rx="6" fill="#5c8a6b" />
      <rect x="690" y="230" width="28" height="22" rx="6" fill="#f3e6cd" />
      <circle cx="704" cy="230" r="7" fill="#f8f3e6" />
      <rect x="736" y="216" width="34" height="36" rx="6" fill="#d9825c" />
      <rect x="744" y="208" width="18" height="10" rx="3" fill="#b9654a" />

      {/* Pastry dome */}
      <g>
        <ellipse cx="262" cy="326" rx="56" ry="9" fill="#e7d6b8" />
        <rect x="254" y="300" width="16" height="26" fill="#d9c3a2" />
        <ellipse cx="262" cy="298" rx="58" ry="10" fill="#f6ecd8" />
        <g>
          <path
            d="M210 296 Q214 240 262 232 Q310 240 314 296 Z"
            fill="#ffffff"
            fillOpacity="0.34"
          />
          <ellipse cx="242" cy="286" rx="19" ry="11" fill="#e7b657" />
          <ellipse cx="242" cy="280" rx="13" ry="7" fill="#f3c978" />
          <circle cx="280" cy="282" r="13" fill="#c98a4a" />
          <circle cx="280" cy="276" r="9" fill="#e9b36b" />
          <ellipse cx="300" cy="290" rx="13" ry="8" fill="#e7b657" />
          <path
            d="M212 292 Q216 242 262 234 Q308 242 312 292"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3"
            strokeOpacity="0.85"
          />
          <path
            d="M224 280 Q232 250 258 242"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />
          <circle cx="262" cy="226" r="6" fill="#f6ecd8" />
        </g>
      </g>

      {/* Cup and saucer */}
      <g>
        <ellipse cx="112" cy="328" rx="42" ry="9" fill="#f4e7d2" />
        <path d="M88 292 H136 V314 Q136 324 124 324 H100 Q88 324 88 314 Z" fill="#fdfbf5" />
        <path d="M136 298 h7 a9 9 0 0 1 0 18 h-7" fill="none" stroke="#fdfbf5" strokeWidth="7" />
        <path d="M88 304 H136" stroke="#d9825c" strokeWidth="5" opacity="0.9" />
        <g fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.7">
          <path className="story-steam" d="M102 278 Q96 268 104 258 Q112 248 106 238" />
          <path className="story-steam story-steam-delay" d="M120 278 Q114 268 122 258 Q130 248 124 238" />
        </g>
      </g>

      {/* Espresso machine */}
      <g>
        <rect x="416" y="232" width="176" height="102" rx="16" fill="url(#counter-machine)" />
        <rect x="420" y="222" width="168" height="14" rx="7" fill="#f1e2c9" />
        <g>
          <rect x="446" y="210" width="22" height="14" rx="5" fill="#fdfbf5" />
          <rect x="482" y="210" width="22" height="14" rx="5" fill="#fdfbf5" />
          <rect x="518" y="210" width="22" height="14" rx="5" fill="#fdfbf5" />
        </g>
        <rect x="434" y="248" width="140" height="34" rx="8" fill="#f4e7d2" opacity="0.92" />
        <circle cx="458" cy="265" r="10" fill="#fdfbf5" stroke="#7f3c2b" strokeWidth="3" />
        <path d="M458 265 L463 260" stroke="#7f3c2b" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="484" y="256" width="30" height="5" rx="2.5" fill="#b9654a" />
        <rect x="484" y="266" width="46" height="5" rx="2.5" fill="#d9825c" opacity="0.8" />
        <circle cx="552" cy="264" r="4" fill="#e9bd5e" />
        <circle cx="566" cy="264" r="4" fill="#7fa88b" />
        <rect x="490" y="288" width="36" height="22" rx="6" fill="#3c3a36" />
        <path d="M526 298 H558" stroke="#2f2a26" strokeWidth="8" strokeLinecap="round" />
        <path
          d="M578 276 Q602 286 594 322"
          fill="none"
          stroke="#ddd6c8"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect x="424" y="326" width="160" height="10" rx="4" fill="#5b4a3c" />
        <path d="M430 340 H578" stroke="#8f3f2c" strokeWidth="3" opacity="0.6" />
      </g>

      {/* Small stack of cups between dome and machine */}
      <g>
        <rect x="336" y="316" width="30" height="10" rx="4" fill="#f3e6cd" />
        <rect x="339" y="308" width="24" height="9" rx="4" fill="#e9bd5e" />
      </g>

      {/* Counter */}
      <rect x="0" y="334" width="800" height="24" fill="#c08c57" />
      <rect x="0" y="334" width="800" height="5" fill="#d6a56f" />
      <rect x="0" y="358" width="800" height="14" fill="#a57142" />
      <rect x="0" y="372" width="800" height="78" fill="#8b5f38" />
      <g fill="#93663d" stroke="#7a5130" strokeWidth="3">
        <rect x="34" y="386" width="168" height="50" rx="6" />
        <rect x="226" y="386" width="168" height="50" rx="6" />
        <rect x="418" y="386" width="168" height="50" rx="6" />
        <rect x="610" y="386" width="156" height="50" rx="6" />
      </g>
    </svg>
  );
}

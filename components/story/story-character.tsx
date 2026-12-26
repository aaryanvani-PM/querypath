import type { StoryCharacter, StoryMood } from "@/lib/story/types";
import { cn } from "@/lib/cn";

type StoryCharacterProps = {
  character: StoryCharacter;
  speaking: boolean;
  mood?: StoryMood;
  solved?: boolean;
  className?: string;
};

type BrowTransform = { left?: string; right?: string };

const BROW_TRANSFORMS: Record<StoryMood, BrowTransform> = {
  neutral: {},
  happy: { left: "translate(0 -1)", right: "translate(0 -1)" },
  curious: { left: "translate(0 1.5)", right: "translate(0 -3.5)" },
  thinking: { left: "translate(0 1) rotate(4 88 96)", right: "rotate(-5 132 96)" },
  surprised: { left: "translate(0 -4)", right: "translate(0 -4)" },
  determined: { left: "rotate(7 88 96)", right: "rotate(-7 132 96)" },
};

const MOUTH_COLOR = "#6b3529";

function Mouth({ mood }: { mood: StoryMood }) {
  switch (mood) {
    case "happy":
      return (
        <path
          d="M97 131 Q110 146 123 131 Q110 136 97 131 Z"
          fill={MOUTH_COLOR}
          stroke={MOUTH_COLOR}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case "curious":
      return <ellipse cx="110" cy="136" rx="5.4" ry="6.4" fill={MOUTH_COLOR} />;
    case "thinking":
      return (
        <path
          d="M101 135 Q110 131 119 136"
          fill="none"
          stroke={MOUTH_COLOR}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      );
    case "surprised":
      return <ellipse cx="110" cy="136" rx="6.4" ry="8.4" fill={MOUTH_COLOR} />;
    case "determined":
      return (
        <path
          d="M99 133 Q110 141 122 130"
          fill="none"
          stroke={MOUTH_COLOR}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      );
    case "neutral":
    default:
      return (
        <path
          d="M100 134 Q110 140 120 134"
          fill="none"
          stroke={MOUTH_COLOR}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      );
  }
}

/**
 * Original flat-vector character bust shared by every story world.
 * Appearance comes from `character.look`; idle, blink, and talking motion
 * come from CSS classes in `app/globals.css` (disabled for reduced motion).
 */
export function StoryCharacter({
  character,
  speaking,
  mood = "neutral",
  solved = false,
  className,
}: StoryCharacterProps) {
  const { skin, hair, hairStyle, top, accent, details } = character.look;
  const has = (detail: (typeof details)[number]) => details.includes(detail);
  const brows = BROW_TRANSFORMS[mood];
  const happyEyes = solved && mood === "happy";
  const eyeShiftY = mood === "thinking" ? -1.4 : mood === "surprised" ? -0.8 : 0;
  const eyeRadiusY = mood === "surprised" ? 7.2 : mood === "curious" ? 6.8 : 6.4;

  return (
    <svg
      viewBox="0 0 220 260"
      className={cn("story-character h-auto w-full select-none", className)}
      aria-hidden="true"
      focusable="false"
      data-testid={`story-character-${character.id}`}
      data-speaking={speaking ? "true" : "false"}
      data-mood={mood}
      data-solved={solved ? "true" : "false"}
    >
      <g className="story-figure">
        {/* Celebration sparkles when a task passes */}
        {solved ? (
          <g fill="#f4dc9c" stroke="#d4a02f" strokeWidth="1.2">
            <path
              className="story-sparkle"
              d="M42 52 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z"
            />
            <path
              className="story-sparkle story-sparkle-delay"
              d="M178 44 l2.5 5.5 l5.5 2.5 l-5.5 2.5 l-2.5 5.5 l-2.5 -5.5 l-5.5 -2.5 l5.5 -2.5 z"
            />
          </g>
        ) : null}

        {/* Neck */}
        <rect x="95" y="150" width="30" height="46" rx="13" fill={skin} />
        <path d="M95 160 Q110 172 125 160 L125 170 Q110 181 95 170 Z" fill="#2a1a12" opacity="0.12" />

        {/* Torso */}
        <path
          d="M24 260 C27 217 47 196 82 188 C92 185 100 182 110 182 C120 182 128 185 138 188 C173 196 193 217 196 260 Z"
          fill={top}
        />

        {has("lapels") ? (
          <>
            <path d="M87 189 C98 184 122 184 133 189 L110 232 Z" fill="#fbf6ea" />
            <path
              d="M87 189 L101 212 L110 232 M133 189 L119 212 L110 232"
              fill="none"
              stroke="#3a180f"
              strokeOpacity="0.28"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="146" y="214" width="11" height="8" rx="2" fill={accent} />
          </>
        ) : null}

        {has("apron") ? (
          <>
            <path
              d="M88 189 Q92 199 92 209 M132 189 Q128 199 128 209"
              fill="none"
              stroke={accent}
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path d="M80 208 Q110 199 140 208 L146 260 L74 260 Z" fill={accent} />
            <rect
              x="95"
              y="225"
              width="30"
              height="23"
              rx="6"
              fill="none"
              stroke="#fdfbf5"
              strokeOpacity="0.65"
              strokeWidth="2.4"
            />
            <path
              d="M104 234 h12 v7 q0 4 -6 4 q-6 0 -6 -4 z"
              fill="#fdfbf5"
              opacity="0.82"
            />
          </>
        ) : null}

        {has("turtleneck") ? (
          <>
            <path d="M88 176 Q110 166 132 176 L132 194 Q110 204 88 194 Z" fill={top} />
            <path
              d="M95 182 Q110 176 125 182"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.22"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </>
        ) : null}

        {has("headphones") ? (
          <>
            <path
              d="M68 198 Q110 226 152 198"
              fill="none"
              stroke="#253a47"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <rect x="54" y="182" width="28" height="36" rx="11" fill="#253a47" />
            <rect x="138" y="182" width="28" height="36" rx="11" fill="#253a47" />
            <rect x="61" y="189" width="14" height="22" rx="6" fill={accent} />
            <rect x="145" y="189" width="14" height="22" rx="6" fill={accent} />
          </>
        ) : null}

        {/* Articulated head group (tilts/nods while talking) */}
        <g className="story-head">
          {/* Hair behind the head */}
          {hairStyle === "bun" ? (
            <>
              <ellipse cx="110" cy="94" rx="56" ry="57" fill={hair} />
              <circle cx="158" cy="44" r="21" fill={hair} />
              <path
                d="M144 56 Q154 50 164 60"
                fill="none"
                stroke={accent}
                strokeWidth="5"
                strokeLinecap="round"
              />
            </>
          ) : null}
          {hairStyle === "curls" ? (
            <g fill={hair}>
              <circle cx="110" cy="62" r="34" />
              <circle cx="78" cy="74" r="27" />
              <circle cx="142" cy="74" r="27" />
              <circle cx="60" cy="98" r="19" />
              <circle cx="160" cy="98" r="19" />
              <circle cx="92" cy="48" r="22" />
              <circle cx="130" cy="48" r="22" />
            </g>
          ) : null}
          {hairStyle === "crop" ? <ellipse cx="110" cy="92" rx="53" ry="52" fill={hair} /> : null}
          {hairStyle === "sweep" ? <ellipse cx="110" cy="92" rx="56" ry="55" fill={hair} /> : null}

          {/* Ears and earrings */}
          <circle cx="60" cy="112" r="9.5" fill={skin} />
          <circle cx="160" cy="112" r="9.5" fill={skin} />
          {has("earrings") ? (
            <>
              <circle cx="57" cy="126" r="3.5" fill="#e9bd5e" />
              <circle cx="163" cy="126" r="3.5" fill="#e9bd5e" />
            </>
          ) : null}

          {/* Head */}
          <ellipse cx="110" cy="106" rx="49" ry="53" fill={skin} />

          {/* Hairline */}
          {hairStyle === "bun" ? (
            <path
              d="M62 98 C64 66 88 50 114 52 C140 54 158 72 158 98 C146 82 128 74 108 76 C88 78 74 86 62 98 Z"
              fill={hair}
            />
          ) : null}
          {hairStyle === "curls" ? (
            <g fill={hair}>
              <circle cx="84" cy="74" r="13" />
              <circle cx="110" cy="68" r="14" />
              <circle cx="136" cy="74" r="13" />
              <circle cx="60" cy="92" r="9" />
              <circle cx="160" cy="92" r="9" />
            </g>
          ) : null}
          {hairStyle === "crop" ? (
            <path
              d="M62 100 C60 64 84 44 112 44 C140 44 160 64 158 100 C150 80 130 72 110 72 C90 72 70 80 62 100 Z"
              fill={hair}
            />
          ) : null}
          {hairStyle === "sweep" ? (
            <>
              <path
                d="M58 104 C50 62 80 36 112 38 C146 40 164 66 160 102 C150 84 136 74 120 72 C104 84 80 94 58 104 Z"
                fill={hair}
              />
              <path
                d="M86 58 Q106 48 128 52"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.14"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </>
          ) : null}

          {/* Cheeks */}
          <ellipse
            cx="77"
            cy="128"
            rx={mood === "happy" ? "10" : "8.5"}
            ry={mood === "happy" ? "5.2" : "4.5"}
            fill="#e47853"
            opacity={mood === "happy" ? "0.42" : "0.28"}
          />
          <ellipse
            cx="143"
            cy="128"
            rx={mood === "happy" ? "10" : "8.5"}
            ry={mood === "happy" ? "5.2" : "4.5"}
            fill="#e47853"
            opacity={mood === "happy" ? "0.42" : "0.28"}
          />

          {/* Brows */}
          <path
            d="M78 97 Q88 92 98 96"
            fill="none"
            stroke={hair}
            strokeWidth="3.4"
            strokeLinecap="round"
            transform={brows.left}
          />
          <path
            d="M122 96 Q132 92 142 97"
            fill="none"
            stroke={hair}
            strokeWidth="3.4"
            strokeLinecap="round"
            transform={brows.right}
          />

          {/* Eyes */}
          {happyEyes ? (
            <>
              <path
                d="M82 114 Q90 104 98 114"
                fill="none"
                stroke="#1b2a22"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M122 114 Q130 104 138 114"
                fill="none"
                stroke="#1b2a22"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <g className="story-eye">
                <ellipse cx="90" cy={112 + eyeShiftY} rx="4.9" ry={eyeRadiusY} fill="#1b2a22" />
                <circle cx="91.6" cy={109.8 + eyeShiftY} r="1.7" fill="#ffffff" opacity="0.85" />
              </g>
              <g className="story-eye">
                <ellipse cx="130" cy={112 + eyeShiftY} rx="4.9" ry={eyeRadiusY} fill="#1b2a22" />
                <circle cx="128.4" cy={109.8 + eyeShiftY} r="1.7" fill="#ffffff" opacity="0.85" />
              </g>
            </>
          )}

          {has("glasses") ? (
            <>
              <circle
                cx="90"
                cy="113"
                r="14.5"
                fill="#ffffff"
                fillOpacity="0.14"
                stroke="#3a2a20"
                strokeWidth="3"
              />
              <circle
                cx="130"
                cy="113"
                r="14.5"
                fill="#ffffff"
                fillOpacity="0.14"
                stroke="#3a2a20"
                strokeWidth="3"
              />
              <path
                d="M104.5 112 Q110 107 115.5 112"
                fill="none"
                stroke="#3a2a20"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M75.5 111 L61 105 M144.5 111 L159 105"
                fill="none"
                stroke="#3a2a20"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </>
          ) : null}

          {/* Nose */}
          <path
            d="M110 118 Q105.5 124.5 111 126"
            fill="none"
            stroke="#2a1a12"
            strokeOpacity="0.32"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {/* Mouth */}
          <g className="story-mouth">
            <Mouth mood={mood} />
          </g>
        </g>
      </g>
    </svg>
  );
}

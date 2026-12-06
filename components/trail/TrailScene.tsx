"use client";

import { motion, useReducedMotion } from "framer-motion";

const MAIN = "M88 528C132 486 190 492 236 450S296 378 314 336";
const BRANCH_A = "M314 336C292 292 232 268 198 220S170 160 162 124";
const BRANCH_B = "M314 336C326 276 322 212 334 148";
const BRANCH_C = "M314 336C384 312 446 272 486 216S512 170 516 142";

const STONES: Array<[number, number, number]> = [
  [112, 504, -18],
  [146, 488, 12],
  [182, 480, -6],
  [214, 468, 16],
  [244, 446, -12],
  [268, 422, 8],
  [288, 396, -16],
  [302, 370, 6],
  [300, 316, -10],
  [280, 296, 12],
  [258, 278, -8],
  [234, 258, 14],
  [214, 238, -12],
  [196, 214, 8],
  [178, 190, -8],
  [166, 164, 12],
  [320, 304, -6],
  [324, 280, 10],
  [326, 254, -12],
  [330, 228, 8],
  [332, 202, -8],
  [334, 176, 10],
  [344, 318, -14],
  [372, 304, 8],
  [400, 290, -8],
  [428, 272, 14],
  [452, 252, -10],
  [474, 230, 8],
  [494, 206, -12],
  [506, 182, 8],
];

function Tree({
  x,
  y,
  scale = 1,
  tone = "#6b7a2e",
}: {
  x: number;
  y: number;
  scale?: number;
  tone?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} filter="url(#ts-soft)">
      <rect x="-3.5" y="-2" width="7" height="30" rx="3.5" fill="#8a6244" />
      <circle cx="0" cy="-16" r="17" fill={tone} />
      <circle cx="-12" cy="-3" r="12" fill={tone} opacity="0.94" />
      <circle cx="12" cy="-4" r="12.5" fill={tone} opacity="0.9" />
      <circle cx="-4" cy="-24" r="9" fill="#7d8c3a" opacity="0.55" />
    </g>
  );
}

function Rock({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="4" rx="18" ry="6" fill="#c9beac" opacity="0.7" />
      <path
        d="M-16 2c-2-9 4-16 12-17 9-1 18 5 19 13 0 6-6 9-14 9-8 1-15 0-17-5Z"
        fill="#cfc5b4"
      />
      <path d="M-6-12c4-3 10-3 14 0" stroke="#b6aa98" strokeWidth="1.6" fill="none" />
    </g>
  );
}

function Landmark({
  x,
  y,
  letter,
  label,
  tone,
  rotate = -3,
}: {
  x: number;
  y: number;
  letter: string;
  tone: string;
  label: string;
  rotate?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`} filter="url(#ts-soft)">
      <rect x="-35" y="0" width="70" height="66" rx="21" fill={tone} />
      <text
        x="0"
        y="41"
        textAnchor="middle"
        fontFamily="var(--font-display), sans-serif"
        fontSize="31"
        fontWeight="700"
        fill="#fbf6ec"
      >
        {letter}
      </text>
      <text
        x="0"
        y="55"
        textAnchor="middle"
        fontFamily="var(--font-inter), sans-serif"
        fontSize="6.4"
        fontWeight="650"
        letterSpacing="1.4"
        fill="#fbf6ec"
        opacity="0.82"
      >
        {label.toUpperCase()}
      </text>
    </g>
  );
}

/**
 * The signature paper-cut trail: a winding route from a "You are here" pin to
 * three landmark futures. Decorative only — the interactive map comes later.
 */
export function TrailScene({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const draw = reduce
    ? { initial: false as const }
    : { initial: { pathLength: 0 }, animate: { pathLength: 1 } };

  return (
    <svg
      viewBox="0 0 640 560"
      className={`h-full w-full ${className}`}
      role="img"
      aria-label="A winding trail from a You are here pin to three landmark futures, drawn as a paper-cut landscape."
    >
      <defs>
        <filter id="ts-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="3.4" floodColor="#2b1d17" floodOpacity="0.16" />
        </filter>
        <filter id="ts-trail" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#2b1d17" floodOpacity="0.14" />
        </filter>
      </defs>

      {/* Paper hills */}
      <path
        d="M0 356c74-42 132-8 200-32s112-58 184-42 128 52 196 36 60 10 60 10v232H0Z"
        fill="#e9dfcd"
      />
      <path
        d="M0 430c92-34 150 4 232-24s132-54 208-36 122 38 200 22v168H0Z"
        fill="#e2d5bf"
        opacity="0.85"
      />

      {/* Bush islands */}
      <g opacity="0.95">
        <ellipse cx="104" cy="402" rx="62" ry="24" fill="#9a4f2a" opacity="0.75" />
        <ellipse cx="478" cy="344" rx="54" ry="20" fill="#a3231f" opacity="0.55" />
        <ellipse cx="556" cy="388" rx="46" ry="18" fill="#6b7a2e" opacity="0.7" />
        <ellipse cx="292" cy="196" rx="44" ry="16" fill="#c9962b" opacity="0.55" />
        <ellipse cx="150" cy="292" rx="40" ry="15" fill="#6b7a2e" opacity="0.5" />
      </g>

      <Rock x={548} y={424} scale={1.05} />
      <Rock x={168} y={318} scale={0.8} />
      <Rock x={414} y={428} scale={0.65} />

      <Tree x={96} y={356} scale={1.1} tone="#6b7a2e" />
      <Tree x={156} y={396} scale={0.7} tone="#8a933f" />
      <Tree x={206} y={350} scale={0.92} tone="#c9962b" />
      <Tree x={432} y={398} scale={1.05} tone="#6b7a2e" />
      <Tree x={560} y={304} scale={0.88} tone="#c9962b" />
      <Tree x={246} y={148} scale={0.8} tone="#6b7a2e" />
      <Tree x={598} y={214} scale={0.7} tone="#8a933f" />
      <Tree x={58} y={236} scale={0.72} tone="#c9962b" />

      {/* The trail */}
      <g filter="url(#ts-trail)">
        <motion.path
          d={MAIN}
          fill="none"
          stroke="#fbf6ec"
          strokeWidth="27"
          strokeLinecap="round"
          {...draw}
          transition={{ duration: reduce ? 0 : 1.5, ease: "easeOut" }}
        />
        <motion.path
          d={BRANCH_A}
          fill="none"
          stroke="#fbf6ec"
          strokeWidth="21"
          strokeLinecap="round"
          {...draw}
          transition={{ duration: reduce ? 0 : 1.3, delay: reduce ? 0 : 0.5, ease: "easeOut" }}
        />
        <motion.path
          d={BRANCH_B}
          fill="none"
          stroke="#fbf6ec"
          strokeWidth="21"
          strokeLinecap="round"
          {...draw}
          transition={{ duration: reduce ? 0 : 1.1, delay: reduce ? 0 : 0.55, ease: "easeOut" }}
        />
        <motion.path
          d={BRANCH_C}
          fill="none"
          stroke="#fbf6ec"
          strokeWidth="21"
          strokeLinecap="round"
          {...draw}
          transition={{ duration: reduce ? 0 : 1.3, delay: reduce ? 0 : 0.6, ease: "easeOut" }}
        />
      </g>

      <path
        d={MAIN}
        fill="none"
        stroke="#9a6a48"
        strokeWidth="2.4"
        strokeDasharray="0.5 10"
        strokeLinecap="round"
        opacity="0.8"
      />
      <path
        d={BRANCH_A}
        fill="none"
        stroke="#9a6a48"
        strokeWidth="2.2"
        strokeDasharray="0.5 10"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d={BRANCH_B}
        fill="none"
        stroke="#9a6a48"
        strokeWidth="2.2"
        strokeDasharray="0.5 10"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d={BRANCH_C}
        fill="none"
        stroke="#9a6a48"
        strokeWidth="2.2"
        strokeDasharray="0.5 10"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Stepping stones */}
      <g>
        {STONES.map(([x, y, rotate], index) => (
          <ellipse
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            rx={index % 3 === 0 ? 9.5 : 8}
            ry={index % 3 === 0 ? 5.6 : 4.8}
            fill="#efe4d2"
            stroke="#d9c9b3"
            strokeWidth="1"
            transform={`rotate(${rotate} ${x} ${y})`}
          />
        ))}
      </g>

      {/* Signpost at the fork */}
      <g transform="translate(314 330)" filter="url(#ts-soft)">
        <rect x="-3" y="-4" width="6" height="48" rx="3" fill="#8a6244" />
        <g transform="translate(-38 2) rotate(-4)">
          <path
            d="M-18 0h56l10 9-10 9h-56z"
            fill="#fbf6ec"
            stroke="#d9c9b3"
            strokeWidth="1"
          />
          <text
            x="13"
            y="12.5"
            textAnchor="middle"
            fontFamily="var(--font-inter), sans-serif"
            fontSize="7.5"
            fontWeight="700"
            letterSpacing="1.2"
            fill="#6b5a4e"
          >
            A · B · C
          </text>
        </g>
        <g transform="translate(10 24) rotate(3)">
          <path
            d="M-10 0h48l9 8-9 8h-48z"
            fill="#fbf6ec"
            stroke="#d9c9b3"
            strokeWidth="1"
          />
          <text
            x="16"
            y="11.5"
            textAnchor="middle"
            fontFamily="var(--font-inter), sans-serif"
            fontSize="7"
            fontWeight="700"
            letterSpacing="1"
            fill="#6b5a4e"
          >
            FORK
          </text>
        </g>
      </g>

      {/* Landmark futures */}
      <Landmark x={162} y={54} letter="A" label="Own thing" tone="#6b7a2e" rotate={-4} />
      <Landmark x={334} y={78} letter="B" label="Study" tone="#b5532b" rotate={2} />
      <Landmark x={516} y={72} letter="C" label="Stay" tone="#c9962b" rotate={4} />

      {/* You are here pin */}
      <g transform="translate(88 466)" filter="url(#ts-soft)">
        <path
          d="M0 0c-13 0-23.5 10.4-23.5 23.2C-23.5 39.5-5 51 0 66c5-15 23.5-26.5 23.5-42.8C23.5 10.4 13 0 0 0Z"
          fill="#c9962b"
        />
        <circle cx="0" cy="22.5" r="8.4" fill="#fbf6ec" />
      </g>
      <text
        x="88"
        y="552"
        textAnchor="middle"
        fontFamily="var(--font-inter), sans-serif"
        fontSize="9"
        fontWeight="700"
        letterSpacing="2.2"
        fill="#6b5a4e"
      >
        YOU ARE HERE
      </text>

      {/* Grass tufts */}
      <g stroke="#7d8c3a" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.75">
        <path d="M236 524v-10M242 524c0-5 4-7 4-11M230 524c0-5-4-7-4-11" />
        <path d="M388 500v-9M394 500c0-4 4-6 4-10M382 500c0-4-4-6-4-10" />
        <path d="M566 470v-9M572 470c0-4 4-6 4-10M560 470c0-4-4-6-4-10" />
      </g>
    </svg>
  );
}

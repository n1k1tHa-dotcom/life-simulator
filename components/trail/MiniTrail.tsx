"use client";

import { motion, useReducedMotion } from "framer-motion";

const MAIN = "M22 174C62 152 96 160 132 136S178 104 202 86";
const A = "M202 86C190 66 166 56 148 44S132 30 128 22";
const B = "M202 86C208 64 208 44 214 26";
const C = "M202 86C234 74 258 58 280 44S308 26 312 20";

const STONES: Array<[number, number, number]> = [
  [42, 166, -14],
  [66, 158, 10],
  [92, 152, -6],
  [116, 142, 14],
  [140, 128, -8],
  [160, 114, 10],
  [180, 100, -10],
  [196, 88, 8],
  [196, 68, -8],
  [188, 58, 12],
  [176, 48, -10],
  [160, 38, 8],
  [208, 66, -6],
  [210, 46, 10],
  [214, 32, -8],
  [218, 74, 10],
  [238, 66, -8],
  [258, 56, 10],
  [278, 44, -8],
  [296, 32, 10],
];

export function MiniTrail({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const draw = reduce
    ? { initial: false as const }
    : { initial: { pathLength: 0 }, animate: { pathLength: 1 } };

  return (
    <svg
      viewBox="0 0 340 200"
      className={`h-full w-full ${className}`}
      aria-hidden
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <filter id="mini-soft" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#2b1d17" floodOpacity="0.16" />
        </filter>
      </defs>

      <ellipse cx="72" cy="166" rx="62" ry="26" fill="#e0d4bf" opacity="0.75" />
      <ellipse cx="264" cy="42" rx="56" ry="22" fill="#e6dac6" opacity="0.8" />
      <ellipse cx="306" cy="172" rx="26" ry="9" fill="#6b7a2e" opacity="0.22" />
      <ellipse cx="58" cy="42" rx="22" ry="8" fill="#c9962b" opacity="0.2" />

      {/* Paper edge keeps the pale trail legible on the sand tile. */}
      <g fill="none" stroke="#c8b79d" strokeLinecap="round" opacity="0.7" filter="url(#mini-soft)">
        <path d={MAIN} strokeWidth="23" />
        <path d={A} strokeWidth="18" />
        <path d={B} strokeWidth="18" />
        <path d={C} strokeWidth="18" />
      </g>

      <g filter="url(#mini-soft)" fill="none" strokeLinecap="round">
        <motion.path
          d={MAIN}
          stroke="#fbf6ec"
          strokeWidth="19"
          {...draw}
          transition={{ duration: reduce ? 0 : 1.1, ease: "easeOut" }}
        />
        <motion.path
          d={A}
          stroke="#fbf6ec"
          strokeWidth="13"
          {...draw}
          transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.35, ease: "easeOut" }}
        />
        <motion.path
          d={B}
          stroke="#fbf6ec"
          strokeWidth="13"
          {...draw}
          transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 0.4, ease: "easeOut" }}
        />
        <motion.path
          d={C}
          stroke="#fbf6ec"
          strokeWidth="13"
          {...draw}
          transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.45, ease: "easeOut" }}
        />
      </g>

      <path d={MAIN} fill="none" stroke="#9a6a48" strokeWidth="1.8" strokeDasharray="0.5 8" strokeLinecap="round" />
      <path d={A} fill="none" stroke="#9a6a48" strokeWidth="1.6" strokeDasharray="0.5 8" strokeLinecap="round" opacity="0.8" />
      <path d={B} fill="none" stroke="#9a6a48" strokeWidth="1.6" strokeDasharray="0.5 8" strokeLinecap="round" opacity="0.8" />
      <path d={C} fill="none" stroke="#9a6a48" strokeWidth="1.6" strokeDasharray="0.5 8" strokeLinecap="round" opacity="0.8" />

      {STONES.map(([x, y, rotate], index) => (
        <ellipse
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          rx={6.5}
          ry={3.9}
          fill="#efe4d2"
          stroke="#d9c9b3"
          strokeWidth="0.8"
          transform={`rotate(${rotate} ${x} ${y})`}
          opacity={index % 4 === 0 ? 1 : 0.85}
        />
      ))}

      {/* Mini landmark tiles */}
      {[
        { x: 128, y: 4, letter: "A", tone: "#6b7a2e" },
        { x: 214, y: 4, letter: "B", tone: "#b5532b" },
        { x: 312, y: 0, letter: "C", tone: "#c9962b" },
      ].map((item) => (
        <g key={item.letter} transform={`translate(${item.x} ${item.y})`} filter="url(#mini-soft)">
          <rect x="-13" y="0" width="26" height="24" rx="8" fill={item.tone} />
          <text
            x="0"
            y="16.5"
            textAnchor="middle"
            fontFamily="var(--font-display), sans-serif"
            fontSize="12"
            fontWeight="700"
            fill="#fbf6ec"
          >
            {item.letter}
          </text>
        </g>
      ))}

      {/* Start pin */}
      <g transform="translate(22 160)" filter="url(#mini-soft)">
        <path
          d="M0 0c-6.6 0-12 5.3-12 11.9 0 8.3 9 14 12 22.1 3-8.1 12-13.8 12-22.1C12 5.3 6.6 0 0 0Z"
          fill="#c9962b"
        />
        <circle cx="0" cy="11.6" r="4.3" fill="#fbf6ec" />
      </g>
    </svg>
  );
}

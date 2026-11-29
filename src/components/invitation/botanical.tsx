"use client";

import { motion, type Variants } from "motion/react";
import type { CSSProperties } from "react";

const LEAF = "M0 0 C 5 -7, 16 -8, 24 0 C 16 8, 5 7, 0 0 Z";

export type LeafSpec = { x: number; y: number; r: number; s?: number; color?: string; berry?: boolean };

const stem: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  show: (delay: number) => ({
    pathLength: 1,
    opacity: 1,
    transition: { pathLength: { duration: 2.4, ease: "easeInOut", delay }, opacity: { duration: 0.2, delay } },
  }),
};

const leaf: Variants = {
  hidden: { scale: 0, opacity: 0 },
  show: (delay: number) => ({
    scale: 1,
    opacity: 0.9,
    transition: { type: "spring", stiffness: 180, damping: 13, delay },
  }),
};

/**
 * Rama botánica que se dibuja sola. Si `active` es undefined se anima al
 * entrar en pantalla; si es boolean, sigue ese estado (p. ej. al abrir el sobre).
 */
export function Branch({
  paths,
  leaves,
  viewBox,
  className,
  style,
  active,
  delay = 0,
}: {
  paths: string[];
  leaves: LeafSpec[];
  viewBox: string;
  className?: string;
  style?: CSSProperties;
  active?: boolean;
  delay?: number;
}) {
  const trigger =
    active === undefined
      ? { whileInView: "show", viewport: { once: true, amount: 0.5 } }
      : { animate: active ? "show" : "hidden" };
  return (
    <motion.svg aria-hidden="true" viewBox={viewBox} className={className} style={style} initial="hidden" {...trigger}>
      {paths.map((d, i) => (
        <motion.path
          key={i}
          d={d}
          fill="none"
          stroke="#9CAF88"
          strokeWidth={1.6}
          strokeLinecap="round"
          variants={stem}
          custom={delay + i * 0.25}
        />
      ))}
      {leaves.map((l, i) => (
        <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.r}) scale(${l.s ?? 1})`}>
          {l.berry ? (
            <motion.circle
              r={4}
              fill={l.color ?? "#C9A96E"}
              variants={leaf}
              custom={delay + 1 + i * 0.09}
            />
          ) : (
            <motion.path
              d={LEAF}
              fill={l.color ?? "#9CAF88"}
              style={{ transformBox: "fill-box", transformOrigin: "left center" }}
              variants={leaf}
              custom={delay + 0.8 + i * 0.09}
            />
          )}
        </g>
      ))}
    </motion.svg>
  );
}

export const TOP_BRANCH = {
  viewBox: "0 0 400 230",
  paths: ["M-10 40 C 50 18, 85 92, 155 70 S 245 8, 305 40", "M-10 92 C 40 80, 62 148, 125 140", "M410 18 C 352 44, 336 112, 264 126"],
  leaves: [
    { x: 30, y: 30, r: -30 }, { x: 62, y: 42, r: 50 }, { x: 98, y: 70, r: -15 }, { x: 128, y: 72, r: 40, s: 0.9 },
    { x: 185, y: 50, r: -40 }, { x: 222, y: 26, r: 20 }, { x: 262, y: 22, r: -50, s: 0.85 }, { x: 20, y: 88, r: 25 },
    { x: 58, y: 112, r: 60 }, { x: 92, y: 138, r: -10, s: 0.85 }, { x: 370, y: 34, r: 200 }, { x: 340, y: 64, r: 120 },
    { x: 310, y: 98, r: 210, s: 0.9 }, { x: 155, y: 70, r: 0, berry: true },
    { x: 125, y: 140, r: 0, berry: true, color: "#E8C7B8" }, { x: 264, y: 126, r: 0, berry: true },
  ] as LeafSpec[],
};

export const SPRIG = {
  viewBox: "0 0 220 60",
  paths: ["M10 30 C 60 30, 80 30, 110 30 C 140 30, 160 30, 210 30"],
  leaves: [
    { x: 30, y: 30, r: -35, s: 0.7 }, { x: 52, y: 30, r: 35, s: 0.75 }, { x: 74, y: 30, r: -30, s: 0.8 },
    { x: 92, y: 30, r: 30, s: 0.8 }, { x: 190, y: 30, r: 215, s: 0.7 }, { x: 168, y: 30, r: 145, s: 0.75 },
    { x: 146, y: 30, r: 210, s: 0.8 }, { x: 128, y: 30, r: 150, s: 0.8 },
    { x: 110, y: 30, r: 0, berry: true },
  ] as LeafSpec[],
};

/** Separador botánico que se dibuja al aparecer. */
export function Sprig({ className = "" }: { className?: string }) {
  return <Branch {...SPRIG} className={`mx-auto block h-12 w-52 ${className}`} />;
}

function seeded(i: number) {
  const x = Math.sin(i * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/** Hojas que caen lentamente (posiciones deterministas para no romper la hidratación). */
export function FallingLeaves({ count = 9, className = "" }: { count?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const left = seeded(i + 1) * 100;
        const dur = 11 + seeded(i + 20) * 9;
        const delay = seeded(i + 40) * 10;
        const size = 14 + seeded(i + 60) * 12;
        const sway = 30 + seeded(i + 80) * 50;
        const color = ["#9CAF88", "#C9A96E", "#B7C6A6", "#E8C7B8"][i % 4];
        return (
          <motion.svg
            key={i}
            viewBox="-2 -10 28 20"
            width={size}
            height={size}
            className="absolute -top-8"
            style={{ left: `${left}%` }}
            initial={{ y: -40, x: 0, rotate: 0, opacity: 0 }}
            animate={{ y: 1000, x: [0, sway, -sway / 2, sway / 3], rotate: [0, 180, 300, 420], opacity: [0, 0.8, 0.8, 0] }}
            transition={{ duration: dur, delay, repeat: Infinity, ease: "linear" }}
          >
            <path d={LEAF} fill={color} />
          </motion.svg>
        );
      })}
    </div>
  );
}

"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { FallingLeaves } from "./botanical";
import { EASE } from "./motion";

/**
 * Pantalla de entrada: sobre cerrado con sello de cera.
 * Secuencia al tocar: el sello se rompe → la solapa gira en 3D →
 * la carta sale del sobre → toda la escena se disuelve hacia la portada.
 */
export function Envelope({
  guestName,
  partner1,
  partner2,
  dateLabel,
  onStart,
  onOpen,
}: {
  guestName: string;
  partner1: string;
  partner2: string;
  dateLabel: string;
  onStart?: () => void;
  onOpen: () => void;
}) {
  const [phase, setPhase] = useState(0); // 0 cerrado · 1 sello · 2 solapa · 3 carta
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const open = () => {
    if (phase) return;
    onStart?.();
    setPhase(1);
    timers.current.push(
      setTimeout(() => setPhase(2), 380),
      setTimeout(() => setPhase(3), 1150),
      setTimeout(onOpen, 2450),
    );
  };

  const initials = `${partner1[0] ?? ""}&${partner2[0] ?? ""}`;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-cream px-6"
      exit={{ opacity: 0, scale: 1.12, filter: "blur(10px)" }}
      transition={{ duration: 1, ease: EASE }}
    >
      <FallingLeaves count={10} />

      <motion.div
        className="relative z-10 mb-10 text-center"
        initial={{ opacity: 0, y: -16 }}
        animate={phase >= 2 ? { opacity: 0, y: -30 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: EASE, delay: phase ? 0 : 0.3 }}
      >
        <p className="eyebrow">Con cariño para</p>
        <p className="mt-2 font-serif text-[30px] font-medium leading-tight">{guestName}</p>
      </motion.div>

      <motion.div
        className="relative z-10"
        style={{ width: "min(84vw, 340px)", aspectRatio: "4 / 3", perspective: 1200 }}
        initial={{ opacity: 0, y: 40, rotate: -2 }}
        animate={{ opacity: 1, y: phase >= 3 ? 70 : 0, rotate: 0 }}
        transition={{ duration: 1, ease: EASE }}
      >
        {/* Fondo del sobre */}
        <div className="absolute inset-0 rounded-md bg-[#E2D5BD] shadow-[0_24px_50px_-12px_rgba(62,74,58,0.35)]" />

        {/* Carta */}
        <motion.div
          className="paper absolute inset-x-[6%] top-[5%] bottom-[6%] z-10 flex flex-col items-center justify-center rounded-sm text-center shadow-md"
          animate={{ y: phase >= 3 ? "-68%" : "0%" }}
          transition={{ type: "spring", stiffness: 60, damping: 14 }}
        >
          <p className="font-script text-[38px] leading-none text-ink">
            {partner1} &amp; {partner2}
          </p>
          <p className="mt-3 font-serif text-sm tracking-[0.2em] text-bronze">{dateLabel}</p>
        </motion.div>

        {/* Bolsillo frontal */}
        <div
          className="absolute inset-0 z-20 rounded-md bg-[#EADFCB]"
          style={{ clipPath: "polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%)" }}
        />
        <div
          className="absolute inset-0 z-20 rounded-md"
          style={{
            clipPath: "polygon(0 100%, 50% 50%, 100% 100%)",
            background: "linear-gradient(to top, rgba(0,0,0,0.04), transparent)",
          }}
        />

        {/* Solapa */}
        <motion.div
          className="absolute inset-x-0 top-0 h-[58%] origin-top"
          style={{
            zIndex: phase >= 3 ? 5 : 30,
            clipPath: "polygon(0 0, 100% 0, 50% 100%)",
            background: "linear-gradient(to bottom, #E6DAC4, #DBCDB2)",
            transformStyle: "preserve-3d",
          }}
          animate={{ rotateX: phase >= 2 ? 180 : 0 }}
          transition={{ duration: 0.85, ease: [0.6, 0, 0.3, 1] }}
        />

        {/* Sello de cera */}
        <motion.button
          type="button"
          onClick={open}
          aria-label="Abrir invitación"
          className="absolute z-40 flex h-[84px] w-[84px] cursor-pointer items-center justify-center rounded-full font-script text-[30px] text-cream"
          style={{
            left: "50%",
            top: "57%",
            x: "-50%",
            y: "-50%",
            background: "radial-gradient(circle at 35% 30%, #7A9068, #4F6344 70%)",
            boxShadow: "0 8px 18px rgba(47,58,43,0.35), inset 0 -4px 8px rgba(0,0,0,0.2)",
          }}
          animate={
            phase >= 1
              ? { scale: [1, 1.15, 0], rotate: -25, opacity: [1, 1, 0] }
              : { scale: [1, 1.07, 1] }
          }
          transition={
            phase >= 1 ? { duration: 0.45, ease: "easeIn" } : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }
          }
          whileHover={phase ? undefined : { scale: 1.1 }}
          whileTap={{ scale: 0.92 }}
        >
          <span className="pointer-events-none absolute inset-[7px] rounded-full border-[1.5px] border-dashed border-cream/55" />
          {initials}
        </motion.button>
      </motion.div>

      <motion.p
        className="relative z-10 mt-14 text-xs font-semibold uppercase tracking-[0.24em] text-moss"
        animate={phase ? { opacity: 0 } : { opacity: [0.45, 1, 0.45] }}
        transition={phase ? { duration: 0.3 } : { duration: 2.4, repeat: Infinity }}
      >
        Toca el sello para abrir
      </motion.p>
    </motion.div>
  );
}

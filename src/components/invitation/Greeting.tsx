"use client";

import { animate, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Sprig } from "./botanical";
import { EASE, ScrollWords, WriteIn } from "./motion";

function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.8 });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.4, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref}>{n}</span>;
}

export function Greeting({ guestName, passes, quote }: { guestName: string; passes: number; quote?: string }) {
  return (
    <section id="bienvenida" className="scroll-mt-10 px-6 pb-20">
      {quote && (
        <div className="px-4 pb-16 pt-4 text-center">
          <Sprig className="mb-6" />
          <ScrollWords text={quote} className="font-serif text-[26px] italic leading-snug text-ink" />
        </div>
      )}

      <motion.div
        className="paper relative rounded-[22px] border border-line px-7 py-10 text-center shadow-[0_18px_40px_-18px_rgba(62,74,58,0.25)]"
        style={{ transformPerspective: 900 }}
        initial={{ opacity: 0, y: 70, rotateX: 14, scale: 0.94 }}
        whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 1.1, ease: EASE }}
      >
        <p className="eyebrow">Con cariño para</p>
        <WriteIn className="mt-2 mb-4 font-script text-[46px] leading-tight" delay={0.5}>
          {guestName}
        </WriteIn>
        <p className="font-serif text-[19px] leading-relaxed">
          Con todo nuestro cariño queremos que seas parte del día más importante de nuestras vidas.
        </p>
        <motion.div
          className="mt-7 inline-flex items-center gap-4 rounded-full bg-sage-soft px-6 py-3"
          initial={{ opacity: 0, scale: 0.6 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.9 }}
          transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.5 }}
        >
          <span className="font-serif text-[40px] font-semibold leading-none">
            <CountUp to={passes} />
          </span>
          <span className="text-left text-xs leading-snug">
            {passes === 1 ? "lugar reservado" : "lugares reservados"}
            <br />
            en tu honor
          </span>
        </motion.div>
      </motion.div>
    </section>
  );
}

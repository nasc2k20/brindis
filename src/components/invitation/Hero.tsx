"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Branch, FallingLeaves, TOP_BRANCH } from "./botanical";
import { IconChevron } from "./icons";
import { EASE } from "./motion";

/** Portada: ramas que se dibujan, nombres "escritos a mano" y parallax al bajar. */
export function Hero({
  partner1,
  partner2,
  dateLabel,
  opened,
}: {
  partner1: string;
  partner2: string;
  dateLabel: string;
  opened: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const topY = useTransform(scrollYProgress, [0, 1], [0, -160]);
  const bottomY = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 240]);
  const textScale = useTransform(scrollYProgress, [0, 1], [1, 0.82]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.12], [1, 0]);

  const show = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: opened ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
    transition: { duration: 1, ease: EASE, delay },
  });

  const write = (delay: number) => ({
    initial: { clipPath: "inset(-30% 100% -30% -10%)" },
    animate: opened ? { clipPath: "inset(-30% -10% -30% -10%)" } : { clipPath: "inset(-30% 100% -30% -10%)" },
    transition: { duration: 1.6, ease: [0.45, 0, 0.2, 1] as const, delay },
  });

  return (
    <section ref={ref} className="relative flex h-svh min-h-[640px] flex-col items-center justify-center overflow-hidden px-8 text-center">
      <FallingLeaves count={7} />

      <motion.div style={{ y: topY }} className="absolute inset-x-0 top-0">
        <Branch {...TOP_BRANCH} active={opened} delay={0.3} className="w-full" />
      </motion.div>
      <motion.div style={{ y: bottomY }} className="absolute inset-x-0 bottom-0 rotate-180">
        <Branch {...TOP_BRANCH} active={opened} delay={0.7} className="w-full" />
      </motion.div>

      <motion.div style={{ y: textY, scale: textScale, opacity: textOpacity }} className="relative z-10">
        <motion.p className="eyebrow mb-6" {...show(0.6)}>
          Nos casamos
        </motion.p>
        <motion.h1 className="font-script text-[clamp(64px,20vw,88px)] leading-[1.05] text-ink" {...write(0.9)}>
          {partner1}
        </motion.h1>
        <motion.p
          className="my-1 font-serif text-3xl italic text-bronze"
          initial={{ opacity: 0, scale: 0.4, rotate: -20 }}
          animate={opened ? { opacity: 1, scale: 1, rotate: 0 } : {}}
          transition={{ type: "spring", stiffness: 160, damping: 12, delay: 2.1 }}
        >
          &amp;
        </motion.p>
        <motion.h1 className="font-script text-[clamp(64px,20vw,88px)] leading-[1.05] text-ink" {...write(2.3)}>
          {partner2}
        </motion.h1>

        <div className="mt-8 flex items-center justify-center gap-4">
          <motion.span
            className="h-px w-10 origin-right bg-sage"
            initial={{ scaleX: 0 }}
            animate={opened ? { scaleX: 1 } : {}}
            transition={{ duration: 1, ease: EASE, delay: 3.4 }}
          />
          <motion.p className="font-serif text-xl tracking-[0.08em]" {...show(3.2)}>
            {dateLabel}
          </motion.p>
          <motion.span
            className="h-px w-10 origin-left bg-sage"
            initial={{ scaleX: 0 }}
            animate={opened ? { scaleX: 1 } : {}}
            transition={{ duration: 1, ease: EASE, delay: 3.4 }}
          />
        </div>
      </motion.div>

      <motion.a
        href="#bienvenida"
        style={{ opacity: cueOpacity }}
        className="absolute bottom-24 z-10 flex flex-col items-center gap-1 text-moss"
        initial={{ y: 20 }}
        animate={opened ? { y: 0 } : {}}
        transition={{ delay: 4, duration: 0.8 }}
      >
        <span className="text-[10px] uppercase tracking-[0.3em]">Desliza</span>
        <motion.span animate={{ y: [0, 7, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}>
          <IconChevron size={18} />
        </motion.span>
      </motion.a>
    </section>
  );
}

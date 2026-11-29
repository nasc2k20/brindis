"use client";

import { motion, useScroll, useTransform, type MotionValue, type Variants } from "motion/react";
import { useRef, type ReactNode } from "react";

export const EASE = [0.2, 0.7, 0.2, 1] as const;

/** Aparece al entrar en pantalla: sube, se desenfoca y se aclara. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 40,
  x = 0,
  amount = 0.3,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  x?: number;
  amount?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, x, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, x: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

const staggerParent: Variants = {
  hidden: {},
  show: (stagger: number = 0.12) => ({ transition: { staggerChildren: stagger, delayChildren: 0.1 } }),
};

export const staggerChild: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE } },
};

export function Stagger({
  children,
  className,
  stagger = 0.12,
  amount = 0.25,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  amount?: number;
}) {
  return (
    <motion.div
      className={className}
      variants={staggerParent}
      custom={stagger}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={staggerChild}>
      {children}
    </motion.div>
  );
}

const writeVariants: Variants = {
  hidden: { clipPath: "inset(-30% 100% -30% -10%)" },
  show: (delay: number = 0) => ({
    clipPath: "inset(-30% -10% -30% -10%)",
    transition: { duration: 1.4, ease: [0.45, 0, 0.2, 1], delay },
  }),
};

/**
 * Texto que se "escribe" de izquierda a derecha al entrar en pantalla.
 * El disparador va en un contenedor visible: un elemento recortado al 100%
 * nunca cuenta como visible para IntersectionObserver.
 */
export function WriteIn({
  children,
  className,
  delay = 0,
  as = "h2",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "h2" | "p";
}) {
  const Tag = as === "p" ? motion.p : motion.h2;
  return (
    <motion.div initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.6 }}>
      <Tag className={className} variants={writeVariants} custom={delay}>
        {children}
      </Tag>
    </motion.div>
  );
}

/** Título de sección: el texto se revela de izquierda a derecha como si se escribiera. */
export function SectionTitle({ eyebrow, title, className = "" }: { eyebrow?: string; title: string; className?: string }) {
  return (
    <div className={`text-center ${className}`}>
      {eyebrow && (
        <motion.p
          className="eyebrow mb-2"
          initial={{ opacity: 0, letterSpacing: "0.6em" }}
          whileInView={{ opacity: 1, letterSpacing: "0.32em" }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: 1.1, ease: EASE }}
        >
          {eyebrow}
        </motion.p>
      )}
      <WriteIn className="font-serif text-[34px] font-medium leading-tight" delay={0.15}>
        {title}
      </WriteIn>
    </div>
  );
}

/** Frase que se "enciende" palabra por palabra al ir bajando. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 50%"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
          {w}
        </Word>
      ))}
    </p>
  );
}

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  const y = useTransform(progress, range, [8, 0]);
  return (
    <motion.span style={{ opacity, y }} className="mr-[0.28em] inline-block">
      {children}
    </motion.span>
  );
}

"use client";

import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";
import type { EventContent } from "@/lib/types";
import { Branch, Sprig, TOP_BRANCH } from "./botanical";
import { IconGift, IconPin, ProgramGlyph } from "./icons";
import { EASE, Reveal, SectionTitle } from "./motion";

/* ------------------------------------------------------------------ */
/* Programa: la línea del tiempo se dibuja siguiendo el scroll         */
/* ------------------------------------------------------------------ */
export function Timeline({ program }: { program: EventContent["program"] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const line = useSpring(scrollYProgress, { stiffness: 90, damping: 22 });
  if (!program.length) return null;

  return (
    <section className="px-8 pb-20">
      <SectionTitle eyebrow="El gran día" title="Programa" className="mb-9" />
      <div ref={ref} className="relative pl-12">
        <div className="absolute top-2 bottom-2 left-[19px] w-[1.5px] bg-line" />
        <motion.div style={{ scaleY: line }} className="absolute top-2 bottom-2 left-[19px] w-[1.5px] origin-top bg-moss" />
        <div className="flex flex-col gap-9">
          {program.map((item, i) => (
            <motion.div
              key={i}
              className="relative"
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.9, margin: "0px 0px -15% 0px" }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              <motion.span
                className="absolute top-0 -left-12 flex h-10 w-10 items-center justify-center rounded-full border border-sage bg-cream text-moss"
                initial={{ scale: 0, rotate: -90 }}
                whileInView={{ scale: 1, rotate: 0 }}
                viewport={{ once: true, amount: 1, margin: "0px 0px -15% 0px" }}
                transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.15 }}
              >
                <ProgramGlyph icon={item.icon} size={18} />
              </motion.span>
              <p className="font-serif text-[15px] font-semibold text-bronze">{item.time}</p>
              <p className="font-serif text-[23px] leading-tight">{item.title}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Lugares: tarjetas que entran alternando de lado                     */
/* ------------------------------------------------------------------ */
export function Places({ places }: { places: EventContent["places"] }) {
  if (!places.length) return null;
  return (
    <section className="px-6 pb-20">
      <SectionTitle eyebrow="Ubicación" title="Dónde" className="mb-8" />
      <div className="flex flex-col gap-5">
        {places.map((p, i) => {
          const side = i % 2 === 0 ? -1 : 1;
          return (
            <motion.article
              key={i}
              className="paper rounded-[20px] border border-line p-6 shadow-[0_14px_30px_-18px_rgba(62,74,58,0.3)]"
              initial={{ opacity: 0, x: 90 * side, rotate: 4 * side }}
              whileInView={{ opacity: 1, x: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 1, ease: EASE }}
            >
              <div className="flex items-start gap-3">
                <motion.span
                  className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage-soft text-moss"
                  initial={{ y: -20, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 300, damping: 10, delay: 0.6 }}
                >
                  <IconPin size={18} />
                </motion.span>
                <div>
                  <p className="eyebrow">{p.kind}</p>
                  <p className="mt-1 font-serif text-[22px] font-semibold leading-tight">{p.name}</p>
                  <p className="mt-0.5 text-[13px] text-ink-soft">{p.address}</p>
                </div>
              </div>
              <div className="mt-5 flex gap-2.5">
                {p.mapsUrl && (
                  <a className="btn btn-solid flex-1" href={p.mapsUrl} target="_blank" rel="noopener noreferrer">
                    Google Maps
                  </a>
                )}
                {p.wazeUrl && (
                  <a className="btn btn-line flex-1" href={p.wazeUrl} target="_blank" rel="noopener noreferrer">
                    Waze
                  </a>
                )}
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Vestimenta: banda verde con ramas en parallax y paleta que "brota"  */
/* ------------------------------------------------------------------ */
export function DressCode({ dress }: { dress: EventContent["dressCode"] }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [60, -60]);
  const y2 = useTransform(scrollYProgress, [0, 1], [-40, 80]);
  if (!dress.title) return null;

  return (
    <section ref={ref} className="relative mb-20 overflow-hidden bg-sage-light px-8 py-16 text-center">
      <motion.div style={{ y: y1 }} className="pointer-events-none absolute -top-6 -left-24 w-[300px] opacity-60">
        <Branch {...TOP_BRANCH} />
      </motion.div>
      <motion.div style={{ y: y2 }} className="pointer-events-none absolute -right-24 -bottom-6 w-[300px] rotate-180 opacity-60">
        <Branch {...TOP_BRANCH} />
      </motion.div>
      <div className="relative">
        <SectionTitle eyebrow="Código de vestimenta" title={dress.title} className="mb-4" />
        <Reveal>
          <p className="mx-auto max-w-[300px] text-[13px] leading-relaxed">{dress.note}</p>
        </Reveal>
        <div className="mt-6 flex justify-center gap-3" aria-hidden="true">
          {dress.palette.map((c, i) => (
            <motion.span
              key={c}
              className="h-9 w-9 rounded-full shadow-[0_4px_10px_rgba(62,74,58,0.2)] ring-2 ring-cream"
              style={{ background: c }}
              initial={{ scale: 0, y: 20 }}
              whileInView={{ scale: 1, y: 0 }}
              viewport={{ once: true, amount: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 12, delay: 0.3 + i * 0.1 }}
              whileHover={{ y: -6, scale: 1.1 }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Regalos                                                             */
/* ------------------------------------------------------------------ */
export function Gifts({ gifts }: { gifts: EventContent["gifts"] }) {
  if (!gifts.note && !gifts.links.length) return null;
  return (
    <section className="px-8 pb-20 text-center">
      <motion.span
        className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage-soft text-moss"
        initial={{ scale: 0, rotate: -30 }}
        whileInView={{ scale: 1, rotate: 0 }}
        viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 200, damping: 11 }}
      >
        <IconGift size={26} />
      </motion.span>
      <SectionTitle title="Regalos" className="mb-3" />
      <Reveal>
        <p className="mb-6 font-serif text-lg leading-relaxed">{gifts.note}</p>
      </Reveal>
      <div className="flex flex-col gap-3">
        {gifts.links.map((g, i) => (
          <Reveal key={i} delay={0.1 * i} y={20}>
            {g.url ? (
              <a className="btn btn-line w-full" href={g.url} target="_blank" rel="noopener noreferrer">
                {g.label}
              </a>
            ) : (
              <div className="rounded-2xl border border-dashed border-sage px-4 py-3">
                <p className="text-[13px] font-semibold">{g.label}</p>
                <p className="mt-0.5 text-xs text-ink-soft">{g.detail ?? "Próximamente"}</p>
              </div>
            )}
          </Reveal>
        ))}
      </div>
      <Sprig className="mt-14" />
    </section>
  );
}

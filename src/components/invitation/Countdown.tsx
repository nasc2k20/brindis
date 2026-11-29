"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { IconCalendar } from "./icons";
import { SectionTitle, Stagger, StaggerItem } from "./motion";

function parts(target: number, now: number) {
  let diff = Math.max(0, target - now);
  const d = Math.floor(diff / 864e5);
  diff -= d * 864e5;
  const h = Math.floor(diff / 36e5);
  diff -= h * 36e5;
  const m = Math.floor(diff / 6e4);
  const s = Math.floor((diff - m * 6e4) / 1000);
  return { d, h, m, s };
}

function Digit({ value }: { value: string }) {
  return (
    <span className="relative inline-flex h-[40px] items-center justify-center overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "-100%", opacity: 0, filter: "blur(4px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "100%", opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function googleCalendarUrl(title: string, startIso: string) {
  const start = new Date(startIso);
  const end = new Date(start.getTime() + 8 * 36e5);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${fmt(start)}/${fmt(end)}` });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function Countdown({ startsAt, title }: { startsAt: string; title: string }) {
  const target = new Date(startsAt).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const p = now === null ? null : parts(target, now);
  const pad = (v: number) => String(v).padStart(2, "0");
  const units = [
    { label: "días", value: p ? String(p.d) : "--" },
    { label: "horas", value: p ? pad(p.h) : "--" },
    { label: "min", value: p ? pad(p.m) : "--" },
    { label: "seg", value: p ? pad(p.s) : "--" },
  ];

  return (
    <section className="px-6 pb-20 text-center">
      <SectionTitle eyebrow="Faltan" title="La cuenta regresiva" className="mb-7" />
      <Stagger className="grid grid-cols-4 gap-2.5" stagger={0.1}>
        {units.map((u) => (
          <StaggerItem key={u.label}>
            <motion.div
              className="flex flex-col items-center gap-0.5 rounded-2xl bg-sage-light px-1 pt-3.5 pb-2.5"
              whileHover={{ y: -4 }}
            >
              <span className="font-serif text-[34px] font-semibold leading-none tabular-nums">
                {u.value.split("").map((c, i) => (
                  <Digit key={`${u.label}-${u.value.length}-${i}`} value={c} />
                ))}
              </span>
              <span className="text-[10px] uppercase tracking-[0.14em]">{u.label}</span>
            </motion.div>
          </StaggerItem>
        ))}
      </Stagger>
      <motion.a
        className="btn btn-line mt-6"
        href={googleCalendarUrl(title, startsAt)}
        target="_blank"
        rel="noopener noreferrer"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.5 }}
      >
        <IconCalendar size={16} />
        Agregar al calendario
      </motion.a>
    </section>
  );
}

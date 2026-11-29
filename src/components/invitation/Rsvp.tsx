"use client";

import { AnimatePresence, motion } from "motion/react";
import QRCode from "qrcode";
import { useEffect, useState, useTransition } from "react";
import { submitRsvp } from "@/lib/actions";
import type { Rsvp as RsvpData } from "@/lib/types";
import { IconCheck } from "./icons";
import { EASE } from "./motion";

const COLORS = ["#9CAF88", "#C9A96E", "#E8C7B8", "#5E7351", "#DCE4D3"];

function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      {Array.from({ length: 42 }, (_, i) => {
        const angle = (i / 42) * Math.PI * 2 + (i % 3) * 0.2;
        const dist = 110 + ((i * 37) % 90);
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist * 0.8;
        return (
          <motion.span
            key={i}
            className="absolute top-[70px] left-1/2 block"
            style={{
              width: i % 4 === 0 ? 7 : 6,
              height: i % 4 === 0 ? 7 : 12,
              borderRadius: i % 4 === 0 ? 99 : 2,
              background: COLORS[i % COLORS.length],
            }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
            animate={{ x, y: [0, y, y + 220], opacity: [1, 1, 0], rotate: 360 + i * 20, scale: 1 }}
            transition={{ duration: 2.4, ease: [0.1, 0.8, 0.3, 1], times: [0, 0.4, 1] }}
          />
        );
      })}
    </div>
  );
}

function Pass({ value, guestName, attendees }: { value: string; guestName: string; attendees: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(value, { margin: 1, width: 360, color: { dark: "#2F3A2B", light: "#FFFFFF" } }).then(setSrc);
  }, [value]);
  return (
    <motion.div
      className="rounded-2xl border-[1.5px] border-dashed border-sage bg-white p-4"
      style={{ transformPerspective: 800 }}
      initial={{ rotateY: 90, opacity: 0 }}
      animate={{ rotateY: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease: EASE, delay: 0.5 }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="Código QR de tu pase de entrada" width={168} height={168} className="mx-auto" />
      ) : (
        <div className="h-[168px] w-[168px] animate-pulse rounded bg-cream" />
      )}
      <p className="mt-3 font-serif text-lg font-semibold">{guestName}</p>
      <p className="text-xs text-ink-soft">{attendees === 1 ? "1 pase" : `${attendees} pases`}</p>
    </motion.div>
  );
}

export function Rsvp({
  slug,
  token,
  guestName,
  passes,
  deadline,
  initial,
}: {
  slug: string;
  token: string;
  guestName: string;
  passes: number;
  deadline: string | null;
  initial: RsvpData | null;
}) {
  const [result, setResult] = useState<RsvpData | null>(initial);
  const [celebrate, setCelebrate] = useState(false);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [count, setCount] = useState(passes);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const deadlineLabel = deadline
    ? new Date(`${deadline}T12:00:00`).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" })
    : null;

  const send = () => {
    if (attending === null) return;
    setError(null);
    startTransition(async () => {
      const res = await submitRsvp({ slug, token }, { attending, attendees: count, message });
      if (!res.ok) return setError(res.error);
      setResult(res.data);
      setCelebrate(res.data.attending);
    });
  };

  const edit = () => {
    setAttending(result?.attending ?? null);
    setCount(result?.attendees || passes);
    setMessage(result?.message ?? "");
    setResult(null);
    setCelebrate(false);
  };

  return (
    <section id="rsvp" className="scroll-mt-6 px-4 pb-16">
      <motion.div
        layout
        className="paper relative overflow-hidden rounded-[26px] border border-line px-6 py-9 shadow-[0_18px_40px_-18px_rgba(62,74,58,0.3)]"
        initial={{ opacity: 0, y: 60, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 1, ease: EASE }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {!result ? (
            <motion.div
              key="form"
              className="flex flex-col gap-5"
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40, filter: "blur(6px)" }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <div className="text-center">
                <h2 className="font-script text-[46px] leading-tight">¿Nos acompañas?</h2>
                {deadlineLabel && <p className="mt-1 text-xs text-ink-soft">Confirma antes del {deadlineLabel}</p>}
              </div>

              <div className="flex gap-2.5" role="radiogroup" aria-label="Asistencia">
                {[
                  { v: true, label: "Sí, ahí estaré" },
                  { v: false, label: "No podré ir" },
                ].map((o) => {
                  const sel = attending === o.v;
                  return (
                    <motion.button
                      key={String(o.v)}
                      type="button"
                      role="radio"
                      aria-checked={sel}
                      onClick={() => setAttending(o.v)}
                      className={`relative min-h-[54px] flex-1 cursor-pointer overflow-hidden rounded-2xl border-[1.5px] text-sm font-medium transition-colors ${
                        sel ? "border-moss text-white" : "border-[#CBD5C0] bg-paper text-ink"
                      }`}
                      whileTap={{ scale: 0.96 }}
                      animate={{ scale: sel ? 1.03 : 1 }}
                    >
                      {sel && (
                        <motion.span layoutId="rsvp-pill" className="absolute inset-0 bg-moss" transition={{ type: "spring", stiffness: 300, damping: 26 }} />
                      )}
                      <span className="relative">{o.label}</span>
                    </motion.button>
                  );
                })}
              </div>

              <AnimatePresence initial={false}>
                {attending && (
                  <motion.div
                    key="count"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.4, ease: EASE }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-center justify-between rounded-2xl bg-[#F2EEE5] px-4 py-3">
                      <div>
                        <p className="text-[13px] font-semibold">Asistentes</p>
                        <p className="text-xs text-ink-soft">Máximo {passes}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          aria-label="Quitar asistente"
                          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-sage bg-paper text-xl disabled:cursor-not-allowed disabled:opacity-35"
                          disabled={count <= 1}
                          onClick={() => setCount((c) => Math.max(1, c - 1))}
                        >
                          −
                        </button>
                        <span className="relative h-9 w-7 overflow-hidden text-center font-serif text-[30px] font-semibold leading-9">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={count}
                              className="absolute inset-0"
                              initial={{ y: -24, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              exit={{ y: 24, opacity: 0 }}
                            >
                              {count}
                            </motion.span>
                          </AnimatePresence>
                        </span>
                        <button
                          type="button"
                          aria-label="Agregar asistente"
                          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-sage bg-paper text-xl disabled:cursor-not-allowed disabled:opacity-35"
                          disabled={count >= passes}
                          onClick={() => setCount((c) => Math.min(passes, c + 1))}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="rsvp-msg" className="text-[13px] font-semibold">
                  Mensaje para los novios (opcional)
                </label>
                <textarea
                  id="rsvp-msg"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={1000}
                  placeholder="Escribe unas palabras…"
                  className="min-h-[88px] w-full resize-none rounded-2xl border-[1.5px] border-[#CBD5C0] bg-paper px-4 py-3 text-sm"
                />
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-blush/50 px-4 py-2 text-center text-sm">
                  {error}
                </p>
              )}

              <motion.button
                type="button"
                className="btn btn-solid min-h-[54px] w-full text-sm"
                disabled={attending === null || pending}
                onClick={send}
                whileTap={{ scale: 0.97 }}
              >
                {pending ? (
                  <motion.span
                    className="h-5 w-5 rounded-full border-2 border-white/40 border-t-white"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                  />
                ) : (
                  "Enviar confirmación"
                )}
              </motion.button>
            </motion.div>
          ) : result.attending ? (
            <motion.div
              key="yes"
              className="relative flex flex-col items-center gap-3 text-center"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 160, damping: 16 }}
            >
              {celebrate && <Confetti />}
              <motion.span
                className="flex h-16 w-16 items-center justify-center rounded-full bg-moss text-white"
                initial={{ scale: 0, rotate: -120 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.1 }}
              >
                <IconCheck size={30} strokeWidth={2.4} />
              </motion.span>
              <h2 className="font-script text-[44px] leading-tight">¡Gracias!</h2>
              <p className="text-sm leading-relaxed">
                Confirmaste <strong>{result.attendees === 1 ? "1 asistente" : `${result.attendees} asistentes`}</strong>.
                <br />
                Presenta este pase en la entrada:
              </p>
              <Pass value={`INV:${slug}:${token}`} guestName={guestName} attendees={result.attendees} />
              <button type="button" className="btn btn-line mt-2" onClick={edit}>
                Cambiar respuesta
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="no"
              className="flex flex-col items-center gap-3 text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <h2 className="font-script text-[42px] leading-tight">Te extrañaremos</h2>
              <p className="text-sm leading-relaxed">Gracias por avisarnos. Estarás en nuestros corazones ese día.</p>
              <button type="button" className="btn btn-line mt-2" onClick={edit}>
                Cambiar respuesta
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

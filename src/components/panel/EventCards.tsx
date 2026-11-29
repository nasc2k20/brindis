"use client";

import { motion } from "motion/react";
import Link from "next/link";
import type { EventSummary, Role } from "@/lib/types";
import { useDaysUntil } from "./ui";

function DaysLeft({ iso }: { iso: string }) {
  const d = useDaysUntil(iso);
  if (d === null) return <>&nbsp;</>;
  if (d > 1) return <>Faltan {d} días</>;
  if (d === 1) return <>Es mañana</>;
  if (d === 0) return <>Es hoy</>;
  return <>Ya se celebró</>;
}

export function EventCards({ events, role }: { events: EventSummary[]; role: Role }) {
  if (!events.length && role === "cliente") {
    return (
      <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
        <p className="font-script text-4xl">Pronto estará lista</p>
        <p className="max-w-sm text-sm text-ink-soft">
          Todavía no tienes una boda asignada. En cuanto el organizador la prepare, aparecerá aquí para que registres a tus invitados.
        </p>
      </div>
    );
  }
  if (!events.length) {
    return (
      <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
        <p className="font-script text-4xl">Tu primera boda</p>
        <p className="max-w-sm text-sm text-ink-soft">
          Crea la boda de tu cliente, registra a los invitados y comparte cada invitación por WhatsApp.
        </p>
        <Link href="/panel/nueva" className="btn btn-solid mt-3">
          + Crear boda
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e, i) => {
        const pct = e.passes ? Math.round((e.confirmedPeople / e.passes) * 100) : 0;
        return (
          <motion.div
            key={e.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
            whileHover={{ y: -4 }}
          >
            <Link
              href={`/panel/${e.slug}`}
              className="card block p-6 shadow-[0_10px_30px_-20px_rgba(62,74,58,0.4)] transition-shadow hover:shadow-[0_18px_40px_-18px_rgba(62,74,58,0.45)]"
            >
              <p className="eyebrow">
                <DaysLeft iso={e.startsAt} />
              </p>
              <p className="mt-2 font-script text-4xl leading-tight">
                {e.partner1} &amp; {e.partner2}
              </p>
              <p className="text-sm text-ink-soft">
                {new Date(e.startsAt).toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-cream py-2">
                  <p className="font-serif text-2xl font-semibold leading-none">{e.guests}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-ink-soft">Invitaciones</p>
                </div>
                <div className="rounded-xl bg-cream py-2">
                  <p className="font-serif text-2xl font-semibold leading-none">{e.confirmedPeople}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-ink-soft">Asistirán</p>
                </div>
                <div className="rounded-xl bg-cream py-2">
                  <p className="font-serif text-2xl font-semibold leading-none">{e.pending}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-ink-soft">Pendientes</p>
                </div>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-sage-light" aria-label={`${pct}% de los pases confirmados`}>
                <motion.div
                  className="h-full rounded-full bg-moss"
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ delay: 0.3 + i * 0.06, duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
                />
              </div>
              <p className="hint">
                {e.confirmedPeople} de {e.passes} pases confirmados
              </p>
              {role === "admin" && (
                <p className={`mt-3 text-xs font-semibold ${e.clientName ? "text-moss-dark" : "text-bronze"}`}>
                  {e.clientName ? `Cliente: ${e.clientName}` : "Sin cliente asignado"}
                </p>
              )}
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}

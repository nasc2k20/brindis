"use client";

import { animate, AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { addGuests, deleteGuest, updateGuest } from "@/lib/admin-actions";
import { DEFAULT_WHATSAPP_MESSAGE, fillTemplate, normalizePhone, parseGuestLines, weddingDateLabel } from "@/lib/format";
import type { AdminGuest, GuestInput, GuestStatus, Role, WeddingEvent } from "@/lib/types";
import { IconCamera, IconTrash, IconUpload } from "../invitation/icons";
import { Field, Modal, Spinner, STATUS, StatusChip, Toast, useDaysUntil, useOrigin } from "./ui";
import { WhatsAppPreview } from "./WhatsAppPreview";

/* ------------------------------------------------------------------ */

function Counter({ value }: { value: number }) {
  const [n, setN] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const c = animate(prev.current, value, { duration: 0.9, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)) });
    prev.current = value;
    return () => c.stop();
  }, [value]);
  return <>{n}</>;
}

function Stat({ label, value, sub, pct, delay = 0 }: { label: string; value: number; sub?: string; pct?: number; delay?: number }) {
  return (
    <motion.div
      className="card p-5"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <p className="text-[11px] font-semibold tracking-wider text-ink-soft uppercase">{label}</p>
      <p className="mt-1 font-serif text-4xl font-semibold leading-none">
        <Counter value={value} />
      </p>
      {sub && <p className="hint">{sub}</p>}
      {pct !== undefined && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sage-light">
          <motion.div className="h-full rounded-full bg-moss" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: delay + 0.2 }} />
        </div>
      )}
    </motion.div>
  );
}

function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z" />
    </svg>
  );
}

const FILTERS: ("todos" | GuestStatus)[] = ["todos", "pendiente", "abierta", "confirmada", "declinada"];

/* ------------------------------------------------------------------ */

export function Dashboard({
  event,
  guests,
  photoCount,
  role,
}: {
  event: WeddingEvent;
  guests: AdminGuest[];
  photoCount: number;
  role: Role;
}) {
  const admin = role === "admin";
  const origin = useOrigin();
  const days = useDaysUntil(event.startsAt);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("todos");
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState<AdminGuest | null>(null);
  const [removing, setRemoving] = useState<AdminGuest | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const stats = useMemo(() => {
    const passes = guests.reduce((n, g) => n + g.passes, 0);
    const people = guests.reduce((n, g) => n + (g.status === "confirmada" ? g.rsvp?.attendees ?? 0 : 0), 0);
    const by = (s: GuestStatus) => guests.filter((g) => g.status === s).length;
    const opened = guests.filter((g) => g.status !== "pendiente").length;
    return { passes, people, pendiente: by("pendiente"), abierta: by("abierta"), confirmada: by("confirmada"), declinada: by("declinada"), opened };
  }, [guests]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guests.filter(
      (g) => (filter === "todos" || g.status === filter) && (!q || g.displayName.toLowerCase().includes(q) || (g.phone ?? "").includes(q)),
    );
  }, [guests, filter, query]);

  const linkFor = (g: AdminGuest) => `${origin}/${event.slug}/${g.token}`;
  const messageFor = (g: AdminGuest) =>
    fillTemplate(event.content.whatsappMessage || DEFAULT_WHATSAPP_MESSAGE, {
      invitado: g.displayName,
      novios: `${event.partner1} y ${event.partner2}`,
      fecha: weddingDateLabel(event.startsAt, event.content.utcOffset),
      link: linkFor(g),
    });
  const waFor = (g: AdminGuest) => {
    const phone = normalizePhone(g.phone, event.content.phoneCountryCode);
    return `https://wa.me/${phone}?text=${encodeURIComponent(messageFor(g))}`;
  };

  const copy = async (g: AdminGuest) => {
    await navigator.clipboard.writeText(linkFor(g));
    setToast(`Enlace de ${g.displayName} copiado`);
  };

  const exportCsv = () => {
    const esc = (v: string | number | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Nombre", "Pases", "Teléfono", "Estado", "Asistentes", "Mensaje", "Enlace"],
      ...guests.map((g) => [g.displayName, g.passes, g.phone, STATUS[g.status].label, g.rsvp?.attendees ?? "", g.rsvp?.message ?? "", linkFor(g)]),
    ];
    const csv = "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `invitados-${event.slug}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

  return (
    <>
      {/* Encabezado */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/panel" className="text-sm text-moss hover:underline">
            ← {admin ? "Bodas" : "Inicio"}
          </Link>
          <motion.h1 className="mt-1 font-script text-5xl leading-tight sm:text-6xl" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            {event.partner1} &amp; {event.partner2}
          </motion.h1>
          <p className="text-sm text-ink-soft">
            {new Date(event.startsAt).toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            {days !== null && days > 0 && ` · faltan ${days} ${days === 1 ? "día" : "días"}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {guests[0] && (
            <a href={`/${event.slug}/${guests[0].token}`} target="_blank" rel="noopener noreferrer" className="btn btn-line">
              Ver invitación
            </a>
          )}
          {admin && (
            <Link href={`/panel/${event.slug}/editar`} className="btn btn-line">
              Editar boda
            </Link>
          )}
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Invitaciones" value={guests.length} sub={`${stats.passes} pases en total`} />
        <Stat label="Asistirán" value={stats.people} sub={`${pct(stats.people, stats.passes)}% de los pases`} pct={pct(stats.people, stats.passes)} delay={0.05} />
        <Stat label="Sin responder" value={stats.pendiente + stats.abierta} sub={`${stats.opened} de ${guests.length} ya la abrieron`} delay={0.1} />
        <Stat label="No asistirán" value={stats.declinada} sub={photoCount ? `${photoCount} fotos en el álbum` : undefined} delay={0.15} />
      </div>

      {/* Invitados */}
      <section className="card mt-8 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-3xl font-semibold">Invitados</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-solid btn-sm" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
              + Agregar
            </button>
            <button type="button" className="btn btn-line btn-sm" onClick={() => setImporting(true)}>
              <IconUpload size={14} /> Importar lista
            </button>
            <button type="button" className="btn btn-line btn-sm" onClick={() => setPreviewing(true)} disabled={!guests.length}>
              <WhatsAppIcon size={14} /> Vista previa
            </button>
            <button type="button" className="btn btn-line btn-sm" onClick={exportCsv} disabled={!guests.length}>
              Exportar CSV
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {adding && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <AddGuestForm slug={event.slug} onAdded={(name) => setToast(`${name} agregado`)} />
            </motion.div>
          )}
        </AnimatePresence>

        {!event.content.phoneCountryCode && guests.some((g) => g.phone && g.phone.replace(/\D/g, "").length <= 8) && (
          <p className="mt-4 rounded-2xl bg-[#F3E6CC] px-4 py-3 text-[13px] text-ink">
            Algunos teléfonos no tienen código de país, así que WhatsApp no podrá abrir esos chats.{" "}
            {admin ? (
              <>
                <Link href={`/panel/${event.slug}/editar`} className="font-semibold underline">
                  Configura el código de país
                </Link>{" "}
                en “Compartir por WhatsApp”.
              </>
            ) : (
              "Escríbelos con el código de país (ej. 503 7000 0000) o pide al organizador que lo configure."
            )}
          </p>
        )}

        {/* Filtros */}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filtrar por estado">
            {FILTERS.map((f) => {
              const count = f === "todos" ? guests.length : stats[f];
              const sel = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={sel}
                  onClick={() => setFilter(f)}
                  className={`relative min-h-[36px] shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-semibold whitespace-nowrap ${sel ? "text-white" : "text-ink hover:bg-sage-soft"}`}
                >
                  {sel && <motion.span layoutId="filter-pill" className="absolute inset-0 rounded-full bg-moss" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                  <span className="relative">
                    {f === "todos" ? "Todos" : STATUS[f].label} · {count}
                  </span>
                </button>
              );
            })}
          </div>
          <input type="search" className="input md:max-w-[260px]" placeholder="Buscar por nombre o teléfono" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar invitado" />
        </div>

        {/* Lista */}
        {guests.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <p className="font-script text-4xl">Sin invitados aún</p>
            <p className="max-w-sm text-sm text-ink-soft">Agrégalos uno por uno o pega la lista desde Excel con “Importar lista”.</p>
          </div>
        ) : visible.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-soft">Nadie coincide con ese filtro.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            <AnimatePresence initial={false}>
              {visible.map((g, i) => (
                <motion.li
                  key={g.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 12) * 0.025 } }}
                  exit={{ opacity: 0, x: -30 }}
                  className="py-3"
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="truncate font-semibold">{g.displayName}</p>
                      <p className="text-xs text-ink-soft">
                        {g.passes} {g.passes === 1 ? "pase" : "pases"}
                        {g.phone && ` · ${g.phone}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusChip status={g.status} />
                      {g.status === "confirmada" && g.rsvp && (
                        <span className="text-xs font-semibold text-moss-dark">
                          {g.rsvp.attendees}/{g.passes}
                        </span>
                      )}
                      {g.rsvp?.message && (
                        <button
                          type="button"
                          onClick={() => setExpanded(expanded === g.id ? null : g.id)}
                          className="cursor-pointer rounded-full bg-cream px-2 py-1 text-[11px] font-semibold text-bronze hover:bg-sage-soft"
                          aria-expanded={expanded === g.id}
                        >
                          Mensaje
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <a href={waFor(g)} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#1f7a4d] text-white hover:bg-[#186640]" aria-label={`Enviar por WhatsApp a ${g.displayName}`}>
                        <WhatsAppIcon /> <span className="hidden sm:inline">WhatsApp</span>
                      </a>
                      <button type="button" className="btn btn-line btn-sm" onClick={() => copy(g)} aria-label={`Copiar enlace de ${g.displayName}`}>
                        Copiar
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(g)}>
                        Editar
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm h-9 w-9 p-0 text-ink-soft" onClick={() => setRemoving(g)} aria-label={`Eliminar a ${g.displayName}`}>
                        <IconTrash size={15} />
                      </button>
                    </div>
                  </div>
                  <AnimatePresence initial={false}>
                    {expanded === g.id && g.rsvp?.message && (
                      <motion.blockquote
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <p className="mt-2 rounded-2xl bg-cream px-4 py-3 font-serif text-lg italic">“{g.rsvp.message}”</p>
                      </motion.blockquote>
                    )}
                  </AnimatePresence>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {photoCount > 0 && (
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-soft">
          <IconCamera size={16} /> Los invitados han subido {photoCount} fotos al álbum.
        </p>
      )}

      <WhatsAppPreview
        open={previewing}
        onClose={() => setPreviewing(false)}
        event={event}
        guests={visible.length ? visible : guests}
        messageFor={messageFor}
        linkFor={linkFor}
      />
      <ImportModal open={importing} onClose={() => setImporting(false)} slug={event.slug} onDone={(n) => setToast(`${n} invitados importados`)} />
      <EditModal guest={editing} onClose={() => setEditing(null)} slug={event.slug} onDone={() => setToast("Cambios guardados")} />
      <DeleteModal guest={removing} onClose={() => setRemoving(null)} slug={event.slug} onDone={(name) => setToast(`${name} eliminado`)} />
      <Toast message={toast} />
    </>
  );
}

/* ------------------------------------------------------------------ */

function GuestFields({ value, onChange, idPrefix }: { value: GuestInput; onChange: (v: GuestInput) => void; idPrefix: string }) {
  return (
    <>
      <Field label="Nombre en la invitación" htmlFor={`${idPrefix}-name`} hint='Como quieres que aparezca: "Familia Pérez", "María y José"…' className="sm:col-span-2">
        <input id={`${idPrefix}-name`} className="input" required value={value.displayName} onChange={(e) => onChange({ ...value, displayName: e.target.value })} />
      </Field>
      <Field label="Pases" htmlFor={`${idPrefix}-passes`}>
        <input id={`${idPrefix}-passes`} type="number" min={1} max={20} className="input" value={value.passes} onChange={(e) => onChange({ ...value, passes: Number(e.target.value) })} />
      </Field>
      <Field label="WhatsApp (opcional)" htmlFor={`${idPrefix}-phone`}>
        <input id={`${idPrefix}-phone`} type="tel" className="input" value={value.phone ?? ""} onChange={(e) => onChange({ ...value, phone: e.target.value })} placeholder="7000 0000" />
      </Field>
    </>
  );
}

function AddGuestForm({ slug, onAdded }: { slug: string; onAdded: (name: string) => void }) {
  const empty: GuestInput = { displayName: "", passes: 2, phone: "" };
  const [value, setValue] = useState<GuestInput>(empty);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      className="mt-5 grid gap-3 rounded-2xl bg-cream p-4 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await addGuests(slug, [value]);
          if (!res.ok) return setError(res.error);
          onAdded(value.displayName);
          setValue({ ...empty, passes: value.passes });
          formRef.current?.querySelector<HTMLInputElement>("input")?.focus();
        });
      }}
    >
      <GuestFields value={value} onChange={setValue} idPrefix="add" />
      <button type="submit" className="btn btn-solid" disabled={pending}>
        {pending ? <Spinner /> : "Agregar"}
      </button>
      {error && <p role="alert" className="text-sm text-[#7a2e2e] sm:col-span-5">{error}</p>}
    </form>
  );
}

function ImportModal({ open, onClose, slug, onDone }: { open: boolean; onClose: () => void; slug: string; onDone: (n: number) => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const parsed = useMemo(() => parseGuestLines(text), [text]);

  const close = () => {
    setText("");
    setError(null);
    onClose();
  };

  return (
    <Modal open={open} onClose={close} title="Importar invitados" wide>
      <p className="text-sm text-ink-soft">
        Pega una lista con una persona o familia por línea: <strong>Nombre, pases, teléfono</strong>. Puedes copiar las columnas directo desde Excel o
        Google Sheets, o subir un archivo CSV.
      </p>
      <textarea
        className="input mt-4 min-h-[160px] resize-y font-mono text-[13px]"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"Familia Pérez, 4, 7000 0000\nMaría López, 1\nJosé y Sofía, 2, 7111 1111"}
        aria-label="Lista de invitados"
      />
      <label className="btn btn-line btn-sm mt-3 cursor-pointer">
        <IconUpload size={14} /> Subir CSV
        <input
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setText(await f.text());
            e.target.value = "";
          }}
        />
      </label>

      {(parsed.rows.length > 0 || parsed.errors.length > 0) && (
        <div className="mt-5">
          <p className="label">
            Vista previa · {parsed.rows.length} {parsed.rows.length === 1 ? "invitación" : "invitaciones"},{" "}
            {parsed.rows.reduce((n, r) => n + r.passes, 0)} pases
          </p>
          <div className="max-h-48 overflow-y-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-cream text-xs text-ink-soft">
                <tr>
                  <th className="px-3 py-2 font-semibold">Nombre</th>
                  <th className="px-3 py-2 font-semibold">Pases</th>
                  <th className="px-3 py-2 font-semibold">Teléfono</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {parsed.rows.map((r, i) => (
                  <tr key={i}>
                    <td className="px-3 py-1.5">{r.displayName}</td>
                    <td className="px-3 py-1.5">{r.passes}</td>
                    <td className="px-3 py-1.5 text-ink-soft">{r.phone ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {parsed.errors.length > 0 && (
            <ul className="mt-2 text-xs text-[#7a2e2e]">
              {parsed.errors.slice(0, 5).map((e) => (
                <li key={e}>{e}</li>
              ))}
              {parsed.errors.length > 5 && <li>…y {parsed.errors.length - 5} más</li>}
            </ul>
          )}
        </div>
      )}

      {error && <p role="alert" className="mt-3 rounded-xl bg-blush/50 px-4 py-2 text-sm">{error}</p>}

      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={close}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn-solid"
          disabled={!parsed.rows.length || pending}
          onClick={() =>
            start(async () => {
              const res = await addGuests(slug, parsed.rows);
              if (!res.ok) return setError(res.error);
              onDone(res.data.added);
              close();
            })
          }
        >
          {pending ? <Spinner /> : `Importar ${parsed.rows.length || ""}`}
        </button>
      </div>
    </Modal>
  );
}

function EditModal({ guest, onClose, slug, onDone }: { guest: AdminGuest | null; onClose: () => void; slug: string; onDone: () => void }) {
  return (
    <Modal open={Boolean(guest)} onClose={onClose} title="Editar invitado">
      {guest && <EditForm key={guest.id} guest={guest} onClose={onClose} slug={slug} onDone={onDone} />}
    </Modal>
  );
}

function EditForm({ guest, onClose, slug, onDone }: { guest: AdminGuest; onClose: () => void; slug: string; onDone: () => void }) {
  const [value, setValue] = useState<GuestInput>({ displayName: guest.displayName, passes: guest.passes, phone: guest.phone ?? "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await updateGuest(slug, guest.id, value);
            if (!res.ok) return setError(res.error);
            onDone();
            onClose();
          });
        }}
      >
        <GuestFields value={value} onChange={setValue} idPrefix="edit" />
        {guest.rsvp?.attending && value.passes < guest.rsvp.attendees && (
          <p className="text-xs text-bronze sm:col-span-2">
            Ya confirmó {guest.rsvp.attendees} asistentes; bajar los pases no cambia su confirmación.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-[#7a2e2e] sm:col-span-2">{error}</p>}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-solid" disabled={pending}>
            {pending ? <Spinner /> : "Guardar"}
          </button>
        </div>
      </form>
  );
}

function DeleteModal({ guest, onClose, slug, onDone }: { guest: AdminGuest | null; onClose: () => void; slug: string; onDone: (name: string) => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Conserva el nombre mientras el diálogo se cierra con su animación
  const [shown, setShown] = useState(guest);
  if (guest && guest !== shown) setShown(guest);
  return (
    <Modal open={Boolean(guest)} onClose={onClose} title="¿Eliminar invitado?">
      <p className="text-sm leading-relaxed">
        Se eliminará a <strong>{shown?.displayName}</strong>, su confirmación y las fotos que haya subido. Su enlace dejará de funcionar. No se puede
        deshacer.
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-[#7a2e2e]">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn bg-[#8a3a2e] text-white hover:bg-[#742f25]"
          disabled={pending}
          onClick={() =>
            guest &&
            start(async () => {
              const res = await deleteGuest(slug, guest.id);
              if (!res.ok) return setError(res.error);
              onDone(guest.displayName);
              onClose();
            })
          }
        >
          {pending ? <Spinner /> : "Eliminar"}
        </button>
      </div>
    </Modal>
  );
}

"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { saveEvent } from "@/lib/admin-actions";
import { coupleSlug, DEFAULT_WHATSAPP_MESSAGE, slugify } from "@/lib/format";
import type { AdminEvent, ClientAccount, EventContent, EventInput, ProgramIcon } from "@/lib/types";
import { IconTrash } from "../invitation/icons";
import { Field, Spinner } from "./ui";

const OFFSETS = [
  { v: "-08:00", l: "UTC−8 · Tijuana, Los Ángeles" },
  { v: "-07:00", l: "UTC−7 · Chihuahua, Denver" },
  { v: "-06:00", l: "UTC−6 · El Salvador, Guatemala, CDMX, Costa Rica" },
  { v: "-05:00", l: "UTC−5 · Colombia, Perú, Ecuador, Panamá, Cancún" },
  { v: "-04:00", l: "UTC−4 · Venezuela, Bolivia, Rep. Dominicana" },
  { v: "-03:00", l: "UTC−3 · Argentina, Uruguay, Chile, Brasil" },
  { v: "+00:00", l: "UTC · Londres, Lisboa" },
  { v: "+01:00", l: "UTC+1 · España (invierno)" },
  { v: "+02:00", l: "UTC+2 · España (verano)" },
];

const ICONS: { v: ProgramIcon; l: string }[] = [
  { v: "rings", l: "Anillos" },
  { v: "cheers", l: "Brindis" },
  { v: "dinner", l: "Cena" },
  { v: "music", l: "Música" },
];

const EMPTY_CONTENT: EventContent = {
  quote: "",
  program: [
    { time: "4:00 p. m.", title: "Ceremonia religiosa", icon: "rings" },
    { time: "6:00 p. m.", title: "Recepción", icon: "cheers" },
    { time: "7:30 p. m.", title: "Cena", icon: "dinner" },
    { time: "9:00 p. m.", title: "¡A bailar!", icon: "music" },
  ],
  places: [
    { kind: "Ceremonia", name: "", address: "", mapsUrl: "", wazeUrl: "" },
    { kind: "Recepción", name: "", address: "", mapsUrl: "", wazeUrl: "" },
  ],
  dressCode: { title: "Formal", note: "", palette: ["#5E7351", "#9CAF88", "#C9A96E"] },
  gifts: { note: "Tu presencia es nuestro mejor regalo.", links: [] },
  whatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
  phoneCountryCode: "",
  utcOffset: "-06:00",
};

/** ISO UTC → { fecha, hora } en el desfase dado. */
function splitDate(iso: string | undefined, offset: string) {
  if (!iso) return { date: "", time: "16:00" };
  const sign = offset.startsWith("-") ? -1 : 1;
  const [h, m] = offset.slice(1).split(":").map(Number);
  const local = new Date(new Date(iso).getTime() + sign * (h * 60 + m) * 60000);
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${local.getUTCFullYear()}-${p(local.getUTCMonth() + 1)}-${p(local.getUTCDate())}`,
    time: `${p(local.getUTCHours())}:${p(local.getUTCMinutes())}`,
  };
}

function Section({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <motion.section
      className="card p-6"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      {desc && <p className="hint mb-1">{desc}</p>}
      <div className="mt-5 flex flex-col gap-4">{children}</div>
    </motion.section>
  );
}

function RemoveBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="btn btn-ghost btn-sm h-11 w-11 shrink-0 p-0 text-ink-soft">
      <IconTrash size={16} />
    </button>
  );
}

export function EventForm({ event, clients }: { event?: AdminEvent; clients: ClientAccount[] }) {
  const router = useRouter();
  const editing = Boolean(event);
  const initialContent: EventContent = event ? { ...EMPTY_CONTENT, ...event.content } : EMPTY_CONTENT;
  const initialDate = splitDate(event?.startsAt, initialContent.utcOffset ?? "-06:00");

  const [partner1, setPartner1] = useState(event?.partner1 ?? "");
  const [partner2, setPartner2] = useState(event?.partner2 ?? "");
  const [slug, setSlug] = useState(event?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(editing);
  const [date, setDate] = useState(initialDate.date);
  const [time, setTime] = useState(initialDate.time);
  const [deadline, setDeadline] = useState(event?.rsvpDeadline ?? "");
  const [maxPhotos, setMaxPhotos] = useState(event?.maxPhotosPerGuest ?? 10);
  const [musicUrl, setMusicUrl] = useState(event?.musicUrl ?? "");
  const [content, setContent] = useState<EventContent>(initialContent);
  const [clientId, setClientId] = useState(event?.clientId ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof EventContent>(k: K, v: EventContent[K]) => setContent((c) => ({ ...c, [k]: v }));

  const onNames = (p1: string, p2: string) => {
    setPartner1(p1);
    setPartner2(p2);
    if (!slugTouched) setSlug(coupleSlug(p1, p2));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!date) return setError("Elige la fecha de la boda.");
    const input: EventInput = {
      partner1,
      partner2,
      slug,
      startsAt: `${date}T${time || "00:00"}:00${content.utcOffset ?? "-06:00"}`,
      rsvpDeadline: deadline || null,
      musicUrl: musicUrl || null,
      maxPhotosPerGuest: maxPhotos,
      content,
      clientId: clientId || null,
    };
    startTransition(async () => {
      const res = await saveEvent(input, event?.id);
      if (!res.ok) {
        setError(res.error);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      router.push(`/panel/${res.data.slug}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-6">
        {error && (
          <p role="alert" className="rounded-2xl bg-blush/50 px-5 py-3 text-sm">
            {error}
          </p>
        )}

        <Section title="Los novios">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre 1" htmlFor="p1">
              <input id="p1" className="input" required value={partner1} onChange={(e) => onNames(e.target.value, partner2)} placeholder="Ana" />
            </Field>
            <Field label="Nombre 2" htmlFor="p2">
              <input id="p2" className="input" required value={partner2} onChange={(e) => onNames(partner1, e.target.value)} placeholder="Carlos" />
            </Field>
          </div>
          <Field
            label="Enlace de la boda"
            htmlFor="slug"
            hint={editing ? "Cuidado: si lo cambias, los enlaces que ya enviaste dejarán de funcionar." : "Se genera solo con los nombres; puedes cambiarlo."}
          >
            <div className="flex items-center overflow-hidden rounded-xl border-[1.5px] border-[#cbd5c0] bg-paper focus-within:border-moss">
              <span className="pl-3 text-sm text-ink-soft">/</span>
              <input
                id="slug"
                className="min-h-[44px] w-full bg-transparent px-1 text-sm outline-none"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder="ana-y-carlos"
                required
              />
              <span className="pr-3 text-sm whitespace-nowrap text-ink-soft">/invitado</span>
            </div>
          </Field>
          <Field label="Frase (opcional)" htmlFor="quote" hint="Aparece después de la portada y se ilumina palabra por palabra.">
            <input id="quote" className="input" value={content.quote ?? ""} onChange={(e) => set("quote", e.target.value)} placeholder="Dos almas, un solo jardín donde crecer juntos." />
          </Field>
        </Section>

        <Section title="Cliente" desc="La cuenta que podrá ver esta boda y gestionar sus invitados. No podrá editar el contenido.">
          <Field label="Asignar a" htmlFor="client">
            <select id="client" className="input" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">Sin cliente (solo administradores)</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.email}
                </option>
              ))}
            </select>
          </Field>
          {clients.length === 0 && (
            <p className="hint -mt-2">
              Aún no hay clientes. Créalos en{" "}
              <Link href="/panel/clientes" className="font-semibold text-moss underline">
                Clientes
              </Link>{" "}
              y vuelve a asignarla.
            </p>
          )}
        </Section>

        <Section title="Fecha y confirmación">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Fecha" htmlFor="date">
              <input id="date" type="date" className="input" required value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Hora de inicio" htmlFor="time">
              <input id="time" type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
            <Field label="Confirmar antes del" htmlFor="deadline">
              <input id="deadline" type="date" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </Field>
          </div>
          <Field label="Zona horaria del lugar" htmlFor="tz" hint="Para que la cuenta regresiva y el calendario marquen la hora correcta.">
            <select id="tz" className="input" value={content.utcOffset} onChange={(e) => set("utcOffset", e.target.value)}>
              {OFFSETS.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.l}
                </option>
              ))}
            </select>
          </Field>
        </Section>

        <Section title="Programa" desc="Los momentos del día, en orden.">
          {content.program.map((p, i) => (
            <div key={i} className="flex items-end gap-2">
              <Field label={i === 0 ? "Hora" : ""} className="w-28 shrink-0">
                <input aria-label="Hora" className="input" value={p.time} onChange={(e) => set("program", content.program.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))} />
              </Field>
              <Field label={i === 0 ? "Momento" : ""} className="flex-1">
                <input aria-label="Momento" className="input" value={p.title} onChange={(e) => set("program", content.program.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
              </Field>
              <Field label={i === 0 ? "Ícono" : ""} className="w-32 shrink-0">
                <select aria-label="Ícono" className="input" value={p.icon ?? "music"} onChange={(e) => set("program", content.program.map((x, j) => (j === i ? { ...x, icon: e.target.value as ProgramIcon } : x)))}>
                  {ICONS.map((o) => (
                    <option key={o.v} value={o.v}>
                      {o.l}
                    </option>
                  ))}
                </select>
              </Field>
              <RemoveBtn label="Quitar momento" onClick={() => set("program", content.program.filter((_, j) => j !== i))} />
            </div>
          ))}
          <button type="button" className="btn btn-line btn-sm self-start" onClick={() => set("program", [...content.program, { time: "", title: "", icon: "music" }])}>
            + Agregar momento
          </button>
        </Section>

        <Section title="Lugares">
          {content.places.map((p, i) => {
            const upd = (patch: Partial<typeof p>) => set("places", content.places.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <div key={i} className="rounded-2xl border border-line p-4">
                <div className="grid gap-3 sm:grid-cols-[140px_1fr_auto]">
                  <Field label="Tipo">
                    <input className="input" value={p.kind} onChange={(e) => upd({ kind: e.target.value })} placeholder="Ceremonia" />
                  </Field>
                  <Field label="Nombre del lugar">
                    <input className="input" value={p.name} onChange={(e) => upd({ name: e.target.value })} />
                  </Field>
                  <div className="flex items-end">
                    <RemoveBtn label="Quitar lugar" onClick={() => set("places", content.places.filter((_, j) => j !== i))} />
                  </div>
                </div>
                <Field label="Dirección" className="mt-3">
                  <input className="input" value={p.address} onChange={(e) => upd({ address: e.target.value })} />
                </Field>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Enlace de Google Maps" hint="En Maps: Compartir → Copiar vínculo">
                    <input className="input" type="url" value={p.mapsUrl ?? ""} onChange={(e) => upd({ mapsUrl: e.target.value })} placeholder="https://maps.app.goo.gl/…" />
                  </Field>
                  <Field label="Enlace de Waze">
                    <input className="input" type="url" value={p.wazeUrl ?? ""} onChange={(e) => upd({ wazeUrl: e.target.value })} placeholder="https://waze.com/ul/…" />
                  </Field>
                </div>
              </div>
            );
          })}
          <button type="button" className="btn btn-line btn-sm self-start" onClick={() => set("places", [...content.places, { kind: "", name: "", address: "", mapsUrl: "", wazeUrl: "" }])}>
            + Agregar lugar
          </button>
        </Section>

        <Section title="Vestimenta">
          <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
            <Field label="Código" htmlFor="dress">
              <input id="dress" className="input" value={content.dressCode.title} onChange={(e) => set("dressCode", { ...content.dressCode, title: e.target.value })} placeholder="Formal" />
            </Field>
            <Field label="Nota" htmlFor="dressnote">
              <input id="dressnote" className="input" value={content.dressCode.note} onChange={(e) => set("dressCode", { ...content.dressCode, note: e.target.value })} placeholder="El blanco es solo para la novia." />
            </Field>
          </div>
          <div>
            <p className="label">Paleta sugerida</p>
            <div className="flex flex-wrap items-center gap-2">
              {content.dressCode.palette.map((c, i) => (
                <div key={i} className="relative">
                  <input
                    type="color"
                    aria-label={`Color ${i + 1}`}
                    value={c}
                    onChange={(e) => set("dressCode", { ...content.dressCode, palette: content.dressCode.palette.map((x, j) => (j === i ? e.target.value : x)) })}
                    className="h-11 w-11 cursor-pointer rounded-full border-2 border-paper p-0 shadow"
                  />
                  <button
                    type="button"
                    aria-label={`Quitar color ${i + 1}`}
                    onClick={() => set("dressCode", { ...content.dressCode, palette: content.dressCode.palette.filter((_, j) => j !== i) })}
                    className="absolute -top-1 -right-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-ink text-[11px] leading-none text-cream"
                  >
                    ×
                  </button>
                </div>
              ))}
              {content.dressCode.palette.length < 8 && (
                <button type="button" className="btn btn-line btn-sm h-11" onClick={() => set("dressCode", { ...content.dressCode, palette: [...content.dressCode.palette, "#B98B73"] })}>
                  + Color
                </button>
              )}
            </div>
          </div>
        </Section>

        <Section title="Regalos">
          <Field label="Mensaje" htmlFor="giftnote">
            <input id="giftnote" className="input" value={content.gifts.note} onChange={(e) => set("gifts", { ...content.gifts, note: e.target.value })} />
          </Field>
          {content.gifts.links.map((g, i) => {
            const upd = (patch: Partial<typeof g>) => set("gifts", { ...content.gifts, links: content.gifts.links.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
                <Field label="Nombre">
                  <input className="input" value={g.label} onChange={(e) => upd({ label: e.target.value })} placeholder="Mesa de regalos" />
                </Field>
                <Field label="Enlace (opcional)">
                  <input className="input" type="url" value={g.url ?? ""} onChange={(e) => upd({ url: e.target.value })} placeholder="https://…" />
                </Field>
                <Field label="Detalle (opcional)">
                  <input className="input" value={g.detail ?? ""} onChange={(e) => upd({ detail: e.target.value })} placeholder="Cuenta bancaria, buzón…" />
                </Field>
                <RemoveBtn label="Quitar regalo" onClick={() => set("gifts", { ...content.gifts, links: content.gifts.links.filter((_, j) => j !== i) })} />
              </div>
            );
          })}
          <button type="button" className="btn btn-line btn-sm self-start" onClick={() => set("gifts", { ...content.gifts, links: [...content.gifts.links, { label: "", url: "", detail: "" }] })}>
            + Agregar opción
          </button>
        </Section>

        <Section title="Compartir por WhatsApp">
          <Field label="Mensaje" htmlFor="wa" hint="Variables: {invitado} {novios} {fecha} {link}">
            <textarea id="wa" className="input min-h-[96px] resize-y" value={content.whatsappMessage ?? ""} onChange={(e) => set("whatsappMessage", e.target.value)} />
          </Field>
          <Field label="Código de país por defecto" htmlFor="cc" hint="Se antepone a teléfonos de 8 dígitos o menos. Ej.: 503 El Salvador, 502 Guatemala, 52 México.">
            <input id="cc" className="input max-w-[140px]" inputMode="numeric" value={content.phoneCountryCode ?? ""} onChange={(e) => set("phoneCountryCode", e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="503" />
          </Field>
        </Section>

        <Section title="Álbum y música">
          <Field label="Fotos por invitado" htmlFor="maxph" hint="0 desactiva el álbum. 10 fotos × 200 invitados ≈ 0.8 GB del plan gratuito.">
            <input id="maxph" type="number" min={0} max={50} className="input max-w-[140px]" value={maxPhotos} onChange={(e) => setMaxPhotos(Number(e.target.value))} />
          </Field>
          <Field label="Música de fondo (opcional)" htmlFor="music" hint="Enlace directo https:// a un archivo .mp3 con permiso de uso.">
            <input id="music" type="url" className="input" value={musicUrl} onChange={(e) => setMusicUrl(e.target.value)} placeholder="https://…/cancion.mp3" />
          </Field>
        </Section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-6 text-center">
          <p className="eyebrow">Vista previa</p>
          <p className="mt-2 font-script text-4xl leading-tight break-words">
            {partner1 || "Nombre"} &amp; {partner2 || "Nombre"}
          </p>
          <p className="text-sm text-ink-soft">{date ? new Date(`${date}T12:00:00`).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" }) : "Sin fecha"}</p>
          <p className="mt-3 rounded-lg bg-cream px-2 py-1.5 font-mono text-[11px] break-all text-ink-soft">/{slug || "enlace"}/familia-perez-x7k2m</p>
          <button type="submit" className="btn btn-solid mt-5 w-full" disabled={pending}>
            {pending ? <Spinner /> : editing ? "Guardar cambios" : "Crear boda"}
          </button>
          <button type="button" className="btn btn-ghost mt-2 w-full" onClick={() => router.back()}>
            Cancelar
          </button>
        </div>
      </aside>
    </form>
  );
}

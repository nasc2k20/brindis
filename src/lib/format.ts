/** Utilidades sin dependencias de servidor: se usan en el panel y en las acciones. */

export const RESERVED_SLUGS = ["panel", "api", "nueva", "login", "demo", "clientes", "sin-acceso"];

export function slugify(text: string, max = 60) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}

export function coupleSlug(p1: string, p2: string) {
  return slugify(`${p1} y ${p2}`);
}

/** Solo dígitos; antepone el código de país si el número parece local (≤ 8 dígitos). */
export function normalizePhone(phone: string | null | undefined, countryCode?: string) {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  const cc = (countryCode ?? "").replace(/\D/g, "");
  return cc && digits.length <= 8 ? cc + digits : digits;
}

export const DEFAULT_WHATSAPP_MESSAGE =
  "¡Hola {invitado}! {novios} te invitan a su boda el {fecha}. Abre tu invitación personalizada aquí: {link}";

/**
 * Partes de la fecha en la zona horaria DEL LUGAR de la boda (desfase "-06:00"),
 * no en la del servidor ni la del navegador: así todos ven el mismo día y la
 * misma fecha sale en el servidor y en el cliente (sin desajustes de hidratación).
 */
export function weddingDateParts(iso: string, offset = "-06:00") {
  const m = /^([+-])(\d{2}):(\d{2})$/.exec(offset);
  const mins = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : -360;
  const d = new Date(new Date(iso).getTime() + mins * 60000);
  const opts = { timeZone: "UTC" } as const;
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return {
    weekday: cap(d.toLocaleDateString("es", { ...opts, weekday: "long" })),
    day: d.getUTCDate(),
    month: cap(d.toLocaleDateString("es", { ...opts, month: "long" })),
    year: d.getUTCFullYear(),
  };
}

export function weddingDateLabel(iso: string, offset?: string) {
  const p = weddingDateParts(iso, offset);
  return `${p.day} de ${p.month.toLowerCase()} de ${p.year}`;
}

/** Título y descripción de la vista previa del enlace (WhatsApp, Facebook…). */
export function invitationMeta(
  event: { partner1: string; partner2: string; startsAt: string; content: { utcOffset?: string } },
  guestName: string,
) {
  const couple = `${event.partner1} & ${event.partner2}`;
  return {
    couple,
    title: `Invitación para ${guestName} · Boda de ${couple}`,
    description: `${couple} te invitan a celebrar su boda el ${weddingDateLabel(event.startsAt, event.content.utcOffset)}. Abre tu invitación y confirma tu asistencia.`,
  };
}

export function fillTemplate(template: string, vars: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
}

/** Interpreta texto pegado de Excel/CSV: "Nombre, pases, teléfono" por línea. */
export function parseGuestLines(text: string) {
  const rows: { displayName: string; passes: number; phone: string | null }[] = [];
  const errors: string[] = [];
  text
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .forEach((line, i) => {
      // Sin recortar la línea antes de partirla: una celda vacía al inicio = falta el nombre
      const cells = line.split(/\t|;|,/).map((c) => c.trim().replace(/^"|"$/g, ""));
      const [name, passesRaw, phone] = cells;
      if (i === 0 && /^nombre/i.test(name ?? "")) return; // encabezado
      if (!name) return errors.push(`Línea ${i + 1}: falta el nombre`);
      const passes = passesRaw ? Number.parseInt(passesRaw, 10) : 1;
      if (!Number.isFinite(passes) || passes < 1 || passes > 20) {
        return errors.push(`Línea ${i + 1}: pases inválidos ("${passesRaw}")`);
      }
      rows.push({ displayName: name.slice(0, 80), passes, phone: phone?.slice(0, 30) || null });
    });
  return { rows, errors };
}

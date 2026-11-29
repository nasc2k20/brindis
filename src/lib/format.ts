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

export function weddingDateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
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

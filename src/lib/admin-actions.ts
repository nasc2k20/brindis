"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { customAlphabet } from "nanoid";
import { getMyEvent } from "./admin-data";
import { getUser } from "./auth";
import { DEMO_CLIENT_ID, DEMO_ROLE_COOKIE, demoState } from "./demo-store";
import { RESERVED_SLUGS, slugify } from "./format";
import { hasSupabase, PHOTO_BUCKET, supabaseAdmin } from "./supabase/server";
import { supabaseAuth } from "./supabase/ssr";
import type { ActionResult, EventInput, GuestInput, Role, SessionUser } from "./types";

const suffix = customAlphabet("abcdefghjkmnpqrstuvwxyz23456789", 5);
const password = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789", 12);

const UNAUTHORIZED = { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." } as const;
const FORBIDDEN = { ok: false, error: "Solo un administrador puede hacer esto." } as const;
const NO_EVENT = { ok: false, error: "No encontramos esa boda en tu cuenta." } as const;

async function adminOnly(): Promise<SessionUser | typeof UNAUTHORIZED | typeof FORBIDDEN> {
  const user = await getUser();
  if (!user) return UNAUTHORIZED;
  if (user.role !== "admin") return FORBIDDEN;
  return user;
}

/* ------------------------------ Sesión ------------------------------ */

export async function signIn(_prev: string | null, form: FormData): Promise<string | null> {
  if (!hasSupabase()) redirect("/panel");
  const email = String(form.get("email") ?? "").trim();
  const pass = String(form.get("password") ?? "");
  if (!email || !pass) return "Escribe tu correo y contraseña.";
  const { error } = await (await supabaseAuth()).auth.signInWithPassword({ email, password: pass });
  if (error) return "Correo o contraseña incorrectos.";
  redirect("/panel");
}

export async function signOut() {
  if (hasSupabase()) await (await supabaseAuth()).auth.signOut();
  redirect(hasSupabase() ? "/panel/login" : "/panel");
}

/** Solo en modo demo: cambia entre ver el panel como administrador o como cliente. */
export async function setDemoRole(role: Role) {
  if (hasSupabase()) return;
  (await cookies()).set(DEMO_ROLE_COOKIE, role === "cliente" ? "cliente" : "admin", { path: "/", sameSite: "lax" });
  redirect("/panel");
}

/* ------------------------------ Bodas (admin) ------------------------------ */

function cleanEvent(input: EventInput): EventInput | string {
  const partner1 = input.partner1.trim().slice(0, 60);
  const partner2 = input.partner2.trim().slice(0, 60);
  const slug = slugify(input.slug);
  if (!partner1 || !partner2) return "Escribe los nombres de los novios.";
  if (slug.length < 3) return "El enlace debe tener al menos 3 caracteres.";
  if (RESERVED_SLUGS.includes(slug)) return `"${slug}" está reservado; elige otro enlace.`;
  const starts = new Date(input.startsAt);
  if (Number.isNaN(starts.getTime())) return "La fecha de la boda no es válida.";
  const max = Math.min(50, Math.max(0, Math.round(Number(input.maxPhotosPerGuest) || 0)));
  const music = input.musicUrl?.trim() || null;
  if (music && !/^https:\/\//.test(music)) return "La música debe ser un enlace https://";
  return {
    ...input,
    partner1,
    partner2,
    slug,
    startsAt: starts.toISOString(),
    rsvpDeadline: input.rsvpDeadline || null,
    musicUrl: music,
    maxPhotosPerGuest: max,
    clientId: input.clientId || null,
    content: {
      ...input.content,
      program: input.content.program.filter((p) => p.title.trim()),
      places: input.content.places.filter((p) => p.name.trim()),
      gifts: { ...input.content.gifts, links: input.content.gifts.links.filter((l) => l.label.trim()) },
      dressCode: { ...input.content.dressCode, palette: input.content.dressCode.palette.slice(0, 8) },
    },
  };
}

async function isClient(id: string) {
  if (!hasSupabase()) return demoState().users.some((u) => u.id === id && u.role === "cliente");
  const { data } = await supabaseAdmin().from("profiles").select("role").eq("user_id", id).maybeSingle();
  return data?.role === "cliente";
}

/** Crea (sin eventId) o actualiza una boda. Solo administradores. Devuelve el slug final. */
export async function saveEvent(raw: EventInput, eventId?: string): Promise<ActionResult<{ slug: string }>> {
  const user = await adminOnly();
  if ("ok" in user) return user;
  const input = cleanEvent(raw);
  if (typeof input === "string") return { ok: false, error: input };
  if (input.clientId && !(await isClient(input.clientId))) return { ok: false, error: "El cliente elegido no existe." };

  if (!hasSupabase()) {
    const s = demoState();
    if (s.events.some((e) => e.slug === input.slug && e.id !== eventId)) {
      return { ok: false, error: "Ese enlace ya está en uso; prueba otro." };
    }
    if (eventId) {
      const ev = s.events.find((e) => e.id === eventId);
      if (!ev) return NO_EVENT;
      Object.assign(ev, input);
    } else {
      s.events.push({ ...input, id: crypto.randomUUID(), theme: "jardin", ownerId: user.id, createdAt: new Date().toISOString() });
    }
    return { ok: true, data: { slug: input.slug } };
  }

  const db = supabaseAdmin();
  const row = {
    slug: input.slug,
    partner1: input.partner1,
    partner2: input.partner2,
    starts_at: input.startsAt,
    rsvp_deadline: input.rsvpDeadline,
    music_url: input.musicUrl,
    max_photos_per_guest: input.maxPhotosPerGuest,
    content: input.content,
    client_id: input.clientId,
  };
  const { error } = eventId
    ? await db.from("events").update(row).eq("id", eventId)
    : await db.from("events").insert({ ...row, owner_id: user.id });
  if (error) {
    return { ok: false, error: error.code === "23505" ? "Ese enlace ya está en uso; prueba otro." : "No pudimos guardar la boda." };
  }
  return { ok: true, data: { slug: input.slug } };
}

/* ------------------------------ Clientes (admin) ------------------------------ */

/** Crea la cuenta de un cliente y devuelve una contraseña temporal (se muestra una sola vez). */
export async function createClientAccount(input: {
  name: string;
  email: string;
}): Promise<ActionResult<{ id: string; email: string; password: string }>> {
  const user = await adminOnly();
  if ("ok" in user) return user;
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  if (!name) return { ok: false, error: "Escribe el nombre del cliente." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "El correo no es válido." };
  const pass = password();

  if (!hasSupabase()) {
    const s = demoState();
    if (s.users.some((u) => u.email === email)) return { ok: false, error: "Ya existe una cuenta con ese correo." };
    const id = crypto.randomUUID();
    s.users.push({ id, email, name, role: "cliente", createdAt: new Date().toISOString() });
    refresh();
    return { ok: true, data: { id, email, password: pass } };
  }

  const db = supabaseAdmin();
  const { data, error } = await db.auth.admin.createUser({ email, password: pass, email_confirm: true, user_metadata: { name } });
  if (error || !data.user) {
    const taken = /already|registered|exists/i.test(error?.message ?? "");
    return { ok: false, error: taken ? "Ya existe una cuenta con ese correo." : "No pudimos crear la cuenta." };
  }
  const { error: pErr } = await db.from("profiles").insert({ user_id: data.user.id, role: "cliente", name });
  if (pErr) {
    await db.auth.admin.deleteUser(data.user.id);
    return { ok: false, error: "No pudimos crear el perfil del cliente." };
  }
  refresh();
  return { ok: true, data: { id: data.user.id, email, password: pass } };
}

/** Genera una contraseña nueva para un cliente que olvidó la suya. */
export async function resetClientPassword(clientId: string): Promise<ActionResult<{ email: string; password: string }>> {
  const user = await adminOnly();
  if ("ok" in user) return user;
  if (!(await isClient(clientId))) return { ok: false, error: "Cliente no encontrado." };
  const pass = password();
  if (!hasSupabase()) {
    const u = demoState().users.find((x) => x.id === clientId)!;
    return { ok: true, data: { email: u.email, password: pass } };
  }
  const { data, error } = await supabaseAdmin().auth.admin.updateUserById(clientId, { password: pass });
  if (error || !data.user) return { ok: false, error: "No pudimos cambiar la contraseña." };
  return { ok: true, data: { email: data.user.email ?? "", password: pass } };
}

/** Borra la cuenta del cliente. Sus bodas se conservan y quedan sin cliente asignado. */
export async function deleteClientAccount(clientId: string): Promise<ActionResult> {
  const user = await adminOnly();
  if ("ok" in user) return user;
  if (!(await isClient(clientId))) return { ok: false, error: "Cliente no encontrado." };

  if (!hasSupabase()) {
    if (clientId === DEMO_CLIENT_ID) return { ok: false, error: "En modo demo no se puede borrar el cliente de ejemplo." };
    const s = demoState();
    s.users = s.users.filter((u) => u.id !== clientId);
    s.events.forEach((e) => e.clientId === clientId && (e.clientId = null));
  } else {
    const { error } = await supabaseAdmin().auth.admin.deleteUser(clientId);
    if (error) return { ok: false, error: "No pudimos eliminar la cuenta." };
  }
  refresh();
  return { ok: true, data: null };
}

/* ----------------------------- Invitados (admin y cliente) ----------------------------- */

function cleanGuest(g: GuestInput): GuestInput | null {
  const displayName = g.displayName?.trim().slice(0, 80);
  if (!displayName) return null;
  const passes = Math.min(20, Math.max(1, Math.round(Number(g.passes) || 1)));
  const phone = g.phone?.trim().slice(0, 30) || null;
  return { displayName, passes, phone };
}

async function eventForGuests(slug: string) {
  const user = await getUser();
  if (!user) return UNAUTHORIZED;
  const event = await getMyEvent(slug, user);
  return event ?? NO_EVENT;
}

export async function addGuests(slug: string, list: GuestInput[]): Promise<ActionResult<{ added: number }>> {
  const event = await eventForGuests(slug);
  if ("ok" in event) return event;
  const rows = list.map(cleanGuest).filter((g): g is GuestInput => g !== null).slice(0, 500);
  if (!rows.length) return { ok: false, error: "No hay invitados válidos para agregar." };
  const withTokens = rows.map((g) => ({ ...g, token: `${slugify(g.displayName, 30) || "invitado"}-${suffix()}` }));

  if (!hasSupabase()) {
    const s = demoState();
    const now = Date.now();
    withTokens.forEach((g, i) =>
      s.guests.push({ ...g, id: crypto.randomUUID(), eventId: event.id, status: "pendiente", openedAt: null, createdAt: new Date(now + i).toISOString() }),
    );
  } else {
    const { error } = await supabaseAdmin()
      .from("guests")
      .insert(withTokens.map((g) => ({ event_id: event.id, token: g.token, display_name: g.displayName, passes: g.passes, phone: g.phone })));
    if (error) return { ok: false, error: "No pudimos guardar los invitados. Intenta de nuevo." };
  }
  refresh();
  return { ok: true, data: { added: withTokens.length } };
}

export async function updateGuest(slug: string, guestId: string, patch: GuestInput): Promise<ActionResult> {
  const event = await eventForGuests(slug);
  if ("ok" in event) return event;
  const g = cleanGuest(patch);
  if (!g) return { ok: false, error: "El nombre es obligatorio." };

  if (!hasSupabase()) {
    const guest = demoState().guests.find((x) => x.id === guestId && x.eventId === event.id);
    if (!guest) return { ok: false, error: "Invitado no encontrado." };
    Object.assign(guest, g);
  } else {
    const { error } = await supabaseAdmin()
      .from("guests")
      .update({ display_name: g.displayName, passes: g.passes, phone: g.phone })
      .eq("id", guestId)
      .eq("event_id", event.id);
    if (error) return { ok: false, error: "No pudimos actualizar al invitado." };
  }
  refresh();
  return { ok: true, data: null };
}

export async function deleteGuest(slug: string, guestId: string): Promise<ActionResult> {
  const event = await eventForGuests(slug);
  if ("ok" in event) return event;

  if (!hasSupabase()) {
    const s = demoState();
    s.guests = s.guests.filter((x) => !(x.id === guestId && x.eventId === event.id));
    delete s.rsvps[guestId];
  } else {
    const db = supabaseAdmin();
    // Las filas de fotos se borran en cascada, pero los archivos del bucket no: se quitan antes.
    const { data: photos } = await db.from("photos").select("path").eq("guest_id", guestId).eq("event_id", event.id);
    if (photos?.length) await db.storage.from(PHOTO_BUCKET).remove(photos.map((p) => p.path));
    const { error } = await db.from("guests").delete().eq("id", guestId).eq("event_id", event.id);
    if (error) return { ok: false, error: "No pudimos eliminar al invitado." };
  }
  refresh();
  return { ok: true, data: null };
}

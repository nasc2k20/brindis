"use server";

import { nanoid } from "nanoid";
import { findGuest, listEventPhotos } from "./data";
import { demoState } from "./demo-store";
import { hasSupabase, PHOTO_BUCKET, publicPhotoUrl, supabaseAdmin } from "./supabase/server";
import type { ActionResult, Photo, Rsvp } from "./types";

type GuestRef = { slug: string; token: string };

const NOT_FOUND = { ok: false, error: "Invitación no encontrada" } as const;

/** Marca la invitación como abierta la primera vez (para el panel del organizador). */
export async function markOpened({ slug, token }: GuestRef): Promise<void> {
  const found = await findGuest(slug, token);
  if (!found || found.guest.status !== "pendiente") return;
  if (!hasSupabase()) {
    const g = demoState().guests.find((x) => x.id === found.guest.id);
    if (g) Object.assign(g, { status: "abierta", openedAt: new Date().toISOString() });
    return;
  }
  await supabaseAdmin()
    .from("guests")
    .update({ status: "abierta", opened_at: new Date().toISOString() })
    .eq("id", found.guest.id)
    .eq("status", "pendiente");
}

export async function submitRsvp(
  ref: GuestRef,
  input: { attending: boolean; attendees: number; message?: string },
): Promise<ActionResult<Rsvp>> {
  const found = await findGuest(ref.slug, ref.token);
  if (!found) return NOT_FOUND;

  const attendees = input.attending
    ? Math.min(Math.max(1, Math.round(Number(input.attendees) || 1)), found.guest.passes)
    : 0;
  const message = (input.message ?? "").trim().slice(0, 1000) || null;
  const rsvp: Rsvp = { attending: Boolean(input.attending), attendees, message };

  if (!hasSupabase()) {
    const s = demoState();
    s.rsvps[found.guest.id] = rsvp;
    const g = s.guests.find((x) => x.id === found.guest.id);
    if (g) g.status = rsvp.attending ? "confirmada" : "declinada";
    return { ok: true, data: rsvp };
  }

  const db = supabaseAdmin();
  const { error } = await db
    .from("rsvps")
    .upsert({ guest_id: found.guest.id, ...rsvp, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: "No pudimos guardar tu respuesta. Intenta de nuevo." };
  await db
    .from("guests")
    .update({ status: rsvp.attending ? "confirmada" : "declinada" })
    .eq("id", found.guest.id);
  return { ok: true, data: rsvp };
}

async function countGuestPhotos(guestId: string) {
  const { count } = await supabaseAdmin()
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("guest_id", guestId);
  return count ?? 0;
}

/** Emite una URL firmada para que el navegador suba UNA foto directo al bucket. */
export async function createPhotoUpload(
  ref: GuestRef,
): Promise<ActionResult<{ path: string; uploadToken: string }>> {
  if (!hasSupabase()) return { ok: false, error: "Modo demo: las fotos no se guardan" };
  const found = await findGuest(ref.slug, ref.token);
  if (!found) return NOT_FOUND;

  const used = await countGuestPhotos(found.guest.id);
  if (used >= found.event.maxPhotosPerGuest) {
    return { ok: false, error: `Ya subiste tus ${found.event.maxPhotosPerGuest} fotos` };
  }
  const path = `${found.event.id}/${found.guest.id}/${nanoid(16)}.webp`;
  const { data, error } = await supabaseAdmin().storage.from(PHOTO_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "No pudimos preparar la subida" };
  return { ok: true, data: { path, uploadToken: data.token } };
}

/** Registra la foto ya subida. Revalida el límite por si hubo subidas en paralelo. */
export async function confirmPhoto(
  ref: GuestRef,
  input: { path: string; width: number; height: number },
): Promise<ActionResult<Photo>> {
  if (!hasSupabase()) return { ok: false, error: "Modo demo" };
  const found = await findGuest(ref.slug, ref.token);
  if (!found) return NOT_FOUND;

  const prefix = `${found.event.id}/${found.guest.id}/`;
  if (!input.path.startsWith(prefix) || input.path.includes("..")) {
    return { ok: false, error: "Ruta de foto inválida" };
  }
  const db = supabaseAdmin();
  const used = await countGuestPhotos(found.guest.id);
  if (used >= found.event.maxPhotosPerGuest) {
    await db.storage.from(PHOTO_BUCKET).remove([input.path]);
    return { ok: false, error: `Ya subiste tus ${found.event.maxPhotosPerGuest} fotos` };
  }
  const { data, error } = await db
    .from("photos")
    .insert({
      event_id: found.event.id,
      guest_id: found.guest.id,
      path: input.path,
      width: Math.round(input.width) || null,
      height: Math.round(input.height) || null,
    })
    .select("id, created_at")
    .single();
  if (error || !data) return { ok: false, error: "No pudimos registrar la foto" };
  return {
    ok: true,
    data: {
      id: data.id,
      url: publicPhotoUrl(input.path),
      guestId: found.guest.id,
      guestName: found.guest.displayName,
      width: input.width,
      height: input.height,
      createdAt: data.created_at,
    },
  };
}

export async function deletePhoto(ref: GuestRef, photoId: string): Promise<ActionResult> {
  if (!hasSupabase()) return { ok: true, data: null };
  const found = await findGuest(ref.slug, ref.token);
  if (!found) return NOT_FOUND;
  const db = supabaseAdmin();
  const { data: photo } = await db
    .from("photos")
    .select("id, path")
    .eq("id", photoId)
    .eq("guest_id", found.guest.id)
    .maybeSingle();
  if (!photo) return { ok: false, error: "Solo puedes borrar tus propias fotos" };
  await db.storage.from(PHOTO_BUCKET).remove([photo.path]);
  await db.from("photos").delete().eq("id", photo.id);
  return { ok: true, data: null };
}

/** Recarga el muro de fotos (para ver las de otros invitados sin recargar la página). */
export async function refreshPhotos(ref: GuestRef): Promise<ActionResult<Photo[]>> {
  if (!hasSupabase()) return { ok: true, data: [] };
  const found = await findGuest(ref.slug, ref.token);
  if (!found) return NOT_FOUND;
  return { ok: true, data: await listEventPhotos(found.event.id) };
}

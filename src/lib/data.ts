import "server-only";
import { demoState } from "./demo-store";
import { hasSupabase, publicPhotoUrl, supabaseAdmin } from "./supabase/server";
import type { EventContent, Guest, InvitationData, Photo, Rsvp, WeddingEvent } from "./types";

export type EventRow = {
  id: string;
  slug: string;
  partner1: string;
  partner2: string;
  starts_at: string;
  rsvp_deadline: string | null;
  theme: string;
  content: Partial<EventContent> | null;
  music_url: string | null;
  max_photos_per_guest: number;
};

export type GuestRow = {
  id: string;
  event_id: string;
  token: string;
  display_name: string;
  passes: number;
  status: Guest["status"];
};

export function mapEvent(row: EventRow): WeddingEvent {
  const c = row.content ?? {};
  return {
    id: row.id,
    slug: row.slug,
    partner1: row.partner1,
    partner2: row.partner2,
    startsAt: row.starts_at,
    rsvpDeadline: row.rsvp_deadline,
    theme: "jardin",
    musicUrl: row.music_url,
    maxPhotosPerGuest: row.max_photos_per_guest,
    content: {
      quote: c.quote,
      program: c.program ?? [],
      places: c.places ?? [],
      dressCode: c.dressCode ?? { title: "", note: "", palette: [] },
      gifts: c.gifts ?? { note: "", links: [] },
      whatsappMessage: c.whatsappMessage ?? "",
      phoneCountryCode: c.phoneCountryCode ?? "",
      utcOffset: c.utcOffset ?? "-06:00",
    },
  };
}

export function mapGuest(row: GuestRow): Guest {
  return {
    id: row.id,
    token: row.token,
    displayName: row.display_name,
    passes: row.passes,
    status: row.status,
  };
}

/** Busca evento + invitado validando que el token pertenezca a ese evento. */
export async function findGuest(slug: string, token: string) {
  if (!hasSupabase()) {
    const s = demoState();
    const event = s.events.find((e) => e.slug === slug);
    const g = event && s.guests.find((x) => x.eventId === event.id && x.token === token);
    if (!event || !g) return null;
    const guest: Guest = { id: g.id, token: g.token, displayName: g.displayName, passes: g.passes, status: g.status };
    return { event: event as WeddingEvent, guest };
  }
  const db = supabaseAdmin();
  const { data: ev } = await db.from("events").select("*").eq("slug", slug).maybeSingle<EventRow>();
  if (!ev) return null;
  const { data: g } = await db
    .from("guests")
    .select("id, event_id, token, display_name, passes, status")
    .eq("event_id", ev.id)
    .eq("token", token)
    .maybeSingle<GuestRow>();
  if (!g) return null;
  return { event: mapEvent(ev), guest: mapGuest(g) };
}

export async function listEventPhotos(eventId: string): Promise<Photo[]> {
  const { data } = await supabaseAdmin()
    .from("photos")
    .select("id, path, guest_id, width, height, created_at, guests(display_name)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false })
    .limit(300);
  return (data ?? []).map((p) => {
    const guests = p.guests as { display_name: string } | { display_name: string }[] | null;
    const guestName = Array.isArray(guests) ? guests[0]?.display_name : guests?.display_name;
    return {
      id: p.id,
      url: publicPhotoUrl(p.path),
      guestId: p.guest_id,
      guestName: guestName ?? "Invitado",
      width: p.width,
      height: p.height,
      createdAt: p.created_at,
    };
  });
}

export async function getInvitation(slug: string, token: string): Promise<InvitationData | null> {
  const found = await findGuest(slug, token);
  if (!found) return null;
  if (!hasSupabase()) {
    return { ...found, rsvp: demoState().rsvps[found.guest.id] ?? null, photos: [], demo: true };
  }

  const db = supabaseAdmin();
  const [{ data: r }, photos] = await Promise.all([
    db.from("rsvps").select("attending, attendees, message").eq("guest_id", found.guest.id).maybeSingle<Rsvp>(),
    listEventPhotos(found.event.id),
  ]);
  return { ...found, rsvp: r ?? null, photos, demo: false };
}

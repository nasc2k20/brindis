import "server-only";
import { mapEvent, type EventRow } from "./data";
import { demoState } from "./demo-store";
import { hasSupabase, supabaseAdmin } from "./supabase/server";
import type { AdminGuest, EventSummary, GuestStatus, Rsvp, WeddingEvent } from "./types";

type GuestJoinRow = {
  id: string;
  token: string;
  display_name: string;
  passes: number;
  phone: string | null;
  status: GuestStatus;
  opened_at: string | null;
  created_at: string;
  rsvps: Rsvp | Rsvp[] | null;
};

function summarize(guests: { passes: number; status: GuestStatus; attendees?: number }[]) {
  return {
    guests: guests.length,
    passes: guests.reduce((n, g) => n + g.passes, 0),
    confirmedPeople: guests.reduce((n, g) => n + (g.status === "confirmada" ? (g.attendees ?? 0) : 0), 0),
    pending: guests.filter((g) => g.status === "pendiente" || g.status === "abierta").length,
  };
}

export async function listMyEvents(ownerId: string): Promise<EventSummary[]> {
  if (!hasSupabase()) {
    const s = demoState();
    return s.events
      .filter((e) => e.ownerId === ownerId)
      .map((e) => {
        const guests = s.guests
          .filter((g) => g.eventId === e.id)
          .map((g) => ({ ...g, attendees: s.rsvps[g.id]?.attendees }));
        return { id: e.id, slug: e.slug, partner1: e.partner1, partner2: e.partner2, startsAt: e.startsAt, ...summarize(guests) };
      });
  }
  const { data } = await supabaseAdmin()
    .from("events")
    .select("id, slug, partner1, partner2, starts_at, guests(passes, status, rsvps(attendees))")
    .eq("owner_id", ownerId)
    .order("starts_at", { ascending: true });
  return (data ?? []).map((e) => {
    const guests = (e.guests ?? []).map((g: { passes: number; status: GuestStatus; rsvps: { attendees: number } | { attendees: number }[] | null }) => {
      const r = Array.isArray(g.rsvps) ? g.rsvps[0] : g.rsvps;
      return { passes: g.passes, status: g.status, attendees: r?.attendees };
    });
    return { id: e.id, slug: e.slug, partner1: e.partner1, partner2: e.partner2, startsAt: e.starts_at, ...summarize(guests) };
  });
}

/** La boda solo se devuelve si pertenece al usuario. */
export async function getMyEvent(slug: string, ownerId: string): Promise<WeddingEvent | null> {
  if (!hasSupabase()) {
    const e = demoState().events.find((x) => x.slug === slug && x.ownerId === ownerId);
    return e ? structuredClone(e) : null;
  }
  const { data } = await supabaseAdmin()
    .from("events")
    .select("*")
    .eq("slug", slug)
    .eq("owner_id", ownerId)
    .maybeSingle<EventRow>();
  return data ? mapEvent(data) : null;
}

export async function listGuests(eventId: string): Promise<AdminGuest[]> {
  if (!hasSupabase()) {
    const s = demoState();
    return s.guests
      .filter((g) => g.eventId === eventId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((g) => ({
        id: g.id,
        token: g.token,
        displayName: g.displayName,
        passes: g.passes,
        status: g.status,
        phone: g.phone,
        openedAt: g.openedAt,
        createdAt: g.createdAt,
        rsvp: s.rsvps[g.id] ?? null,
      }));
  }
  const { data } = await supabaseAdmin()
    .from("guests")
    .select("id, token, display_name, passes, phone, status, opened_at, created_at, rsvps(attending, attendees, message)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false })
    .returns<GuestJoinRow[]>();
  return (data ?? []).map((g) => ({
    id: g.id,
    token: g.token,
    displayName: g.display_name,
    passes: g.passes,
    phone: g.phone,
    status: g.status,
    openedAt: g.opened_at,
    createdAt: g.created_at,
    rsvp: (Array.isArray(g.rsvps) ? g.rsvps[0] : g.rsvps) ?? null,
  }));
}

export async function countEventPhotos(eventId: string): Promise<number> {
  if (!hasSupabase()) return 0;
  const { count } = await supabaseAdmin()
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId);
  return count ?? 0;
}

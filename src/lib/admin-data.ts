import "server-only";
import { mapEvent, type EventRow } from "./data";
import { demoState } from "./demo-store";
import { hasSupabase, supabaseAdmin } from "./supabase/server";
import type { AdminEvent, AdminGuest, ClientAccount, EventSummary, GuestStatus, Rsvp, SessionUser } from "./types";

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

/** Admin: todas las bodas. Cliente: solo las que tiene asignadas. */
export async function listMyEvents(user: SessionUser): Promise<EventSummary[]> {
  if (!hasSupabase()) {
    const s = demoState();
    return s.events
      .filter((e) => user.role === "admin" || e.clientId === user.id)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map((e) => {
        const guests = s.guests
          .filter((g) => g.eventId === e.id)
          .map((g) => ({ ...g, attendees: s.rsvps[g.id]?.attendees }));
        const client = s.users.find((u) => u.id === e.clientId);
        return {
          id: e.id,
          slug: e.slug,
          partner1: e.partner1,
          partner2: e.partner2,
          startsAt: e.startsAt,
          clientName: client?.name ?? null,
          ...summarize(guests),
        };
      });
  }
  let q = supabaseAdmin()
    .from("events")
    .select("id, slug, partner1, partner2, starts_at, client_id, guests(passes, status, rsvps(attendees))")
    .order("starts_at", { ascending: true });
  if (user.role !== "admin") q = q.eq("client_id", user.id);
  const [{ data }, clients] = await Promise.all([q, user.role === "admin" ? listClients() : Promise.resolve([])]);
  return (data ?? []).map((e) => {
    const guests = (e.guests ?? []).map((g: { passes: number; status: GuestStatus; rsvps: { attendees: number } | { attendees: number }[] | null }) => {
      const r = Array.isArray(g.rsvps) ? g.rsvps[0] : g.rsvps;
      return { passes: g.passes, status: g.status, attendees: r?.attendees };
    });
    return {
      id: e.id,
      slug: e.slug,
      partner1: e.partner1,
      partner2: e.partner2,
      startsAt: e.starts_at,
      clientName: clients.find((c) => c.id === e.client_id)?.name ?? null,
      ...summarize(guests),
    };
  });
}

/** La boda solo se devuelve si el usuario puede verla (admin: todas; cliente: asignadas). */
export async function getMyEvent(slug: string, user: SessionUser): Promise<AdminEvent | null> {
  if (!hasSupabase()) {
    const e = demoState().events.find((x) => x.slug === slug && (user.role === "admin" || x.clientId === user.id));
    if (!e) return null;
    const { ownerId, createdAt, ...event } = structuredClone(e);
    void ownerId;
    void createdAt;
    return event;
  }
  let q = supabaseAdmin().from("events").select("*").eq("slug", slug);
  if (user.role !== "admin") q = q.eq("client_id", user.id);
  const { data } = await q.maybeSingle<EventRow & { client_id: string | null }>();
  return data ? { ...mapEvent(data), clientId: data.client_id } : null;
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

/** Cuentas con rol cliente y las bodas que tienen asignadas. Solo para admins. */
export async function listClients(): Promise<ClientAccount[]> {
  if (!hasSupabase()) {
    const s = demoState();
    return s.users
      .filter((u) => u.role === "cliente")
      .map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        createdAt: u.createdAt,
        events: s.events.filter((e) => e.clientId === u.id).map((e) => `${e.partner1} & ${e.partner2}`),
      }));
  }
  const db = supabaseAdmin();
  const [{ data: profiles }, { data: events }, { data: users }] = await Promise.all([
    db.from("profiles").select("user_id, name, created_at").eq("role", "cliente"),
    db.from("events").select("partner1, partner2, client_id").not("client_id", "is", null),
    db.auth.admin.listUsers({ perPage: 1000 }),
  ]);
  return (profiles ?? []).map((p) => ({
    id: p.user_id,
    name: p.name,
    email: users?.users.find((u) => u.id === p.user_id)?.email ?? "",
    createdAt: p.created_at,
    events: (events ?? []).filter((e) => e.client_id === p.user_id).map((e) => `${e.partner1} & ${e.partner2}`),
  }));
}

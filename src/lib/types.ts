export type ProgramIcon = "rings" | "cheers" | "dinner" | "music";

export type ProgramItem = { time: string; title: string; icon?: ProgramIcon };

export type Place = {
  kind: string;
  name: string;
  address: string;
  mapsUrl?: string;
  wazeUrl?: string;
};

export type GiftLink = { label: string; url?: string; detail?: string };

/** Contenido editable de cada boda (columna `events.content` en Supabase). */
export type EventContent = {
  quote?: string;
  program: ProgramItem[];
  places: Place[];
  dressCode: { title: string; note: string; palette: string[] };
  gifts: { note: string; links: GiftLink[] };
  /** Plantilla del mensaje de WhatsApp. Variables: {invitado} {link} {novios} {fecha} */
  whatsappMessage?: string;
  /** Código de país que se antepone a teléfonos locales (ej. "503") */
  phoneCountryCode?: string;
  /** Zona horaria del lugar de la boda como desfase UTC, ej. "-06:00" */
  utcOffset?: string;
};

export type WeddingEvent = {
  id: string;
  slug: string;
  partner1: string;
  partner2: string;
  /** ISO 8601 con zona horaria */
  startsAt: string;
  rsvpDeadline: string | null;
  theme: "jardin";
  content: EventContent;
  musicUrl: string | null;
  maxPhotosPerGuest: number;
};

export type GuestStatus = "pendiente" | "abierta" | "confirmada" | "declinada";

export type Guest = {
  id: string;
  token: string;
  displayName: string;
  passes: number;
  status: GuestStatus;
};

export type Rsvp = { attending: boolean; attendees: number; message: string | null };

export type Photo = {
  id: string;
  url: string;
  guestId: string;
  guestName: string;
  width: number | null;
  height: number | null;
  createdAt: string;
};

export type InvitationData = {
  event: WeddingEvent;
  guest: Guest;
  rsvp: Rsvp | null;
  photos: Photo[];
  /** true cuando no hay Supabase configurado: nada se guarda */
  demo: boolean;
};

/* ---------------- Panel del organizador ---------------- */

export type Role = "admin" | "cliente";

export type SessionUser = { id: string; email: string; name: string; role: Role };

export type ClientAccount = { id: string; email: string; name: string; createdAt: string; events: string[] };

/** Boda vista desde el panel: incluye a qué cliente está asignada. */
export type AdminEvent = WeddingEvent & { clientId: string | null };

export type AdminGuest = Guest & {
  phone: string | null;
  openedAt: string | null;
  createdAt: string;
  rsvp: Rsvp | null;
};

export type EventSummary = {
  id: string;
  slug: string;
  partner1: string;
  partner2: string;
  startsAt: string;
  guests: number;
  passes: number;
  confirmedPeople: number;
  pending: number;
  clientName: string | null;
};

/** Lo que el formulario de la boda envía al servidor. */
export type EventInput = {
  partner1: string;
  partner2: string;
  slug: string;
  startsAt: string;
  rsvpDeadline: string | null;
  musicUrl: string | null;
  maxPhotosPerGuest: number;
  content: EventContent;
  clientId: string | null;
};

export type GuestInput = { displayName: string; passes: number; phone: string | null };

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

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

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

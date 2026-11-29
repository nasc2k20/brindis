import "server-only";
import { demoEvent, demoGuests } from "./demo";
import type { AdminGuest, Role, Rsvp, SessionUser, WeddingEvent } from "./types";

/**
 * Almacén en memoria para el modo demo (sin Supabase). Vive en globalThis
 * para sobrevivir a la recarga en caliente; se pierde al reiniciar el servidor.
 * Permite probar panel + invitación conectados sin base de datos.
 */
export type DemoEvent = WeddingEvent & { ownerId: string; clientId: string | null; createdAt: string };
export type DemoGuest = Omit<AdminGuest, "rsvp"> & { eventId: string };
export type DemoUser = SessionUser & { createdAt: string };

type DemoState = {
  users: DemoUser[];
  events: DemoEvent[];
  guests: DemoGuest[];
  rsvps: Record<string, Rsvp>;
};

/** Cookie con la que el selector "Ver como" elige el rol en modo demo. */
export const DEMO_ROLE_COOKIE = "demo_role";
export const DEMO_ADMIN_ID = "demo-admin";
export const DEMO_CLIENT_ID = "demo-cliente";

const g = globalThis as unknown as { __invitacionDemo?: DemoState };

function seed(): DemoState {
  const now = new Date().toISOString();
  return {
    users: [
      { id: DEMO_ADMIN_ID, email: "admin@demo.local", name: "Administrador (demo)", role: "admin", createdAt: now },
      { id: DEMO_CLIENT_ID, email: "ana.carlos@demo.local", name: "Ana y Carlos", role: "cliente", createdAt: now },
    ],
    events: [
      {
        ...structuredClone(demoEvent),
        ownerId: DEMO_ADMIN_ID,
        clientId: DEMO_CLIENT_ID,
        createdAt: now,
        content: {
          ...structuredClone(demoEvent.content),
          phoneCountryCode: "",
          whatsappMessage: "",
          utcOffset: "-06:00",
        },
      },
    ],
    guests: demoGuests.map((guest, i) => ({
      ...guest,
      eventId: demoEvent.id,
      phone: null,
      openedAt: null,
      createdAt: new Date(Date.now() - (demoGuests.length - i) * 60000).toISOString(),
    })),
    rsvps: {},
  };
}

export function demoState(): DemoState {
  g.__invitacionDemo ??= seed();
  // Estado creado por una versión anterior durante la recarga en caliente
  if (!g.__invitacionDemo.users) g.__invitacionDemo = seed();
  return g.__invitacionDemo;
}

export function demoUserFor(role: Role): SessionUser {
  const s = demoState();
  const u = s.users.find((x) => x.id === (role === "admin" ? DEMO_ADMIN_ID : DEMO_CLIENT_ID))!;
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}

import "server-only";
import { demoEvent, demoGuests } from "./demo";
import type { AdminGuest, Rsvp, WeddingEvent } from "./types";

/**
 * Almacén en memoria para el modo demo (sin Supabase). Vive en globalThis
 * para sobrevivir a la recarga en caliente; se pierde al reiniciar el servidor.
 * Permite probar panel + invitación conectados sin base de datos.
 */
export type DemoEvent = WeddingEvent & { ownerId: string; createdAt: string };
export type DemoGuest = Omit<AdminGuest, "rsvp"> & { eventId: string };

type DemoState = {
  events: DemoEvent[];
  guests: DemoGuest[];
  rsvps: Record<string, Rsvp>;
};

export const DEMO_USER = { id: "demo", email: "Modo demo" };

const g = globalThis as unknown as { __invitacionDemo?: DemoState };

function seed(): DemoState {
  const now = new Date().toISOString();
  return {
    events: [
      {
        ...structuredClone(demoEvent),
        ownerId: DEMO_USER.id,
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
  return g.__invitacionDemo;
}

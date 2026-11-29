import type { Guest, WeddingEvent } from "./types";

/**
 * Datos de demostración. Se usan cuando no hay variables de entorno de
 * Supabase, para poder ver y probar la invitación en local sin base de datos.
 * Links: /demo/familia-perez · /demo/maria-lopez · /demo/jose-y-sofia
 */
export const demoEvent: WeddingEvent = {
  id: "demo-event",
  slug: "demo",
  partner1: "Ana",
  partner2: "Carlos",
  startsAt: "2027-05-15T16:00:00-06:00",
  rsvpDeadline: "2027-04-15",
  theme: "jardin",
  musicUrl: null,
  maxPhotosPerGuest: 10,
  content: {
    quote: "Dos almas, un solo jardín donde crecer juntos.",
    program: [
      { time: "4:00 p. m.", title: "Ceremonia religiosa", icon: "rings" },
      { time: "6:00 p. m.", title: "Recepción y cóctel", icon: "cheers" },
      { time: "7:30 p. m.", title: "Cena", icon: "dinner" },
      { time: "9:00 p. m.", title: "¡A bailar!", icon: "music" },
    ],
    places: [
      {
        kind: "Ceremonia",
        name: "[Nombre de la iglesia]",
        address: "[Dirección]",
        mapsUrl: "https://maps.google.com",
        wazeUrl: "https://waze.com",
      },
      {
        kind: "Recepción",
        name: "[Nombre del salón o jardín]",
        address: "[Dirección]",
        mapsUrl: "https://maps.google.com",
        wazeUrl: "https://waze.com",
      },
    ],
    dressCode: {
      title: "Formal",
      note: "Sugerimos tonos tierra, verdes y neutros. El blanco es solo para la novia.",
      palette: ["#5E7351", "#9CAF88", "#C9A96E", "#B98B73", "#E8DCC8"],
    },
    gifts: {
      note: "Tu presencia es nuestro mejor regalo. Si deseas tener un detalle con nosotros:",
      links: [
        { label: "Mesa de regalos", url: "" },
        { label: "Lluvia de sobres", detail: "Habrá un buzón en la recepción" },
      ],
    },
  },
};

export const demoGuests: Guest[] = [
  { id: "g1", token: "familia-perez", displayName: "Familia Pérez", passes: 4, status: "pendiente" },
  { id: "g2", token: "maria-lopez", displayName: "María López", passes: 1, status: "pendiente" },
  { id: "g3", token: "jose-y-sofia", displayName: "José y Sofía", passes: 2, status: "pendiente" },
];

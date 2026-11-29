import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { findGuest } from "@/lib/data";
import { weddingDateParts } from "@/lib/format";

/**
 * Imagen que WhatsApp (y Facebook, Telegram, iMessage…) muestran al compartir
 * el enlace: lleva el nombre del invitado y el de los novios.
 * Lo importante va al centro, porque algunos chats recortan la imagen en cuadrado.
 */
export const alt = "Invitación de boda personalizada";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Las fuentes no dependen de la petición: se leen una vez al cargar el módulo.
const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));
const [script, serif, serifItalic, sans] = await Promise.all([
  font("great-vibes-latin-400-normal.woff"),
  font("cormorant-garamond-latin-500-normal.woff"),
  font("cormorant-garamond-latin-400-italic.woff"),
  font("montserrat-latin-600-normal.woff"),
]);

const C = { cream: "#F7F3EC", paper: "#FFFDF8", sage: "#9CAF88", moss: "#5E7351", ink: "#3E4A3A", bronze: "#7A5C2E", gold: "#C9A96E", blush: "#E8C7B8" };

const LEAF = "M0 0 C 5 -7, 16 -8, 24 0 C 16 8, 5 7, 0 0 Z";
const LEAVES: [number, number, number, number?][] = [
  [30, 30, -30], [62, 42, 50], [98, 70, -15], [128, 72, 40, 0.9], [185, 50, -40], [222, 26, 20],
  [262, 22, -50, 0.85], [20, 88, 25], [58, 112, 60], [92, 138, -10, 0.85],
];

/** Rama botánica (misma forma que la portada de la invitación). */
function Branch({ flip = false, rotate = 0 }: { flip?: boolean; rotate?: number }) {
  return (
    <svg
      width="420"
      height="240"
      viewBox="0 0 400 230"
      style={{ transform: `${flip ? "scaleX(-1) " : ""}rotate(${rotate}deg)` }}
    >
      <path d="M-10 40 C 50 18, 85 92, 155 70 S 245 8, 305 40" fill="none" stroke={C.sage} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M-10 92 C 40 80, 62 148, 125 140" fill="none" stroke={C.sage} strokeWidth="2.2" strokeLinecap="round" />
      {LEAVES.map(([x, y, r, s = 1], i) => (
        <path key={i} d={LEAF} fill={C.sage} opacity="0.9" transform={`translate(${x} ${y}) rotate(${r}) scale(${s * 1.15})`} />
      ))}
      <circle cx="155" cy="70" r="5" fill={C.gold} />
      <circle cx="125" cy="140" r="5" fill={C.blush} />
    </svg>
  );
}

export default async function Image({ params }: { params: Promise<{ evento: string; token: string }> }) {
  const { evento, token } = await params;
  const found = await findGuest(evento, token);

  const guestName = found?.guest.displayName ?? "";
  const couple = found ? `${found.event.partner1} & ${found.event.partner2}` : "Nuestra boda";
  const date = found ? weddingDateParts(found.event.startsAt, found.event.content.utcOffset) : null;
  const nameSize = guestName.length > 28 ? 46 : guestName.length > 18 ? 56 : 66;
  const coupleSize = couple.length > 22 ? 104 : 128;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          background: C.cream,
          fontFamily: "Montserrat",
          color: C.ink,
        }}
      >
        {/* Marco doble */}
        <div style={{ position: "absolute", top: 26, left: 26, right: 26, bottom: 26, border: `2px solid ${C.sage}`, borderRadius: 18, display: "flex" }} />
        <div style={{ position: "absolute", top: 38, left: 38, right: 38, bottom: 38, border: `1px solid ${C.sage}`, opacity: 0.5, borderRadius: 12, display: "flex" }} />

        {/* Ramas en las esquinas */}
        <div style={{ position: "absolute", top: 10, left: 0, display: "flex" }}>
          <Branch />
        </div>
        <div style={{ position: "absolute", top: 10, right: 0, display: "flex" }}>
          <Branch flip />
        </div>
        <div style={{ position: "absolute", bottom: 10, left: 0, display: "flex", transform: "scaleY(-1)" }}>
          <Branch />
        </div>
        <div style={{ position: "absolute", bottom: 10, right: 0, display: "flex", transform: "scale(-1, -1)" }}>
          <Branch />
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", maxWidth: 820 }}>
          {guestName ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ fontSize: 20, letterSpacing: 7, color: C.moss, textTransform: "uppercase" }}>Con cariño para</div>
              <div style={{ fontFamily: "Cormorant", fontSize: nameSize, lineHeight: 1.1, marginTop: 8 }}>{guestName}</div>
              <div style={{ fontFamily: "Cormorant Italic", fontSize: 32, color: C.bronze, marginTop: 6 }}>
                te invitamos a celebrar nuestra boda
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 20, letterSpacing: 7, color: C.moss, textTransform: "uppercase" }}>Invitación de boda</div>
          )}

          <div style={{ fontFamily: "Great Vibes", fontSize: coupleSize, lineHeight: 1.15, marginTop: 4 }}>{couple}</div>

          {date && (
            <div style={{ display: "flex", alignItems: "center", marginTop: 6 }}>
              <div style={{ width: 70, height: 2, background: C.sage, display: "flex" }} />
              <div style={{ fontSize: 22, letterSpacing: 5, color: C.moss, textTransform: "uppercase", margin: "0 22px" }}>
                {`${date.weekday} ${date.day} · ${date.month} · ${date.year}`}
              </div>
              <div style={{ width: 70, height: 2, background: C.sage, display: "flex" }} />
            </div>
          )}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Great Vibes", data: script, weight: 400, style: "normal" },
        { name: "Cormorant", data: serif, weight: 500, style: "normal" },
        { name: "Cormorant Italic", data: serifItalic, weight: 400, style: "normal" },
        { name: "Montserrat", data: sans, weight: 600, style: "normal" },
      ],
    },
  );
}

"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { invitationMeta } from "@/lib/format";
import type { AdminGuest, WeddingEvent } from "@/lib/types";
import { Field, Modal } from "./ui";

/**
 * Simula cómo se verá el mensaje en WhatsApp: tarjeta del enlace con la imagen
 * personalizada (la misma que descarga WhatsApp) y el texto del mensaje.
 */
export function WhatsAppPreview({
  open,
  onClose,
  event,
  guests,
  messageFor,
  linkFor,
}: {
  open: boolean;
  onClose: () => void;
  event: WeddingEvent;
  guests: AdminGuest[];
  messageFor: (g: AdminGuest) => string;
  linkFor: (g: AdminGuest) => string;
}) {
  const [guestId, setGuestId] = useState<string | null>(null);
  const guest = guests.find((g) => g.id === guestId) ?? guests[0];
  if (!guest) return null;

  const meta = invitationMeta(event, guest.displayName);
  const imageSrc = `/${event.slug}/${guest.token}/opengraph-image`;
  const link = linkFor(guest);
  // En el render del servidor el origen aún no se conoce y el enlace es relativo.
  const host = URL.canParse(link) ? new URL(link).host : "";
  const text = messageFor(guest);
  const time = "12:00";

  return (
    <Modal open={open} onClose={onClose} title="Vista previa en WhatsApp" wide>
      <Field label="Invitado" htmlFor="wa-guest">
        <select id="wa-guest" className="input" value={guest.id} onChange={(e) => setGuestId(e.target.value)}>
          {guests.map((g) => (
            <option key={g.id} value={g.id}>
              {g.displayName}
            </option>
          ))}
        </select>
      </Field>

      <div
        className="mt-5 flex justify-end rounded-2xl p-4 sm:p-6"
        style={{ background: "#EFEAE2", backgroundImage: "radial-gradient(rgba(0,0,0,.035) 1px, transparent 1px)", backgroundSize: "14px 14px" }}
      >
        <motion.div
          key={guest.id}
          className="w-full max-w-[380px] rounded-xl rounded-tr-sm p-1 shadow-sm"
          style={{ background: "#D9FDD3" }}
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
        >
          <div className="overflow-hidden rounded-lg" style={{ background: "#C8EDC2" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageSrc} alt={`Imagen de vista previa para ${guest.displayName}`} width={1200} height={630} className="block aspect-[1200/630] w-full bg-cream object-cover" />
            <div className="px-3 py-2">
              <p className="line-clamp-2 text-[13px] leading-snug font-semibold text-[#111B21]">{meta.title}</p>
              <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#3B4A54]">{meta.description}</p>
              <p className="mt-1 text-[11px] text-[#667781]">{host}</p>
            </div>
          </div>
          <p className="px-2 pt-1.5 text-[13.5px] leading-snug break-words whitespace-pre-wrap text-[#111B21]">{text}</p>
          <p className="px-2 pb-0.5 text-right text-[10px] text-[#667781]">{time} ✓✓</p>
        </motion.div>
      </div>

      <p className="hint mt-3">
        WhatsApp descarga la imagen la primera vez que alguien comparte el enlace y la guarda en caché. Para que aparezca, la app debe estar publicada
        en internet (no funciona con <code>localhost</code>).
      </p>
    </Modal>
  );
}

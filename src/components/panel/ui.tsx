"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";

const noopSubscribe = () => () => {};

/** Origen del sitio (https://…) en el cliente; cadena vacía durante el render del servidor. */
export function useOrigin() {
  return useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");
}

/** Días que faltan para una fecha (null en el servidor, para no desajustar la hidratación). */
export function useDaysUntil(iso: string) {
  const today = useSyncExternalStore(noopSubscribe, () => Math.floor(Date.now() / 864e5), () => null);
  if (today === null) return null;
  return Math.ceil((new Date(iso).getTime() - today * 864e5) / 864e5) - 1;
}
import type { GuestStatus } from "@/lib/types";
import { IconX } from "../invitation/icons";

export const STATUS: Record<GuestStatus, { label: string; className: string }> = {
  pendiente: { label: "Sin abrir", className: "bg-[#EFEAE0] text-ink-soft" },
  abierta: { label: "Abrió", className: "bg-[#F3E6CC] text-bronze" },
  confirmada: { label: "Confirmó", className: "bg-sage-light text-moss-dark" },
  declinada: { label: "No asistirá", className: "bg-blush/60 text-[#7a3e2e]" },
};

export function StatusChip({ status }: { status: GuestStatus }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${s.className}`}>
      {s.label}
    </span>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`card max-h-[92svh] w-full overflow-y-auto rounded-b-none p-6 shadow-2xl sm:rounded-b-[20px] ${wide ? "sm:max-w-2xl" : "sm:max-w-md"}`}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="font-serif text-2xl font-semibold">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Cerrar" className="btn btn-ghost btn-sm h-9 w-9 p-0">
                <IconX size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toast({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="status"
          className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-cream shadow-xl"
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Spinner() {
  return (
    <motion.span
      aria-hidden="true"
      className="inline-block h-4 w-4 rounded-full border-2 border-current/30 border-t-current"
      animate={{ rotate: 360 }}
      transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
    />
  );
}

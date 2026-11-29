"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition } from "react";
import { createClientAccount, deleteClientAccount, resetClientPassword } from "@/lib/admin-actions";
import type { ClientAccount } from "@/lib/types";
import { IconTrash } from "../invitation/icons";
import { Field, Modal, Spinner, Toast, useOrigin } from "./ui";

type Credentials = { email: string; password: string; name?: string };

/** Muestra los datos de acceso una sola vez, con botón para copiarlos o enviarlos. */
function CredentialsModal({ creds, onClose }: { creds: Credentials | null; onClose: () => void }) {
  const origin = useOrigin();
  const [copied, setCopied] = useState(false);
  const text = creds
    ? `Hola${creds.name ? ` ${creds.name}` : ""}, estos son tus datos para el panel de tu boda:\n\nEntrar: ${origin}/panel/login\nCorreo: ${creds.email}\nContraseña: ${creds.password}`
    : "";
  return (
    <Modal open={Boolean(creds)} onClose={onClose} title="Datos de acceso">
      <p className="text-sm text-ink-soft">
        Guárdalos o envíalos ahora: <strong>la contraseña no se volverá a mostrar</strong>. Si se pierde, genera una nueva.
      </p>
      <pre className="mt-4 rounded-2xl bg-cream p-4 font-mono text-[13px] whitespace-pre-wrap break-all">{text}</pre>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <a className="btn btn-line" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
          Enviar por WhatsApp
        </a>
        <button
          type="button"
          className="btn btn-solid"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "¡Copiado!" : "Copiar"}
        </button>
      </div>
    </Modal>
  );
}

export function ClientsManager({ clients, demo }: { clients: ClientAccount[]; demo: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creds, setCreds] = useState<Credentials | null>(null);
  const [removing, setRemoving] = useState<ClientAccount | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2600);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
      <section className="card p-4 sm:p-6">
        <h2 className="font-serif text-2xl font-semibold">Cuentas de clientes</h2>
        {clients.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-soft">Aún no hay clientes. Crea el primero con el formulario.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            <AnimatePresence initial={false}>
              {clients.map((c) => (
                <motion.li
                  key={c.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
                >
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className="truncate text-xs text-ink-soft">{c.email}</p>
                    <p className={`mt-1 text-xs ${c.events.length ? "text-moss-dark" : "text-bronze"}`}>
                      {c.events.length ? c.events.join(" · ") : "Sin boda asignada"}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      disabled={busyId === c.id}
                      onClick={() => {
                        setBusyId(c.id);
                        start(async () => {
                          const res = await resetClientPassword(c.id);
                          setBusyId(null);
                          if (!res.ok) return flash(res.error);
                          setCreds({ ...res.data, name: c.name });
                        });
                      }}
                    >
                      {busyId === c.id ? <Spinner /> : "Nueva contraseña"}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm h-9 w-9 p-0 text-ink-soft" aria-label={`Eliminar a ${c.name}`} onClick={() => setRemoving(c)}>
                      <IconTrash size={15} />
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      <form
        className="card flex flex-col gap-4 p-6 lg:sticky lg:top-24"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const res = await createClientAccount({ name, email });
            if (!res.ok) return setError(res.error);
            setCreds({ email: res.data.email, password: res.data.password, name });
            setName("");
            setEmail("");
          });
        }}
      >
        <h2 className="font-serif text-2xl font-semibold">Nuevo cliente</h2>
        <Field label="Nombre" htmlFor="c-name" hint='Ej.: "Ana y Carlos"'>
          <input id="c-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Correo" htmlFor="c-email" hint="Con este correo entrará al panel.">
          <input id="c-email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {error && (
          <p role="alert" className="rounded-xl bg-blush/50 px-4 py-2 text-sm">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-solid" disabled={pending && !busyId}>
          {pending && !busyId ? <Spinner /> : "Crear cuenta"}
        </button>
        <p className="hint">
          Se genera una contraseña segura que verás una sola vez.
          {demo && " En modo demo la cuenta solo existe en memoria y no puede iniciar sesión."}
        </p>
      </form>

      <Modal open={Boolean(removing)} onClose={() => setRemoving(null)} title="¿Eliminar cliente?">
        <p className="text-sm leading-relaxed">
          Se eliminará la cuenta de <strong>{removing?.name}</strong> y ya no podrá entrar. Sus bodas e invitados se conservan y quedan sin
          cliente asignado.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => setRemoving(null)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn bg-[#8a3a2e] text-white hover:bg-[#742f25]"
            onClick={() => {
              const c = removing;
              if (!c) return;
              setRemoving(null);
              start(async () => {
                const res = await deleteClientAccount(c.id);
                flash(res.ok ? `${c.name} eliminado` : res.error);
              });
            }}
          >
            Eliminar
          </button>
        </div>
      </Modal>

      <CredentialsModal creds={creds} onClose={() => setCreds(null)} />
      <Toast message={toast} />
    </div>
  );
}

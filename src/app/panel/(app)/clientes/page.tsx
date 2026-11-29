import { Suspense } from "react";
import { ClientsManager } from "@/components/panel/ClientsManager";
import { listClients } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase/server";

export default function ClientsPage() {
  return (
    <>
      <p className="eyebrow">Cuentas</p>
      <h1 className="mb-2 font-serif text-4xl font-semibold">Clientes</h1>
      <p className="mb-8 max-w-xl text-sm text-ink-soft">
        Cada cliente entra con su correo y solo ve las bodas que le asignes. Puede registrar, importar y enviar invitaciones, pero no
        cambiar el contenido de la boda.
      </p>
      <Suspense fallback={<div className="card h-64 animate-pulse" />}>
        <Loader />
      </Suspense>
    </>
  );
}

async function Loader() {
  await requireAdmin();
  const clients = await listClients();
  return <ClientsManager clients={clients} demo={!hasSupabase()} />;
}

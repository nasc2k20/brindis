import Link from "next/link";
import { Suspense } from "react";
import { EventForm } from "@/components/panel/EventForm";
import { listClients } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export default function NewEventPage() {
  return (
    <>
      <Link href="/panel" className="text-sm text-moss hover:underline">
        ← Bodas
      </Link>
      <h1 className="mt-2 mb-8 font-serif text-4xl font-semibold">Nueva boda</h1>
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Guarded />
      </Suspense>
    </>
  );
}

async function Guarded() {
  await requireAdmin();
  const clients = await listClients();
  return <EventForm clients={clients} />;
}

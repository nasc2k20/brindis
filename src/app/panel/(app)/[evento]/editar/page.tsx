import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EventForm } from "@/components/panel/EventForm";
import { getMyEvent, listClients } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export default function EditEventPage({ params }: PageProps<"/panel/[evento]/editar">) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/panel/[evento]/editar">, "params">) {
  const { evento } = await params;
  const user = await requireAdmin();
  const [event, clients] = await Promise.all([getMyEvent(evento, user), listClients()]);
  if (!event) notFound();
  return (
    <>
      <Link href={`/panel/${event.slug}`} className="text-sm text-moss hover:underline">
        ← {event.partner1} &amp; {event.partner2}
      </Link>
      <h1 className="mt-2 mb-8 font-serif text-4xl font-semibold">Editar boda</h1>
      <EventForm event={event} clients={clients} />
    </>
  );
}

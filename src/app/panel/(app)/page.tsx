import Link from "next/link";
import { Suspense } from "react";
import { EventCards } from "@/components/panel/EventCards";
import { listMyEvents } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";

export default function PanelHome() {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Tus eventos</p>
          <h1 className="font-serif text-4xl font-semibold">Bodas</h1>
        </div>
        <Link href="/panel/nueva" className="btn btn-solid">
          + Nueva boda
        </Link>
      </div>
      <Suspense fallback={<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="card h-48 animate-pulse" />)}</div>}>
        <Events />
      </Suspense>
    </>
  );
}

async function Events() {
  const user = await requireUser();
  const events = await listMyEvents(user.id);
  return <EventCards events={events} />;
}

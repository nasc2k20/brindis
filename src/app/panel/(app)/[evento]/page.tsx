import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Dashboard } from "@/components/panel/Dashboard";
import { countEventPhotos, getMyEvent, listGuests } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";

export default function EventDashboardPage({ params }: PageProps<"/panel/[evento]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-4">
          <div className="h-24 w-2/3 animate-pulse rounded-2xl bg-line/60" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="card h-28 animate-pulse" />
            ))}
          </div>
          <div className="card h-96 animate-pulse" />
        </div>
      }
    >
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/panel/[evento]">, "params">) {
  const { evento } = await params;
  const user = await requireUser();
  const event = await getMyEvent(evento, user);
  if (!event) notFound();
  const [guests, photos] = await Promise.all([listGuests(event.id), countEventPhotos(event.id)]);
  return <Dashboard event={event} guests={guests} photoCount={photos} role={user.role} />;
}

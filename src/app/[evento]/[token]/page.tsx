import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Invitation } from "@/components/invitation/Invitation";
import { getInvitation } from "@/lib/data";

export const metadata: Metadata = {
  title: "Estás invitado a nuestra boda",
  description: "Abre tu invitación personalizada y confirma tu asistencia.",
  robots: { index: false, follow: false },
};

export default function InvitationPage({ params }: PageProps<"/[evento]/[token]">) {
  return (
    <Suspense fallback={<Loading />}>
      <InvitationLoader params={params} />
    </Suspense>
  );
}

async function InvitationLoader({ params }: Pick<PageProps<"/[evento]/[token]">, "params">) {
  const { evento, token } = await params;
  const data = await getInvitation(evento, token);
  if (!data) notFound();
  return <Invitation data={data} />;
}

function Loading() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-cream">
      <span className="h-[84px] w-[84px] animate-pulse rounded-full bg-moss/80" />
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-moss">Preparando tu invitación…</p>
    </div>
  );
}

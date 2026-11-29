import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Invitation } from "@/components/invitation/Invitation";
import { findGuest, getInvitation } from "@/lib/data";
import { invitationMeta } from "@/lib/format";

/**
 * Título y descripción que aparecen en la vista previa de WhatsApp.
 * WhatsApp está en la lista de bots de Next.js que reciben los metadatos
 * completos en el <head> (sin streaming). La imagen sale de opengraph-image.tsx.
 */
export async function generateMetadata({ params }: PageProps<"/[evento]/[token]">): Promise<Metadata> {
  const { evento, token } = await params;
  const found = await findGuest(evento, token);
  if (!found) return { title: "Invitación no encontrada", robots: { index: false, follow: false } };

  const { couple, title, description } = invitationMeta(found.event, found.guest.displayName);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { type: "website", title, description, siteName: `Boda de ${couple}`, locale: "es_419" },
    twitter: { card: "summary_large_image", title, description },
  };
}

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

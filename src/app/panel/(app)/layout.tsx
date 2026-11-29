import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/lib/admin-actions";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Panel de bodas", robots: { index: false } };

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <div className="min-h-svh bg-cream">
      <header className="sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Link href="/panel" className="flex items-baseline gap-2">
            <span className="font-script text-3xl leading-none">Bodas</span>
            <span className="eyebrow hidden sm:inline">Panel</span>
          </Link>
          <Suspense fallback={<span className="h-5 w-32 animate-pulse rounded bg-line" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8">{children}</div>
    </div>
  );
}

async function UserMenu() {
  const user = await getUser();
  if (!user) return null;
  return (
    <form action={signOut} className="flex items-center gap-3">
      <span className="hidden max-w-[220px] truncate text-xs text-ink-soft sm:inline">{user.email}</span>
      <button type="submit" className="btn btn-line btn-sm">
        Salir
      </button>
    </form>
  );
}

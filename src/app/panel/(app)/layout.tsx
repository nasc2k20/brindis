import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DemoRoleSwitch } from "@/components/panel/DemoRoleSwitch";
import { signOut } from "@/lib/admin-actions";
import { getUser } from "@/lib/auth";
import { hasSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Panel de bodas", robots: { index: false } };

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <div className="min-h-svh bg-cream">
      <header className="sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Suspense fallback={<Brand />}>
            <Nav />
          </Suspense>
          <Suspense fallback={<span className="h-5 w-32 animate-pulse rounded bg-line" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8">{children}</div>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/panel" className="flex items-baseline gap-2">
      <span className="font-script text-3xl leading-none">Bodas</span>
      <span className="eyebrow hidden sm:inline">Panel</span>
    </Link>
  );
}

async function Nav() {
  const user = await getUser();
  return (
    <div className="flex items-center gap-5">
      <Brand />
      {user?.role === "admin" && (
        <nav className="flex gap-1 text-sm font-semibold" aria-label="Secciones del panel">
          <Link href="/panel" className="rounded-full px-3 py-1.5 hover:bg-sage-soft">
            Bodas
          </Link>
          <Link href="/panel/clientes" className="rounded-full px-3 py-1.5 hover:bg-sage-soft">
            Clientes
          </Link>
        </nav>
      )}
    </div>
  );
}

async function UserMenu() {
  const user = await getUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-3">
      {hasSupabase() ? (
        <span className="hidden text-right leading-tight sm:block">
          <span className="block max-w-[200px] truncate text-xs font-semibold">{user.name}</span>
          <span className="block text-[11px] text-ink-soft">{user.role === "admin" ? "Administrador" : "Cliente"}</span>
        </span>
      ) : (
        <DemoRoleSwitch role={user.role} />
      )}
      <form action={signOut}>
        <button type="submit" className="btn btn-line btn-sm">
          Salir
        </button>
      </form>
    </div>
  );
}

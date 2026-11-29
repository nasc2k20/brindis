import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/panel/LoginForm";
import { hasSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Entrar · Panel de bodas", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-cream px-6">
      <div className="card w-full max-w-sm p-8 shadow-[0_20px_50px_-20px_rgba(62,74,58,0.3)]">
        <p className="eyebrow text-center">Panel del organizador</p>
        <h1 className="mt-2 mb-7 text-center font-script text-5xl">Bienvenido</h1>
        {hasSupabase() ? (
          <>
            <LoginForm />
            <p className="hint mt-5 text-center">
              Las cuentas se crean en Supabase → Authentication → Users.
            </p>
          </>
        ) : (
          <div className="text-center">
            <p className="text-sm leading-relaxed">
              Estás en <strong>modo demo</strong>: no hace falta iniciar sesión. Los cambios viven en memoria y se
              pierden al reiniciar el servidor.
            </p>
            <Link href="/panel" className="btn btn-solid mt-6 w-full">
              Entrar al panel
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

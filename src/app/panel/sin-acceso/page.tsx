import type { Metadata } from "next";
import { signOut } from "@/lib/admin-actions";

export const metadata: Metadata = { title: "Sin acceso · Panel de bodas", robots: { index: false } };

export default function NoAccessPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-cream px-6">
      <div className="card w-full max-w-sm p-8 text-center">
        <p className="font-script text-5xl">Casi listo</p>
        <p className="mt-4 text-sm leading-relaxed">
          Tu cuenta existe, pero todavía no tiene acceso al panel. Pide al organizador que te asigne un rol.
        </p>
        <form action={signOut} className="mt-6">
          <button type="submit" className="btn btn-line w-full">
            Salir
          </button>
        </form>
      </div>
    </main>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-cream px-8 text-center">
      <p className="font-script text-5xl">Ups…</p>
      <p className="max-w-xs font-serif text-xl">No encontramos esta invitación. Revisa que el enlace esté completo.</p>
      <Link href="/" className="btn btn-line mt-2">
        Ir al inicio
      </Link>
    </main>
  );
}

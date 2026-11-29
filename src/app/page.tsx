import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-cream px-8 text-center">
      <p className="eyebrow">Invitaciones digitales</p>
      <h1 className="font-script text-6xl leading-tight">Bodas con alma</h1>
      <p className="max-w-sm font-serif text-xl leading-relaxed">
        Cada invitado recibe su propio enlace, confirma asistencia y comparte sus fotos del gran día.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/demo/familia-perez" className="btn btn-solid">
          Ver invitación de ejemplo
        </Link>
        <Link href="/demo/maria-lopez" className="btn btn-line">
          Ejemplo con 1 pase
        </Link>
      </div>
    </main>
  );
}

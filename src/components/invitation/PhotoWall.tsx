"use client";

import imageCompression from "browser-image-compression";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { confirmPhoto, createPhotoUpload, deletePhoto, refreshPhotos } from "@/lib/actions";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { Photo } from "@/lib/types";
import { IconCamera, IconCheck, IconChevron, IconTrash, IconUpload, IconX } from "./icons";
import { EASE, Reveal, SectionTitle } from "./motion";

type UploadStatus = "queued" | "compressing" | "uploading" | "done" | "error";
type Upload = { id: string; preview: string; status: UploadStatus; error?: string };

const STATUS_LABEL: Record<UploadStatus, string> = {
  queued: "En espera",
  compressing: "Optimizando",
  uploading: "Subiendo",
  done: "¡Lista!",
  error: "Error",
};

async function imageSize(blob: Blob) {
  const bmp = await createImageBitmap(blob);
  const size = { width: bmp.width, height: bmp.height };
  bmp.close();
  return size;
}

/** Anillo de progreso: cuántas fotos llevas de tu límite. */
function QuotaRing({ used, max }: { used: number; max: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = max ? Math.min(1, used / max) : 0;
  return (
    <div className="relative h-16 w-16" role="img" aria-label={`Has subido ${used} de ${max} fotos`}>
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#DCE4D3" strokeWidth="5" />
        <motion.circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="#5E7351"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          initial={false}
          transition={{ type: "spring", stiffness: 80, damping: 18 }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-serif text-lg font-semibold">
        {used}/{max}
      </span>
    </div>
  );
}

export function PhotoWall({
  slug,
  token,
  guestId,
  guestName,
  max,
  initialPhotos,
  demo,
}: {
  slug: string;
  token: string;
  guestId: string;
  guestName: string;
  max: number;
  initialPhotos: Photo[];
  demo: boolean;
}) {
  const ref = { slug, token };
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { amount: 0.1 });

  const mine = photos.filter((p) => p.guestId === guestId).length;
  const inFlight = uploads.filter((u) => u.status !== "done" && u.status !== "error").length;
  const remaining = Math.max(0, max - mine - inFlight);

  const patch = (id: string, change: Partial<Upload>) =>
    setUploads((list) => list.map((u) => (u.id === id ? { ...u, ...change } : u)));

  // Ver las fotos nuevas de otros invitados mientras el álbum está en pantalla
  useEffect(() => {
    if (demo || !inView) return;
    const id = setInterval(async () => {
      const res = await refreshPhotos({ slug, token });
      if (res.ok) setPhotos(res.data);
    }, 45000);
    return () => clearInterval(id);
  }, [demo, inView, slug, token]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  async function processOne(id: string, file: File) {
    try {
      patch(id, { status: "compressing" });
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.4,
        maxWidthOrHeight: 1600,
        useWebWorker: true,
        fileType: "image/webp",
        initialQuality: 0.82,
      });
      const { width, height } = await imageSize(compressed);
      patch(id, { status: "uploading" });

      let photo: Photo;
      if (demo) {
        await new Promise((r) => setTimeout(r, 600));
        photo = {
          id,
          url: URL.createObjectURL(compressed),
          guestId,
          guestName,
          width,
          height,
          createdAt: new Date().toISOString(),
        };
      } else {
        const prep = await createPhotoUpload(ref);
        if (!prep.ok) throw new Error(prep.error);
        const { error } = await supabaseBrowser()
          .storage.from("fotos")
          .uploadToSignedUrl(prep.data.path, prep.data.uploadToken, compressed, { contentType: "image/webp" });
        if (error) throw new Error("La subida falló, revisa tu conexión");
        const conf = await confirmPhoto(ref, { path: prep.data.path, width, height });
        if (!conf.ok) throw new Error(conf.error);
        photo = conf.data;
      }
      setPhotos((p) => [photo, ...p]);
      patch(id, { status: "done" });
      setTimeout(() => setUploads((list) => list.filter((u) => u.id !== id)), 1600);
    } catch (e) {
      patch(id, { status: "error", error: e instanceof Error ? e.message : "Error inesperado" });
    }
  }

  async function handleFiles(list: FileList | File[] | null) {
    if (!list) return;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    const accepted = files.slice(0, remaining);
    if (!accepted.length) return setNotice(`Ya alcanzaste tu límite de ${max} fotos.`);
    if (accepted.length < files.length) {
      setNotice(`Puedes subir ${max} fotos en total; añadimos ${accepted.length}.`);
    }
    const items = accepted.map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file) }));
    setUploads((u) => [...items.map((i) => ({ id: i.id, preview: i.preview, status: "queued" as const })), ...u]);
    // Una a la vez: menos memoria en celulares y orden predecible
    for (const it of items) await processOne(it.id, it.file);
  }

  async function remove(photo: Photo) {
    setPhotos((p) => p.filter((x) => x.id !== photo.id));
    setActive(null);
    const res = await deletePhoto(ref, photo.id);
    if (!res.ok) {
      setNotice(res.error);
      setPhotos((p) => [photo, ...p]);
    }
  }

  const go = useCallback(
    (delta: number) => setActive((i) => (i === null ? i : (i + delta + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [active, go]);

  const current = active === null ? null : photos[active];

  return (
    <section ref={sectionRef} id="album" className="scroll-mt-6 px-5 pb-20">
      <SectionTitle eyebrow="Comparte tus fotos" title="Nuestro álbum" className="mb-3" />
      <Reveal>
        <p className="mx-auto mb-7 max-w-[320px] text-center text-[13px] leading-relaxed text-ink-soft">
          Sube hasta {max} fotos de este día. Todos los invitados podrán verlas en este álbum.
        </p>
      </Reveal>

      {/* Zona de subida */}
      <motion.div
        className={`paper relative flex items-center gap-4 rounded-[22px] border-[1.5px] border-dashed p-5 transition-colors ${
          dragging ? "border-moss bg-sage-soft" : "border-sage"
        }`}
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <QuotaRing used={mine} max={max} />
        <div className="flex-1">
          <p className="text-[13px] font-semibold">
            {remaining > 0 ? `Te quedan ${remaining} ${remaining === 1 ? "foto" : "fotos"}` : "¡Completaste tus fotos!"}
          </p>
          <label
            className={`btn btn-solid mt-2 w-full ${remaining === 0 ? "pointer-events-none opacity-50" : ""}`}
            aria-disabled={remaining === 0}
          >
            <IconUpload size={16} />
            Subir fotos
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={remaining === 0}
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </motion.div>

      {demo && (
        <p className="mt-3 text-center text-[11px] text-ink-soft">
          Modo demo: las fotos se optimizan de verdad, pero solo se ven en este dispositivo.
        </p>
      )}

      <AnimatePresence>
        {notice && (
          <motion.p
            role="status"
            className="mt-3 rounded-xl bg-blush/50 px-4 py-2 text-center text-[13px]"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            {notice}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Cola de subida */}
      <AnimatePresence initial={false}>
        {uploads.length > 0 && (
          <motion.ul
            className="mt-4 flex gap-2 overflow-x-auto pb-1"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <AnimatePresence initial={false}>
              {uploads.map((u) => (
                <motion.li
                  key={u.id}
                  layout
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-sage-light"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  title={u.error}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u.preview} alt="" className="h-full w-full object-cover" />
                  <div
                    className={`absolute inset-0 flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-white ${
                      u.status === "error" ? "bg-[#7a2e2e]/75" : u.status === "done" ? "bg-moss/70" : "bg-ink/55"
                    }`}
                  >
                    {u.status === "done" ? (
                      <IconCheck size={22} strokeWidth={2.4} />
                    ) : u.status === "error" ? (
                      <IconX size={20} />
                    ) : (
                      <motion.span
                        className="h-5 w-5 rounded-full border-2 border-white/40 border-t-white"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                      />
                    )}
                    {STATUS_LABEL[u.status]}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </AnimatePresence>

      {/* Muro */}
      {photos.length === 0 ? (
        <Reveal className="mt-8 flex flex-col items-center gap-3 text-center text-ink-soft">
          <motion.span
            className="flex h-16 w-16 items-center justify-center rounded-full bg-sage-soft text-moss"
            animate={{ rotate: [0, -8, 8, 0] }}
            transition={{ duration: 3, repeat: Infinity, repeatDelay: 1.5 }}
          >
            <IconCamera size={28} />
          </motion.span>
          <p className="text-sm">Aún no hay fotos. ¡Sé el primero en compartir!</p>
        </Reveal>
      ) : (
        <div className="mt-6 columns-2 gap-3">
          <AnimatePresence initial={false}>
            {photos.map((p, i) => (
              <motion.div
                key={p.id}
                layout
                className="relative mb-3 break-inside-avoid"
                initial={{ opacity: 0, y: 40, scale: 0.9, rotate: i % 2 ? 3 : -3 }}
                whileInView={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.6 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.7, ease: EASE, delay: (i % 4) * 0.08 }}
              >
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  className="block w-full cursor-zoom-in overflow-hidden rounded-2xl bg-sage-light"
                  aria-label={`Ver foto de ${p.guestName}`}
                >
                  <motion.img
                    layoutId={`photo-${p.id}`}
                    src={p.url}
                    alt={`Foto compartida por ${p.guestName}`}
                    loading="lazy"
                    width={p.width ?? undefined}
                    height={p.height ?? undefined}
                    className="h-auto w-full object-cover"
                    whileHover={{ scale: 1.04 }}
                    transition={{ duration: 0.4 }}
                  />
                </button>
                {p.guestId === guestId && (
                  <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-paper/90 px-2 py-0.5 text-[10px] font-semibold">
                    Tú
                  </span>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Visor */}
      <AnimatePresence>
        {current && (
          <motion.div
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#1f261d]/92 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActive(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Foto de ${current.guestName}`}
          >
            <motion.img
              key={current.id}
              layoutId={`photo-${current.id}`}
              src={current.url}
              alt={`Foto compartida por ${current.guestName}`}
              className="max-h-[78svh] max-w-full rounded-2xl object-contain shadow-2xl"
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.6}
              onDragEnd={(_, info) => {
                if (info.offset.x < -80) go(1);
                if (info.offset.x > 80) go(-1);
              }}
              onClick={(e) => e.stopPropagation()}
            />
            <div className="mt-4 flex w-full max-w-md items-center justify-between gap-2 text-cream" onClick={(e) => e.stopPropagation()}>
              <button type="button" aria-label="Foto anterior" onClick={() => go(-1)} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
                <IconChevron dir="left" />
              </button>
              <div className="text-center">
                <p className="text-sm font-semibold">{current.guestName}</p>
                <p className="text-xs opacity-70">
                  {(active ?? 0) + 1} de {photos.length}
                </p>
              </div>
              <button type="button" aria-label="Foto siguiente" onClick={() => go(1)} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
                <IconChevron dir="right" />
              </button>
            </div>
            <div className="absolute top-4 right-4 flex gap-2" onClick={(e) => e.stopPropagation()}>
              {current.guestId === guestId && (
                <button type="button" aria-label="Borrar mi foto" onClick={() => remove(current)} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-cream hover:bg-[#7a2e2e]">
                  <IconTrash size={18} />
                </button>
              )}
              <button type="button" aria-label="Cerrar" onClick={() => setActive(null)} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-cream hover:bg-white/20">
                <IconX />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

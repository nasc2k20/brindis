"use client";

import { AnimatePresence, motion, MotionConfig, useScroll, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { markOpened } from "@/lib/actions";
import type { InvitationData } from "@/lib/types";
import { Sprig } from "./botanical";
import { Countdown } from "./Countdown";
import { DressCode, Gifts, Places, Timeline } from "./Details";
import { Envelope } from "./Envelope";
import { Greeting } from "./Greeting";
import { Hero } from "./Hero";
import { IconNote } from "./icons";
import { WriteIn } from "./motion";
import { PhotoWall } from "./PhotoWall";
import { Rsvp } from "./Rsvp";

function formatDate(iso: string) {
  const d = new Date(iso);
  const weekday = d.toLocaleDateString("es", { weekday: "long" });
  const day = d.toLocaleDateString("es", { day: "numeric" });
  const month = d.toLocaleDateString("es", { month: "long" });
  const year = d.toLocaleDateString("es", { year: "numeric" });
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return { long: `${cap(weekday)} ${day} · ${cap(month)} · ${year}`, short: `${day} · ${cap(month)} · ${year}` };
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return <motion.div aria-hidden="true" style={{ scaleX }} className="fixed inset-x-0 top-0 z-40 h-[3px] origin-left bg-moss" />;
}

export function Invitation({ data }: { data: InvitationData }) {
  const { event, guest } = data;
  const [opened, setOpened] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const dates = formatDate(event.startsAt);

  useEffect(() => {
    if (!data.demo) markOpened({ slug: event.slug, token: guest.token });
  }, [data.demo, event.slug, guest.token]);

  // Sin scroll mientras el sobre está cerrado; al abrir, arriba del todo
  useEffect(() => {
    document.documentElement.style.overflow = opened ? "" : "hidden";
    if (opened) window.scrollTo({ top: 0 });
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [opened]);

  const startMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = 0.6;
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };

  const toggleMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) startMusic();
    else {
      a.pause();
      setPlaying(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {!opened && (
          <Envelope
            key="sobre"
            guestName={guest.displayName}
            partner1={event.partner1}
            partner2={event.partner2}
            dateLabel={dates.short}
            onStart={startMusic}
            onOpen={() => setOpened(true)}
          />
        )}
      </AnimatePresence>

      {opened && <ScrollProgress />}

      {event.musicUrl && (
        <>
          <audio ref={audioRef} src={event.musicUrl} loop preload="auto" />
          <AnimatePresence>
            {opened && (
              <motion.button
                type="button"
                onClick={toggleMusic}
                aria-label={playing ? "Pausar música" : "Reproducir música"}
                className="fixed top-4 right-4 z-40 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-[#CBD5C0] bg-paper/90 text-ink shadow-lg backdrop-blur"
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 14, delay: 1 }}
                whileTap={{ scale: 0.9 }}
              >
                {playing ? (
                  <span className="flex h-4 items-end gap-[3px]" aria-hidden="true">
                    {[0, 0.2, 0.4].map((d) => (
                      <motion.span
                        key={d}
                        className="w-[3px] rounded bg-ink"
                        animate={{ height: [4, 16, 4] }}
                        transition={{ duration: 1, repeat: Infinity, delay: d }}
                      />
                    ))}
                  </span>
                ) : (
                  <IconNote size={20} />
                )}
              </motion.button>
            )}
          </AnimatePresence>
        </>
      )}

      <main className="relative mx-auto min-h-svh max-w-[480px] overflow-x-clip bg-cream shadow-[0_0_80px_rgba(62,74,58,0.12)]">
        <Hero partner1={event.partner1} partner2={event.partner2} dateLabel={dates.long} opened={opened} />
        <Greeting guestName={guest.displayName} passes={guest.passes} quote={event.content.quote} />
        <Countdown startsAt={event.startsAt} title={`Boda de ${event.partner1} y ${event.partner2}`} />
        <Timeline program={event.content.program} />
        <Places places={event.content.places} />
        <DressCode dress={event.content.dressCode} />
        <Gifts gifts={event.content.gifts} />
        {event.maxPhotosPerGuest > 0 && (
          <PhotoWall
            slug={event.slug}
            token={guest.token}
            guestId={guest.id}
            guestName={guest.displayName}
            max={event.maxPhotosPerGuest}
            initialPhotos={data.photos}
            demo={data.demo}
          />
        )}
        <Rsvp
          slug={event.slug}
          token={guest.token}
          guestName={guest.displayName}
          passes={guest.passes}
          deadline={event.rsvpDeadline}
          initial={data.rsvp}
        />
        <footer className="px-8 pt-4 pb-20 text-center">
          <Sprig className="mb-4" />
          <WriteIn as="p" className="font-script text-[46px] leading-tight">
            {event.partner1} &amp; {event.partner2}
          </WriteIn>
          <p className="mt-1 font-serif text-base tracking-[0.2em]">{dates.short}</p>
        </footer>
      </main>
    </MotionConfig>
  );
}

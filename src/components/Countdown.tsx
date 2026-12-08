"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

function split(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    jours: Math.floor(total / 86400),
    heures: Math.floor((total % 86400) / 3600),
    min: Math.floor((total % 3600) / 60),
    sec: total % 60,
  };
}

function Unit({ value, label }: { value: number; label: string }) {
  const text = String(value).padStart(2, "0");
  return (
    <div className="glass relative flex min-w-0 flex-1 flex-col items-center overflow-hidden rounded-2xl px-1 py-3 sm:px-4 sm:py-4">
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/30" />
      <div className="relative h-9 overflow-hidden sm:h-14">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={text}
            initial={{ y: "-100%", opacity: 0, filter: "blur(4px)" }}
            animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
            exit={{ y: "100%", opacity: 0, filter: "blur(4px)" }}
            transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
            className="block font-display text-3xl font-semibold tabular-nums text-snow sm:text-5xl"
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold/80 sm:text-xs">{label}</span>
    </div>
  );
}

export default function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const targetMs = new Date(target).getTime();
  const dateLabel = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  }).format(new Date(target));

  const done = now !== null && now >= targetMs;
  const parts = split(now === null ? 0 : targetMs - now);

  return (
    <div className="w-full">
      <p className="mb-3 text-center text-xs uppercase tracking-[0.25em] text-snow/60 sm:text-sm">
        Échange des cadeaux · <span className="text-gold-light">{dateLabel}</span>
      </p>
      {done ? (
        <motion.p
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-gold-shine text-center font-display text-3xl font-semibold sm:text-4xl"
        >
          C&apos;est le jour J — closing time ! 🎁
        </motion.p>
      ) : (
        <div className={`flex gap-2 sm:gap-3 ${now === null ? "opacity-0" : "opacity-100 transition-opacity duration-500"}`}>
          <Unit value={parts.jours} label="jours" />
          <Unit value={parts.heures} label="heures" />
          <Unit value={parts.min} label="min" />
          <Unit value={parts.sec} label="sec" />
        </div>
      )}
    </div>
  );
}

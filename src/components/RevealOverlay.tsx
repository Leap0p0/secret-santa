"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatEuros } from "@/lib/format";
import type { MissionResponse } from "@/lib/types";
import GiftBox, { type GiftState } from "./GiftBox";

type Phase = "box" | "open" | "name" | "done";

const PALETTE = ["#d0243e", "#ef4a62", "#1d6249", "#3fd18f", "#d8b062", "#f5dfa4", "#ffffff"];

async function celebrate() {
  const confetti = (await import("canvas-confetti")).default;
  const base = { colors: PALETTE, disableForReducedMotion: true, zIndex: 70, ticks: 260 };
  confetti({ ...base, particleCount: 140, spread: 100, startVelocity: 48, origin: { x: 0.5, y: 0.45 }, scalar: 1.1 });
  const end = Date.now() + 1600;
  (function frame() {
    confetti({ ...base, particleCount: 5, angle: 60, spread: 60, origin: { x: 0, y: 0.75 } });
    confetti({ ...base, particleCount: 5, angle: 120, spread: 60, origin: { x: 1, y: 0.75 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
  setTimeout(() => {
    confetti({ ...base, particleCount: 60, spread: 360, startVelocity: 25, shapes: ["star"], origin: { x: 0.5, y: 0.35 }, scalar: 1.3 });
  }, 700);
}

export default function RevealOverlay({
  mission,
  onClose,
  onLogout,
}: {
  mission: MissionResponse | null;
  onClose: () => void;
  onLogout: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("box");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const phaseRef = useRef<Phase>("box");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const open = useCallback(() => {
    if (!mission || mission.status !== "ready" || phaseRef.current !== "box") return;
    go("open");
    const nameAt = 750;
    timers.current.push(
      setTimeout(() => {
        go("name");
        void celebrate();
      }, nameAt),
    );
    timers.current.push(setTimeout(() => go("done"), nameAt + 400 + Array.from(mission.receiver).length * 140 + 600));
  }, [mission]);

  useEffect(() => {
    clearTimers();
    go("box");
    if (mission?.status === "ready") {
      timers.current.push(setTimeout(open, 2600)); // s'ouvre tout seul si on ne touche pas
    }
    return clearTimers;
  }, [mission, open]);

  useEffect(() => {
    if (!mission) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mission]);

  const giftState: GiftState = phase === "box" ? "shaking" : "open";
  const firstName = mission?.participant.name ?? "";

  return (
    <AnimatePresence>
      {mission && (
        <motion.div
          key="reveal"
          role="dialog"
          aria-modal="true"
          aria-label="Ta mission Secret Santa"
          className="fixed inset-0 z-50 overflow-y-auto bg-night/85 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
        >
          <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(216,176,98,0.18),transparent_55%)]" />

          <div className="relative mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
            {mission.status === "pending" ? (
              <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex flex-col items-center">
                <GiftBox size={130} />
                <p className="mt-10 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Opération prospection de Noël</p>
                <h2 className="mt-3 font-display text-3xl font-semibold text-snow sm:text-4xl">Patience, {firstName} !</h2>
                <p className="mt-4 text-base leading-relaxed text-snow/70">
                  Le tirage au sort n&apos;a pas encore été lancé. Ton prospect de Noël sera identifié très bientôt :
                  reviens sur ce lien, ta session est mémorisée sur ce téléphone.
                </p>
              </motion.div>
            ) : (
              <>
                <motion.p
                  key={phase === "box" ? "searching" : "found"}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold sm:text-xs"
                >
                  {phase === "box" ? "Analyse du portefeuille client…" : "Ton prospect de Noël a été identifié"}
                </motion.p>

                <div className="relative mt-8 grid h-64 w-full place-items-center sm:h-72">
                  <motion.div
                    aria-hidden
                    className="light-rays pointer-events-none absolute h-[480px] w-[480px] rounded-full"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={phase === "box" ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                  />
                  <motion.div
                    aria-hidden
                    className="pointer-events-none absolute h-40 w-40 rounded-full bg-gold-light/50 blur-3xl"
                    animate={phase === "box" ? { scale: 0.4, opacity: 0.3 } : { scale: 1.6, opacity: 0.9 }}
                    transition={{ duration: 0.8 }}
                  />

                  <AnimatePresence mode="wait">
                    {phase === "box" || phase === "open" ? (
                      <motion.button
                        key="gift"
                        type="button"
                        onClick={open}
                        aria-label="Ouvrir le cadeau"
                        exit={{ scale: 0.6, opacity: 0, y: 40, transition: { duration: 0.35 } }}
                        className="relative cursor-pointer outline-none"
                      >
                        <GiftBox size={140} state={giftState} spin={false} />
                      </motion.button>
                    ) : (
                      <motion.h2
                        key="name"
                        aria-label={mission.receiver}
                        className="relative font-display text-6xl font-semibold leading-none sm:text-8xl"
                      >
                        {Array.from(mission.receiver).map((char, i) => (
                          <motion.span
                            key={i}
                            aria-hidden
                            className="text-gold-shine inline-block drop-shadow-[0_0_25px_rgba(245,223,164,0.45)]"
                            initial={{ opacity: 0, y: 30, filter: "blur(14px)", scale: 1.4 }}
                            animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
                            transition={{ delay: 0.15 + i * 0.14, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
                          >
                            {char}
                          </motion.span>
                        ))}
                      </motion.h2>
                    )}
                  </AnimatePresence>
                </div>

                {phase === "box" && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="mt-2 text-sm text-snow/55"
                  >
                    Touche le cadeau pour l&apos;ouvrir
                  </motion.p>
                )}

                <AnimatePresence>
                  {phase === "done" && (
                    <motion.div
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
                      className="glass mt-6 w-full rounded-3xl p-6 sm:p-8"
                    >
                      <p className="font-display text-xl leading-snug text-snow sm:text-2xl">
                        Ta mission : trouver le cadeau parfait pour{" "}
                        <span className="text-gold-light">{mission.receiver}</span>. Garde cette information secrète !
                      </p>
                      <div className="mt-5 grid grid-cols-2 gap-3 text-left text-sm">
                        <div className="rounded-2xl bg-black/25 p-3">
                          <p className="text-[10px] uppercase tracking-[0.2em] text-snow/50">Budget</p>
                          <p className="mt-1 font-semibold text-gold-light">{formatEuros(mission.budget)}</p>
                          <p className="text-xs text-snow/50">Négociation interdite</p>
                        </div>
                        <div className="rounded-2xl bg-black/25 p-3">
                          <p className="text-[10px] uppercase tracking-[0.2em] text-snow/50">KPI</p>
                          <p className="mt-1 font-semibold text-gold-light">100 %</p>
                          <p className="text-xs text-snow/50">de satisfaction client</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: mission.status === "pending" || phase === "done" ? 1 : 0 }}
              transition={{ delay: 0.3 }}
              className={`mt-8 flex w-full flex-col gap-3 sm:flex-row ${
                mission.status === "pending" || phase === "done" ? "" : "pointer-events-none"
              }`}
            >
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-2xl bg-snow px-5 py-3.5 font-semibold text-night transition hover:bg-gold-light"
              >
                🤫 Masquer ma mission
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="flex-1 rounded-2xl border border-white/15 px-5 py-3.5 font-semibold text-snow/80 transition hover:border-gold/60 hover:text-snow"
              >
                Me déconnecter
              </button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

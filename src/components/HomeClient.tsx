"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatEuros } from "@/lib/format";
import type { MissionResponse, PublicParticipant, PublicSettings } from "@/lib/types";
import CodeSheet from "./CodeSheet";
import Countdown from "./Countdown";
import Garland from "./Garland";
import GiftBox from "./GiftBox";
import ParticipantPicker from "./ParticipantPicker";
import RevealOverlay from "./RevealOverlay";
import Snowfall from "./Snowfall";
import Ticker from "./Ticker";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.12, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] as const } }),
};

export default function HomeClient({
  participants,
  settings,
}: {
  participants: PublicParticipant[];
  settings: PublicSettings;
}) {
  const [selected, setSelected] = useState<PublicParticipant | null>(null);
  const [session, setSession] = useState<MissionResponse | null>(null);
  const [shown, setShown] = useState<MissionResponse | null>(null);

  useEffect(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && (data.status === "ready" || data.status === "pending")) setSession(data as MissionResponse);
      })
      .catch(() => {});
  }, []);

  const closeSheet = useCallback(() => setSelected(null), []);

  const onSuccess = useCallback((mission: MissionResponse) => {
    setSelected(null);
    setSession(mission);
    setTimeout(() => setShown(mission), 250);
  }, []);

  const replay = async () => {
    // On redemande au serveur : si le tirage a eu lieu entre-temps, on l'obtient.
    try {
      const r = await fetch("/api/me", { cache: "no-store" });
      const data = await r.json();
      if (data.status === "ready" || data.status === "pending") {
        setSession(data);
        setShown(data);
        return;
      }
      setSession(null);
    } catch {
      if (session) setShown(session);
    }
  };

  const logout = async () => {
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    setShown(null);
    setSession(null);
  };

  return (
    <>
      <Snowfall />

      <main className="relative z-10 min-h-dvh">
        <Garland />

        {/* ---------- HERO ---------- */}
        <section className="relative mx-auto grid max-w-6xl items-center gap-8 px-5 pb-12 pt-24 sm:px-8 sm:pt-28 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:pb-20 lg:pt-32">
          <div className="text-center lg:text-left">
            <motion.p
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={0}
              className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-black/20 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-gold sm:text-xs"
            >
              <span className="h-1.5 w-1.5 animate-twinkle rounded-full bg-crimson-light" />
              Mission commerciale confidentielle
            </motion.p>

            <motion.h1
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={1}
              className="mt-6 font-display font-semibold leading-[0.95] tracking-tight"
            >
              <span className="block text-[clamp(3.2rem,13vw,7.5rem)] text-snow">Secret Santa</span>
              <span className="text-gold-shine mt-2 block text-[clamp(1.4rem,5.4vw,2.6rem)] font-medium italic">
                — BTS NDRC 2026
              </span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={2}
              className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-snow/70 sm:text-lg lg:mx-0"
            >
              <strong className="font-semibold text-snow">Opération prospection de Noël.</strong> Chaque prof gâte un·e
              élève, chaque élève gâte une prof. Choisis ton prénom, reçois ton code par e-mail et découvre ta cible.
            </motion.p>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={3}
              className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm lg:justify-start"
            >
              <span className="glass rounded-full px-4 py-2">
                Budget <strong className="text-gold-light">{formatEuros(settings.budget)}</strong>
              </span>
              <span className="glass rounded-full px-4 py-2 text-snow/75">Négociation interdite</span>
              <span className="glass rounded-full px-4 py-2 text-snow/75">
                🎲 Tirage au sort sécurisé
              </span>
            </motion.div>

            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={4} className="mt-10">
              <Countdown target={settings.exchangeAt} />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative order-first mx-auto grid h-56 w-56 place-items-center sm:h-72 sm:w-72 lg:order-none lg:h-96 lg:w-96"
          >
            <div className="absolute inset-0 rounded-full bg-crimson/25 blur-3xl" />
            <div className="absolute inset-10 rounded-full bg-gold/20 blur-2xl" />
            <div className="light-rays absolute inset-0 rounded-full opacity-40" />
            <div className="animate-float">
              <div className="scale-[0.8] sm:scale-100 lg:scale-[1.35]">
                <GiftBox size={150} />
              </div>
            </div>
          </motion.div>
        </section>

        <Ticker />

        {/* ---------- SESSION EXISTANTE ---------- */}
        <AnimatePresence>
          {session && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mx-auto mt-10 max-w-6xl px-5 sm:px-8"
            >
              <div className="glass gold-ring flex flex-col items-center gap-4 rounded-3xl p-5 text-center sm:flex-row sm:p-6 sm:text-left">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold-light to-gold-deep text-xl">
                  🎅
                </div>
                <div className="flex-1">
                  <p className="font-display text-xl text-snow">Bon retour, {session.participant.name} !</p>
                  <p className="text-sm text-snow/60">
                    Tu es connecté·e sur ce téléphone. Ta mission reste disponible à tout moment.
                  </p>
                </div>
                <div className="flex w-full gap-2 sm:w-auto">
                  <button
                    onClick={replay}
                    className="flex-1 rounded-2xl bg-gradient-to-r from-crimson to-berry px-5 py-3 font-semibold text-snow sm:flex-none"
                  >
                    Revoir ma mission
                  </button>
                  <button
                    onClick={logout}
                    className="rounded-2xl border border-white/15 px-4 py-3 text-sm text-snow/70 hover:text-snow"
                  >
                    Ce n&apos;est pas moi
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ---------- PARTICIPANTS ---------- */}
        <section id="participants" className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <div className="mb-10 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold sm:text-xs">Étape 1 · Identification</p>
            <h2 className="mt-3 font-display text-4xl font-semibold text-snow sm:text-5xl">Qui es-tu ?</h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-snow/60 sm:text-base">
              Sélectionne ton prénom, saisis ton e-mail et entre le code reçu pour découvrir ta mission.
            </p>
          </div>
          <ParticipantPicker participants={participants} onSelect={setSelected} />
        </section>

        {/* ---------- RÈGLES ---------- */}
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
          <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {[
              ["🎯", "Ciblage précis", "Prof → élève, élève → prof. Personne ne s'offre à soi-même."],
              ["🔒", "Confidentialité", "Même la méthode SONCASE ne révélera pas ton Secret Santa."],
              ["💶", "Budget maîtrisé", `${formatEuros(settings.budget)} maximum. Budget limité, négociation interdite.`],
            ].map(([icon, title, text], i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.6 }}
                className="glass rounded-3xl p-6"
              >
                <div className="text-2xl">{icon}</div>
                <h3 className="mt-3 font-display text-xl font-semibold text-snow">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-snow/60">{text}</p>
              </motion.div>
            ))}
          </div>
        </section>

        <footer className="border-t border-white/10 px-5 py-8 text-center text-xs text-snow/40">
          <p>Objectif : 100 % de satisfaction client · BTS NDRC · Noël 2026</p>
          <Link href="/admin" className="mt-2 inline-block text-snow/30 underline-offset-4 hover:text-gold hover:underline">
            Espace organisateur
          </Link>
        </footer>
      </main>

      <CodeSheet participant={selected} onClose={closeSheet} onSuccess={onSuccess} />
      <RevealOverlay mission={shown} onClose={() => setShown(null)} onLogout={logout} />
    </>
  );
}

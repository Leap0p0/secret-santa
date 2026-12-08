"use client";

import { motion } from "framer-motion";
import type { PublicParticipant } from "@/lib/types";

function Card({ p, index, onSelect }: { p: PublicParticipant; index: number; onSelect: (p: PublicParticipant) => void }) {
  const isProf = p.role === "prof";
  return (
    <motion.button
      type="button"
      onClick={() => onSelect(p)}
      initial={{ opacity: 0, y: 24, rotateX: -20 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ delay: index * 0.07, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
      whileHover={{ y: -6 }}
      whileTap={{ scale: 0.97 }}
      className="glass group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl p-4 text-left outline-none transition-shadow duration-300 hover:gold-ring focus-visible:gold-ring sm:flex-col sm:items-center sm:gap-3 sm:p-6 sm:text-center"
    >
      <span className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gold/10 blur-2xl transition-opacity duration-500 group-hover:opacity-100 sm:opacity-60" />
      <span
        className={`relative grid h-14 w-14 shrink-0 place-items-center rounded-full font-display text-2xl font-semibold shadow-lg sm:h-20 sm:w-20 sm:text-3xl ${
          isProf
            ? "bg-gradient-to-br from-crimson to-berry text-snow"
            : "bg-gradient-to-br from-pine-400 to-pine-800 text-snow"
        }`}
      >
        <span className="absolute inset-0 rounded-full ring-1 ring-gold/60 ring-offset-2 ring-offset-transparent" />
        {p.name.charAt(0)}
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block font-display text-xl font-semibold text-snow sm:text-2xl">{p.name}</span>
        <span className="block text-xs uppercase tracking-[0.2em] text-snow/55">{isProf ? "Professeure" : "Élève"}</span>
      </span>
      <span className="relative text-gold transition-transform duration-300 group-hover:translate-x-1 sm:hidden">→</span>
    </motion.button>
  );
}

export default function ParticipantPicker({
  participants,
  onSelect,
}: {
  participants: PublicParticipant[];
  onSelect: (p: PublicParticipant) => void;
}) {
  const profs = participants.filter((p) => p.role === "prof");
  const eleves = participants.filter((p) => p.role === "eleve");

  const Group = ({ title, subtitle, list, offset }: { title: string; subtitle: string; list: PublicParticipant[]; offset: number }) => (
    <div>
      <div className="mb-4 flex items-end justify-between gap-3 border-b border-white/10 pb-3">
        <h3 className="font-display text-2xl font-semibold text-snow sm:text-3xl">{title}</h3>
        <p className="text-right text-[11px] uppercase tracking-[0.18em] text-gold/80 sm:text-xs">{subtitle}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4" style={{ perspective: 800 }}>
        {list.map((p, i) => (
          <Card key={p.id} p={p} index={i + offset} onSelect={onSelect} />
        ))}
      </div>
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-8">
      <Group title="Professeures" subtitle="Les profs aussi ont des objectifs à atteindre" list={profs} offset={0} />
      <Group title="Élèves" subtitle="Force de vente 2026" list={eleves} offset={3} />
    </div>
  );
}

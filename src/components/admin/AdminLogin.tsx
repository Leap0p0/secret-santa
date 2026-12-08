"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import GiftBox from "../GiftBox";

export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Connexion refusée.");
        return;
      }
      router.refresh();
    } catch {
      setError("Connexion impossible.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-[80dvh] place-items-center">
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass w-full max-w-sm rounded-[2rem] p-8 text-center"
      >
        <div className="mx-auto mb-4 flex justify-center">
          <GiftBox size={70} />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Direction commerciale</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-snow">Espace organisateur</h1>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="Mot de passe"
          className="mt-6 w-full rounded-2xl border border-white/15 bg-black/30 px-4 py-3.5 text-snow outline-none transition focus:border-gold/70 focus:ring-4 focus:ring-gold/15"
        />
        <p className="min-h-6 pt-2 text-sm text-crimson-light" aria-live="polite">
          {error}
        </p>
        <button
          disabled={loading || !password}
          className="w-full rounded-2xl bg-gradient-to-r from-crimson to-berry px-5 py-3.5 font-semibold text-snow transition disabled:opacity-50"
        >
          {loading ? "Connexion…" : "Se connecter"}
        </button>
        <Link href="/" className="mt-4 inline-block text-sm text-snow/50 hover:text-snow">
          ← Retour au site
        </Link>
      </motion.form>
    </div>
  );
}

"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { MissionResponse, PublicParticipant } from "@/lib/types";

type Step = "email" | "code";

const inputCls =
  "w-full rounded-2xl border border-white/15 bg-black/30 px-5 py-4 text-snow placeholder:text-snow/25 outline-none transition focus:border-gold/70 focus:ring-4 focus:ring-gold/15";

function PrimaryButton({ children, disabled }: { children: React.ReactNode; disabled?: boolean }) {
  return (
    <motion.button
      type="submit"
      disabled={disabled}
      whileTap={{ scale: 0.98 }}
      className="group relative mt-2 w-full overflow-hidden rounded-2xl bg-gradient-to-r from-crimson to-berry px-6 py-4 font-semibold text-snow shadow-[0_10px_40px_-10px_rgba(208,36,62,0.8)] transition disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      <span className="relative">{children}</span>
    </motion.button>
  );
}

export default function CodeSheet({
  participant,
  onClose,
  onSuccess,
}: {
  participant: PublicParticipant | null;
  onClose: () => void;
  onSuccess: (mission: MissionResponse) => void;
}) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [firstTime, setFirstTime] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!participant) return;
    setStep("email");
    setEmail("");
    setCode("");
    setSentTo(null);
    setDevCode(null);
    setError(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [participant, onClose]);

  useEffect(() => {
    if (!participant) return;
    const t = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(t);
  }, [participant, step]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function post(url: string, body: unknown) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { ok: res.ok, data: await res.json() };
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (!participant || loading) return;
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await post("/api/send-code", { participantId: participant.id, email });
      if (typeof data.retryIn === "number") setCooldown(data.retryIn);
      if (!ok) {
        setError(data.error ?? "Impossible d'envoyer le code.");
        return;
      }
      setSentTo(data.to);
      setFirstTime(!!data.firstTime);
      setDevCode(data.devCode ?? null);
      setCode("");
      setStep("code");
    } catch {
      setError("Connexion impossible. Vérifie ton réseau et réessaie.");
    } finally {
      setLoading(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!participant || loading) return;
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await post("/api/reveal", { participantId: participant.id, code });
      if (!ok) {
        setError(data.error ?? "Impossible de vérifier ton code.");
        return;
      }
      onSuccess(data as MissionResponse);
    } catch {
      setError("Connexion impossible. Vérifie ton réseau et réessaie.");
    } finally {
      setLoading(false);
    }
  }

  const goTo = (s: Step) => {
    setError(null);
    setCode("");
    setStep(s);
  };

  return (
    <AnimatePresence>
      {participant && (
        <motion.div
          className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button aria-label="Fermer" className="absolute inset-0 bg-night/70 backdrop-blur-md" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="code-title"
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            className="glass relative w-full max-w-md overflow-hidden rounded-t-[2rem] bg-pine-950/80 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:rounded-[2rem] sm:p-8"
          >
            <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Mission commerciale confidentielle</p>
            <h2 id="code-title" className="mt-2 font-display text-3xl font-semibold text-snow">
              Bonjour {participant.name}
            </h2>

            {/* Indicateur d'étape */}
            <div className="mt-4 flex gap-2" aria-hidden>
              {(["email", "code"] as Step[]).map((s) => (
                <span
                  key={s}
                  className={`h-1 flex-1 rounded-full transition-colors duration-500 ${
                    s === "email" || step === "code" ? "bg-gold" : "bg-white/15"
                  }`}
                />
              ))}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {step === "email" ? (
                <motion.form
                  key="email"
                  onSubmit={sendCode}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  transition={{ duration: 0.25 }}
                >
                  <p className="mt-4 text-sm leading-relaxed text-snow/65">
                    Saisis ton adresse e-mail (n&apos;importe laquelle) : on t&apos;envoie un code à 6 chiffres pour
                    découvrir ta mission. Utilise toujours la même ensuite.
                  </p>
                  <label htmlFor="email" className="sr-only">
                    Adresse e-mail
                  </label>
                  <motion.input
                    ref={inputRef}
                    id="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    animate={error ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
                    transition={{ duration: 0.4 }}
                    placeholder="prenom@exemple.fr"
                    className={`mt-5 text-base ${inputCls}`}
                  />
                  <div className="min-h-6 pt-2" aria-live="polite">
                    {error && <p className="text-center text-sm text-crimson-light">{error}</p>}
                  </div>
                  <PrimaryButton disabled={loading || !email.includes("@")}>
                    {loading ? "Envoi en cours…" : "Recevoir mon code par e-mail ✉️"}
                  </PrimaryButton>
                  <button
                    type="button"
                    onClick={() => goTo("code")}
                    className="mt-3 w-full py-2 text-sm text-snow/50 transition hover:text-snow"
                  >
                    J&apos;ai déjà un code
                  </button>
                </motion.form>
              ) : (
                <motion.form
                  key="code"
                  onSubmit={verify}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 30 }}
                  transition={{ duration: 0.25 }}
                >
                  <p className="mt-4 text-sm leading-relaxed text-snow/65">
                    {sentTo ? (
                      <>
                        Code envoyé à <strong className="text-snow">{sentTo}</strong>. Pense à regarder dans les spams.
                        {firstTime && " Une fois validée, cette adresse sera associée à ton prénom."}
                      </>
                    ) : (
                      "Saisis le code que tu as reçu par e-mail ou que l'organisateur t'a transmis."
                    )}
                  </p>
                  {devCode && (
                    <p className="mt-3 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-center text-xs text-gold-light">
                      Mode démo (e-mail non configuré) · code : <strong className="font-mono text-sm">{devCode}</strong>
                    </p>
                  )}
                  <label htmlFor="code" className="sr-only">
                    Code
                  </label>
                  <motion.input
                    ref={inputRef}
                    id="code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    animate={error ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
                    transition={{ duration: 0.4 }}
                    inputMode={sentTo ? "numeric" : "text"}
                    autoComplete="one-time-code"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={12}
                    placeholder={sentTo ? "123456" : "123456 ou ABC-123"}
                    className={`mt-5 text-center font-mono text-2xl tracking-[0.4em] ${inputCls}`}
                  />
                  <div className="min-h-6 pt-2" aria-live="polite">
                    {error && <p className="text-center text-sm text-crimson-light">{error}</p>}
                  </div>
                  <PrimaryButton disabled={loading || code.replace(/[^A-Z0-9]/gi, "").length < 6}>
                    {loading ? "Vérification…" : "Découvrir ma mission 🎁"}
                  </PrimaryButton>
                  <div className="mt-3 flex justify-between gap-2 text-sm">
                    <button type="button" onClick={() => goTo("email")} className="py-2 text-snow/50 transition hover:text-snow">
                      ← Changer d&apos;adresse
                    </button>
                    {sentTo && (
                      <button
                        type="button"
                        onClick={() => sendCode()}
                        disabled={cooldown > 0 || loading}
                        className="py-2 text-gold/80 transition hover:text-gold disabled:text-snow/30"
                      >
                        {cooldown > 0 ? `Renvoyer (${cooldown} s)` : "Renvoyer le code"}
                      </button>
                    )}
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            <button type="button" onClick={onClose} className="mt-1 w-full py-2 text-sm text-snow/40 transition hover:text-snow">
              Ce n&apos;est pas moi
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

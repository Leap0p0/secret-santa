"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatDateTime, formatEuros } from "@/lib/format";
import type { AdminState } from "@/lib/types";

interface GeneratedCode {
  id: number;
  name: string;
  code: string;
}

const RESET_PHRASE = "REINITIALISER";

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function EmailField({
  value,
  disabled,
  onSave,
}: {
  value: string | null;
  disabled: boolean;
  onSave: (email: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(value ?? "");
  const [saved, setSaved] = useState(false);
  useEffect(() => setDraft(value ?? ""), [value]);
  const dirty = draft.trim().toLowerCase() !== (value ?? "");

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (await onSave(draft)) {
          setSaved(true);
          setTimeout(() => setSaved(false), 1500);
        }
      }}
      className="flex w-full gap-2"
    >
      <input
        type="email"
        inputMode="email"
        autoCapitalize="none"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="libre · associée à la 1re connexion"
        className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/30 px-3 py-1.5 text-sm text-snow outline-none placeholder:text-snow/30 focus:border-gold/70"
      />
      <button
        disabled={disabled || !dirty}
        className="rounded-lg bg-snow/90 px-3 py-1.5 text-xs font-semibold text-night transition hover:bg-gold-light disabled:bg-white/10 disabled:text-snow/50"
      >
        {saved ? "✓" : value && !draft.trim() ? "Libérer" : "Enregistrer"}
      </button>
    </form>
  );
}

function Card({ title, kicker, children, className = "" }: { title: string; kicker: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`glass rounded-3xl p-5 sm:p-7 ${className}`}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold sm:text-[11px]">{kicker}</p>
      <h2 className="mt-1 font-display text-2xl font-semibold text-snow">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function AdminDashboard({ initial }: { initial: AdminState }) {
  const router = useRouter();
  const [state, setState] = useState<AdminState>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [codes, setCodes] = useState<GeneratedCode[] | null>(null);
  const [confirmDraw, setConfirmDraw] = useState(false);
  const [confirmCodes, setConfirmCodes] = useState(false);
  const [resetText, setResetText] = useState("");
  const [budget, setBudget] = useState(String(initial.budget));
  const [date, setDate] = useState(toLocalInput(initial.exchangeAt));
  const [copied, setCopied] = useState<number | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  const notify = (kind: "ok" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4000);
  };

  const call = useCallback(
    async (key: string, url: string, body?: unknown): Promise<Record<string, unknown> | null> => {
      setBusy(key);
      try {
        const res = await fetch(url, {
          method: body === undefined ? "GET" : "POST",
          headers: { "Content-Type": "application/json" },
          body: body === undefined ? undefined : JSON.stringify(body),
          cache: "no-store",
        });
        const data = await res.json();
        if (res.status === 401) {
          router.refresh();
          return null;
        }
        if (!res.ok) {
          notify("error", data.error ?? "Erreur inattendue.");
          return null;
        }
        return data;
      } catch {
        notify("error", "Connexion impossible.");
        return null;
      } finally {
        setBusy(null);
      }
    },
    [router],
  );

  // Rafraîchit régulièrement « qui a découvert son résultat ».
  useEffect(() => {
    const t = setInterval(async () => {
      const res = await fetch("/api/admin/state", { cache: "no-store" }).catch(() => null);
      if (res?.ok) setState(await res.json());
    }, 15000);
    return () => clearInterval(t);
  }, []);

  const drawDone = !!state.drawDoneAt;
  const viewedCount = state.participants.filter((p) => p.viewedAt).length;
  const codesCount = state.participants.filter((p) => p.hasCode).length;
  const emailsCount = state.participants.filter((p) => p.email).length;

  async function launchDraw() {
    const data = await call("draw", "/api/admin/draw", {});
    setConfirmDraw(false);
    if (data) {
      setState(data as unknown as AdminState);
      notify("ok", "Tirage effectué et enregistré. Les missions sont prêtes !");
    }
  }

  async function generate(participantId?: number) {
    const data = await call(participantId ? `code-${participantId}` : "codes", "/api/admin/codes", participantId ? { participantId } : {});
    setConfirmCodes(false);
    if (data) {
      const fresh = data.codes as GeneratedCode[];
      setState(data.state as AdminState);
      setCodes((prev) => {
        if (!participantId || !prev) return fresh;
        const others = prev.filter((c) => c.id !== participantId);
        return [...others, ...fresh].sort((a, b) => a.id - b.id);
      });
      notify("ok", participantId ? "Nouveau code généré." : "Codes générés : transmets-les maintenant !");
    }
  }

  async function saveEmail(participantId: number, email: string) {
    const data = await call(`email-${participantId}`, "/api/admin/participants", { participantId, email });
    if (!data) return false;
    setState(data as unknown as AdminState);
    return true;
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const data = await call("settings", "/api/admin/settings", {
      budget: Number(budget.replace(",", ".")),
      exchangeAt: new Date(date).toISOString(),
    });
    if (data) {
      setState(data as unknown as AdminState);
      notify("ok", "Réglages enregistrés.");
    }
  }

  async function reset() {
    const data = await call("reset", "/api/admin/reset", { confirm: resetText });
    if (data) {
      setState(data as unknown as AdminState);
      setResetText("");
      notify("ok", "Tirage réinitialisé. Un nouveau tirage aura lieu à la prochaine connexion.");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  const shareText = (c: GeneratedCode) =>
    `🎅 Secret Santa BTS NDRC 2026\n\nSalut ${c.name} ! Voici ton code personnel : ${c.code}\n👉 ${origin}\n\nMission commerciale confidentielle : ne le partage avec personne 🤫`;

  async function copy(c: GeneratedCode) {
    try {
      await navigator.clipboard.writeText(shareText(c));
      setCopied(c.id);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      notify("error", "Copie impossible : sélectionne le code manuellement.");
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* ---------- En-tête ---------- */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Direction commerciale</p>
          <h1 className="font-display text-4xl font-semibold text-snow sm:text-5xl">Espace organisateur</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/" className="rounded-xl border border-white/15 px-4 py-2 text-sm text-snow/80 hover:text-snow">
            Voir le site
          </Link>
          <button onClick={logout} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-snow/80 hover:text-snow">
            Déconnexion
          </button>
        </div>
      </header>

      {/* ---------- KPIs ---------- */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Tirage", drawDone ? "Effectué" : "En attente"],
          ["Missions vues", `${viewedCount} / ${state.participants.length}`],
          ["Budget", formatEuros(state.budget)],
          ["Connectés", `${emailsCount} / ${state.participants.length}`],
        ].map(([label, value]) => (
          <div key={label} className="glass rounded-2xl p-4">
            <p className="text-[10px] uppercase tracking-[0.22em] text-snow/50">{label}</p>
            <p className="mt-1 font-display text-2xl font-semibold text-gold-light">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
        {/* ---------- Tirage ---------- */}
        <Card kicker="Étape 2" title="Tirage au sort">
          {drawDone ? (
            <div className="rounded-2xl border border-pine-400/40 bg-pine-800/40 p-4">
              <p className="font-semibold text-snow">✅ Tirage effectué le {formatDateTime(state.drawDoneAt!)}</p>
              <p className="mt-1 text-sm text-snow/60">
                Les attributions sont enregistrées dans la base et ne sont visibles par personne ici, même pas par
                l&apos;organisateur.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-snow/65">
                <strong className="text-snow">Automatique :</strong> le tirage se fait tout seul à la première connexion
                d&apos;un participant. Tu peux aussi le lancer maintenant. Le serveur tire au sort (générateur cryptographique) : chaque prof offre à un·e élève et chaque élève à une
                prof, sans échange « en miroir ». Le résultat est enregistré une seule fois.
              </p>

              {confirmDraw ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    onClick={launchDraw}
                    disabled={busy === "draw"}
                    className="flex-1 rounded-2xl bg-gradient-to-r from-crimson to-berry px-5 py-3.5 font-semibold text-snow disabled:opacity-50"
                  >
                    {busy === "draw" ? "Tirage en cours…" : "Oui, lancer définitivement"}
                  </button>
                  <button onClick={() => setConfirmDraw(false)} className="rounded-2xl border border-white/15 px-5 py-3.5 text-snow/80">
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDraw(true)}
                  className="w-full rounded-2xl bg-gradient-to-r from-crimson to-berry px-5 py-3.5 font-semibold text-snow shadow-[0_10px_40px_-10px_rgba(208,36,62,0.8)]"
                >
                  🎲 Lancer le tirage au sort
                </button>
              )}
            </div>
          )}
        </Card>

        {/* ---------- Réglages ---------- */}
        <Card kicker="Paramètres" title="Budget & date d'échange">
          <form onSubmit={saveSettings} className="space-y-4">
            <label className="block">
              <span className="text-sm text-snow/70">Budget par cadeau (€)</span>
              <input
                type="number"
                inputMode="decimal"
                min={1}
                max={1000}
                step={0.5}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-white/15 bg-black/30 px-4 py-3 text-snow outline-none focus:border-gold/70"
              />
            </label>
            <label className="block">
              <span className="text-sm text-snow/70">Date et heure de l&apos;échange</span>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-white/15 bg-black/30 px-4 py-3 text-snow outline-none [color-scheme:dark] focus:border-gold/70"
              />
            </label>
            <button
              disabled={busy === "settings" || !date || !budget}
              className="w-full rounded-2xl bg-snow px-5 py-3 font-semibold text-night transition hover:bg-gold-light disabled:opacity-50"
            >
              {busy === "settings" ? "Enregistrement…" : "Enregistrer"}
            </button>
          </form>
        </Card>
      </div>

      {/* ---------- Participants & codes ---------- */}
      <Card kicker="Étape 1" title="Participants & e-mails">
        <p className="-mt-2 mb-5 text-sm leading-relaxed text-snow/60">
          Rien à faire : sur le site, chacun choisit son prénom, saisit l&apos;adresse e-mail de son choix et reçoit un
          code à 6 chiffres. La première adresse validée est associée au prénom (premier arrivé). Si quelqu&apos;un
          s&apos;est trompé de prénom, efface l&apos;adresse puis « Libérer ». Tu peux aussi pré-remplir les adresses.
          Tu ne vois jamais les codes ; ceux ci-dessous servent seulement de secours.
        </p>
        <AnimatePresence>
          {codes && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6 overflow-hidden rounded-2xl border border-gold/40 bg-gold/10"
            >
              <div className="p-4 sm:p-5">
                <p className="font-semibold text-gold-light">🔑 Codes générés — affichés une seule fois</p>
                <p className="mt-1 text-sm text-snow/70">
                  Envoie chaque code <strong>en message privé</strong> à la bonne personne. Ils ne sont stockés que sous forme
                  chiffrée : si tu fermes cette page, il faudra en régénérer.
                </p>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {codes.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 rounded-xl bg-black/30 p-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-snow/70">{c.name}</p>
                        <p className="select-all font-mono text-xl tracking-[0.2em] text-snow">{c.code}</p>
                      </div>
                      <button
                        onClick={() => copy(c)}
                        className="rounded-lg border border-white/15 px-3 py-2 text-xs text-snow/80 hover:text-snow"
                      >
                        {copied === c.id ? "Copié ✓" : "Copier"}
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(shareText(c))}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-[#1f9d55] px-3 py-2 text-xs font-semibold text-white"
                      >
                        WhatsApp
                      </a>
                    </li>
                  ))}
                </ul>
                <button onClick={() => setCodes(null)} className="mt-4 text-sm text-snow/60 underline underline-offset-4">
                  J&apos;ai transmis tous les codes, masquer
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="overflow-hidden rounded-2xl border border-white/10">
          <ul className="divide-y divide-white/10">
            {state.participants.map((p) => {
              const locked = p.lockedUntil && new Date(p.lockedUntil) > new Date();
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 bg-black/15 px-4 py-3">
                  <div
                    className={`grid h-10 w-10 place-items-center rounded-full font-display text-lg font-semibold ${
                      p.role === "prof" ? "bg-gradient-to-br from-crimson to-berry" : "bg-gradient-to-br from-pine-400 to-pine-800"
                    }`}
                  >
                    {p.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-snow">
                      {p.name}{" "}
                      <span className="text-xs font-normal uppercase tracking-wider text-snow/45">
                        {p.role === "prof" ? "Prof" : "Élève"}
                      </span>
                    </p>
                    <p className="text-xs text-snow/55">
                      {p.hasCode ? `Code de secours généré le ${formatDateTime(p.codeGeneratedAt!)}` : "Pas de code de secours"}
                      {locked && " · 🔒 bloqué (trop d'essais)"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      p.viewedAt ? "bg-pine-600/60 text-snow" : "bg-white/10 text-snow/60"
                    }`}
                  >
                    {p.viewedAt ? `👀 Vu le ${formatDateTime(p.viewedAt)}` : "Pas encore vu"}
                  </span>
                  <button
                    onClick={() => generate(p.id)}
                    disabled={busy !== null}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-snow/80 hover:border-gold/60 hover:text-snow disabled:opacity-50"
                  >
                    {p.hasCode ? "Régénérer le code" : "Code de secours"}
                  </button>
                  <div className="basis-full sm:pl-[3.25rem]">
                    <EmailField value={p.email} disabled={busy !== null} onSave={(email) => saveEmail(p.id, email)} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-4">
          {codesCount > 0 && !confirmCodes ? (
            <button
              onClick={() => setConfirmCodes(true)}
              className="w-full rounded-2xl border border-gold/50 px-5 py-3 font-semibold text-gold-light hover:bg-gold/10"
            >
              Régénérer tous les codes de secours
            </button>
          ) : confirmCodes ? (
            <div className="rounded-2xl border border-gold/40 p-4">
              <p className="text-sm text-snow/75">
                Les anciens codes ne fonctionneront plus et tout le monde sera déconnecté. Continuer ?
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => generate()}
                  disabled={busy === "codes"}
                  className="flex-1 rounded-xl bg-gold px-4 py-2.5 font-semibold text-night disabled:opacity-50"
                >
                  Oui, régénérer
                </button>
                <button onClick={() => setConfirmCodes(false)} className="rounded-xl border border-white/15 px-4 py-2.5 text-snow/80">
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => generate()}
              disabled={busy === "codes"}
              className="w-full rounded-2xl bg-gradient-to-r from-gold-light to-gold px-5 py-3.5 font-semibold text-night disabled:opacity-50"
            >
              {busy === "codes" ? "Génération…" : "🔑 Générer des codes de secours pour tous"}
            </button>
          )}
        </div>
      </Card>

      {/* ---------- Zone sensible ---------- */}
      <Card kicker="Zone sensible" title="Réinitialiser le tirage" className="border-crimson/40!">
        <p className="text-sm leading-relaxed text-snow/65">
          À n&apos;utiliser qu&apos;exceptionnellement (erreur, participant ajouté…). Toutes les attributions et les
          statuts « vu » seront effacés ; un nouveau tirage sera fait automatiquement à la prochaine connexion.
        </p>
        <label className="mt-4 block">
          <span className="text-sm text-snow/70">
            Pour confirmer, tape <strong className="font-mono text-crimson-light">{RESET_PHRASE}</strong>
          </span>
          <input
            value={resetText}
            onChange={(e) => setResetText(e.target.value.toUpperCase())}
            autoComplete="off"
            className="mt-1 w-full rounded-2xl border border-crimson/40 bg-black/30 px-4 py-3 font-mono text-snow outline-none focus:border-crimson"
          />
        </label>
        <button
          onClick={reset}
          disabled={resetText !== RESET_PHRASE || busy === "reset" || !drawDone}
          className="mt-3 w-full rounded-2xl bg-crimson px-5 py-3 font-semibold text-snow transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          {drawDone ? "Réinitialiser le tirage" : "Aucun tirage à réinitialiser"}
        </button>
      </Card>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className={`fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-md rounded-2xl px-5 py-4 text-center text-sm font-semibold shadow-2xl sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 ${
              toast.kind === "ok" ? "bg-pine-600 text-snow" : "bg-crimson text-snow"
            }`}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

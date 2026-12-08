import { generateOtp, hashOtp, normalizeEmail, safeEqual } from "@/lib/crypto";
import { getParticipantRow } from "@/lib/data";
import { errorJson, json, readJson, sameOrigin, serverError } from "@/lib/http";
import { mailConfigured, sendCodeEmail } from "@/lib/mail";
import { db } from "@/lib/supabase";

const OTP_MINUTES = 15;
const RESEND_SECONDS = 60;
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 10;

function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  return `${user.slice(0, 2)}${"•".repeat(Math.max(1, user.length - 2))}@${domain}`;
}

/**
 * Envoie un code à usage unique à l'adresse saisie.
 * N'importe quelle adresse est acceptée pour un prénom encore libre : elle lui sera associée
 * définitivement dès que le code sera validé (premier arrivé). Ensuite, seule cette adresse fonctionne.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorJson("Origine refusée.", 403);
  try {
    const body = await readJson(req);
    const id = Number(body.participantId);
    const email = typeof body.email === "string" ? normalizeEmail(body.email.slice(0, 200)) : "";
    if (!Number.isInteger(id) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return errorJson("Saisis une adresse e-mail valide.");
    }

    const p = await getParticipantRow(id);
    if (!p) return errorJson("Participant inconnu.", 404);

    if (p.locked_until && new Date(p.locked_until) > new Date()) {
      const minutes = Math.ceil((new Date(p.locked_until).getTime() - Date.now()) / 60000);
      return errorJson(`Trop d'essais. Réessaie dans ${minutes} min.`, 429);
    }

    if (p.email) {
      // Prénom déjà associé : seule l'adresse enregistrée fonctionne.
      if (!safeEqual(normalizeEmail(p.email), email)) {
        const attempts = p.failed_attempts + 1;
        const locked = attempts >= MAX_ATTEMPTS;
        await db()
          .from("participants")
          .update({
            failed_attempts: locked ? 0 : attempts,
            locked_until: locked ? new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() : null,
          })
          .eq("id", p.id);
        return errorJson(
          `${p.name} est déjà associé·e à une autre adresse (${maskEmail(p.email)}). Si c'est une erreur, préviens l'organisateur.`,
          401,
        );
      }
    } else {
      // Prénom libre : l'adresse ne doit pas déjà appartenir à quelqu'un d'autre.
      const { data: others, error } = await db().from("participants").select("id, email");
      if (error) throw new Error(error.message);
      const taken = (others as { id: number; email: string | null }[]).some(
        (o) => o.id !== p.id && o.email && normalizeEmail(o.email) === email,
      );
      if (taken) return errorJson("Cette adresse est déjà utilisée par un autre participant.", 409);
    }

    if (p.otp_sent_at) {
      const wait = RESEND_SECONDS - Math.floor((Date.now() - new Date(p.otp_sent_at).getTime()) / 1000);
      if (wait > 0) return errorJson(`Un code vient d'être envoyé. Patiente ${wait} s avant d'en redemander un.`, 429, { retryIn: wait });
    }

    const devMode = !mailConfigured() && process.env.NODE_ENV === "development";
    if (!mailConfigured() && !devMode) {
      return errorJson("L'envoi d'e-mails n'est pas configuré. Préviens l'organisateur.", 503);
    }

    const otp = generateOtp();
    const now = new Date();
    const { error } = await db()
      .from("participants")
      .update({
        otp_hash: hashOtp(p.id, otp),
        otp_email: email,
        otp_expires_at: new Date(now.getTime() + OTP_MINUTES * 60000).toISOString(),
        otp_sent_at: now.toISOString(),
      })
      .eq("id", p.id);
    if (error) throw new Error(error.message);

    const firstTime = !p.email;
    if (devMode) {
      // Développement local sans SMTP : on affiche le code au lieu de l'envoyer.
      console.info(`[dev] Code e-mail pour ${p.name} : ${otp}`);
      return json({ sent: true, to: maskEmail(email), firstTime, retryIn: RESEND_SECONDS, devCode: otp });
    }

    try {
      await sendCodeEmail({ to: email, name: p.name, code: otp, siteUrl: new URL(req.url).origin, minutes: OTP_MINUTES });
    } catch (err) {
      console.error("[mail]", err);
      await db().from("participants").update({ otp_sent_at: null }).eq("id", p.id);
      return errorJson("L'e-mail n'a pas pu être envoyé. Vérifie l'adresse et réessaie.", 502);
    }
    return json({ sent: true, to: maskEmail(email), firstTime, retryIn: RESEND_SECONDS });
  } catch (err) {
    return serverError(err);
  }
}

import { hashOtp, normalizeEmail, safeEqual, verifyCode } from "@/lib/crypto";
import { getParticipantRow } from "@/lib/data";
import { errorJson, json, readJson, sameOrigin, serverError } from "@/lib/http";
import { buildMission } from "@/lib/mission";
import { setParticipantSession } from "@/lib/session";
import { db } from "@/lib/supabase";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 10;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorJson("Origine refusée.", 403);
  try {
    const body = await readJson(req);
    const id = Number(body.participantId);
    const code = typeof body.code === "string" ? body.code.slice(0, 32) : "";
    if (!Number.isInteger(id) || !code) return errorJson("Choisis ton prénom et saisis ton code.");

    const p = await getParticipantRow(id);
    if (!p) return errorJson("Participant inconnu.", 404);

    if (p.locked_until && new Date(p.locked_until) > new Date()) {
      const minutes = Math.ceil((new Date(p.locked_until).getTime() - Date.now()) / 60000);
      return errorJson(`Trop d'essais. Réessaie dans ${minutes} min — la prospection demande de la patience.`, 429);
    }
    const otpValid = !!p.otp_hash && !!p.otp_expires_at && new Date(p.otp_expires_at) > new Date();
    if (!otpValid && !p.code_hash) {
      return errorJson(
        p.otp_hash ? "Ce code a expiré. Demande-en un nouveau par e-mail." : "Demande d'abord ton code par e-mail.",
        403,
      );
    }

    // Code reçu par e-mail (usage unique) ou code personnel généré par l'organisateur.
    const viaOtp = otpValid && safeEqual(hashOtp(p.id, code), p.otp_hash!);
    const viaCode = !viaOtp && !!p.code_hash && verifyCode(p.id, code, p.code_hash);

    if (!viaOtp && !viaCode) {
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
        locked
          ? `Trop d'essais. Accès bloqué ${LOCK_MINUTES} min.`
          : `Code incorrect. Encore ${MAX_ATTEMPTS - attempts} essai(s).`,
        locked ? 429 : 401,
      );
    }

    // Premier code validé : l'adresse utilisée est associée définitivement à ce prénom.
    let bindEmail: string | null = null;
    if (viaOtp && !p.email && p.otp_email) {
      bindEmail = normalizeEmail(p.otp_email);
      const { data: others } = await db().from("participants").select("id, email");
      const taken = (others as { id: number; email: string | null }[] | null)?.some(
        (o) => o.id !== p.id && o.email === bindEmail,
      );
      if (taken) return errorJson("Cette adresse est déjà utilisée par un autre participant.", 409);
    }

    const { error: updateError } = await db()
      .from("participants")
      .update({
        failed_attempts: 0,
        locked_until: null,
        ...(viaOtp ? { otp_hash: null, otp_expires_at: null, otp_email: null } : {}),
        ...(bindEmail ? { email: bindEmail } : {}),
      })
      .eq("id", p.id);
    if (updateError) {
      // Violation de l'index unique : adresse prise entre-temps par quelqu'un d'autre.
      if (updateError.code === "23505") return errorJson("Cette adresse est déjà utilisée par un autre participant.", 409);
      throw new Error(updateError.message);
    }

    await setParticipantSession(p.id, p.session_epoch);
    return json(await buildMission(p));
  } catch (err) {
    return serverError(err);
  }
}

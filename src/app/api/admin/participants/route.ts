import { normalizeEmail } from "@/lib/crypto";
import { getAdminState } from "@/lib/data";
import { errorJson, guardAdmin, json, readJson, serverError } from "@/lib/http";
import { db } from "@/lib/supabase";

/**
 * Modifie ou efface l'adresse associée à un participant.
 * Effacer « libère » le prénom : la prochaine adresse qui valide un code y sera associée.
 * Dans tous les cas, les appareils déjà connectés sont déconnectés.
 */
export async function POST(req: Request) {
  const denied = await guardAdmin(req);
  if (denied) return denied;
  try {
    const body = await readJson(req);
    const id = Number(body.participantId);
    const raw = typeof body.email === "string" ? body.email.slice(0, 200) : "";
    const email = raw.trim() ? normalizeEmail(raw) : null;
    if (!Number.isInteger(id)) return errorJson("Participant introuvable.", 404);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return errorJson("Adresse e-mail invalide.");

    const { error } = await db()
      .from("participants")
      .update({
        email,
        otp_hash: null,
        otp_email: null,
        otp_expires_at: null,
        otp_sent_at: null,
        session_epoch: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) {
      if (error.code === "23505") return errorJson("Cette adresse est déjà associée à un autre participant.", 409);
      throw new Error(error.message);
    }
    return json(await getAdminState());
  } catch (err) {
    return serverError(err);
  }
}

import { generateCode, hashCode } from "@/lib/crypto";
import { getAdminState, getPublicParticipants } from "@/lib/data";
import { errorJson, guardAdmin, json, readJson, serverError } from "@/lib/http";
import { db } from "@/lib/supabase";

/**
 * Génère de nouveaux codes. Ils ne sont renvoyés qu'UNE fois, en clair, à l'admin :
 * la base ne stocke qu'une empreinte HMAC. Régénérer un code déconnecte la personne concernée.
 */
export async function POST(req: Request) {
  const denied = await guardAdmin(req);
  if (denied) return denied;
  try {
    const body = await readJson(req);
    const all = await getPublicParticipants();
    const targets =
      body.participantId === undefined ? all : all.filter((p) => p.id === Number(body.participantId));
    if (targets.length === 0) return errorJson("Participant introuvable.", 404);

    const now = new Date().toISOString();
    const codes: { id: number; name: string; code: string }[] = [];
    for (const p of targets) {
      const code = generateCode();
      const { error } = await db()
        .from("participants")
        .update({
          code_hash: hashCode(p.id, code),
          code_generated_at: now,
          session_epoch: now, // déconnecte les sessions ouvertes avec l'ancien code
          failed_attempts: 0,
          locked_until: null,
        })
        .eq("id", p.id);
      if (error) throw new Error(error.message);
      codes.push({ id: p.id, name: p.name, code });
    }
    return json({ codes, state: await getAdminState() });
  } catch (err) {
    return serverError(err);
  }
}

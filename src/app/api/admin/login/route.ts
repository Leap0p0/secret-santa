import { checkAdminPassword } from "@/lib/crypto";
import { getSettingsRow } from "@/lib/data";
import { errorJson, json, readJson, sameOrigin, serverError } from "@/lib/http";
import { setAdminSession } from "@/lib/session";
import { db } from "@/lib/supabase";

const MAX_ATTEMPTS = 8;
const LOCK_MINUTES = 5;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorJson("Origine refusée.", 403);
  if (!process.env.ADMIN_PASSWORD) return errorJson("ADMIN_PASSWORD n'est pas configuré sur le serveur.", 500);
  try {
    const settings = await getSettingsRow();
    if (settings.admin_locked_until && new Date(settings.admin_locked_until) > new Date()) {
      return errorJson("Trop de tentatives. Réessaie dans quelques minutes.", 429);
    }

    const body = await readJson(req);
    const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";

    if (!checkAdminPassword(password)) {
      const attempts = settings.admin_failed_attempts + 1;
      const locked = attempts >= MAX_ATTEMPTS;
      await db()
        .from("settings")
        .update({
          admin_failed_attempts: locked ? 0 : attempts,
          admin_locked_until: locked ? new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() : null,
        })
        .eq("id", true);
      await new Promise((r) => setTimeout(r, 600)); // ralentit le brute-force
      return errorJson("Mot de passe incorrect.", 401);
    }

    if (settings.admin_failed_attempts > 0) {
      await db().from("settings").update({ admin_failed_attempts: 0, admin_locked_until: null }).eq("id", true);
    }
    await setAdminSession();
    return json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}

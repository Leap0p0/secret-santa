import { getAdminState, getPublicParticipants } from "@/lib/data";
import { computeDraw } from "@/lib/draw";
import { errorJson, guardAdmin, json, serverError } from "@/lib/http";
import { db } from "@/lib/supabase";

export async function POST(req: Request) {
  const denied = await guardAdmin(req);
  if (denied) return denied;
  try {
    const pairs = computeDraw(await getPublicParticipants());
    // L'insertion et la vérification « une seule fois » se font dans une transaction Postgres.
    const { error } = await db().rpc("save_draw", { pairs });
    if (error) {
      if (error.message.includes("DRAW_ALREADY_DONE")) return errorJson("Le tirage a déjà été effectué.", 409);
      throw new Error(error.message);
    }
    // On ne renvoie JAMAIS les paires : seulement l'état mis à jour.
    return json(await getAdminState());
  } catch (err) {
    return serverError(err);
  }
}

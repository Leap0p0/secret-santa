import { getAdminState } from "@/lib/data";
import { errorJson, guardAdmin, json, readJson, serverError } from "@/lib/http";
import { db } from "@/lib/supabase";

const RESET_PHRASE = "REINITIALISER";

export async function POST(req: Request) {
  const denied = await guardAdmin(req);
  if (denied) return denied;
  try {
    const body = await readJson(req);
    if (body.confirm !== RESET_PHRASE) {
      return errorJson(`Pour confirmer, tape exactement « ${RESET_PHRASE} ».`);
    }
    const { error } = await db().rpc("reset_draw");
    if (error) throw new Error(error.message);
    return json(await getAdminState());
  } catch (err) {
    return serverError(err);
  }
}

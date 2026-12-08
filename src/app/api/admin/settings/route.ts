import { getAdminState } from "@/lib/data";
import { errorJson, guardAdmin, json, readJson, serverError } from "@/lib/http";
import { db } from "@/lib/supabase";

export async function POST(req: Request) {
  const denied = await guardAdmin(req);
  if (denied) return denied;
  try {
    const body = await readJson(req);
    const update: Record<string, unknown> = {};

    if (body.budget !== undefined) {
      const budget = Math.round(Number(body.budget) * 100) / 100;
      if (!Number.isFinite(budget) || budget < 1 || budget > 1000) {
        return errorJson("Le budget doit être compris entre 1 € et 1000 €.");
      }
      update.budget_eur = budget;
    }
    if (body.exchangeAt !== undefined) {
      const date = new Date(String(body.exchangeAt));
      if (Number.isNaN(date.getTime())) return errorJson("Date d'échange invalide.");
      update.exchange_at = date.toISOString();
    }
    if (Object.keys(update).length === 0) return errorJson("Rien à modifier.");

    const { error } = await db().from("settings").update(update).eq("id", true);
    if (error) throw new Error(error.message);
    return json(await getAdminState());
  } catch (err) {
    return serverError(err);
  }
}

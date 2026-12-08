import { getAdminState } from "@/lib/data";
import { guardAdmin, json, serverError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await guardAdmin(req);
  if (denied) return denied;
  try {
    return json(await getAdminState());
  } catch (err) {
    return serverError(err);
  }
}

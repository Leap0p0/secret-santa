import { getParticipantRow } from "@/lib/data";
import { json, serverError } from "@/lib/http";
import { buildMission } from "@/lib/mission";
import { clearParticipantSession, getParticipantSession } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Permet de revenir consulter sa mission sans ressaisir son code (cookie httpOnly signé). */
export async function GET() {
  try {
    const session = await getParticipantSession();
    if (!session) return json({ status: "anonymous" });
    const p = await getParticipantRow(session.id);
    if (!p || new Date(p.session_epoch).getTime() !== new Date(session.epoch).getTime()) {
      await clearParticipantSession();
      return json({ status: "anonymous" });
    }
    return json(await buildMission(p));
  } catch (err) {
    return serverError(err);
  }
}

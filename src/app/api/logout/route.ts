import { json } from "@/lib/http";
import { clearParticipantSession } from "@/lib/session";

export async function POST() {
  await clearParticipantSession();
  return json({ ok: true });
}

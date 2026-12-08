import "server-only";
import { getPublicParticipants, getPublicSettings, getReceiverName, markViewed, type ParticipantRow } from "./data";
import { computeDraw } from "./draw";
import { db } from "./supabase";
import type { MissionResponse } from "./types";

/**
 * Tirage automatique : s'il n'a pas encore eu lieu, il est effectué pour TOUT le monde
 * à la première connexion d'un participant. La fonction Postgres save_draw garantit qu'il
 * n'a lieu qu'une seule fois, même si deux personnes se connectent à la même seconde.
 */
async function ensureDraw() {
  const pairs = computeDraw(await getPublicParticipants());
  const { error } = await db().rpc("save_draw", { pairs });
  if (error && !error.message.includes("DRAW_ALREADY_DONE")) throw new Error(error.message);
}

export async function buildMission(p: ParticipantRow): Promise<MissionResponse> {
  let settings = await getPublicSettings();
  if (!settings.drawDone) {
    await ensureDraw();
    settings = await getPublicSettings();
  }
  const participant = { id: p.id, name: p.name, role: p.role };
  const receiver = settings.drawDone ? await getReceiverName(p.id) : null;
  if (!receiver) {
    return { status: "pending", participant, budget: settings.budget, exchangeAt: settings.exchangeAt };
  }
  await markViewed(p.id);
  return { status: "ready", participant, receiver, budget: settings.budget, exchangeAt: settings.exchangeAt };
}

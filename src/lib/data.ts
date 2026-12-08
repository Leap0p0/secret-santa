import "server-only";
import { db } from "./supabase";
import type { AdminState, PublicParticipant, PublicSettings, Role } from "./types";

interface SettingsRow {
  budget_eur: number | string;
  exchange_at: string;
  draw_done_at: string | null;
  admin_failed_attempts: number;
  admin_locked_until: string | null;
}

export interface ParticipantRow {
  id: number;
  name: string;
  role: Role;
  email: string | null;
  code_hash: string | null;
  code_generated_at: string | null;
  otp_hash: string | null;
  otp_expires_at: string | null;
  otp_sent_at: string | null;
  otp_email: string | null;
  session_epoch: string;
  viewed_at: string | null;
  failed_attempts: number;
  locked_until: string | null;
}

function fail(context: string, error: { message: string } | null): never {
  console.error(`[supabase] ${context}:`, error?.message);
  throw new Error(`Erreur base de données (${context}).`);
}

export async function getSettingsRow(): Promise<SettingsRow> {
  const { data, error } = await db().from("settings").select("*").eq("id", true).single();
  if (error || !data) fail("settings", error);
  return data as SettingsRow;
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const s = await getSettingsRow();
  return { budget: Number(s.budget_eur), exchangeAt: s.exchange_at, drawDone: !!s.draw_done_at };
}

export async function getPublicParticipants(): Promise<PublicParticipant[]> {
  const { data, error } = await db().from("participants").select("id, name, role").order("id");
  if (error || !data) fail("participants", error);
  // Liste blanche explicite : seuls ces 3 champs peuvent partir vers le navigateur.
  return (data as PublicParticipant[]).map(({ id, name, role }) => ({ id, name, role }));
}

export async function getParticipantRow(id: number): Promise<ParticipantRow | null> {
  const { data, error } = await db().from("participants").select("*").eq("id", id).maybeSingle();
  if (error) fail("participant", error);
  return (data as ParticipantRow) ?? null;
}

/** Le nom de la personne à qui `giverId` offre un cadeau. Uniquement appelé après authentification. */
export async function getReceiverName(giverId: number): Promise<string | null> {
  const { data, error } = await db()
    .from("assignments")
    .select("receiver:participants!assignments_receiver_id_fkey(name)")
    .eq("giver_id", giverId)
    .maybeSingle();
  if (error) fail("assignment", error);
  const receiver = (data as { receiver: { name: string } | { name: string }[] | null } | null)?.receiver;
  if (!receiver) return null;
  return Array.isArray(receiver) ? (receiver[0]?.name ?? null) : receiver.name;
}

export async function markViewed(id: number) {
  const { error } = await db()
    .from("participants")
    .update({ viewed_at: new Date().toISOString() })
    .eq("id", id)
    .is("viewed_at", null);
  if (error) fail("viewed", error);
}

export async function getAdminState(): Promise<AdminState> {
  const [settings, { data, error }] = await Promise.all([
    getSettingsRow(),
    db().from("participants").select("*").order("id"),
  ]);
  if (error || !data) fail("admin participants", error);
  return {
    budget: Number(settings.budget_eur),
    exchangeAt: settings.exchange_at,
    drawDoneAt: settings.draw_done_at,
    // Volontairement AUCUNE information sur les attributions : l'admin participe peut-être aussi.
    participants: (data as ParticipantRow[]).map((p) => ({
      id: p.id,
      name: p.name,
      role: p.role,
      email: p.email,
      hasCode: !!p.code_hash,
      codeGeneratedAt: p.code_generated_at,
      viewedAt: p.viewed_at,
      lockedUntil: p.locked_until,
    })),
  };
}

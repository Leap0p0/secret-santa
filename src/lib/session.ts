import "server-only";
import { cookies } from "next/headers";
import { adminPasswordFingerprint, readToken, signToken } from "./crypto";

const PARTICIPANT_COOKIE = "ss_participant";
const ADMIN_COOKIE = "ss_admin";

const PARTICIPANT_TTL = 1000 * 60 * 60 * 24 * 60; // 60 jours : on revient voir sa mission
const ADMIN_TTL = 1000 * 60 * 60 * 8; // 8 heures

const baseCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

interface ParticipantToken {
  kind: "participant";
  sub: number;
  v: string; // session_epoch du participant : le changer déconnecte tous ses appareils
  exp: number;
}

interface AdminToken {
  kind: "admin";
  pw: string;
  exp: number;
}

export async function setParticipantSession(id: number, epoch: string) {
  const exp = Date.now() + PARTICIPANT_TTL;
  const token = signToken({ kind: "participant", sub: id, v: epoch, exp } satisfies ParticipantToken);
  (await cookies()).set(PARTICIPANT_COOKIE, token, { ...baseCookie, maxAge: PARTICIPANT_TTL / 1000 });
}

export async function getParticipantSession(): Promise<{ id: number; epoch: string } | null> {
  const token = readToken<ParticipantToken>((await cookies()).get(PARTICIPANT_COOKIE)?.value);
  if (!token || token.kind !== "participant" || typeof token.sub !== "number") return null;
  return { id: token.sub, epoch: token.v };
}

export async function clearParticipantSession() {
  (await cookies()).delete(PARTICIPANT_COOKIE);
}

export async function setAdminSession() {
  const exp = Date.now() + ADMIN_TTL;
  const token = signToken({ kind: "admin", pw: adminPasswordFingerprint(), exp } satisfies AdminToken);
  (await cookies()).set(ADMIN_COOKIE, token, { ...baseCookie, sameSite: "strict", maxAge: ADMIN_TTL / 1000 });
}

export async function isAdmin(): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD) return false;
  const token = readToken<AdminToken>((await cookies()).get(ADMIN_COOKIE)?.value);
  return !!token && token.kind === "admin" && token.pw === adminPasswordFingerprint();
}

export async function clearAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

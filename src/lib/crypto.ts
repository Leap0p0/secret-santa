import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("SESSION_SECRET doit contenir au moins 32 caractères.");
  }
  return s;
}

function hmac(data: string): Buffer {
  return createHmac("sha256", secret()).update(data).digest();
}

export function safeEqual(a: string | Buffer, b: string | Buffer): boolean {
  const ba = Buffer.isBuffer(a) ? a : Buffer.from(a);
  const bb = Buffer.isBuffer(b) ? b : Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

// ---------- Codes personnels --------------------------------------------

// Pas de 0/O, 1/I/L : lisible sur un téléphone, impossible à confondre.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateCode(): string {
  let raw = "";
  for (let i = 0; i < 6; i++) raw += ALPHABET[randomInt(ALPHABET.length)];
  return `${raw.slice(0, 3)}-${raw.slice(3)}`;
}

/** Code à usage unique envoyé par e-mail : 6 chiffres, facile à taper sur un téléphone. */
export function generateOtp(): string {
  return String(randomInt(1_000_000)).padStart(6, "0");
}

export function hashOtp(participantId: number, otp: string): string {
  return hmac(`otp:${participantId}:${normalizeCode(otp)}`).toString("hex");
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashCode(participantId: number, code: string): string {
  return hmac(`code:${participantId}:${normalizeCode(code)}`).toString("hex");
}

export function verifyCode(participantId: number, code: string, storedHash: string): boolean {
  return safeEqual(hashCode(participantId, code), storedHash);
}

// ---------- Jetons de session signés -------------------------------------

export function signToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = hmac(`token:${body}`).toString("base64url");
  return `${body}.${sig}`;
}

export function readToken<T extends { exp: number }>(token: string | undefined): T | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = hmac(`token:${body}`).toString("base64url");
  if (!safeEqual(sig, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as T;
    if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Empreinte courte du mot de passe admin : le changer invalide les sessions admin. */
export function adminPasswordFingerprint(): string {
  return hmac(`adminpw:${process.env.ADMIN_PASSWORD ?? ""}`).toString("base64url").slice(0, 16);
}

export function checkAdminPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  // On compare des HMAC de longueur fixe pour ne rien révéler de la longueur.
  return safeEqual(hmac(`pw:${input}`), hmac(`pw:${expected}`));
}

import "server-only";
import { NextResponse } from "next/server";
import { isAdmin } from "./session";

export function json<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function errorJson(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return json({ error: message, ...extra }, status);
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Refuse les requêtes POST venant d'un autre site (protection CSRF en plus des cookies SameSite). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // navigateurs anciens / requêtes same-origin sans en-tête
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function guardAdmin(req: Request) {
  if (!sameOrigin(req)) return errorJson("Origine refusée.", 403);
  if (!(await isAdmin())) return errorJson("Session administrateur requise.", 401);
  return null;
}

export function serverError(err: unknown) {
  console.error(err);
  return errorJson("Le serveur a rencontré un problème. Réessaie dans un instant.", 500);
}

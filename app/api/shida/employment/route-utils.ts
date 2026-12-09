import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { personalRequestOrigin } from "../../../lib/personal-request-origin";
import { EmploymentApiError } from "../../../services/shida/employment-client";
import {TEST_MARKETPLACE_COOKIE, TEST_MARKETPLACE_MODE} from "../../../lib/test-marketplace";

export const EMPLOYMENT_SESSION_COOKIE = "shida_dashboard_session";
export const PERSONAL_SESSION_COOKIE = "nihiloba_personal_session";
export const PRIVATE_HEADERS = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache", Vary: "Cookie, Origin", "X-Robots-Tag": "noindex, nofollow, noarchive" };

export async function employmentToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(PERSONAL_SESSION_COOKIE)?.value ?? jar.get(EMPLOYMENT_SESSION_COOKIE)?.value ?? null;
}

// Non-credential, per-login binding. Never use it as authorization or an owner ID.
export function personalSessionBinding(token: string): string {
  return createHash("sha256").update(`nihiloba-personal-editor:${token}`).digest("hex");
}

export async function migrateEmploymentToken(token: string): Promise<void> {
  if (!(await cookies()).get(PERSONAL_SESSION_COOKIE)) await setEmploymentToken(token);
}

export async function setEmploymentToken(token: string): Promise<void> {
  const jar = await cookies();
  for (const name of [TEST_MARKETPLACE_COOKIE, TEST_MARKETPLACE_MODE]) jar.set(name, "", {httpOnly:name===TEST_MARKETPLACE_COOKIE, secure:process.env.NODE_ENV==="production", sameSite:"strict", path:"/", maxAge:0});
  jar.set(PERSONAL_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/shida",
    maxAge: 60 * 60 * 24 * 7,
    priority: "high",
  });
  jar.set(EMPLOYMENT_SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/shida/employment", maxAge: 0 });
}

export async function clearEmploymentToken(): Promise<void> {
  for (const name of [TEST_MARKETPLACE_COOKIE, TEST_MARKETPLACE_MODE]) (await cookies()).set(name, "", {httpOnly:name===TEST_MARKETPLACE_COOKIE, secure:process.env.NODE_ENV==="production", sameSite:"strict", path:"/", maxAge:0});
  (await cookies()).set(PERSONAL_SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/shida", maxAge: 0 });
  (await cookies()).set(EMPLOYMENT_SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/shida/employment", maxAge: 0 });
}

export function privateEmploymentJson(value: unknown, status = 200): Response {
  return Response.json(value, { status, headers: PRIVATE_HEADERS });
}

export function assertEmploymentSameOrigin(request: Request): Response | null {
  return personalRequestOrigin(request) ? null : privateEmploymentJson({ error: { code: "forbidden" } }, 403);
}

export async function employmentRequestBody(request: Request, maximum = 4096): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (!Number.isFinite(length) || length < 0 || length > maximum) return null;
  try {
    const reader = request.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > maximum) { await reader.cancel(); return null; }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch { return null; }
}

export function employmentError(error: unknown): Response {
  if (error instanceof EmploymentApiError) {
    const status = error.status >= 400 && error.status < 600 ? error.status : 500;
    return privateEmploymentJson({ error: { code: error.code } }, status);
  }
  return privateEmploymentJson({ error: { code: "api_unavailable" } }, 503);
}

export function validApplicationReference(value: string): boolean {
  return /^APP_[A-Za-z0-9_-]{4,76}$/.test(value);
}

import { cookies } from "next/headers";
import { personalRequestOrigin } from "../../../../../lib/personal-request-origin";
import { PERSONAL_SESSION_COOKIE, PRIVATE_HEADERS, personalSessionBinding } from "../../../employment/route-utils";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path?: string[] }> };
const fail = (status: number) => Response.json({ detail: "support_unavailable" }, { status, headers: PRIVATE_HEADERS });
async function handle(request: Request, context: Context) {
  const path = ((await context.params).path ?? []).join("/");
  const reference = "SCT_[A-Za-z0-9_-]{1,100}";
  const allowed = request.method === "GET" ? path === "" || path === "questions" || new RegExp(`^questions/${reference}$`).test(path) || new RegExp(`^${reference}$`).test(path)
    : request.method === "POST" && (path === "" || path === "shop-report" || path === "apartment-report" || path === "profile-report" || path === "questions" || new RegExp(`^questions/${reference}/(reply|close|reopen|read)$`).test(path) || new RegExp(`^${reference}/(reply|close|reopen|read)$`).test(path));
  const query = new URL(request.url).searchParams;
  const validQuery = !query.size || (request.method === "GET" && ["", "questions"].includes(path)
    && [...query.keys()].every(key=>key==="page" || (path==="" && key==="status"))
    && (!query.has("page") || /^[1-9][0-9]{0,3}$/.test(query.get("page")??""))
    && (!query.has("status") || ["all","active","closed"].includes(query.get("status")??""))
    && [...new Set(query.keys())].every(key=>query.getAll(key).length===1));
  if (!allowed || !validQuery) return fail(404);
  if (request.headers.get("sec-fetch-site") === "cross-site") return fail(403);
  const origin = personalRequestOrigin(request);
  if (request.method !== "GET" && !origin) return fail(403);
  const token = (await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{20,256}$/.test(token) || request.headers.get("x-shida-session") !== personalSessionBinding(token)) return fail(401);
  let body: string | undefined;
  if (request.method !== "GET") {
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return fail(415);
    const reader = request.body?.getReader(); const chunks: Uint8Array[] = []; let size = 0;
    if (reader) for (;;) {
      const {done, value} = await reader.read(); if (done) break;
      size += value.byteLength; if (size > 20000) { await reader.cancel(); return fail(413); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    body = new TextDecoder().decode(bytes);
    try { const value = JSON.parse(body); if (!value || typeof value !== "object" || Array.isArray(value)) return fail(422); } catch { return fail(422); }
  }
  try {
    const base = new URL(process.env.SHIDA_API_BASE_URL ?? "https://api.nihiloba.com");
    if (base.protocol !== "https:" || base.username || base.password) return fail(503);
    const response = await fetch(new URL(`/api/dashboard/personal/support${path ? `/${path}` : ""}${query.size?`?${query}`:""}`, base.origin), {
      method: request.method, body, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(12000),
      headers: { Accept: "application/json", "Content-Type": "application/json", Cookie: `shida_dashboard_session=${token}`, ...(origin ? {Origin: origin} : {}) },
    });
    if (!response.ok) return fail(response.status >= 400 && response.status < 600 ? response.status : 502);
    const data = await response.json();
    if (path === "profile-report") {
      if (data?.status !== "persisted" || typeof data.reference !== "string" || !/^SCT_[A-Za-z0-9_-]{1,100}$/.test(data.reference)) return fail(502);
      return Response.json({reference: data.reference, status: data.status}, {headers: PRIVATE_HEADERS});
    }
    return Response.json(data, {headers: PRIVATE_HEADERS});
  } catch { return fail(503); }
}
export const GET = handle;
export const POST = handle;

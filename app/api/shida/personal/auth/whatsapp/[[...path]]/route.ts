import { cookies } from "next/headers";
import { acceptsAdultDeclaration } from "../../../../../../lib/registration/eligibility";
import { personalRequestOrigin } from "../../../../../../lib/personal-request-origin";
import { registrationProxySource } from "../../../../../../lib/registration/source-proxy";
import { clearEmploymentToken, privateEmploymentJson, setEmploymentToken } from "../../../../employment/route-utils";

export const dynamic = "force-dynamic";
const CHALLENGE_COOKIE = "nihiloba_personal_challenge";
const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/api/shida" };
const reference = /^DWC_[A-Za-z0-9_-]{8,100}$/;
const secret = /^[A-Za-z0-9_-]{32,128}$/;
type Context = { params: Promise<{ path?: string[] }> };

function upstreamCookie(response: Response, name: string): string | null {
  for (const line of response.headers.getSetCookie()) {
    const pair = line.split(";", 1)[0];
    if (pair.startsWith(`${name}=`)) {
      const value = pair.slice(name.length + 1);
      if (secret.test(value)) return value;
    }
  }
  return null;
}

async function handle(request: Request, context: Context) {
  const publicOrigin = personalRequestOrigin(request, true);
  if (!publicOrigin)
    return privateEmploymentJson({ error: { code: "forbidden" } }, 403);
  const segments = (await context.params).path ?? [];
  const registration = segments[0] === "registration";
  const path = registration ? segments.slice(1) : segments;
  const create = !path.length && request.method === "POST";
  if (registration && create && !acceptsAdultDeclaration(request.headers.get("x-shida-eligibility"))) return privateEmploymentJson({error:{code:"eligibility_required"}},422);
  const language = request.headers.get("x-shida-language") ?? "fr";
  if (create && !["fr","en","ln","sw"].includes(language)) return privateEmploymentJson({error:{code:"invalid_language"}},422);
  const cancel = path.length === 1 && reference.test(path[0]) && request.method === "DELETE";
  const status = path.length === 1 && reference.test(path[0]) && request.method === "GET";
  const resume = registration && path.length === 1 && path[0] === "resume" && request.method === "GET";
  const exchange = path.length === 2 && reference.test(path[0]) && path[1] === "session" && request.method === "POST";
  if (!create && !cancel && !status && !resume && !exchange || new URL(request.url).search) return privateEmploymentJson({ error: { code: "not_found" } }, 404);
  const jar = await cookies();
  const clear = () => jar.set(CHALLENGE_COOKIE, "", { ...options, maxAge: 0 });
  const [ref, deadline, verifier] = (jar.get(CHALLENGE_COOKIE)?.value ?? "").split(".");
  if (cancel) {
    // An obsolete tab must not erase the binding created by a newer attempt.
    if (ref === path[0]) clear();
    return privateEmploymentJson({ status: "cancelled" });
  }
  if (!create && ((!resume && ref !== path[0]) || !reference.test(ref ?? "") || !secret.test(verifier ?? "") || !(Number(deadline) > Date.now())))
    return privateEmploymentJson({ error: { code: "expired" } }, 404);
  let codeBody: string | undefined;
  if (exchange) {
    try {
      const reader = request.body?.getReader();
      if (!reader) throw new Error();
      const chunks: Uint8Array[] = []; let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 128) { await reader.cancel(); throw new Error(); }
        chunks.push(value);
      }
      const raw = new Uint8Array(size); let offset = 0;
      for (const chunk of chunks) { raw.set(chunk, offset); offset += chunk.length; }
      const data = JSON.parse(new TextDecoder().decode(raw));
      if (!data || Array.isArray(data) || Object.keys(data).some(key=>key!=="code" && !(registration && key==="expected_phone")) || typeof data.code !== "string" || !/^[0-9]{6}$/.test(data.code)) throw new Error();
      if(data.expected_phone!==undefined && (typeof data.expected_phone!=="string" || !/^\+[1-9][0-9]{7,14}$/.test(data.expected_phone)))throw new Error();
      codeBody = JSON.stringify({ code: data.code,...(data.expected_phone?{expected_phone:data.expected_phone}:{}) });
    } catch { return privateEmploymentJson({ error: { code: "invalid_code" } }, 422); }
  }
  try {
    const origin = new URL(process.env.SHIDA_API_BASE_URL ?? "https://api.nihiloba.com");
    if (origin.protocol !== "https:" || origin.username || origin.password) throw new Error();
    const endpoint = registration && (create || exchange || resume) ? "registration/challenge" : "auth/whatsapp-challenge";
    const suffix = resume ? `/${ref}/resume` : path.length ? `/${path.join("/")}` : "";
    const source = registration && (create || resume) && process.env.REGISTRATION_PROXY_SECRET
      ? registrationProxySource(request, process.env.REGISTRATION_PROXY_SECRET) : null;
    const response = await fetch(`${origin.origin}/api/dashboard/${endpoint}${suffix}`, {
      method: request.method, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000),
      ...(exchange ? { body: codeBody } : {}),
      headers: { Accept: "application/json", Origin: publicOrigin,
        ...(source ? {"X-Shida-Registration-Proxy":source} : {}),
        ...(create ? { "X-Shida-Language":language, ...(registration ? {"X-Shida-Eligibility":request.headers.get('x-shida-eligibility')!} : {}) } : {}),
        ...(exchange ? { "Content-Type": "application/json" } : {}),
        ...(!create ? { Cookie: `shida_dashboard_challenge=${verifier}` } : {}) },
    });
    if (!response.ok) {
      const error=await response.json().catch(()=>null);
      return privateEmploymentJson({ error: { code: registration && exchange && error?.detail==="phone_mismatch" ? "phone_mismatch" : exchange && response.status === 400 ? "invalid_code" : response.status === 429 ? "rate_limited" : response.status === 404 ? "expired" : response.status === 409 ? "cancelled" : "unavailable" } }, response.status >= 400 ? response.status : 502);
    }
    const data = await response.json();
    if (resume) {
      const expires=Date.parse(data.expires_at);
      if (data.challenge_ref!==ref || !["pending","verified"].includes(data.status) ||
          !["fr","en","ln","sw"].includes(data.language) || !Number.isFinite(expires) ||
          expires<=Date.now() || expires>Number(deadline)) throw new Error();
      // The reference comes from our HttpOnly cookie, never browser storage/input.
      // Resuming cannot issue or extend either a challenge cookie or a session.
      return privateEmploymentJson({status:data.status,challenge_ref:ref,expires_at:data.expires_at,language:data.language});
    }
    if (create) {
      const binding = upstreamCookie(response, "shida_dashboard_challenge");
      const expires = Date.parse(data.expires_at);
      const link = new URL(data.whatsapp_url);
      if (!reference.test(data.challenge_ref) || !binding || !Number.isFinite(expires) || expires <= Date.now() || link.protocol !== "https:" || link.hostname !== "wa.me" || link.port || link.username || link.password || !/^\/[0-9]+$/.test(link.pathname)) throw new Error();
      await clearEmploymentToken();
      jar.set(CHALLENGE_COOKIE, `${data.challenge_ref}.${expires}.${binding}`, { ...options, maxAge: Math.min(600, Math.ceil((expires - Date.now()) / 1000)) });
      return privateEmploymentJson({ challenge_ref: data.challenge_ref, expires_at: data.expires_at, whatsapp_url: data.whatsapp_url }, 201);
    }
    if (exchange) {
      const token = upstreamCookie(response, "shida_dashboard_session");
      if (!token || (registration ? data.verified !== true : data.authenticated !== true)) throw new Error();
      await setEmploymentToken(token); clear();
      return privateEmploymentJson(registration ? { verified: true } : { authenticated: true });
    }
    if (!["pending", "verified", "expired", "cancelled"].includes(data.status)) throw new Error();
    return privateEmploymentJson({ status: data.status, ...(data.reason === "onboarding_required" ? { reason: "onboarding_required" } : {}) });
  } catch { return privateEmploymentJson({ error: { code: "unavailable" } }, 503); }
}
export const POST = handle;
export const GET = handle;
export const DELETE = handle;

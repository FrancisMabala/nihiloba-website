import {cookies} from "next/headers";
import {personalRequestOrigin} from "../../../../../lib/personal-request-origin";
import {PUBLIC_PROFILE_IMAGE_LIMIT, PUBLIC_PROFILE_IMAGE_TYPES, publicProfileAssetRef, publicProfileAvatarPath, publicProfileRef, publicProfileRequirements} from "../../../../../lib/public-profile-browser";
import {PERSONAL_SESSION_COOKIE, PRIVATE_HEADERS, personalSessionBinding} from "../../../employment/route-utils";

export const dynamic = "force-dynamic";

type Context = {params: Promise<{path?: string[]}>};
const API = "/api/dashboard/personal/public-profile";
const allowedKeys = new Set([
  "expected_revision", "expected_profile_ref", "display_name", "introduction", "public_city",
  "consent_version", "consent_accepted", "avatar_asset_ref", "confirm_avatar_removal",
]);
const errors = new Set([
  "origin_invalid", "session_required", "unavailable", "stale", "avatar_unavailable",
  "avatar_too_large", "avatar_type_invalid", "invalid_input", "name_invalid", "name_reserved",
  "consent_required", "avatar_invalid", "avatar_removal_confirmation_required", "avatar_rate_limited", "avatar_retry",
].map(code => "public_profile_" + code));

function fail(status: number, code = "unavailable") {
  return Response.json({detail: {code: "public_profile_" + code}}, {status, headers: PRIVATE_HEADERS});
}

async function boundedBytes(message: Request | Response, maximum: number, signal: AbortSignal) {
  if (Number(message.headers.get("content-length")) > maximum) {
    void message.body?.cancel().catch(() => {});
    return null;
  }
  const reader = message.body?.getReader();
  const cancel = () => { void reader?.cancel().catch(() => {}); };
  const chunks: Uint8Array[] = [];
  let length = 0;
  signal.addEventListener("abort", cancel, {once: true});
  try {
    if (signal.aborted) cancel();
    signal.throwIfAborted();
    while (reader) {
      const part = await reader.read();
      signal.throwIfAborted();
      if (part.done) break;
      length += part.value.byteLength;
      if (length > maximum) {
        cancel();
        return null;
      }
      chunks.push(part.value);
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    reader?.releaseLock();
  }
  return new Uint8Array(Buffer.concat(chunks)).buffer;
}

function decode(bytes: ArrayBuffer | null) {
  if (!bytes) return null;
  try { return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes)); }
  catch { return null; }
}

function maybeText(value: unknown) {
  return typeof value === "string" ? value : null;
}

function projectOwner(value: Record<string, unknown> | null) {
  if (!value || !Number.isSafeInteger(value.revision) || !Array.isArray(value.missing_requirements)) return null;
  const missing = value.missing_requirements;
  if (missing.some(requirement => !publicProfileRequirements.includes(requirement))) return null;
  const accountRef = maybeText(value.account_ref);
  if (!accountRef || !/^[A-Za-z0-9_-]{1,120}$/.test(accountRef)) return null;
  const ref = maybeText(value.profile_ref);
  if (ref === null ? value.profile_ref !== null || value.revision !== 0
    : !publicProfileRef.test(ref) || Number(value.revision) < 1) return null;
  const asset = value.avatar && typeof value.avatar === "object" && "asset_ref" in value.avatar
    ? maybeText(value.avatar.asset_ref) : null;
  const avatar = asset && publicProfileAssetRef.test(asset)
    ? {asset_ref: asset, url: publicProfileAvatarPath(asset)} : null;
  const member = maybeText(value.member_since);
  const memberSince = member && /^\d{4}-(?:0[1-9]|1[0-2])$/.test(member) ? member : null;
  const preview = value.preview && typeof value.preview === "object" ? value.preview as Record<string, unknown> : null;
  const verification = preview?.verification && typeof preview.verification === "object"
    ? preview.verification as Record<string, unknown> : null;
  return {
    account_ref: accountRef, profile_ref: ref, revision: value.revision,
    display_name: maybeText(value.display_name), introduction: maybeText(value.introduction), public_city: maybeText(value.public_city),
    consent_version: maybeText(value.consent_version), consented: value.consented === true,
    phone_verified: value.phone_verified === true, email_verified: typeof value.email_verified === "boolean" ? value.email_verified : null,
    member_since: memberSince, avatar,
    missing_requirements: publicProfileRequirements.filter(requirement => missing.includes(requirement)),
    preview: ref && preview?.profile_ref === ref && value.consented === true ? {
      profile_ref: ref, display_name: maybeText(preview.display_name),
      introduction: maybeText(preview.introduction), public_city: maybeText(preview.public_city),
      member_since: memberSince, avatar: preview.avatar && avatar ? {url: avatar.url} : null,
      verification: {
        ...(verification?.phone_verified === true ? {phone_verified: true} : {}),
        ...(verification?.email_verified === true ? {email_verified: true} : {}),
      },
    } : null,
  };
}

async function handle(request: Request, context: Context) {
  const path = (await context.params).path ?? [];
  const method = request.method;
  const baseRoute = path.length === 0 && ["GET", "PUT", "DELETE"].includes(method);
  const upload = method === "POST" && path.length === 1 && path[0] === "avatar";
  const image = method === "GET" && path.length === 2 && path[0] === "avatar" && publicProfileAssetRef.test(path[1]);
  const query = new URL(request.url).searchParams;
  if ((!baseRoute && !upload && !image) || (!upload && query.size)) return fail(404);
  if (upload) {
    const revision = query.get("expected_revision");
    const ref = query.get("expected_profile_ref");
    if (!revision || !/^(?:0|[1-9]\d{0,15})$/.test(revision) ||
        query.size !== (ref === null ? 1 : 2) ||
        (revision === "0" ? ref !== null : !ref || !publicProfileRef.test(ref))) return fail(422, "invalid_input");
  }
  const origin = personalRequestOrigin(request, true);
  if (!origin) return fail(400, "origin_invalid");
  const token = (await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{20,256}$/.test(token) ||
      request.headers.get("X-Shida-Session") !== personalSessionBinding(token)) return fail(401, "session_required");

  try {
    const headers = new Headers({Accept: image ? "image/jpeg" : "application/json", Cookie: "shida_dashboard_session=" + token, Origin: origin});
    const base = new URL(process.env.SHIDA_API_BASE_URL ?? "https://api.nihiloba.com");
    if (base.protocol !== "https:" || base.username || base.password) return fail(503);
    let contentType: string | undefined;
    if (method === "PUT" || upload) {
      contentType = request.headers.get("content-type") ?? "";
      if (upload ? !PUBLIC_PROFILE_IMAGE_TYPES.includes(contentType)
        : !/^application\/json(?:;\s*charset=utf-8)?$/i.test(contentType)) return fail(415, upload ? "avatar_type_invalid" : "invalid_input");
    }
    if (upload) {
      if (Number(request.headers.get("content-length")) > PUBLIC_PROFILE_IMAGE_LIMIT) return fail(413, "avatar_too_large");
      // Validate the canonical owner session before reading the large body. The
      // subsequent upload still authorizes independently after this read ends.
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(12000)]);
      const admission = await fetch(new URL(API, base.origin), {
        method: "GET", headers: new Headers(headers), cache: "no-store", redirect: "manual", signal,
      });
      if (admission.status !== 200) {
        void admission.body?.cancel().catch(() => {});
        if (admission.status === 401) return fail(401, "session_required");
        return fail(admission.status === 409 ? 409 : 503);
      }
      if (!projectOwner(decode(await boundedBytes(admission, 16384, signal)))) return fail(502);
    }
    const readSignal = AbortSignal.any([request.signal, AbortSignal.timeout(upload ? 30000 : 12000)]);
    let body: ArrayBuffer | undefined;
    if (method === "DELETE") {
      const match = request.headers.get("if-match");
      if (!match || !/^"PPR_[a-f0-9]{32}:[1-9]\d{0,15}"$/.test(match) ||
          !await boundedBytes(request, 0, readSignal)) return fail(422, "invalid_input");
      headers.set("If-Match", match);
    }
    if (contentType) {
      const bytes = await boundedBytes(request, upload ? PUBLIC_PROFILE_IMAGE_LIMIT : 8192, readSignal);
      if (!bytes) return fail(413, upload ? "avatar_too_large" : "invalid_input");
      if (!upload) {
        const data = decode(bytes);
        if (!data || typeof data !== "object" || Array.isArray(data) ||
            Object.keys(data).some(key => !allowedKeys.has(key))) return fail(422, "invalid_input");
      }
      body = bytes;
      headers.set("Content-Type", contentType);
    }
    const url = new URL(image ? "/api/assets/" + path[1] : API + (upload ? "/avatar" : ""), base.origin);
    if (upload) url.search = query.toString();
    const upstreamSignal = AbortSignal.any([request.signal, AbortSignal.timeout(upload || image ? 30000 : 12000)]);
    const upstream = await fetch(url, {
      method, headers, body, redirect: "manual", cache: "no-store",
      signal: upstreamSignal,
    });
    const status = upstream.status;
    if (!upstream.ok) {
      const error = decode(await boundedBytes(upstream, 8192, upstreamSignal));
      const code = error?.detail?.code;
      if (status === 401) return fail(401, "session_required");
      return Response.json({detail: {code: errors.has(code) ? code : "public_profile_unavailable"}},
        {status: status >= 400 && status < 600 ? status : 502, headers: PRIVATE_HEADERS});
    }
    if (method === "DELETE") return status === 204 ? new Response(null, {status, headers: PRIVATE_HEADERS}) : fail(502);
    if (image) {
      if (status !== 200 || upstream.headers.get("content-type")?.split(";")[0] !== "image/jpeg") {
        void upstream.body?.cancel().catch(() => {});
        return fail(502);
      }
      const bytes = await boundedBytes(upstream, PUBLIC_PROFILE_IMAGE_LIMIT, upstreamSignal);
      if (!bytes?.byteLength) return fail(502);
      return new Response(bytes, {headers: {...PRIVATE_HEADERS, "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff"}});
    }
    const data = decode(await boundedBytes(upstream, 16384, upstreamSignal));
    if (upload) return status === 201 && typeof data?.asset_ref === "string" && publicProfileAssetRef.test(data.asset_ref)
      ? Response.json({asset_ref: data.asset_ref}, {status, headers: PRIVATE_HEADERS}) : fail(502);
    const owner = projectOwner(data);
    return status === 200 && owner ? Response.json(owner, {headers: PRIVATE_HEADERS}) : fail(502);
  } catch {
    return fail(503);
  }
}

export const GET = handle;
export const PUT = handle;
export const POST = handle;
export const DELETE = handle;

import {PUBLIC_PROFILE_IMAGE_LIMIT} from "./public-profile-browser";

export async function relayProfileAvatar(path: string, request: Request, responseHeaders: HeadersInit, authority?: {token: string; origin: string}) {
  const fail = (status: number) => new Response(null, {status, headers: responseHeaders});
  try {
    const base = new URL(process.env.SHIDA_API_BASE_URL ?? "https://api.nihiloba.com");
    if (base.protocol !== "https:" || base.username || base.password) return fail(503);
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(15000)]);
    const response = await fetch(new URL(path, base.origin), {
      cache: "no-store", redirect: "manual", signal,
      headers: {Accept: "image/jpeg", ...(authority ? {Cookie: "shida_dashboard_session=" + authority.token, Origin: authority.origin} : {})},
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      return fail(response.status === 429 || response.status >= 500 ? 503 : 404);
    }
    if (response.status !== 200 || response.headers.get("content-type")?.split(";")[0] !== "image/jpeg" ||
        Number(response.headers.get("content-length")) > PUBLIC_PROFILE_IMAGE_LIMIT || !response.body) {
      void response.body?.cancel().catch(() => {});
      return fail(502);
    }
    const reader = response.body.getReader();
    const cancel = () => { void reader.cancel().catch(() => {}); };
    const chunks: Uint8Array[] = [];
    let length = 0;
    signal.addEventListener("abort", cancel, {once: true});
    try {
      if (signal.aborted) cancel();
      signal.throwIfAborted();
      for (;;) {
        const next = await reader.read();
        signal.throwIfAborted();
        if (next.done) break;
        length += next.value.byteLength;
        if (length > PUBLIC_PROFILE_IMAGE_LIMIT) {
          cancel();
          return fail(502);
        }
        chunks.push(next.value);
      }
    } finally {
      signal.removeEventListener("abort", cancel);
      reader.releaseLock();
    }
    const bytes = new Uint8Array(Buffer.concat(chunks, length));
    if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) return fail(502);
    const headers = new Headers(responseHeaders);
    headers.set("Content-Type", "image/jpeg");
    headers.set("X-Content-Type-Options", "nosniff");
    return new Response(bytes, {headers});
  } catch { return fail(503); }
}

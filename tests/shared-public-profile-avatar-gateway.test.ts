import {afterEach, beforeEach, expect, it, vi} from "vitest";
import {GET as getPublic} from "../app/api/shida/wenze-seller-avatar/[[...path]]/route";
import {GET as getPrivate} from "../app/api/shida/personal/shared-profile-avatar/[[...path]]/route";
import {POST as report} from "../app/api/shida/personal/support/[[...path]]/route";
import {PERSONAL_SESSION_COOKIE, personalSessionBinding} from "../app/api/shida/employment/route-utils";
import {PUBLIC_PROFILE_IMAGE_LIMIT} from "../app/lib/public-profile-browser";

const token = "profile_avatar_synthetic_session";
const upstream = vi.fn<typeof fetch>();
const ppr = "PPR_" + "a".repeat(32);
const qualifier = "b".repeat(64);
const jpeg = () => new Response(new Uint8Array([255, 216, 255, 217]), {headers: {"Content-Type": "image/jpeg"}});
const scope = (...path: string[]) => ({params: Promise.resolve({path})});
const bound = {"Sec-Fetch-Site": "same-origin", "X-Shida-Session": personalSessionBinding(token)};
const request = (headers: HeadersInit = bound, query = "") => new Request("https://nihiloba.com/api/shida/fixture/" + query, {headers});
vi.mock("next/headers", () => ({cookies: async () => ({get: (name: string) => name === PERSONAL_SESSION_COOKIE ? {value: token} : undefined})}));

beforeEach(() => {
  upstream.mockReset().mockImplementation(async () => jpeg());
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("SHIDA_API_BASE_URL", "https://shared-profile-backend.invalid");
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("relays public bytes without credentials and private bytes only with exact origin and binding", async () => {
  const pub = await getPublic(request({Cookie: "never_forward=private"}), scope(ppr, qualifier));
  expect(pub.status).toBe(200);
  expect(pub.headers.get("cache-control")).toBe("no-store");
  expect(pub.headers.get("x-content-type-options")).toBe("nosniff");
  expect(String(upstream.mock.calls[0][0])).toContain("/api/public/shida/wenze/sellers/" + ppr + "/avatar/" + qualifier);
  expect(new Headers(upstream.mock.calls[0][1]?.headers).has("cookie")).toBe(false);
  expect(upstream.mock.calls[0][1]).toMatchObject({redirect: "manual", cache: "no-store"});
  expect((await getPrivate(request({...bound, "X-Shida-Session": "other"}), scope("meda_listing", "MED_fixture", ppr, qualifier))).status).toBe(401);
  expect((await getPrivate(request({...bound, Origin: "https://elsewhere.invalid"}), scope("meda_listing", "MED_fixture", ppr, qualifier))).status).toBe(403);
  const priv = await getPrivate(request(), scope("meda_listing", "MED_fixture", ppr, qualifier));
  expect(priv.status).toBe(200);
  expect(priv.headers.get("vary")).toBe("Cookie, Origin");
  expect(priv.headers.get("cache-control")).toContain("no-store");
  expect(String(upstream.mock.calls[1][0])).toContain("/api/dashboard/personal/shared-profile/avatar/meda_listing/MED_fixture");
  const headers = new Headers(upstream.mock.calls[1][1]?.headers);
  expect(headers.get("cookie")).toBe("shida_dashboard_session=" + token);
  expect(headers.get("origin")).toBe("https://nihiloba.com");
});

it("rejects malformed paths and never returns redirects, forbidden media or oversized bodies", async () => {
  expect((await getPublic(request({}, "?img=https://external.invalid"), scope(ppr, qualifier))).status).toBe(404);
  expect((await getPrivate(request(), scope("meda_exchange", "MED_wrong_kind", ppr, qualifier))).status).toBe(404);
  expect((await getPrivate(request(), scope("wenze_seller", "MED_fixture", ppr, qualifier))).status).toBe(404);
  expect(upstream).not.toHaveBeenCalled();
  for (const [payload, status] of [
    [new Response(null, {status: 302, headers: {Location: "https://provider.invalid"}}), 404],
    [new Response("<svg/>", {headers: {"Content-Type": "image/svg+xml"}}), 502],
    [new Response("not jpeg", {headers: {"Content-Type": "image/jpeg"}}), 502],
    [new Response(new Uint8Array(PUBLIC_PROFILE_IMAGE_LIMIT + 1), {headers: {"Content-Type": "image/jpeg"}}), 502],
  ] as const) {
    upstream.mockResolvedValueOnce(payload);
    const result = await getPublic(request(), scope(ppr, qualifier));
    expect(result.status).toBe(status);
    expect(result.headers.get("location")).toBeNull();
  }
});

it("sends exact authenticated report source and qualifier to the fixed support action", async () => {
  const body = {source_kind: "meda_listing", source_ref: "MED_fixture", profile_ref: ppr, reason: "inappropriate_image",
    message: "Synthetic report", language: "en", avatar_qualifier: qualifier};
  const reportRequest = (origin: string) => new Request("https://nihiloba.com/api/shida/personal/support/profile-report/", {
    method: "POST", body: JSON.stringify(body), headers: {...bound, Origin: origin, "Content-Type": "application/json"},
  });
  expect((await report(reportRequest("https://elsewhere.invalid"), scope("profile-report"))).status).toBe(403);
  expect(upstream).not.toHaveBeenCalled();
  upstream.mockResolvedValueOnce(Response.json({reference: "SCT_fixture", status: "persisted"}));
  expect((await report(reportRequest("https://nihiloba.com"), scope("profile-report"))).status).toBe(200);
  expect(String(upstream.mock.calls[0][0])).toContain("/api/dashboard/personal/support/profile-report");
  expect(JSON.parse(String(upstream.mock.calls[0][1]?.body))).toEqual(body);
});

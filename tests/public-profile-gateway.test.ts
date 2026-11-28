import {afterEach, beforeEach, expect, it, vi} from "vitest";
import {GET, PUT, DELETE, POST} from "../app/api/shida/personal/public-profile/[[...path]]/route";
import {POST as wenzePost} from "../app/api/shida/personal/wenze/[[...path]]/route";
import {PERSONAL_SESSION_COOKIE, personalSessionBinding} from "../app/api/shida/employment/route-utils";
import {PUBLIC_PROFILE_IMAGE_LIMIT, publicProfileRequest} from "../app/lib/public-profile-browser";

const token = "public_profile_synthetic_session";
const binding = personalSessionBinding(token);
const ref = "PPR_" + "a".repeat(32);
const asset = "PAV_" + "b".repeat(32);
const upstream = vi.fn<typeof fetch>();
let session: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({get: (name: string) => name === PERSONAL_SESSION_COOKIE && session ? {value: session} : undefined}),
}));

const owner = {
  account_ref: "USR_PROFILE_TEST_A", profile_ref: ref, revision: 2,
  display_name: "Public test name", introduction: null, public_city: null,
  avatar: {asset_ref: asset, url: "https://provider.invalid/key"}, consented: true,
  consent_version: "personal-public-profile-v1", phone_verified: true, email_verified: null, member_since: "2026-04",
  missing_requirements: [],
  preview: {
    account_ref: "USR_PROFILE_TEST_A", profile_ref: ref, display_name: "Public test name",
    avatar: {url: "https://provider.invalid/key"}, verification: {phone_verified: true, email_verified: false, proof: "private"},
  },
  private_contact: "private",
};
const context = (...path: string[]) => ({params: Promise.resolve({path})});
const request = (method = "GET", {query = "", body, headers}: {query?: string; body?: BodyInit; headers?: Record<string, string>} = {}) =>
  new Request("https://nihiloba.com/api/shida/personal/public-profile/" + query, {
    method, body, headers: {"X-Shida-Session": binding, "Sec-Fetch-Site": "same-origin",
      ...(method === "GET" ? {} : {Origin: "https://nihiloba.com"}), ...headers},
  });

beforeEach(() => {
  session = token;
  upstream.mockReset().mockImplementation(async () => Response.json(owner));
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("SHIDA_API_BASE_URL", "https://profile-backend.invalid");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

it("requires exact origin, cookie binding and an exact owner route before fetching", async () => {
  expect((await GET(request("GET", {headers: {"X-Shida-Session": "wrong"}}), context())).status).toBe(401);
  expect((await GET(request("GET", {headers: {"Sec-Fetch-Site": "same-site"}}), context())).status).toBe(400);
  expect((await DELETE(request("DELETE", {headers: {Origin: "https://other.invalid"}}), context())).status).toBe(400);
  expect((await GET(request("GET", {query: "?owner=USR_TEST"}), context())).status).toBe(404);
  expect((await GET(request(), context("avatar", "AST_other"))).status).toBe(404);
  expect((await GET(request(), context("avatar", asset, "other"))).status).toBe(404);
  session = undefined;
  expect((await GET(request(), context())).status).toBe(401);
  expect(upstream).not.toHaveBeenCalled();
});

it("allows the private account reference only in the owner projection and strips provider data", async () => {
  const result = await GET(request(), context());
  expect(result.status).toBe(200);
  expect(result.headers.get("cache-control")).toContain("private, no-store");
  expect(result.headers.get("vary")).toBe("Cookie, Origin");
  const dto = await result.json();
  expect(dto.account_ref).toBe(owner.account_ref);
  expect(dto.preview).not.toHaveProperty("account_ref");
  expect(dto.preview.verification).toEqual({phone_verified: true});
  expect(dto.avatar.url).toBe("/api/shida/personal/public-profile/avatar/" + asset + "/");
  expect(dto.preview.avatar).toEqual({url: dto.avatar.url});
  expect(dto.missing_requirements).toEqual([]);
  expect(JSON.stringify(dto)).not.toMatch(/private_contact|provider\.invalid/);
  const [url, options] = upstream.mock.calls[0];
  expect(String(url)).toBe("https://profile-backend.invalid/api/dashboard/personal/public-profile");
  expect(new Headers(options?.headers).get("cookie")).toBe("shida_dashboard_session=" + token);
  expect(new Headers(options?.headers).get("origin")).toBe("https://nihiloba.com");
  expect(options?.redirect).toBe("manual");
});

it("supports a blank profile for exact-actor return without publishing an account reference", async () => {
  upstream.mockResolvedValueOnce(Response.json({...owner, profile_ref: null, revision: 0, avatar: null, preview: null,
    missing_requirements: ["verified_phone", "display_name", "avatar"]}));
  const dto = await (await GET(request(), context())).json();
  expect(dto.account_ref).toBe(owner.account_ref);
  expect(dto.preview).toBeNull();
  expect(dto.missing_requirements).toEqual(["display_name", "avatar", "verified_phone"]);
  upstream.mockResolvedValueOnce(Response.json({...owner, missing_requirements: ["unexpected"]}));
  expect((await GET(request(), context())).status).toBe(502);
});

it("bounds writes and rejects extra authority fields before sending allowed revision-bound changes", async () => {
  const headers = {"Content-Type": "application/json"};
  expect((await PUT(request("PUT", {headers, body: '{"account_ref":"USR_other"}'}), context())).status).toBe(422);
  expect((await PUT(request("PUT", {headers, body: "x".repeat(8193)}), context())).status).toBe(413);
  expect((await DELETE(request("DELETE"), context())).status).toBe(422);
  expect(upstream).not.toHaveBeenCalled();
  const body = JSON.stringify({expected_profile_ref: ref, expected_revision: 2, avatar_asset_ref: null, confirm_avatar_removal: true,
    display_name: "New name", introduction: null, public_city: null, consent_version: "personal-public-profile-v1", consent_accepted: true});
  expect((await PUT(request("PUT", {headers, body}), context())).status).toBe(200);
  expect(new TextDecoder().decode(upstream.mock.calls[0][1]?.body as ArrayBuffer)).toBe(body);
  upstream.mockResolvedValueOnce(new Response(null, {status: 204}));
  expect((await DELETE(request("DELETE", {headers: {"If-Match": '"' + ref + ':2"'}}), context())).status).toBe(204);
  expect(new Headers(upstream.mock.calls[1][1]?.headers).get("if-match")).toBe('"' + ref + ':2"');
});

function streamed(method: string, body: ReadableStream<Uint8Array>, headers: Record<string, string>, signal?: AbortSignal) {
  const query = method === "POST" ? "avatar/?expected_revision=0" : "";
  const init = {method, body, signal, duplex: "half",
    headers: {Origin: "https://nihiloba.com", "X-Shida-Session": binding, ...headers}};
  return new Request("https://nihiloba.com/api/shida/personal/public-profile/" + query, init);
}

it("accepts an empty streamed DELETE and rejects any body bytes", async () => {
  const headers = {"If-Match": '"' + ref + ':2"'};
  const empty = new ReadableStream<Uint8Array>({start(stream) { stream.close(); }});
  const nonempty = new ReadableStream<Uint8Array>({start(stream) { stream.enqueue(new Uint8Array([1])); stream.close(); }});
  expect((await DELETE(streamed("DELETE", nonempty, headers), context())).status).toBe(422);
  expect(upstream).not.toHaveBeenCalled();
  upstream.mockResolvedValueOnce(new Response(null, {status: 204}));
  expect((await DELETE(streamed("DELETE", empty, headers), context())).status).toBe(204);
  expect(upstream.mock.calls[0][1]?.body).toBeUndefined();
});

it.each(["DELETE", "PUT", "POST"] as const)("cancels a hanging %s payload at the body-read deadline", async (method) => {
  const deadline = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout");
  if (method === "POST") timeout.mockReturnValueOnce(new AbortController().signal);
  timeout.mockReturnValueOnce(deadline.signal);
  const cancel = vi.fn();
  const body = new ReadableStream<Uint8Array>({cancel});
  const headers = {"If-Match": '"' + ref + ':2"', "Content-Type": method === "POST" ? "image/jpeg" : "application/json"};
  const response = {DELETE, PUT, POST}[method](streamed(method, body, headers), context(...(method === "POST" ? ["avatar"] : [])));
  deadline.abort();
  expect((await response).status).toBe(503);
  expect(cancel).toHaveBeenCalledOnce();
  expect(upstream).toHaveBeenCalledTimes(method === "POST" ? 1 : 0);
});

it("cancels a body read if its client disconnects", async () => {
  const controller = new AbortController();
  const cancel = vi.fn();
  const body = new ReadableStream<Uint8Array>({cancel});
  const response = PUT(streamed("PUT", body, {"Content-Type": "application/json"}, controller.signal), context());
  controller.abort();
  expect((await response).status).toBe(503);
  expect(cancel).toHaveBeenCalledOnce();
  expect(upstream).not.toHaveBeenCalled();
});

it("uses a fixed raw image upload target, with strict revision queries, MIME and stream limits", async () => {
  const headers = {"Content-Type": "image/png"};
  for (const query of ["?expected_revision=0&expected_revision=0", "?expected_revision=1", "?expected_revision=0&expected_profile_ref=" + ref]) {
    expect((await POST(request("POST", {headers, body: "image", query}), context("avatar"))).status).toBe(422);
  }
  const query = "?expected_revision=2&expected_profile_ref=" + ref;
  expect((await POST(request("POST", {headers: {"Content-Type": "image/svg+xml"}, body: "<svg/>", query}), context("avatar"))).status).toBe(415);
  expect((await POST(request("POST", {headers, body: new Uint8Array(PUBLIC_PROFILE_IMAGE_LIMIT + 1), query}), context("avatar"))).status).toBe(413);
  expect(upstream).toHaveBeenCalledTimes(1);
  upstream.mockResolvedValueOnce(Response.json(owner))
    .mockResolvedValueOnce(Response.json({asset_ref: asset, storage_key: "private"}, {status: 201}));
  const result = await POST(request("POST", {headers, body: "image", query}), context("avatar"));
  expect(result.status).toBe(201);
  expect(await result.json()).toEqual({asset_ref: asset});
  const [url, options] = upstream.mock.calls[2];
  expect(String(url)).toBe("https://profile-backend.invalid/api/dashboard/personal/public-profile/avatar" + query);
  expect(new Headers(options?.headers).get("content-type")).toBe("image/png");
  expect(new TextDecoder().decode(options?.body as ArrayBuffer)).toBe("image");
});

it.each([401, 409, 302])("does not open the upload body when owner admission returns %s", async status => {
  const command = streamed("POST", new ReadableStream<Uint8Array>(), {"Content-Type": "image/jpeg"});
  const read = vi.spyOn(command.body!, "getReader");
  upstream.mockResolvedValueOnce(new Response(null, {status}));
  const response = await POST(command, context("avatar"));
  expect(response.status).toBe(status === 302 ? 503 : status);
  expect(read).not.toHaveBeenCalled();
  expect(upstream).toHaveBeenCalledTimes(1);
  const [target, options] = upstream.mock.calls[0];
  expect(String(target)).toBe("https://profile-backend.invalid/api/dashboard/personal/public-profile");
  expect(options).toMatchObject({method: "GET", redirect: "manual", cache: "no-store"});
  expect(new Headers(options?.headers).get("origin")).toBe("https://nihiloba.com");
  expect(new Headers(options?.headers).get("cookie")).toBe("shida_dashboard_session=" + token);
});

it.each(["deadline", "disconnect"])("does not open the upload body when owner preflight is interrupted by %s", async cause => {
  const controller = new AbortController();
  if (cause === "deadline") vi.spyOn(AbortSignal, "timeout").mockReturnValueOnce(controller.signal);
  const command = streamed("POST", new ReadableStream<Uint8Array>(), {"Content-Type": "image/jpeg"},
    cause === "disconnect" ? controller.signal : undefined);
  const read = vi.spyOn(command.body!, "getReader");
  const cancel = vi.fn();
  upstream.mockImplementationOnce(async () => {
    queueMicrotask(() => controller.abort());
    return new Response(new ReadableStream({cancel}));
  });
  expect((await POST(command, context("avatar"))).status).toBe(503);
  expect(cancel).toHaveBeenCalledOnce();
  expect(read).not.toHaveBeenCalled();
  expect(upstream).toHaveBeenCalledTimes(1);
});

it("redacts upstream errors and allows only the authenticated bounded JPEG response", async () => {
  upstream.mockResolvedValueOnce(Response.json({detail: {code: "public_profile_stale", private: "secret"}}, {status: 409}));
  const stale = await PUT(request("PUT", {headers: {"Content-Type": "application/json"}, body: "{}"}), context());
  expect(stale.status).toBe(409);
  expect(await stale.json()).toEqual({detail: {code: "public_profile_stale"}});
  upstream.mockResolvedValueOnce(new Response(null, {status: 302, headers: {Location: "https://provider.invalid"}}));
  expect((await GET(request(), context("avatar", asset))).status).toBe(502);
  upstream.mockResolvedValueOnce(new Response("<svg/>", {headers: {"Content-Type": "image/svg+xml"}}));
  expect((await GET(request(), context("avatar", asset))).status).toBe(502);
  upstream.mockResolvedValueOnce(new Response(new Uint8Array([255, 216, 255]), {headers: {"Content-Type": "image/jpeg"}}));
  const photo = await GET(request(), context("avatar", asset));
  expect(photo.status).toBe(200);
  expect(photo.headers.get("content-type")).toBe("image/jpeg");
  expect(photo.headers.get("x-content-type-options")).toBe("nosniff");
  expect(String(upstream.mock.calls.at(-1)?.[0])).toBe("https://profile-backend.invalid/api/assets/" + asset);
});

it("uses trailing-slash same-origin requests with session binding and no cache", async () => {
  await publicProfileRequest(binding, "");
  await publicProfileRequest(binding, "/avatar?expected_revision=0", {method: "POST"});
  expect(upstream.mock.calls.map(([url]) => url)).toEqual([
    "/api/shida/personal/public-profile/", "/api/shida/personal/public-profile/avatar/?expected_revision=0",
  ]);
  const options = upstream.mock.calls[1][1];
  expect(options).toMatchObject({cache: "no-store", credentials: "same-origin", redirect: "error"});
  expect(new Headers(options?.headers).get("x-shida-session")).toBe(binding);
});

it.each(["stores/WNZ_fixture/products", "stores/WNZ_fixture/products/WNP_fixture/lifecycle/show",
  "stores/WNZ_fixture/products/WNP_fixture/lifecycle/hide"])("projects completeness errors only on publication mutations: %s", async path => {
  upstream.mockResolvedValueOnce(Response.json({contexts: [{type: "personal", public_ref: "USR_fixture"}]}));
  upstream.mockResolvedValueOnce(Response.json({detail: {code: "public_profile_incomplete",
    missing_requirements: ["verified_phone", "avatar"], account_ref: "private"}}, {status: 409}));
  const command = new Request("https://nihiloba.com/api/shida/personal/wenze/" + path + "/", {
    method: "POST", body: "{}", headers: {Origin: "https://nihiloba.com", "X-Shida-Session": binding, "Content-Type": "application/json"},
  });
  const response = await wenzePost(command, context(...path.split("/")));
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({detail: path.endsWith("/hide") ? "service_unavailable"
    : {code: "public_profile_incomplete", missing_requirements: ["avatar", "verified_phone"]}});
});

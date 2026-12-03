import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const jar = new Map<string, string>();
const set = vi.fn((name: string, value: string) => { if (value) jar.set(name, value); else jar.delete(name); });
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (key: string) => jar.has(key) ? { value: jar.get(key) } : undefined, set }) }));
import { GET, POST, DELETE } from "../app/api/shida/personal/auth/whatsapp/[[...path]]/route";
import { PERSONAL_SESSION_COOKIE } from "../app/api/shida/employment/route-utils";
import { personalLoginCopy } from "../app/lib/personal-login-copy";
const ref = "DWC_isolated_fixture", verifier = "v".repeat(43), token = "s".repeat(43);
const ctx = (path: string[] = []) => ({ params: Promise.resolve({ path }) });
const req = (method: string, origin = "https://nihiloba.com") => new Request("https://nihiloba.com/api/shida/personal/auth/whatsapp/", { method, headers: { origin } });
const codeReq = (value: unknown = { code: "610294" }) => new Request("https://nihiloba.com/api/shida/personal/auth/whatsapp/", { method: "POST", headers: { origin: "https://nihiloba.com", "content-type": "application/json" }, body: JSON.stringify(value) });
function bound() { jar.set("nihiloba_personal_challenge", `${ref}.${Date.now() + 300000}.${verifier}`); }
beforeEach(() => { jar.clear(); set.mockClear(); vi.unstubAllGlobals(); });
afterEach(() => vi.unstubAllEnvs());
describe("Personal WhatsApp restricted gateway", () => {
  it('forwards only a signed edge visitor source for registration',async()=>{
    vi.stubEnv('REGISTRATION_PROXY_SECRET','synthetic-registration-proxy-secret-32-bytes');
    const fetcher=vi.fn(async()=>Response.json({challenge_ref:ref,expires_at:new Date(Date.now()+300000).toISOString(),whatsapp_url:'https://wa.me/243000000000?text=fixture'},{headers:{'set-cookie':`shida_dashboard_challenge=${verifier}; HttpOnly`}}));
    vi.stubGlobal('fetch',fetcher);
    const request=req('POST');request.headers.set('X-Shida-Eligibility','adult-v1');
    request.headers.set('cf-connecting-ip','203.0.113.1');request.headers.set('x-forwarded-for','198.51.100.10');
    expect((await POST(request,ctx(['registration']))).status).toBe(201);
    const options=(fetcher.mock.calls as unknown[][])[0][1] as RequestInit;
    const headers=new Headers(options.headers);
    expect(headers.get('X-Shida-Registration-Proxy')).toMatch(/^v1\.[0-9a-f]{64}\.[0-9]{10}\.[0-9a-f]{64}$/);
  });
  it('rejects absent age confirmation and forwards the exact adult-only marker',async()=>{
    const fetcher=vi.fn(async()=>Response.json({challenge_ref:ref,expires_at:new Date(Date.now()+300000).toISOString(),whatsapp_url:'https://wa.me/243000000000?text=fixture'},{headers:{'set-cookie':`shida_dashboard_challenge=${verifier}; HttpOnly`}}));vi.stubGlobal('fetch',fetcher);
    for(const marker of ['', 'false', 'adult-v2']) {
      const request=req('POST');request.headers.set('X-Shida-Eligibility',marker);
      expect((await POST(request,ctx(['registration']))).status).toBe(422);
    }
    expect(fetcher).not.toHaveBeenCalled();
    const request=req('POST');request.headers.set('X-Shida-Eligibility','adult-v1');
    expect((await POST(request,ctx(['registration']))).status).toBe(201);
    const options=(fetcher.mock.calls as unknown[][])[0][1] as RequestInit;
    expect(new Headers(options.headers).get('X-Shida-Eligibility')).toBe('adult-v1');
  });
  it.each(['fr','en','ln','sw'])('forwards the selected login language %s without accepting identity input',async language=>{
    const fetcher=vi.fn<typeof fetch>(async()=>Response.json({challenge_ref:ref,expires_at:new Date(Date.now()+300000).toISOString(),whatsapp_url:'https://wa.me/243000000000?text=fixture'},{headers:{'set-cookie':`shida_dashboard_challenge=${verifier}; HttpOnly`}}));vi.stubGlobal('fetch',fetcher);
    const request=new Request('https://nihiloba.com/api/shida/personal/auth/whatsapp/',{method:'POST',headers:{origin:'https://nihiloba.com','X-Shida-Language':language}});
    expect((await POST(request,ctx())).status).toBe(201);
    expect(fetcher.mock.calls[0][1]?.headers).toMatchObject({'X-Shida-Language':language,Origin:'https://nihiloba.com'});
  });
  it("forwards an untrusted contact only for registration and preserves mismatch rejection",async()=>{
    bound();const fetcher=vi.fn(async()=>Response.json({detail:"phone_mismatch"},{status:409}));vi.stubGlobal("fetch",fetcher);
    const body={code:"610294",expected_phone:"+243910004001"};
    expect((await POST(codeReq(body),ctx([ref,"session"]))).status).toBe(422);expect(fetcher).not.toHaveBeenCalled();
    const response=await POST(codeReq(body),ctx(["registration",ref,"session"]));
    expect(response.status).toBe(409);expect(await response.json()).toEqual({error:{code:"phone_mismatch"}});
    expect(fetcher).toHaveBeenCalledWith(expect.any(String),expect.objectContaining({body:JSON.stringify(body)}));expect(jar.has(PERSONAL_SESSION_COOKIE)).toBe(false);
  });
  it("registration exchanges only its purpose-bound challenge and never claims full sign-in", async () => {
    bound();
    const fetcher=vi.fn(async()=>Response.json({verified:true},{headers:{"set-cookie":`shida_dashboard_session=${token}; HttpOnly`}}));vi.stubGlobal("fetch",fetcher);
    const response=await POST(codeReq(),ctx(["registration",ref,"session"]));
    expect(response.status).toBe(200);expect(await response.json()).toEqual({verified:true});
    expect(fetcher).toHaveBeenCalledWith(`https://api.nihiloba.com/api/dashboard/registration/challenge/${ref}/session`,expect.any(Object));
  });
  it("forwards public Origin behind the hosting proxy, never its internal URL or spoofed headers", async () => {
    bound();
    const fetcher = vi.fn(async () => Response.json({ status: "pending" })); vi.stubGlobal("fetch", fetcher);
    const request = new Request("http://internal-render:10000/api/shida/personal/auth/whatsapp/", { headers: { origin: "https://nihiloba.com", "x-forwarded-host": "attacker.example" } });
    expect((await GET(request, ctx([ref]))).status).toBe(200);
    expect(fetcher).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ headers: { Accept: "application/json", Origin: "https://nihiloba.com", Cookie: `shida_dashboard_challenge=${verifier}` } }));
  });
  it("creates a fresh attempt after an expired binding through an internal HTTP URL", async () => {
    jar.set("nihiloba_personal_challenge", `${ref}.1.${verifier}`);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ challenge_ref: ref, expires_at: new Date(Date.now() + 300000).toISOString(), whatsapp_url: "https://wa.me/243000000000?text=fixture" }, { headers: { "set-cookie": `shida_dashboard_challenge=${verifier}; HttpOnly` } })));
    expect((await POST(new Request("http://internal-render:10000/api/shida/personal/auth/whatsapp/", { method: "POST", headers: { origin: "https://nihiloba.com" } }), ctx())).status).toBe(201);
    expect(jar.get("nihiloba_personal_challenge")).not.toContain(".1.");
  });
  it("creates without identity or OTP; stores only HttpOnly verifier and preserves exact returned link", async () => {
    const link = "https://wa.me/243000000000?text=SHIDA%20BUSINESS%20LOGIN%20fixture";
    const fetcher = vi.fn(async () => Response.json({ challenge_ref: ref, expires_at: new Date(Date.now() + 300000).toISOString(), whatsapp_url: link, private: "hidden" }, { headers: { "set-cookie": `shida_dashboard_challenge=${verifier}; HttpOnly; Path=/` } })); vi.stubGlobal("fetch", fetcher);
    const result = await POST(req("POST"), ctx()); const body = await result.json();
    expect(result.status).toBe(201); expect(body.whatsapp_url).toBe(link); expect(JSON.stringify(body)).not.toContain(verifier); expect(body.private).toBeUndefined();
    expect(set).toHaveBeenCalledWith("nihiloba_personal_challenge", expect.stringContaining(verifier), expect.objectContaining({ httpOnly: true, sameSite: "lax", path: "/api/shida" }));
    expect(fetcher).toHaveBeenCalledWith("https://api.nihiloba.com/api/dashboard/auth/whatsapp-challenge", expect.objectContaining({ cache: "no-store", redirect: "manual", method: "POST" }));
    expect((fetcher.mock.calls as unknown[][])[0][1]).not.toHaveProperty("body");
    expect(result.headers.get("cache-control")).toContain("private, no-store");
  });
  it.each(["", "https://attacker.example"])("rejects missing/cross-origin %s", async origin => {
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect((await POST(req("POST", origin), ctx())).status).toBe(403); expect(fetcher).not.toHaveBeenCalled();
  });
  it("rejects missing, wrong-reference and expired browser bindings before exchange", async () => {
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect((await POST(codeReq(), ctx([ref, "session"]))).status).toBe(404);
    bound(); expect((await POST(req("POST"), ctx(["DWC_different_fixture", "session"]))).status).toBe(404);
    jar.set("nihiloba_personal_challenge", `${ref}.1.${verifier}`);
    expect((await POST(codeReq(), ctx([ref, "session"]))).status).toBe(404); expect(fetcher).not.toHaveBeenCalled();
  });
  it("forwards only the bound verifier; Backend denies a wrong verifier", async () => {
    bound(); const fetcher = vi.fn(async () => Response.json({}, { status: 404 })); vi.stubGlobal("fetch", fetcher);
    expect((await GET(req("GET"), ctx([ref]))).status).toBe(404);
    expect(fetcher).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ headers: expect.objectContaining({ Cookie: `shida_dashboard_challenge=${verifier}` }) })); expect(jar.has(PERSONAL_SESSION_COOKIE)).toBe(false);
  });
  it.each(["pending", "verified", "expired", "cancelled"])("status %s never creates a session", async status => {
    bound(); vi.stubGlobal("fetch", vi.fn(async () => Response.json({ status, reason: "onboarding_required", phone: "private" })));
    const result = await GET(req("GET"), ctx([ref])); expect(await result.json()).toEqual({ status, reason: "onboarding_required" }); expect(jar.has(PERSONAL_SESSION_COOKIE)).toBe(false);
  });
  it("exchanges once into shared session, clears challenge and prevents duplicate exchange", async () => {
    bound(); const fetcher = vi.fn(async () => Response.json({ authenticated: true, user: { display_name: "Private" } }, { headers: { "set-cookie": `shida_dashboard_session=${token}; Path=/; HttpOnly` } })); vi.stubGlobal("fetch", fetcher);
    expect(await (await POST(codeReq(), ctx([ref, "session"]))).json()).toEqual({ authenticated: true });
    expect(jar.get(PERSONAL_SESSION_COOKIE)).toBe(token); expect(jar.has("nihiloba_personal_challenge")).toBe(false);
    expect((await POST(codeReq(), ctx([ref, "session"]))).status).toBe(404); expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("cancel removes browser binding without fabricating a Backend cancellation endpoint", async () => {
    bound(); const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect((await DELETE(req("DELETE"), ctx(["DWC_obsolete_fixture"]))).status).toBe(200); expect(jar.has("nihiloba_personal_challenge")).toBe(true);
    expect((await DELETE(req("DELETE"), ctx([ref]))).status).toBe(200); expect(jar.has("nihiloba_personal_challenge")).toBe(false); expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([429, 503, 409])("retains safe %s failure without issuing session", async status => {
    bound(); vi.stubGlobal("fetch", vi.fn(async () => Response.json({ detail: "private" }, { status })));
    const result = await POST(codeReq(), ctx([ref, "session"])); expect(result.status).toBe(status); expect(await result.text()).not.toContain("private"); expect(jar.has(PERSONAL_SESSION_COOKIE)).toBe(false);
  });
  it.each([{}, { code: 610294 }, { code: "12345" }, { code: "610294", account_id: 1 }, { code: "x".repeat(300) }])("rejects invalid code input without forwarding or reflecting it", async value => {
    bound(); const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    const result = await POST(codeReq(value), ctx([ref, "session"]));
    expect(result.status).toBe(422); expect(await result.json()).toEqual({ error: { code: "invalid_code" } }); expect(fetcher).not.toHaveBeenCalled();
  });
  it("forwards only the code and permits correction after definite rejection", async () => {
    bound(); const fetcher = vi.fn(async () => Response.json({ detail: "invalid_code" }, { status: 400 })); vi.stubGlobal("fetch", fetcher);
    const result = await POST(codeReq(), ctx([ref, "session"]));
    expect(result.status).toBe(400); expect(await result.json()).toEqual({ error: { code: "invalid_code" } });
    expect(fetcher).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ body: JSON.stringify({ code: "610294" }), headers: expect.objectContaining({ "Content-Type": "application/json" }) }));
    expect(jar.has("nihiloba_personal_challenge")).toBe(true); expect(jar.has(PERSONAL_SESSION_COOKIE)).toBe(false);
  });
  it("has all shared lifecycle labels in EN/FR/LN/SW", () => {
    for (const labels of Object.values(personalLoginCopy)) expect(Object.keys(labels).sort()).toEqual(Object.keys(personalLoginCopy.en).sort());
  });
});

it("requires the registration eligibility declaration before contacting upstream",async()=>{
 const fetcher=vi.fn();vi.stubGlobal("fetch",fetcher);
 const request=new Request("https://nihiloba.com/api/shida/personal/auth/whatsapp/registration/",{method:"POST",headers:{Origin:"https://nihiloba.com"}});
 const result=await POST(request,ctx(["registration"]));
 expect(result.status).toBe(422);expect(fetcher).not.toHaveBeenCalled();
});

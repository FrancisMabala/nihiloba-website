import {beforeEach, afterEach, expect, it, vi} from "vitest";
import {POST} from "../app/api/shida/advice/[action]/route";
const token = "A".repeat(43);
const local = "https://127.0.0.1:3046";
const live = "https://nihiloba.com";
const binding = "__Host-shida_advice_guest=12345678-0000-4000-8000-0123456789ab";
const request = (action:string,origin=local,cookie="",values:Record<string,unknown>={},extra:Record<string,string>={},query="") => {
  const body=JSON.stringify({token,guest_id:"forged",product_ref:"WNP_test",...values});
  return POST(new Request(local+"/api/shida/advice/"+action+"/"+query,{
    method:"POST",headers:{origin,cookie,"sec-fetch-site":"same-origin","content-type":"application/json","content-length":String(Buffer.byteLength(body)),...extra},body,
  }),{params:Promise.resolve({action})});
};
const poll=()=>({responses:["secret"],expires_at:new Date(Date.now()+3600000).toISOString(),
 products:[{title:"A",reference:"WNP_test",available:true,price:200,currency:"CDF",votes:8,image_url:"https://bad.invalid/pixel"},
 {title:"secret",reference:"WNP_two",available:false}]});
beforeEach(()=>{
  vi.stubEnv("SHIDA_LOCAL_ADVICE","synthetic-only");
  vi.stubEnv("RENDER_SERVICE_ID",undefined);
});
afterEach(()=>{ vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
it("blocks cross-origin, unknown routes, unbound responses and nonlocal upstreams",async()=>{
  vi.stubEnv("SHIDA_API_BASE_URL","https://127.0.0.1:8046");
  expect((await request("open","https://unknown.invalid")).status).toBe(403);
  expect((await request("results")).status).toBe(404);
  expect((await request("respond")).status).toBe(403);
  vi.stubEnv("SHIDA_API_BASE_URL","https://example.invalid");
  expect((await request("open")).status).toBe(503);
});
it("only projects public options, binds anonymous response and strips secrets",async()=>{
  vi.stubEnv("SHIDA_API_BASE_URL","https://127.0.0.1:8046");
  const fetcher=vi.fn().mockResolvedValueOnce(Response.json(poll()))
    .mockResolvedValueOnce(Response.json({accepted:true,owner:"secret"}));
  vi.stubGlobal("fetch",fetcher);
  const open=await request("open");
  expect(open.headers.get("cache-control")).toContain("no-store");
  const data=await open.json();
  expect(data.products[0]).toEqual({title:"A",reference:"WNP_test",available:true,price:200,currency:"CDF",image_url:null,number:1});
  expect(data.products[1].title).toBeNull();
  expect(JSON.stringify(data)).not.toContain("secret");
  const cookie=open.headers.get("set-cookie")!;
  for(const field of ["HttpOnly","Secure","SameSite=strict","Path=/"]) expect(cookie).toContain(field);
  const response=await request("respond",undefined,cookie.split(";")[0]+"; unrelated=private");
  expect(await response.json()).toEqual({accepted:true});
  for (const [url,opts] of fetcher.mock.calls) {
    expect(url).not.toContain(token);
    expect(opts.body).not.toContain("forged");
    expect(opts.headers).not.toHaveProperty("cookie");
    expect(opts.redirect).toBe("error");
  }
});
it("pins the production origin and upstream and isolates the local lab",async()=>{
  const send=vi.fn().mockResolvedValueOnce(Response.json(poll()));
  vi.stubGlobal("fetch",send);
  vi.stubEnv("NODE_ENV","production");
  vi.stubEnv("SHIDA_LOCAL_ADVICE","synthetic-only");
  vi.stubEnv("SHIDA_API_BASE_URL","https://127.0.0.1:8046");
  expect((await request("open")).status).toBe(403);
  expect((await request("open",live)).status).toBe(503);
  vi.stubEnv("SHIDA_API_BASE_URL","https://api.nihiloba.com.bad.invalid");
  expect((await request("open",live)).status).toBe(503);
  vi.stubEnv("SHIDA_API_BASE_URL","https://api.nihiloba.com/");
  expect((await request("open",live,"",{},{"sec-fetch-site":"cross-site"})).status).toBe(403);
  expect((await request("open",live,binding)).status).toBe(503);
  vi.stubEnv("SHIDA_LOCAL_ADVICE",undefined);
  vi.stubEnv("RENDER_SERVICE_ID","preview");
  expect((await request("open",live,binding)).status).toBe(503);
  vi.stubEnv("RENDER_SERVICE_ID","srv-dcm60td9el5s7380o04g");
  vi.stubEnv("SHIDA_API_BASE_URL",undefined);
  expect((await request("open",live,binding)).status).toBe(503);
  vi.stubEnv("SHIDA_API_BASE_URL","https://api.nihiloba.com/");
  expect((await request("open",live,binding)).status).toBe(200);
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][0]).toBe("https://api.nihiloba.com/api/public/shida/advice/open");
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({token});
});
it("rejects malformed or oversized submissions before forwarding",async()=>{
  vi.stubEnv("SHIDA_API_BASE_URL","https://127.0.0.1:8046");
  const send=vi.fn();vi.stubGlobal("fetch",send);
  for(const bad of [{token:"x"},{product_ref:"WNZ_other"},{display_name:"B".repeat(61)},{comment:{}},{comment:"x".repeat(401)}])
    expect((await request("respond",local,binding,bad)).status).toBe(400);
  expect((await request("respond",local,binding+"; "+binding)).status).toBe(403);
  expect((await request("open",local,"",{},{},"?code=bad")).status).toBe(403);
  expect((await request("open",local,"",{},{"content-length":"3"})).status).toBe(413);
  expect((await request("open",local,"",{},{"content-type":"text/plain"})).status).toBe(415);
  expect(send).not.toHaveBeenCalled();
});
it.each([404,409,429,500])("forwards no private details on refusal %s",async status=>{
  vi.stubEnv("SHIDA_API_BASE_URL","https://127.0.0.1:8046");
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({detail:"private"},{status})));
  const response=await request("respond",local,binding);
  expect(response.status).toBe(status===500?503:status);
  expect(await response.json()).toEqual({available:false});
  expect(response.headers.get("cache-control")).toContain("no-store");
});
it("rejects stale and duplicate projections",async()=>{
  vi.stubEnv("SHIDA_API_BASE_URL","https://127.0.0.1:8046");
  const bad=poll();
  vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(Response.json({...bad,expires_at:"2020-01-01T00:00:00Z"}))
    .mockResolvedValueOnce(Response.json({...bad,products:[bad.products[0],bad.products[0]]})));
  expect((await request("open")).status).toBe(404);
  expect((await request("open")).status).toBe(502);
});
it("matches the Backend Unicode code point limit for comparison questions",async()=>{
  vi.stubEnv("SHIDA_API_BASE_URL","https://127.0.0.1:8046");
  const question="🎒".repeat(180);
  vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(Response.json({...poll(),question}))
    .mockResolvedValueOnce(Response.json({...poll(),question:question+"x"})));
  expect((await (await request("open")).json()).question).toBe(question);
  expect((await request("open")).status).toBe(502);
});
it("renews the same guest binding for the full lifetime of a new comparison",async()=>{
  vi.stubEnv("SHIDA_API_BASE_URL","https://127.0.0.1:8046");
  vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(Response.json(poll())));
  const open=await request("open",local,binding);
  const cookie=open.headers.get("set-cookie");
  expect(cookie?.split(";")[0]).toBe(binding);
  expect(cookie).toContain("Max-Age=604800");
});

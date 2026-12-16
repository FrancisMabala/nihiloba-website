import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

let storedToken: string | null = null;
const setCookie = vi.fn((name: string, value: string) => { if (name === "shida_dashboard_session") storedToken = value || null; });
vi.mock("next/headers", () => ({ cookies: vi.fn(async () => ({ get: () => storedToken ? { value: storedToken } : undefined, set: setCookie })) }));

import { CandidateApplicationDetailView, CandidateApplicationsView, candidateStatusLabel } from "../app/components/shida/candidate-employment";
import { candidateEmploymentMetadata } from "../app/lib/employment-metadata";
import { parseCandidateApplication } from "../app/services/shida/employment-client";
import { candidateApplicationAction, respondToCandidateInterview } from "../app/services/shida/employment-browser-client";
import type { CandidateInterview } from "../app/services/shida/employment-client";
import type { EmploymentApplicationStatus } from "../app/types/shida-employment";
import { GET as listApplications } from "../app/api/shida/employment/applications/route";
import { GET as getApplication } from "../app/api/shida/employment/applications/[application]/route";
import { GET as getInterview } from "../app/api/shida/employment/applications/[application]/interview/route";
import { POST as respondInterview } from "../app/api/shida/employment/applications/[application]/interview/commands/route";
import { POST as candidateAction } from "../app/api/shida/employment/applications/[application]/actions/route";
import { GET as candidateDocument } from "../app/api/shida/employment/applications/[application]/documents/[kind]/route";
import { GET as interviewList } from "../app/api/shida/employment/interviews/route";
import { POST as verifyCode } from "../app/api/shida/employment/auth/verify-code/route";

const rawApplication = {
  reference: "APP_candidate-safe",
  job_title: "Programme Officer",
  candidate_name: "Private candidate",
  employer_name: "Community Foundation",
  status: "interview_proposed",
  created_at: "2026-08-20T10:00:00Z",
  communication_channel: "whatsapp",
  email_handoff_status: "proposed",
  interview: { date: "2026-09-10", time: "10:00", location: "Online", notes: "Please join on time", meeting_link: null },
  status_history: [
    { status: "received", created_at: "2026-08-20T10:00:00Z", notification_status: "sent", actor_phone: "PRIVATE" },
    { status: "interview_proposed", created_at: "2026-08-27T10:00:00Z", notification_status: "sent" },
  ],
  messages: [{ sender: "other", channel: "whatsapp", message_type: "text", body: "We would like to meet you.", delivery_status: "sent", created_at: "2026-08-27T10:00:00Z", sender_contact: "PRIVATE" }],
  seeker_phone_number: "PRIVATE",
  exact_address: "PRIVATE",
  recruiter_email: "PRIVATE",
};

const application = parseCandidateApplication(rawApplication);

beforeEach(() => { storedToken = null; setCookie.mockClear(); vi.unstubAllGlobals(); });

describe("authenticated candidate Employment UI", () => {
  it("localizes every canonical backend status", () => {
    const statuses: EmploymentApplicationStatus[] = ["received", "under_review", "shortlisted", "interview_proposed", "interview_confirmed", "offered", "hired", "rejected", "withdrawn", "closed"];
    expect(statuses.map((item) => candidateStatusLabel("en", item))).toEqual(["Received", "Under review", "Shortlisted", "Interview proposed", "Interview confirmed", "Offered", "Hired", "Rejected", "Withdrawn", "Closed"]);
    expect(statuses.map((item) => candidateStatusLabel("fr", item))).toContain("Entretien confirmé");
  });

  it("renders compact application summaries and the French canonical route", () => {
    const html = renderToStaticMarkup(<CandidateApplicationsView locale="fr" applications={[application]}/>);
    expect(html).toContain("Programme Officer");
    expect(html).toContain("/fr/shida/mes-candidatures/APP_candidate-safe");
    expect(html).toContain("Entretien proposé");
  });

  it("renders the private timeline and messages while interview details load", () => {
    const html = renderToStaticMarkup(<CandidateApplicationDetailView locale="en" application={application}/>);
    expect(html).toContain("Status timeline");
    expect(html).toContain("We would like to meet you.");
    expect(html).toContain("Interview proposal");
    expect(html).not.toContain("existing SHIDA recruitment conversation");
    expect(html).not.toContain("Accept interview");
    expect(html).not.toContain("Withdraw application");
    expect(html).not.toContain("PRIVATE");
  });

  it("links only the public organisation card in an incoming SHIDA message", () => {
    function renderPhone(phone:string,sender="other"){
      const message={...rawApplication.messages[0],sender,channel:"web",message_type:"organization_contact",
        signature:{text:"",contacts:{phone}}};
      const candidate=parseCandidateApplication(parseCandidateApplication({...rawApplication,messages:[message]}));
      return renderToStaticMarkup(<CandidateApplicationDetailView locale="en" application={candidate}/>);
    }
    const html=renderPhone("+243810000321");
    expect(html).toContain('href="https://wa.me/243810000321"');
    expect(html).toContain('referrerPolicy="no-referrer"');
    for(const value of ["", "+243810000321?text=data", "https://example.test", "+0123456789"]){
      expect(renderPhone(value)).not.toContain("wa.me/");
    }
    expect(renderPhone("+243810000321","you")).not.toContain("wa.me/");
  });

  it("renders the approved private message signature once after both response parsers", () => {
    const logo = `https://api.nihiloba.com/api/public/shida/businesses/BUS_example/media/logo/OPM_${"a".repeat(32)}`;
    const signature = {text:"Recruitment team", logo:{url:logo}, contacts:{email:"jobs@example.test"}};
    const message = {...rawApplication.messages[0], body:"We would like to meet you.\n\nRecruitment team", signature};
    const candidate = parseCandidateApplication(parseCandidateApplication({...rawApplication,messages:[message]}));
    const html = renderToStaticMarkup(<CandidateApplicationDetailView locale="en" application={candidate}/>);
    expect(html.match(/Recruitment team/g)).toHaveLength(1);
    expect(html).toContain(logo);
    expect(html).toContain("jobs@example.test");
    const denied = parseCandidateApplication({...rawApplication,messages:[{...message,sender:"you"},
      {...message,signature:{...signature,logo:{url:"https://example.test/track"}}}]});
    expect(denied.messages[0].signature).toBeUndefined();
    expect(denied.messages[1].signature?.logo).toBeNull();
  });

  it('renders candidate Web actions and submitted documents only from the private projection',()=>{
    const active=parseCandidateApplication({...rawApplication,revision:2,
      documents:{cv:'/api/assets/AST_TEST123',motivation_letter:null,diploma:'/api/assets/AST_DIPLOMA'},
      actions:{direct_contact_channels:['whatsapp','email'],reply:true,withdraw:true,legacy_interview_accept:false,follow_up:{can_request:true,eligible_at:'2026-12-10T10:00:00Z',outstanding:false,reason:null}}});
    const html=renderToStaticMarkup(<CandidateApplicationDetailView locale="fr" application={active}/>);
    expect(html).toContain('Votre message');
    expect(html).toContain('Retirer mon accord');
    expect(html).toContain('WhatsApp · E-mail');
    expect(html).toContain('Demander des nouvelles');
    expect(html).toContain('Retirer ma candidature');
    expect(html).toContain('/documents/cv');
    expect(html).toContain('/documents/diploma');
    expect(html).not.toContain('AST_TEST123');
    expect(html).not.toContain('AST_DIPLOMA');
    expect(html).not.toContain('PRIVATE');
  });

  it("renders a professional empty state without fabricating profiles", () => {
    const html = renderToStaticMarkup(<CandidateApplicationsView locale="en" applications={[]}/>);
    expect(html).toContain("no applications");
    expect(html).toContain("/shida/emplois");
  });

  it("strictly discards contact, address and actor fields from backend payloads", () => {
    const serialized = JSON.stringify(application);
    expect(serialized).not.toContain("seeker_phone_number");
    expect(serialized).not.toContain("exact_address");
    expect(serialized).not.toContain("actor_phone");
    expect(serialized).not.toContain("sender_contact");
    expect(serialized).not.toContain("candidate_name");
  });

  it("marks candidate pages noindex with no private metadata", () => {
    const metadata = candidateEmploymentMetadata("en", true);
    expect(metadata.robots).toMatchObject({ index: false, follow: false, noarchive: true });
    expect(JSON.stringify(metadata)).not.toContain(application.reference);
    expect(JSON.stringify(metadata)).not.toContain(application.job_title);
  });
});

describe('candidate C04 private actions',()=>{
 const params={params:Promise.resolve({application:'APP_candidate-safe'})};
 const action=(origin:string,body:unknown)=>new Request('https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/actions',{
  method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body),
 });
 it('requires session and same-origin action, and rejects an unconfirmed withdrawal',async()=>{
  const body={action:'withdraw',expected_revision:2,idempotency_key:'safe-operation-key',confirmed:true};
  expect((await candidateAction(action('https://nihiloba.com',body),params)).status).toBe(401);
  storedToken='opaque_session_token_safe';
  expect((await candidateAction(action('https://attacker.invalid',body),params)).status).toBe(403);
  expect((await candidateAction(action('https://nihiloba.com',{...body,confirmed:false}),params)).status).toBe(422);
 });
 it('revokes external consent separately without withdrawing the application',async()=>{
  storedToken='opaque_session_token_safe';
  const fetcher=vi.fn<typeof fetch>().mockResolvedValue(Response.json({saved:true}));
  vi.stubGlobal('fetch',fetcher);
  const body={action:'revoke_contact',expected_revision:2,idempotency_key:'safe-operation-key',confirmed:true};
  expect((await candidateAction(action('https://nihiloba.com',{...body,confirmed:false}),params)).status).toBe(422);
  expect(fetcher).not.toHaveBeenCalled();
  expect((await candidateAction(action('https://nihiloba.com',body),params)).status).toBe(200);
  expect(JSON.parse(String(fetcher.mock.calls.at(-1)?.[1]?.body))).toEqual(body);
 });
 it('relays a Web reply and suppresses backend private fields in the response',async()=>{
  storedToken='opaque_session_token_safe';
  const fetcher=vi.fn(async(_input:RequestInfo|URL)=>new Response(JSON.stringify({created:true,private_phone:'PRIVATE'}),{status:200}));
  vi.stubGlobal('fetch',fetcher);
  const result=await candidateAction(action('https://nihiloba.com',{action:'reply',expected_revision:2,idempotency_key:'safe-operation-key',body:'Hello'}),params);
  expect(result.status).toBe(200);
  expect(await result.json()).toEqual({saved:true});
  expect(fetcher.mock.calls.at(-1)?.[0]).toContain('/actions');
 });
 it('gates submitted PDFs behind the exact application and asset authorization',async()=>{
  storedToken='opaque_session_token_safe';
  const fetcher=vi.fn(async(input:RequestInfo|URL,_init?:RequestInit)=>String(input).includes('/api/assets/')
   ? new Response(new Uint8Array([37,80,68,70]),{status:200,headers:{'content-type':'application/pdf'}})
   : new Response(JSON.stringify({application:{...rawApplication,documents:{cv:'/api/assets/AST_TEST123',motivation_letter:null,diploma:'/api/assets/AST_DIPLOMA',certificate:'/api/assets/AST_CERTIFICATE'}}}),{status:200}));
  vi.stubGlobal('fetch',fetcher);
  const result=await candidateDocument(new Request('https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/documents/cv'),{params:Promise.resolve({application:'APP_candidate-safe',kind:'cv'})});
  expect(result.status).toBe(200);
  expect(result.headers.get('cache-control')).toContain('no-store');
  expect(result.headers.get('x-content-type-options')).toBe('nosniff');
  expect((await result.arrayBuffer()).byteLength).toBe(4);
  expect(fetcher.mock.calls.at(1)?.[1]?.redirect).toBe('error');
  const diploma=await candidateDocument(new Request('https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/documents/diploma'),{params:Promise.resolve({application:'APP_candidate-safe',kind:'diploma'})});
  expect(diploma.status).toBe(200);
  expect(diploma.headers.get('content-disposition')).toContain('SHIDA-diploma.pdf');
  const certificate=await candidateDocument(new Request('https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/documents/certificate'),{params:Promise.resolve({application:'APP_candidate-safe',kind:'certificate'})});
  expect(certificate.status).toBe(200);
  expect(certificate.headers.get('content-disposition')).toContain('SHIDA-certificate.pdf');
  const missing=await candidateDocument(new Request('https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/documents/motivation_letter'),{params:Promise.resolve({application:'APP_candidate-safe',kind:'motivation_letter'})});
  expect(missing.status).toBe(404);
  expect(fetcher).toHaveBeenCalledTimes(7);
 });
 it('bounds actual PDF stream bytes without trusting Content-Length',async()=>{
  storedToken='opaque_session_token_safe';
  vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>String(input).includes('/api/assets/')
   ? new Response(new Uint8Array(10*1024*1024+1),{status:200,headers:{'content-type':'application/pdf'}})
   : new Response(JSON.stringify({application:{...rawApplication,documents:{cv:'/api/assets/AST_TEST123',motivation_letter:null}}}),{status:200})));
  const result=await candidateDocument(new Request('https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/documents/cv'),{params:Promise.resolve({application:'APP_candidate-safe',kind:'cv'})});
  expect(result.status).toBe(404);
 });
 it('rejects an oversized action even without a declared Content-Length',async()=>{
  storedToken='opaque_session_token_safe';
  const result=await candidateAction(action('https://nihiloba.com',{action:'reply',expected_revision:2,idempotency_key:'safe-operation-key',body:'A'.repeat(5000)}),params);
  expect(result.status).toBe(422);
 });
 it('accepts a valid multilingual reply above the old four-kilobyte JSON envelope',async()=>{
  storedToken='opaque_session_token_safe';
  const fetcher=vi.fn(async()=>new Response(JSON.stringify({saved:true}),{status:200}));vi.stubGlobal('fetch',fetcher);
  const result=await candidateAction(action('https://nihiloba.com',{action:'reply',expected_revision:2,idempotency_key:'safe-operation-key',body:'é'.repeat(3000)}),params);
  expect(result.status).toBe(200);expect(fetcher).toHaveBeenCalledOnce();
 });
 it('reuses the operation key after an ambiguous reply failure',async()=>{
  const keys:string[]=[];let calls=0;
  vi.stubGlobal('fetch',vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
   keys.push(JSON.parse(String(init?.body)).idempotency_key);
   if(++calls===1)throw new TypeError('response lost');
   return new Response(JSON.stringify({saved:true}),{status:200});
  }));
  await expect(candidateApplicationAction('APP_candidate-safe','reply',2,'Hello')).rejects.toThrow();
  await candidateApplicationAction('APP_candidate-safe','reply',2,'Hello');
  expect(keys).toHaveLength(2);expect(keys[1]).toBe(keys[0]);
 });
 it('keeps an uncertain reply key when another application is opened',async()=>{
  const keys:string[]=[];
  vi.stubGlobal('fetch',vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
   keys.push(JSON.parse(String(init?.body)).idempotency_key);
   if(keys.length<=2)throw new TypeError('response lost');
   return new Response(JSON.stringify({saved:true}),{status:200});
  }));
  await expect(candidateApplicationAction('APP_first','reply',2,'Hello')).rejects.toThrow();
  await expect(candidateApplicationAction('APP_second','reply',1,'Other')).rejects.toThrow();
  await candidateApplicationAction('APP_first','reply',2,'Hello');
  expect(keys[2]).toBe(keys[0]);
  expect(keys[1]).not.toBe(keys[0]);
 });
 it('does not reuse a rejected stale revision operation',async()=>{
  const keys:string[]=[];let attempts=0;
  vi.stubGlobal('fetch',vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
   keys.push(JSON.parse(String(init?.body)).idempotency_key);
   return ++attempts===1?new Response(JSON.stringify({error:{code:'stale_application'}}),{status:409}):
    new Response(JSON.stringify({saved:true}),{status:200});
  }));
  await expect(candidateApplicationAction('APP_conflict','reply',2,'Hello')).rejects.toMatchObject({status:409});
  await candidateApplicationAction('APP_conflict','reply',2,'Hello');
  expect(keys[1]).not.toBe(keys[0]);
 });
 it('does not erase another pending reply when an earlier request is denied',async()=>{
  const keys:string[]=[];let finishDenied:(response:Response)=>void=()=>{};
  vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
   const reference=String(input);const key=JSON.parse(String(init?.body)).idempotency_key;
   if(reference.includes('APP_denied'))return new Promise<Response>(resolve=>{finishDenied=resolve});
   keys.push(key);
   if(keys.length===1)throw new TypeError('response lost');
   return new Response(JSON.stringify({saved:true}),{status:200});
  }));
  const denied=candidateApplicationAction('APP_denied','reply',2,'Denied');
  await expect(candidateApplicationAction('APP_pending','reply',2,'Pending')).rejects.toThrow();
  finishDenied(new Response(JSON.stringify({error:{code:'employment_unavailable'}}),{status:403}));
  await expect(denied).rejects.toMatchObject({status:403});
  await candidateApplicationAction('APP_pending','reply',2,'Pending');
  expect(keys[1]).toBe(keys[0]);
 });
 it('clears uncertain replies when the personal session changes in this or another tab',async()=>{
  const browser=new EventTarget();vi.stubGlobal('window',browser);vi.resetModules();
  const {candidateApplicationAction:send}=await import('../app/services/shida/employment-browser-client');
  const keys:string[]=[];
  vi.stubGlobal('fetch',vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
   keys.push(JSON.parse(String(init?.body)).idempotency_key);
   if(keys.length===1||keys.length===3)throw new TypeError('response lost');
   return new Response(JSON.stringify({saved:true}),{status:200});
  }));
  await expect(send('APP_session','reply',2,'Hello')).rejects.toThrow();
  browser.dispatchEvent(new Event('shida-personal-session-changed'));
  await send('APP_session','reply',2,'Hello');
  await expect(send('APP_storage','reply',2,'Hello')).rejects.toThrow();
  browser.dispatchEvent(Object.assign(new Event('storage'),{key:'shida-personal-session-changed'}));
  await send('APP_storage','reply',2,'Hello');
  expect(keys[1]).not.toBe(keys[0]);expect(keys[3]).not.toBe(keys[2]);
 });
});

describe('candidate interview list gateway',()=>{
 it('requires a session and projects paginated candidate-safe interviews',async()=>{
  const url='https://nihiloba.com/api/shida/employment/interviews?view=upcoming&offset=0';
  expect((await interviewList(new Request(url))).status).toBe(401);
  storedToken='opaque_session_token_safe';
  const fetcher=vi.fn(async(_input:RequestInfo|URL)=>new Response(JSON.stringify({interviews:[{reference:'INT_safe',revision:1,state:'proposed',application_ref:'APP_candidate-safe',job_title:'Programme Officer',starts_at:'2026-12-10T10:00:00Z',ends_at:'2026-12-10T10:30:00Z',timezone_name:'Africa/Kinshasa',mode:'video',title:'Interview',location:null,meeting_link:null,instructions:null,candidate_availability:null,can_respond:true,allowed_actions:['confirm'],private_phone:'PRIVATE'}],has_more:false}),{status:200}));
  vi.stubGlobal('fetch',fetcher);
  const response=await interviewList(new Request(url));
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toContain('no-store');
  const payload=await response.json();
  expect(payload.interviews[0].application_ref).toBe('APP_candidate-safe');
  expect(JSON.stringify(payload)).not.toContain('PRIVATE');
  expect((await interviewList(new Request('https://nihiloba.com/api/shida/employment/interviews?view=bad'))).status).toBe(422);
 });
});

describe("candidate interview gateway", () => {
  const params={params:Promise.resolve({application:"APP_candidate-safe"})};
  const interview={reference:"INT_safe",revision:1,state:"proposed",starts_at:"2026-12-10T10:00:00Z",ends_at:"2026-12-10T10:30:00Z",timezone_name:"Africa/Kinshasa",mode:"video",title:"Interview",location:null,meeting_link:"https://meet.google.com/abc-defg-hij",instructions:"Join on time",candidate_availability:null,can_respond:true,allowed_actions:["confirm","decline","request_reschedule"],candidate_name:"PRIVATE"};
  it("requires a session and same-origin mutation",async()=>{
    expect((await getInterview(new Request("https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/interview"),params)).status).toBe(401);
    storedToken="opaque_session_token_safe";
    const request=new Request("https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/interview/commands",{method:"POST",headers:{"content-type":"application/json",origin:"https://attacker.invalid"},body:JSON.stringify({action:"confirm",expected_revision:1,operation_key:"valid-operation-key"})});
    expect((await respondInterview(request,params)).status).toBe(403);
  });
  it("projects only allowed interview fields and relays an authorized response",async()=>{
    storedToken="opaque_session_token_safe";
    const fetcher=vi.fn(async(_input: RequestInfo | URL)=>new Response(JSON.stringify(interview),{status:200}));vi.stubGlobal("fetch",fetcher);
    const detail=await getInterview(new Request("https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/interview"),params);
    expect(detail.status).toBe(200);expect(JSON.stringify(await detail.json())).not.toContain("PRIVATE");
    const request=new Request("https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/interview/commands",{method:"POST",headers:{"content-type":"application/json",origin:"https://nihiloba.com"},body:JSON.stringify({action:"confirm",expected_revision:1,operation_key:"valid-operation-key"})});
    const result=await respondInterview(request,params);
    expect(result.status).toBe(200);
    expect(fetcher.mock.calls.at(-1)?.[0]).toContain("/interview/commands");
  });
  it("preserves an optional confirmation without treating the candidate as confirmed",async()=>{
    storedToken="opaque_session_token_safe";
    vi.stubGlobal("fetch",vi.fn(async()=>new Response(JSON.stringify({
      ...interview,confirmation_required:false,allowed_actions:["decline","request_reschedule"],
    }))));
    const detail=await getInterview(new Request("https://nihiloba.com/api/shida/employment/applications/APP_candidate-safe/interview"),params);
    expect(detail.status).toBe(200);
    expect(await detail.json()).toMatchObject({
      state:"proposed",confirmation_required:false,allowed_actions:["decline","request_reschedule"],
    });
  });
});

it('reuses the interview operation key after an uncertain response and changes it for a new action',async()=>{
  const keys:string[]=[];let calls=0;
  vi.stubGlobal('fetch',vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
    keys.push(JSON.parse(String(init?.body)).operation_key);
    if(++calls===1)throw new TypeError('response lost');
    return new Response(JSON.stringify({reference:'INT_safe',revision:2,state:'confirmed'}),{status:200});
  }));
  const interview={reference:'INT_safe',revision:1} as CandidateInterview;
  await expect(respondToCandidateInterview('APP_candidate-safe',interview,'confirm')).rejects.toThrow();
  await respondToCandidateInterview('APP_candidate-safe',interview,'confirm');
  await respondToCandidateInterview('APP_candidate-safe',interview,'decline');
  expect(keys).toHaveLength(3);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[1]);
});

it('retains an uncertain interview key across another intent and replaces a definitive conflict',async()=>{
  const keys:string[]=[];let calls=0;
  vi.stubGlobal('fetch',vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
    keys.push(JSON.parse(String(init?.body)).operation_key);
    calls++;
    if(calls===1)throw new TypeError('response lost');
    if(calls===4)return new Response(JSON.stringify({error:{code:'conflict'}}),{status:409});
    return new Response(JSON.stringify({reference:'INT_safe',revision:2,state:'confirmed'}),{status:200});
  }));
  const interview={reference:'INT_safe',revision:1} as CandidateInterview;
  await expect(respondToCandidateInterview('APP_candidate-safe',interview,'confirm')).rejects.toThrow();
  await respondToCandidateInterview('APP_other-safe',{reference:'INT_other',revision:1} as CandidateInterview,'decline');
  await respondToCandidateInterview('APP_candidate-safe',interview,'confirm');
  await expect(respondToCandidateInterview('APP_candidate-safe',interview,'confirm')).rejects.toThrow();
  await respondToCandidateInterview('APP_candidate-safe',interview,'confirm');
  expect(keys[2]).toBe(keys[0]);
  expect(keys[1]).not.toBe(keys[0]);
  expect(keys[4]).not.toBe(keys[3]);
});

describe("candidate Employment BFF authorization", () => {
  it("requires an HttpOnly session and returns private no-store responses", async () => {
    const response = await listApplications(new Request("https://nihiloba.com/api/shida/employment/applications"));
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
  });

  it("returns the same privacy-safe not-found response for malformed and forbidden references", async () => {
    storedToken = "opaque_session_token_safe";
    const malformed = await getApplication(new Request("https://nihiloba.com/api/shida/employment/applications/guess"), { params: Promise.resolve({ application: "guess" }) });
    expect(malformed.status).toBe(404);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ detail: "candidate_access_required" }), { status: 403 })));
    const forbidden = await getApplication(new Request("https://nihiloba.com/api/shida/employment/applications/APP_unknown"), { params: Promise.resolve({ application: "APP_unknown" }) });
    expect(forbidden.status).toBe(404);
    expect(await malformed.json()).toEqual(await forbidden.json());
  });

  it("sanitizes application list payloads before returning them to the browser", async () => {
    storedToken = "opaque_session_token_safe";
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ applications: [rawApplication] }))));
    const response = await listApplications(new Request("https://nihiloba.com/api/shida/employment/applications"));
    const serialized = JSON.stringify(await response.json());
    expect(response.status).toBe(200);
    expect(serialized).toContain("Programme Officer");
    expect(serialized).not.toContain("seeker_phone_number");
    expect(serialized).not.toContain("exact_address");
    expect(serialized).not.toContain("candidate_name");
  });

  it("stores only the verified opaque session token in a scoped HttpOnly cookie", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ authenticated: true, user: { account_type: "personal", display_name: "Candidate" } }), { headers: { "Set-Cookie": "shida_dashboard_session=opaque_verified_session_token; Path=/; HttpOnly; Secure; SameSite=Lax" } })));
    const response = await verifyCode(new Request("https://nihiloba.com/api/shida/employment/auth/verify-code", { method: "POST", headers: { origin: "https://nihiloba.com", "content-type": "application/json" }, body: JSON.stringify({ challenge_ref: "DLC_safechallenge", code: "123456" }) }));
    expect(response.status).toBe(200);
    expect(setCookie).toHaveBeenCalledWith("nihiloba_personal_session", "opaque_verified_session_token", expect.objectContaining({ httpOnly: true, sameSite: "lax", path: "/api/shida", priority: "high" }));
    expect(setCookie).toHaveBeenCalledWith("shida_dashboard_session", "", expect.objectContaining({ path: "/api/shida/employment", maxAge: 0 }));
    expect(JSON.stringify(await response.json())).not.toContain("opaque_verified_session_token");
  });
});

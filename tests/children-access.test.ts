import {lessonSnapshot} from "../app/lib/lesson-browser";
import {showMark} from "../app/lib/family-results";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {POST} from "../app/api/shida/personal/children/route";
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from "../app/api/shida/employment/route-utils";
import {closeFamily,mayResumeFamily,familySnapshot} from "../app/lib/children-browser";
import {statementLabel} from "../app/lib/family-statements";
import {familyText} from "../app/lib/children-copy";
import {familyFeeView,guardianWarning} from "../app/lib/children-access";

const token="synthetic_only_personal_session_",device="a".repeat(43);
const personal=PERSONAL_SESSION_COOKIE+"="+token;
const pair=personal+"; __Host-shida_children="+device;
const fetcher=vi.fn<typeof fetch>();
const post=(body:unknown,headers:Record<string,string>={},suffix="")=>POST(new Request(
  "https://nihiloba.com/api/shida/personal/children/"+suffix,{method:"POST",
    headers:{Origin:"https://nihiloba.com",Cookie:pair,"Content-Type":"application/json",
      "X-Shida-Session":personalSessionBinding(token),...headers},body:typeof body==="string"?body:JSON.stringify(body)}));

beforeEach(()=>{
  vi.stubEnv("SHIDA_API_BASE_URL","https://backend.test");
  vi.stubGlobal("fetch",fetcher);
  fetcher.mockReset();
});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});

it("bootstraps only from the bound Personal session and ignores caller device/auth headers",async()=>{
  fetcher.mockResolvedValueOnce(Response.json({state:"locked",child_name:"Private"}));
  const result=await post({action:"status"},{Cookie:personal,"X-Shida-Space-Device":"fake",Authorization:"fake"});
  expect(result.headers.get("set-cookie")).toMatch(/^__Host-shida_children=[a-zA-Z0-9_-]{43}; Path=\/; Secure; HttpOnly; SameSite=Strict$/);
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(await result.json()).toEqual({state:"locked"});
  const [url,init]=fetcher.mock.calls[0];
  expect(String(url)).toBe("https://backend.test/api/dashboard/guardian-links/sensitive-access");
  expect(init).toMatchObject({method:"POST",cache:"no-store",redirect:"manual"});
  const headers=new Headers(init?.headers);
  expect(headers.get("cookie")).toBe("shida_dashboard_session="+token);
  expect(headers.has("authorization")).toBe(false);
  expect(headers.get("x-shida-space-device")).toHaveLength(43);
});

it.each<Record<string,string>>([{Cookie:pair+"; "+personal},{Cookie:pair+"; __Host-shida_children="+device},{Cookie:personal},
  {Cookie:""},{Origin:"https://business.nihiloba.com"},{"Sec-Fetch-Site":"same-site"},{"X-Shida-Session":"other"}])(
  "denies ambiguous, missing or stale context %#",async headers=>{
    const result=await post({action:"links"},headers);
    expect([401,403]).toContain(result.status);
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(fetcher).not.toHaveBeenCalled();
  });

it.each([{action:"options",minutes:121},{action:"status",account_id:2},{action:"activity",event:"poll"},
  {action:"summary",page:1,link_ref:"SGL_../secret"},{action:"disable_options",confirmed:true,warning:guardianWarning+" "},
  {action:"disable_options",confirmed:1,warning:guardianWarning},{action:"verify",credential:{},reference:"SEC_x"},
  '{"action":"status","action":"lock"}',{action:"ask",body:"x".repeat(21000)}])("rejects malformed command %#",async body=>{
  expect((await post(body)).status).toBe(422);
  expect(fetcher).not.toHaveBeenCalled();
});

it("rejects unsafe backend, redirects, untrusted RP and upstream private errors",async()=>{
  expect((await post({action:"links"},{},"?school=1")).status).toBe(403);
  vi.stubEnv("SHIDA_API_BASE_URL","http://backend.test");
  expect((await post({action:"links"})).status).toBe(503);
  expect(fetcher).not.toHaveBeenCalled();
  vi.stubEnv("SHIDA_API_BASE_URL","https://backend.test");
  for(const response of [new Response(null,{status:302,headers:{location:"https://other.invalid"}}),
    Response.json({reference:"SEC_1",options:{rpId:"business.nihiloba.com",challenge:"c".repeat(32),
      userVerification:"required",allowCredentials:[{type:"public-key",id:"Private"}]}}),
    Response.json({detail:"Private"},{status:403})]){
    fetcher.mockResolvedValueOnce(response);
    const result=await post({action:"options",minutes:60});
    expect(result.ok).toBe(false);
    expect(await result.text()).not.toContain("Private");
  }
});

it("never projects child hints on unconfirmed invitations",async()=>{
  fetcher.mockResolvedValueOnce(Response.json({links:[{link_ref:"SGL_one",revision:1,school_name:"Test",
    status:"invited",child_name:"Private",phone:"Private"}]}));
  const result=await post({action:"links"});
  expect(await result.json()).toEqual({links:[{link_ref:"SGL_one",revision:1,school_name:"Test",status:"invited",child_name:null}]});
  expect(fetcher.mock.calls[0][1]?.method).toBe("GET");
});
it("maps exact relationship, request and summary inputs without forwarding any browser URL",async()=>{
  const operation_key=crypto.randomUUID(),link_ref="SGL_one";
  fetcher.mockResolvedValueOnce(Response.json({saved:true}));
  expect((await post({action:"respond",decision:"confirm",expected_revision:2,operation_key,link_ref})).ok).toBe(true);
  expect(String(fetcher.mock.calls[0][0])).toBe("https://backend.test/api/dashboard/guardian-links/SGL_one/commands");
  expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({action:"confirm",expected_revision:2,operation_key});
  const thread={request_ref:"PSR_one",status:"open",child_name:"Test",school_name:"Test",messages:[{from:"guardian",body:"test"}]};
  fetcher.mockResolvedValueOnce(Response.json(thread));
  expect(await (await post({action:"ask",operation_key,link_ref,body:"test"})).json()).toEqual({saved:true});
  fetcher.mockResolvedValueOnce(Response.json({requests:[{...thread,phone:"Private"}]}));
  expect(await (await post({action:"requests"})).json()).toEqual({requests:[thread]});
  fetcher.mockResolvedValueOnce(Response.json({page:1,has_next:false,balances:[],payments:[{status:"recorded_by_school",
    child_amount_minor:300,currency:"CDF",receipt_number:"SYN",other_child:"Private"}]}));
  const summary=await post({action:"summary",link_ref,page:1});
  expect(await summary.json()).toEqual({page:1,has_next:false,balances:[],payments:[{status:"recorded_by_school",
    minor:300,currency:"CDF",receipt:"SYN"}]});
});

it("remembers a failed restoration from an opted-out account after a quota failure and reload",async()=>{
  const keys=new Map<string,string>();
  let quota=false;
  vi.stubGlobal("localStorage",{
    setItem:(name:string,value:string)=>{if(quota)throw Error();keys.set(name,value);},
    getItem:(name:string)=>keys.get(name)??null,
    removeItem:(name:string)=>keys.delete(name)
  });
  const key="synthetic-quota";
  expect(mayResumeFamily(key,true,false)).toBe(true);
  quota=true;
  fetcher.mockRejectedValueOnce(Error("offline"));
  expect(await closeFamily(key,"synthetic")).toBe(false);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(keys.has(key+".resume")).toBe(false);
  quota=false;
  expect(mayResumeFamily(key,true,false)).toBe(false);
  expect(mayResumeFamily(key,false,false)).toBe(false);
  expect(mayResumeFamily(key,false,true)).toBe(true);
});

it("keeps a full length pupil name in both the link and inbox",async()=>{
  const child_name=String.fromCodePoint(0x10437).repeat(160),school_name="Test";
  const links=[{link_ref:"SGL_one",revision:2,school_name,status:"verified",child_name}];
  const threads=[{request_ref:"PSR_one",child_name,school_name,status:"open",messages:[]}];
  fetcher.mockResolvedValueOnce(Response.json({links}))
    .mockResolvedValueOnce(Response.json({requests:threads})).mockResolvedValueOnce(Response.json({links}));
  expect(await familySnapshot("synthetic",new AbortController().signal)).toEqual({links,threads});
});

it("discards the first view if staff revoke a child while the inbox is loading",async()=>{
  fetcher.mockResolvedValueOnce(Response.json({links:[{link_ref:"SGL_one",revision:2,
    school_name:"Synthetic school",status:"verified",child_name:"Synthetic child"}]}))
    .mockResolvedValueOnce(Response.json({requests:[]}))
    .mockResolvedValueOnce(Response.json({links:[]}));
  await expect(familySnapshot("synthetic",new AbortController().signal)).rejects.toThrow("changed");
  expect(fetcher).toHaveBeenCalledTimes(3);
});

it.each(["fr","en","ln","sw"] as const)("distinguishes withdrawal from revoking child access in %s",locale=>{
  const t=familyText(locale);
  expect(t("withdrawActivity")).not.toBe(t("revoke"));
});

const activityTarget={event_ref:"SCEV_a",enrollment_ref:"SEN_b",event_revision:2,
  enrollment_revision:1,response_revision:0};
const participate={action:"participate",link_ref:"SGL_me",link_revision:3,notice:true,
  decision:"consent",...activityTarget};

it("projects only the guardian activity and binds consent to one enrollment",async()=>{
  const entry={...activityTarget,title:"Sport",start_date:"2026-12-01",end_date:"2026-12-02",
    start_time:"09:30",decision:null};
  fetcher.mockResolvedValueOnce(Response.json({link_revision:3,page:1,has_next:false,
    activities:[{...entry,other_guardian:"private"}]}));
  const result=await post({action:"activities",link_ref:"SGL_me",page:1});
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(await result.json()).toEqual({link_revision:3,page:1,has_next:false,activities:[entry]});
  fetcher.mockResolvedValueOnce(Response.json({decision:"consent",response_revision:1}));
  expect(await (await post(participate)).json()).toEqual({saved:true});
  const [url,init]=fetcher.mock.calls[1];
  expect(String(url)).toBe("https://backend.test/api/dashboard/guardian-links/SGL_me/activities");
  expect(JSON.parse(String(init?.body))).toEqual({...activityTarget,link_revision:3,notice:true,decision:"consent"});
  fetcher.mockResolvedValueOnce(Response.json({decision:"withdrawn",response_revision:2}));
  expect(await (await post({...participate,decision:"withdrawn",response_revision:1})).json()).toEqual({saved:true});
});

it.each([{notice:false},{event_ref:"SCEV_../"},{response_revision:-1},{decision:"pay"},
  {enrollment_ref:"SEN_bad?"},{link_revision:0},{fee:10}])("blocks invalid activity command %#",async edit=>{
  expect((await post({...participate,...edit})).status).toBe(422);
  expect(fetcher).not.toHaveBeenCalled();
});

it("keeps the guardian binding across legacy display controls",()=>{
  expect(statementLabel("A\u0000B\u200dC\u202e")).toBe("A B\u200dC");
});

it("projects only the current enrollment and sends exact version fields",async()=>{
  const keys={enrollment_ref:"SEN_test",enrollment_revision:1,class_revision:2,student_revision:3,year_revision:4};
  const link_ref="SGL_test",link_revision=2;
  const enrollment={...keys,name:"Test",student_number:"EL-test",year_name:"2026",class_name:"A"};
  fetcher.mockResolvedValueOnce(Response.json({link_revision,enrollment:{...enrollment,phone:"hidden"},
    statement:{statement_ref:"SEST_a",revision:2,status:"issued",qr_ref:"hidden"}}));
  const result=await post({action:"statement",link_ref});
  expect(await result.json()).toEqual({link_revision,enrollment,statement:{statement_ref:"SEST_a",revision:2,status:"issued"}});
  const body={...keys,link_revision,operation_key:crypto.randomUUID()};
  fetcher.mockResolvedValueOnce(Response.json({saved:true,qr_ref:"hidden"}));
  expect(await (await post({action:"requestStatement",link_ref,...body})).json()).toEqual({saved:true});
  expect(JSON.parse(String(fetcher.mock.calls[1][1]?.body))).toEqual(body);
  expect((await post({action:"requestStatement",link_ref,...body,student_revision:false})).status).toBe(422);
});

it("limits PDF delivery to the protected statement route",async()=>{
  const input={action:"printStatement",link_ref:"SGL_test",statement_ref:"SEST_a",expected_revision:2,
    language:"fr",operation_key:crypto.randomUUID()};
  const pdf=(bytes:string)=>new Response(bytes,{headers:{"Content-Type":"application/pdf","X-Private":"hidden"}});
  const content="%PDF-1.7 synthetic %%EOF";
  fetcher.mockResolvedValueOnce(pdf(content));
  const result=await post(input);
  expect(await result.text()).toBe(content);
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(result.headers.get("x-private")).toBeNull();
  expect(String(fetcher.mock.calls[0][0])).toMatch(/statements\/print$/);
  for(const response of [pdf("html"),pdf(content.repeat(50000)),Response.json({error:"private"})]){
    fetcher.mockResolvedValueOnce(response);
    expect((await post(input)).status).toBe(503);
  }
  expect((await post({...input,language:"xx"})).status).toBe(422);
  expect((await post({...input,qr_ref:"forbidden"})).status).toBe(422);
});

it("projects only child support choices without private contact data",async()=>{
  const body={action:"followUp",page:1,link_ref:"SGL_one"};
  const item={date:"2026-12-01",message:"meeting"};
  const state={link_revision:3,page:1,has_next:false,summaries:[item]};
  fetcher.mockResolvedValueOnce(Response.json({...state,official_phone:"+243700000100",summaries:[{...item,facts:"private",support:"private"}]}));
  expect(await (await post(body)).json()).toEqual(state);
  expect(String(fetcher.mock.calls[0][0])).toContain("/guardian-links/SGL_one/follow-up?page=1");
  const approved={...item,official_phone:"+243700000100"};
  fetcher.mockResolvedValueOnce(Response.json({...state,summaries:[{...approved,facts:"private"},item]}));
  const result=await post(body);
  expect(await result.json()).toEqual({...state,summaries:[approved,item]});
  expect(result.headers.get("cache-control")).toContain("no-store");
  for(const change of [{page:2},{summaries:[{...item,message:"private"}]},
    ...["tel:+243700000100","+243700000100;123","123",false].map(official_phone=>({summaries:[{...item,official_phone}]}))]){
    fetcher.mockResolvedValueOnce(Response.json({...state,...change}));
    expect((await post(body)).ok).toBe(false);
  }
  expect((await post({...body,student_ref:"SST_other"})).status).toBe(422);
});

const selection={on:"2026-12-29",enrollment_ref:"SEN_test",enrollment_revision:2,
  notice_ref:"SATN_one",link_revision:3,report_revision:0};
const attendance={action:"attendance",link_ref:"SGL_one"};
const declaration={...attendance,...selection,action:"declareAttendance",kind:"sick"};
const today={...selection,reported:null,marks:[{slot:"morning",mark:"late"}]};

it("reads only validated school marks through the protected family gateway",async()=>{
  fetcher.mockResolvedValueOnce(Response.json(today));
  const response=await post(attendance);
  expect(await response.json()).toEqual(today);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(String(fetcher.mock.calls[0][0])).toBe("https://backend.test/api/dashboard/guardian-links/SGL_one/attendance");
  expect(fetcher.mock.calls[0][1]?.method).toBe("GET");
  for(const unsafe of [{...today,name:"extra"},{...today,marks:[{slot:"day",mark:"sick"}]},
    {...today,marks:[...today.marks,{slot:"day",mark:"present"}]},{...today,on:"2026-02-31"}]){
    fetcher.mockResolvedValueOnce(Response.json(unsafe));
    expect((await post(attendance)).status).toBe(503);
  }
});
it.each(["absent","late","sick",null])("binds the declaration and withdrawal to the notice and enrollment %s",async kind=>{
  fetcher.mockResolvedValueOnce(Response.json({report_revision:2}));
  expect(await (await post({...declaration,kind,report_revision:1})).json()).toEqual({report_revision:2});
  expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({...selection,kind,report_revision:1});
});
it("blocks diagnosis, unbound declarations and conflicting acknowledgements",async()=>{
  for(const delta of [{diagnosis:"extra"},{enrollment_revision:0},{notice_ref:"SEN_one"},{kind:"other"},{link_ref:"../other"}])
    expect((await post({...declaration,...delta})).status).toBe(422);
  expect((await post(declaration,{"X-Shida-Session":"other"})).status).toBe(401);
  expect(fetcher).not.toHaveBeenCalled();
  fetcher.mockResolvedValueOnce(Response.json({report_revision:5}));
  expect((await post(declaration)).status).toBe(503);
});

it("returns only complete results through the exact guardian link",async()=>{
  const request={action:"assessments",link_ref:"SGL_one"};
  const result={period:"P1",subject:"Calcul",policy:"weighted_normalized",
    items:[{name:"Quiz",maximum:20,weight:1}],values:[{index:0,status:"graded",points:0}],
    preview:{complete:true,incomplete:[],exempt:[],scale:20,total:{numerator:"0",denominator:"1"}}};
  const skills={period:"P2",subject:"Motricité",policy:"qualitative",
    items:[{name:"Courir"}],values:[{index:0,status:"not_observed"}],
    preview:{complete:true,skills:[{name:"Courir",status:"not_observed"}]}};
  fetcher.mockResolvedValueOnce(Response.json({results:[result,skills]}));
  const response=await post(request);
  expect(await response.json()).toEqual({results:[result,skills]});
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(String(fetcher.mock.calls[0][0])).toBe("https://backend.test/api/dashboard/guardian-links/SGL_one/assessments");
  expect(fetcher.mock.calls[0][1]?.method).toBe("GET");
  fetcher.mockResolvedValueOnce(Response.json({results:[result,{...skills,subject:"Motri\u00adcité"}]}));
  expect(await (await post(request)).json()).toEqual({results:[result,skills]});
  fetcher.mockResolvedValueOnce(Response.json({results:[{...skills,period:"\ufeff"}]}));
  expect(await (await post(request)).json()).toEqual({results:[{...skills,period:"—"}]});
  const contradicted={...result,preview:{...result.preview,total:{numerator:"20",denominator:"1"}}};
  for(const entry of [contradicted,{...result,author:"private"},{...result,preview:{...result.preview,complete:false}},
    {...result,values:[{index:0,status:"absent",points:0}]},{...result,values:[{index:0,status:"graded",points:21}]},
    {...skills,values:[{index:0,status:"acquired"}]},{...skills,items:[{name:"Courir",record:"private"}]}]){
    fetcher.mockResolvedValueOnce(Response.json({results:[entry]}));
    expect((await post(request)).status).toBe(503);
  }
  const count=fetcher.mock.calls.length;
  for(const invalid of [{...request,action:"publish"},{...request,child:"other"},{...request,link_ref:"SGL_one/../other"}]){
    expect((await post(invalid)).ok).toBe(false);
  }
  expect(fetcher.mock.calls).toHaveLength(count);
});

it("localizes exact averages and preserves non-terminating fractions",()=>{
  expect(showMark({numerator:"55",denominator:"4"},"fr")).toBe("13,75");
  expect(showMark({numerator:"55",denominator:"4"},"en")).toBe("13.75");
  expect(showMark({numerator:"0",denominator:"1"},"ln")).toBe("0");
  expect(showMark({numerator:"40",denominator:"3"},"sw")).toBe("(40 / 3)");
});

it("requires the lesson notice and returns reviewed class content only",async()=>{
  const request={action:"lessons",link_ref:"SGL_one",notice:true,after:null};
  for(const invalid of [{...request,notice:false},{...request,student:"other"},{...request,after:"invalid"},
    {...request,link_ref:"SGL_one/../other"}])expect((await post(invalid)).ok).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
  const entry={kind:"homework",subject:"Calcul",lesson_on:"2026-09-01",due_on:"2026-09-03",body:"Exercice"};
  const data={entries:[entry,{...entry,kind:"summary",due_on:null,subject:"Cal\u00adcul"}],next_ref:null};
  fetcher.mockResolvedValueOnce(Response.json(data));
  const result=await post(request);
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(await result.json()).toEqual({...data,entries:[entry,{...entry,kind:"summary",due_on:null}]});
  expect(String(fetcher.mock.calls[0][0])).toBe("https://backend.test/api/dashboard/guardian-links/SGL_one/lesson-book");
  expect(fetcher.mock.calls[0][1]?.method).toBe("POST");
  expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({notice:true,after:null});
  for(const bad of [{...entry,kind:"preparation",due_on:null},{...entry,state:"draft"},{...entry,body:"SEN_secret"},
    {...entry,body:"teacher@example.test"},{...entry,author:"private"},{...entry,due_on:"2026-08-31"}]){
    fetcher.mockResolvedValueOnce(Response.json({entries:[bad],next_ref:null}));
    const denied=await post(request);
    expect(denied.status).toBe(503);
    expect(await denied.text()).not.toContain("private");
  }
});

it("allows a lesson retry only after confirming the same verified relationship",async()=>{
  const read=()=>lessonSnapshot("binding","SGL_one",2,"Child",null,new AbortController().signal);
  const links=(revision:number)=>Response.json({links:[{link_ref:"SGL_one",revision,school_name:"School",
    status:"verified",child_name:"Child"}]});
  for(const status of [403,409,500,502,503,504]){
    fetcher.mockResolvedValueOnce(new Response(null,{status})).mockResolvedValueOnce(links(2));
    expect(await read()).toBeNull();
    fetcher.mockResolvedValueOnce(new Response(null,{status})).mockResolvedValueOnce(links(3));
    await expect(read()).rejects.toThrow("changed");
  }
  fetcher.mockResolvedValueOnce(Response.json({entries:[],next_ref:null})).mockResolvedValueOnce(links(3));
  await expect(read()).rejects.toThrow("changed");
  fetcher.mockResolvedValueOnce(new Response(null,{status:401}));
  await expect(read()).rejects.toThrow("401");
});

it("keeps reports private and excludes confidential council minutes",async()=>{
  const base={link_ref:"SGL_one",action:"reports"};
  const report={purpose:"report",period:"P1",year:"2026",revision:4,report_ref:"SRPT_one",
    content:{appreciation:"Très bien",support:"",strengths:"Lecture",progress:"Progrès"}};
  const council={...report,purpose:"council",report_ref:"SRPT_two",
    content:{decision:"review",recommendation:"Lecture",support:""}};
  fetcher.mockResolvedValueOnce(Response.json({reports:[report,council]}));
  const result=await post(base);
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(await result.json()).toEqual({reports:[report,council]});
  for(const item of [{...council,content:{...council.content,minutes:"private"}},
    {...report,author:"private"},{...report,content:{...report.content,progress:"private\n"}}]){
    fetcher.mockResolvedValueOnce(Response.json({reports:[item]}));
    const denied=await post(base);
    expect(denied.status).toBe(503);
    expect(await denied.text()).not.toContain("private");
  }
  const print={...base,action:"printReport",report_ref:"SRPT_one",revision:4,language:"fr"};
  fetcher.mockClear();
  for(const bad of [{...print,revision:true},{...print,language:"xx"},{...print,report_ref:"SRPT_../x"},
    {...print,child:"private"}])expect((await post(bad)).ok).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
  fetcher.mockResolvedValueOnce(new Response("%PDF-1.4\n%%EOF",{headers:{"Content-Type":"application/pdf"}}));
  const file=await post(print);
  expect(file.headers.get("content-disposition")).toContain("school-report.pdf");
  expect(file.headers.get("cache-control")).toContain("no-store");
  expect(String(fetcher.mock.calls[0][0])).toBe("https://backend.test/api/dashboard/guardian-links/SGL_one/reports/print");
  expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({language:"fr",report_ref:"SRPT_one",revision:4});
});

it("limits educational observations to the exact link and published projection",async()=>{
  const base={link_ref:"SGL_one",action:"observations"};
  const entry={observed:"2026-10-12",area:"language",summary:"Lit une phrase."};
  for(const bad of [{...base,child:"private"},{...base,link_ref:"SGL_../wrong"},{...base,action:"observation"}])
    expect((await post(bad)).ok).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
  fetcher.mockResolvedValueOnce(Response.json({observations:[entry]}));
  const result=await post(base);
  expect(String(fetcher.mock.calls[0][0])).toContain("/guardian-links/SGL_one/observations");
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(await result.json()).toEqual({observations:[entry]});
  for(const item of [{...entry,state:"draft"},{...entry,author:"private"},{...entry,observed:"2026-02-31"},
    {...entry,summary:"www.example.com"},{...entry,area:"health"},{...entry,summary:"private\nname"}]){
    fetcher.mockResolvedValueOnce(Response.json({observations:[item]}));
    const denied=await post(base);
    expect(denied.ok).toBe(false);
    expect(await denied.text()).not.toContain("private");
  }
});

it("pairs protected attendance corrections with the same lesson only",async()=>{
  const base={link_ref:"SGL_one",action:"attendanceOverview"};
  const attendance={on:"2026-10-12",enrollment_ref:"SEN_one",enrollment_revision:1,notice_ref:"SATN_one",
    link_revision:1,report_revision:0,marks:[],reported:null};
  const lesson={starts:480,ends:530,mark:"late"},notice={starts:480,ends:530,status:"corrected"};
  expect((await post({...base,child:"private"})).ok).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
  for(const value of [
    {attendance,lessons:[lesson],notices:[notice]},
    {attendance:{...attendance,marks:[{slot:"day",mark:"absent"}]},lessons:[],notices:[{slot:"day",status:"absent"}]},
  ]){
    fetcher.mockResolvedValueOnce(Response.json(value));
    const result=await post(base);
    expect(JSON.parse(String(fetcher.mock.calls.at(-1)?.[1]?.body))).toEqual({action:"overview"});
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(await result.json()).toEqual(value);
  }
  for(const invalid of [{lessons:[{...lesson,name:"private"}]},{lessons:[lesson,lesson]},
    {notices:[{...notice,ends:531}]},{notices:[{...notice,status:"absent"}]},
    {notices:[notice,notice]},{attendance:{...attendance,marks:[{slot:"day",mark:"absent"}]}}]){
    fetcher.mockResolvedValueOnce(Response.json({attendance,lessons:[lesson],notices:[notice],...invalid}));
    const denied=await post(base);
    expect(denied.ok).toBe(false);
    expect(await denied.text()).not.toContain("private");
  }
});

it("checks private attendance items against the exact guardian link and slot",async()=>{
  const base={link_ref:"SGL_one",action:"absenceNotices"};
  for(const bad of [{...base,child:"private"},{...base,link_ref:"SGL_../wrong"},{...base,unlocked:true}])
    expect((await post(bad)).ok).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
  const entry={slot:"morning",status:"absent"},on="2026-10-12";
  for(const status of ["absent","corrected"]){
    const value={on,notices:[{...entry,status}]};
    fetcher.mockResolvedValueOnce(Response.json(value));
    const result=await post(base);
    expect(String(fetcher.mock.calls.at(-1)?.[0])).toContain("/guardian-links/SGL_one/attendance/notices");
    expect(JSON.parse(String(fetcher.mock.calls.at(-1)?.[1]?.body))).toEqual({action:"notices"});
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(await result.json()).toEqual(value);
  }
  for(const notices of [[entry,entry],[entry,{...entry,slot:"day"}],[{...entry,name:"private"}],[{...entry,status:"sick"}]]){
    fetcher.mockResolvedValueOnce(Response.json({on,notices}));
    const denied=await post(base);
    expect(denied.ok).toBe(false);
    expect(await denied.text()).not.toContain("private");
  }
});

it("keeps notice pagination private and denies malformed audiences or unsafe content",async()=>{
  const base={link_ref:"SGL_one",action:"teacherNotices",after:null};
  for(const bad of [{...base,child:"private"},{...base,link_ref:"SGL_../wrong"},{...base,after:"../private"}])
    expect((await post(bad)).ok).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
  const entry={notice_ref:"STN_two",created_at:"2026-12-30T09:00:00Z",purpose:"lesson",content:"Lire la page 7."};
  for(const after of [null,"STN_one"]){
    const value={notices:[entry],next:null};
    fetcher.mockResolvedValueOnce(Response.json(value));
    const result=await post({...base,after});
    const [url,options]=fetcher.mock.calls.at(-1)!;
    expect(String(url)).toMatch(/\/guardian-links\/SGL_one\/teacher-notices$/);
    expect(options?.method).toBe("POST");
    expect(JSON.parse(String(options?.body))).toEqual({after});
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(await result.json()).toEqual(value);
  }
  for(const notices of [[entry,entry],[{...entry,contact:"private"}],[{...entry,purpose:"private"}],
    [{...entry,content:"private 123 456 789"}],[{...entry,content:"private@example.test"}],[{...entry,content:"private.example"}]]){
    fetcher.mockResolvedValueOnce(Response.json({notices,next:null}));
    const denied=await post(base);
    expect(denied.ok).toBe(false);
    expect(await denied.text()).not.toContain("private");
  }
});

it("keeps annual decisions separate and refuses council minutes or missing support",async()=>{
  const base={link_ref:"SGL_one",action:"annualReports"};
  const report={purpose:"report",period:null,year:"2026",revision:4,report_ref:"SRPT_one",
    content:{appreciation:"Très bien",support:"",strengths:"Lecture"}};
  const council={...report,purpose:"council",report_ref:"SRPT_two",
    content:{decision:"repeat",recommendation:"Lecture",support:"Lecture accompagnée"}};
  fetcher.mockResolvedValueOnce(Response.json({reports:[report,council]}));
  const result=await post(base);
  expect(String(fetcher.mock.calls[0][0])).toMatch(/guardian-links\/SGL_one\/annual-reports$/);
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(await result.json()).toEqual({reports:[report,council]});
  for(const item of [{...council,content:{...council.content,minutes:"private"}},
    {...council,content:{...council.content,support:""}},{...report,period:"P1"}]){
    fetcher.mockResolvedValueOnce(Response.json({reports:[item]}));
    const denied=await post(base);
    expect(denied.ok).toBe(false);
    expect(await denied.text()).not.toContain("private");
  }
  for(const reports of [[council],[report,{...council,year:"2025"}],[report,{...report,report_ref:"SRPT_three"}]]){
    fetcher.mockResolvedValueOnce(Response.json({reports}));
    expect((await post(base)).ok).toBe(false);
  }
  fetcher.mockResolvedValueOnce(Response.json({reports:[{...council,period:"P1"}]}));
  expect((await post({...base,action:"reports"})).ok).toBe(false);
});

const fees={year_name:"2026–27",charged_minor:12000,adjusted_minor:2000,school_recorded_minor:4000,
  remaining_minor:6000,currency:"CDF",private_reason:"Hidden",sibling_name:"Private"};
const readFees=()=>post({action:"summary",link_ref:"SGL_test",page:1});
it("keeps each child's reconciled school totals separate and strips private fields",async()=>{
  fetcher.mockResolvedValueOnce(Response.json({page:1,has_next:false,payments:[],balances:[fees,
    {...fees,currency:"USD",adjusted_minor:12000,school_recorded_minor:0,remaining_minor:0}]}));
  const res=await readFees();
  expect(res.headers.get("cache-control")).toContain("no-store");
  expect(await res.json()).toEqual({page:1,has_next:false,payments:[],balances:[
    {year:fees.year_name,original:12000,reduction:2000,recorded:4000,minor:6000,currency:"CDF"},
    {year:fees.year_name,original:12000,reduction:12000,recorded:0,minor:0,currency:"USD"}]});
});
it.each([{adjusted_minor:-1},{charged_minor:undefined},{charged_minor:1.5},{remaining_minor:6001},
  {school_recorded_minor:Number.MAX_SAFE_INTEGER+1},{currency:"EUR"},{school_recorded_minor:-1,remaining_minor:10001}])(
  "withholds all rows on inconsistent private balances %j",async change=>{
    fetcher.mockResolvedValueOnce(Response.json({page:1,has_next:false,payments:[],balances:[fees,{...fees,...change}]}));
    const res=await readFees();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.text()).not.toContain(fees.year_name);
  });

it("rejects a balance-only gateway after rollback before rendering any amount",()=>{
  const balance={year:"2026–27",minor:6000,currency:"CDF"};
  const old={page:1,has_next:false,balances:[balance],payments:[]};
  expect(()=>familyFeeView(old,1)).toThrow();
  const view={...old,balances:[{...balance,original:12000,reduction:2000,recorded:4000}]};
  expect(familyFeeView(view,1)).toEqual(view);
  expect(()=>familyFeeView(view,2)).toThrow();
  expect(()=>familyFeeView({...view,balances:[{...view.balances[0],recorded:5000}]},1)).toThrow();
});

const installment={...fees,category:"tuition",due_date:"2027-01-03"};
it("keeps installment paging separate and drops free text",async()=>{
  fetcher.mockResolvedValueOnce(Response.json({page:1,has_next:false,payments:[],balances:[fees],
    charges:Array(20).fill(installment),more_charges:true}));
  const view=familyFeeView(await (await readFees()).json(),1);
  expect(view.more_charges).toBe(true);
  expect(view.has_next).toBe(false);
  expect(view.charges?.[0]).toEqual({...view.balances[0],category:"tuition",due_date:"2027-01-03"});
  expect(()=>familyFeeView({...view,charges:[]},1)).toThrow();
});
it.each([{category:"other"},{due_date:"2027-02-29"},{remaining_minor:1}])("rejects unsafe installments %j",async change=>{
  fetcher.mockResolvedValueOnce(Response.json({page:1,has_next:false,payments:[],balances:[fees],
    charges:[{...installment,...change}],more_charges:false}));
  expect((await readFees()).status).toBe(503);
});
const calendarRequest={action:"calendar",link_ref:"SGL_me",page:1};
const schoolDay={title:"Break",kind:"holiday",start_date:"2027-03-01",end_date:"2027-03-07",start_time:null};
const calendarResponse={page:1,has_next:false,link_revision:3,events:[schoolDay]};
it("returns only family calendar display fields",async()=>{
  fetcher.mockResolvedValueOnce(Response.json({...calendarResponse,events:[{...schoolDay,staff:"private"}]}));
  const result=await post(calendarRequest);
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(await result.json()).toEqual(calendarResponse);
  expect(String(fetcher.mock.calls[0][0])).toContain("/guardian-links/SGL_me/calendar?page=1");
});
it.each([{page:2},{events:[{...schoolDay,start_time:"24:00"}]},{events:[{...schoolDay,kind:"staff"}]},
  {events:Array(21).fill(schoolDay)},{events:[{...schoolDay,end_date:"2027-02-20"}]}])(
  "withholds a malformed calendar %j",async change=>{
    fetcher.mockResolvedValueOnce(Response.json({...calendarResponse,...change}));
    expect((await post(calendarRequest)).status).toBe(503);
  });

const weekRequest={action:"timetable",link_ref:"SGL_me",link_revision:3,notice:true};
it("binds private checks to an unchanged homework page and never sends them",async()=>{
  const {homeworkPage}=await import("../app/lib/lesson-browser");
  const row={subject:"Calcul",lesson_on:"2027-01-04",due_on:"2027-01-07",body:"Exercice privé",kind:"homework" as const};
  const page={entries:[row],next_ref:null};
  const first=await homeworkPage(page,null);
  expect(first).toBeTruthy();
  expect(first).not.toContain(row.body);
  expect(await homeworkPage(page,null)).toBe(first);
  expect(await homeworkPage(page,"other")).not.toBe(first);
  expect(await homeworkPage({...page,entries:[{...row,body:"Correction"}]},null)).not.toBe(first);
  expect(await homeworkPage({...page,entries:[{...row,kind:"summary",due_on:null}]},null)).toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
});
it.each(["fr","en","ln","sw"] as const)("keeps %s meeting drafts distinct, editable and within the school inbox limit",locale=>{
  const t=familyText(locale);
  const drafts=[t("timesDraft"),t("changeDraft"),t("cancelDraft")];
  expect(new Set(drafts).size).toBe(3);
  for(const text of drafts){
    expect(text.trim().length).toBeGreaterThan(10);
    expect(text.length).toBeLessThan(1000);
    expect(text).not.toMatch(/https?:|@|[0-9]/);
  }
});
const monday={day:"2027-01-04",subject:"Calcul",starts:480,ends:540};
const schoolWeek={first_day:"2027-01-03",link_revision:3,lessons:[monday]};
it("returns a class timetable only for the current link revision without a client-selected class",async()=>{
  fetcher.mockResolvedValueOnce(Response.json(schoolWeek));
  const result=await post(weekRequest);
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(await result.json()).toEqual(schoolWeek);
  expect(String(fetcher.mock.calls[0][0])).toContain("/guardian-links/SGL_me/timetable");
  expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({notice:true,link_revision:3});
  for(const delta of [{link_ref:"SST_other"},{notice:false},{class_ref:"SCG_other"},{link_revision:0}])
    expect((await post({...weekRequest,...delta})).ok).toBe(false);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it.each([{link_revision:2},{lessons:[{...monday,day:"2027-01-10"}]},{lessons:[{...monday,room:"private"}]},
  {lessons:[{...monday,teacher:"Private"}]},{lessons:[monday,monday]},{lessons:[{...monday,ends:1441}]},
  {lessons:[{...monday,starts:540}]},{lessons:[{...monday,starts:0.1}]}])("withholds untrusted timetable %j",async delta=>{
    fetcher.mockResolvedValueOnce(Response.json({...schoolWeek,...delta}));
    expect((await post(weekRequest)).status).toBe(503);
  });

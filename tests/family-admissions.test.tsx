import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {POST} from "../app/api/shida/personal/children/route";
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from "../app/api/shida/employment/route-utils";
import {applicationList,intakeOptions} from "../app/lib/family-admissions";
import {FamilyAdmissions} from "../app/components/shida/family-admissions";
import {admissionsText} from "../app/lib/family-admissions-copy";
import {SchoolDetail} from "../app/components/shida/school-detail";

const token="synthetic_only_personal_session_",device="a".repeat(43);
const personal=PERSONAL_SESSION_COOKIE+"="+token;
const pair=personal+"; __Host-shida_children="+device;
const fetcher=vi.fn<typeof fetch>();
const post=(body:unknown,headers:Record<string,string>={})=>POST(new Request(
  "https://nihiloba.com/api/shida/personal/children/",{method:"POST",
    headers:{Origin:"https://nihiloba.com",Cookie:pair,"Content-Type":"application/json",
      "X-Shida-Session":personalSessionBinding(token),...headers},body:JSON.stringify(body)}));

beforeEach(()=>{
  vi.stubEnv("SHIDA_API_BASE_URL","https://backend.test");
  vi.stubGlobal("fetch",fetcher);fetcher.mockReset();
});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
const actor_ref="USR_actor",school_ref="SCH_school",year_ref="SAY_one",class_ref="SCG_one";
const operation_key=crypto.randomUUID();
const apply={action:"apply",expected_actor_ref:actor_ref,school_ref,year_ref,class_ref,operation_key,
  pupil_name:"Synthetic Child",guardian_name:"Synthetic Parent",expected_intake_revision:1,consent:true};
const choice={actor_ref,school_ref,school_name:"Synthetic School",renewal_links:[{link_ref:"SGL_link",child_name:"Linked Child"}],
  conditions:"School rules",classes:[{class_ref,year_ref,class_name:"Class One",year_name:"2027",intake_revision:1}]};
const application={application_ref:"SAD_case",status:"accepted",source:"online",revision:2,pupil_name:"Synthetic Child",
  school_name:"Synthetic School",class_name:"Class One",year_name:"2027",birth_record:"received",report_card:"not_required",renewal:false};
const base="https://backend.test/api/dashboard/parent-school-requests/admissions";

it.each(["fr","en","ln","sw"] as const)("links from a published school to a protected application in %s",locale=>{
  const html=renderToStaticMarkup(<SchoolDetail locale={locale} result={{kind:"found",school:{school_ref,
    name:"School",city:"City",commune:"Commune",school_type_label:"Public",verification_label:"Verified",description:"Conditions"}}}/>);
  expect(html).toContain((locale==="en"?"":"/"+locale)+"/shida/space?view=children&amp;section=SCH_school");
  expect(html).not.toContain("SGL_");
  const shell=renderToStaticMarkup(<FamilyAdmissions locale={locale} binding="sample"
    onActivity={()=>{}} onDenied={()=>{}}/>);
  expect(shell).toContain(admissionsText(locale)("title"));
  expect(shell).not.toContain("input");
  expect(fetcher).not.toHaveBeenCalled();
});
it("binds the private school choices and limits renewals to link references",async()=>{
  fetcher.mockResolvedValueOnce(Response.json({...choice,staff_only:"secret"}));
  const result=await post({action:"intake",school_ref});
  expect(result.status).toBe(200);
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(await result.json()).toEqual(choice);
  const [url,options]=fetcher.mock.calls[0];
  expect(String(url)).toBe(base+"/choices/"+school_ref);
  expect(options).toMatchObject({method:"GET",redirect:"manual",cache:"no-store"});
  expect(new Headers(options?.headers).get("X-Shida-Space-Device")).toBe(device);
  expect(()=>intakeOptions({...choice,school_ref:"SCH_another"},school_ref)).toThrow();
  expect(()=>intakeOptions({...choice,renewal_links:[{link_ref:"SST_child",child_name:"Hidden"}]},school_ref)).toThrow();
  expect(()=>intakeOptions({...choice,classes:[]},school_ref)).toThrow();
  expect(intakeOptions({...choice,classes:[],renewal_links:[]},school_ref)).toMatchObject({classes:[],renewal_links:[]});
  expect(()=>intakeOptions({...choice,renewal_links:[...choice.renewal_links,...choice.renewal_links]},school_ref)).toThrow();
  expect(()=>intakeOptions({...choice,classes:[...choice.classes,...choice.classes]},school_ref)).toThrow();
});
it("sends a new or linked application only to the same protected API and acknowledges once",async()=>{
  const {pupil_name,...renew}=apply;
  for(const payload of [apply,{...renew,link_ref:"SGL_link"}]){
    fetcher.mockResolvedValueOnce(Response.json({application_ref:"SAD_saved",replayed:true,private:"secret"}));
    const result=await post(payload);
    expect(await result.json()).toEqual({saved:true});
    const [url,options]=fetcher.mock.calls.at(-1)!;
    expect(String(url)).toBe(base);
    expect(options?.method).toBe("POST");
    const {action,...values}=payload;
    expect(action).toBe("apply");expect(JSON.parse(String(options?.body))).toEqual(values);
    if("link_ref" in payload)expect(String(options?.body)).not.toContain(pupil_name);
  }
});
it("reads only online applications and withdraws at the current revision",async()=>{
  fetcher.mockResolvedValueOnce(Response.json({actor_ref,next_offset:40,
    applications:[{...application,guardian_name:"private",hold:"hold",student_ref:"private"}]}));
  const result=await post({action:"applications",offset:20});
  expect(String(fetcher.mock.calls[0][0])).toBe(base+"?offset=20");
  expect(await result.json()).toEqual({actor_ref,applications:[application],next_offset:40});
  const body={expected_actor_ref:actor_ref,application_ref:"SAD_case",expected_application_revision:2};
  fetcher.mockResolvedValueOnce(Response.json({withdrawn:true}));
  expect(await (await post({action:"withdraw",...body})).json()).toEqual({saved:true});
  expect(String(fetcher.mock.calls[1][0])).toBe(base+"/withdraw");
  expect(JSON.parse(String(fetcher.mock.calls[1][1]?.body))).toEqual(body);
  expect(()=>applicationList({actor_ref,next_offset:null,applications:[{...application,source:"on_site"}]},0)).toThrow();
  expect(()=>applicationList({actor_ref,next_offset:20,applications:[]},20)).toThrow();
});
it.each([{consent:false},{consent:1},{consent:undefined},{link_ref:"SGL_link"},{guardian_name:"wrong@name.test"},
  {pupil_name:"Person 243"},{pupil_name:undefined},{expected_actor_ref:undefined},{expected_intake_revision:0},
  {operation_key:"0".repeat(36)},{file:"raw"},{photo:"raw"},{birth_record:"received"},{school_ref:"SCH_../../private"}])(
  "rejects malformed or unapproved data before transport %#",async changes=>{
    expect((await post({...apply,...changes})).status).toBe(422);
    expect(fetcher).not.toHaveBeenCalled();
  });
it("retains origin, session and device gates and suppresses raw errors",async()=>{
  expect((await post(apply,{Origin:"https://unrelated.test"})).status).toBe(403);
  expect((await post(apply,{Cookie:personal})).status).toBe(403);
  expect((await post(apply,{"X-Shida-Session":"stale"})).status).toBe(401);
  expect(fetcher).not.toHaveBeenCalled();
  fetcher.mockResolvedValueOnce(Response.json({detail:"private input"},{status:403}));
  const denied=await post(apply);
  expect(denied.status).toBe(403);
  expect(await denied.text()).not.toContain("private");
});

it("preserves an authorized conflict status and the reviewed replay key without leaking details",async()=>{
  fetcher.mockResolvedValueOnce(Response.json({detail:{code:"school_stale_revision",input:"private input"}},{status:409}))
    .mockResolvedValueOnce(Response.json({application_ref:"SAD_saved",replayed:true}));
  const first=await post(apply);
  expect(first.status).toBe(409);
  expect(await first.text()).not.toContain("private");
  expect(await (await post(apply)).json()).toEqual({saved:true});
  expect(fetcher.mock.calls.map(([,options])=>JSON.parse(String(options?.body)).operation_key)).toEqual([operation_key,operation_key]);
});

it.each(["account_deletion_pending","unspecified",null])("clears the private view for non-school conflicts %s",async code=>{
  for(const payload of [apply,{action:"withdraw",expected_actor_ref:actor_ref,application_ref:"SAD_saved",expected_application_revision:1}]){
    fetcher.mockResolvedValueOnce(code?Response.json({detail:{code,deletion:"private"}},{status:409}):new Response("",{status:409}));
    const result=await post(payload);
    expect(result.status).toBe(403);
    expect(await result.json()).toEqual({error:"unavailable"});
    expect(result.headers.get("cache-control")).toContain("no-store");
  }
});

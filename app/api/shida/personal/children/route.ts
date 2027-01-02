import {reportPlan} from "../../../../lib/family-reports";
import {lessonPlan} from "../../../../lib/family-lessons";
import {publishedObservations} from "../../../../lib/family-observations";
import {familyTeacherPlan} from "../../../../lib/family-teacher-notices";
import {publishedResults} from "../../../../lib/family-results";
import {randomBytes} from "node:crypto";
import {personalRequestOrigin} from "../../../../lib/personal-request-origin";
import {attendancePlan} from "../../../../lib/family-attendance";
import {followUpPlan} from "../../../../lib/family-follow-up";
import {statementPlan,statementBytes} from "../../../../lib/family-statements";
import {activityPlan} from "../../../../lib/family-activities";
import {admissionsPlan} from "../../../../lib/family-admissions";
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding} from "../../employment/route-utils";
import {accessStatus,assertionOptions,familyLinks,familyRequests,familySummary,guardianWarning,idleOptions,
  linkRef,record,reference,relationships} from "../../../../lib/children-access";

export const dynamic="force-dynamic";
const deviceName="__Host-shida_children";
const fail=(status:number)=>Response.json({error:"unavailable"},{status,headers:PRIVATE_HEADERS});

function cookie(request:Request,name:string){
  const values=(request.headers.get("cookie")??"").split(";").map(item=>item.trim())
    .filter(item=>item.split("=")[0].trim()===name);
  if(values.length>1 || values.length===1 && !values[0].startsWith(name+"="))throw Error();
  return values[0]?.slice(name.length+1);
}

// Only JSON produced by this first-party client. Reject duplicate keys at any depth.
async function command(request:Request){
  if(request.headers.get("content-type")!=="application/json")throw Error();
  const stream=request.body?.getReader();
  if(!stream)throw Error();
  const bytes=new Uint8Array(20480);
  let length=0;
  for(;;){
    const part=await stream.read();
    if(part.done)break;
    if(length+part.value.byteLength>bytes.length){await stream.cancel();throw Error();}
    bytes.set(part.value,length);
    length+=part.value.byteLength;
  }
  const raw=new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(0,length));
  const data:unknown=JSON.parse(raw);
  if(!record(data)||JSON.stringify(data)!==raw)throw Error();
  return data;
}

const binary=(value:unknown)=>typeof value==="string"&&/^[A-Za-z0-9_-]+$/.test(value);
function proof(value:unknown){
  if(!record(value)||!record(value.response)||!record(value.clientExtensionResults))return false;
  const r=value.response;
  return Object.keys(value).length===5 && value.type==="public-key" && binary(value.id) && value.rawId===value.id &&
    Object.keys(r).length===4&&binary(r.clientDataJSON)&&binary(r.authenticatorData)&&binary(r.signature)&&
    (r.userHandle===null||binary(r.userHandle));
}
type Plan={path:string;pdf?:boolean;body?:object;project:(value:unknown)=>unknown};
function plan(data:Record<string,unknown>):Plan{
  const {action,link_ref,operation_key,expected_revision,decision,body,page}=data;
  const count=Object.keys(data).length;
  const key=typeof operation_key==="string"&&/^[a-f0-9-]{36}$/.test(operation_key);
  const links="guardian-links",requests="parent-school-requests";
  const gate={path:links+"/sensitive-access",body:data};
  const consent=data.warning===guardianWarning&&data.confirmed===true;
  switch(action){
    case "annualReports":case "reports":case "printReport":return reportPlan(data);
    case "timetable":case "lessons":return lessonPlan(data);
    case "teacherNotices":return familyTeacherPlan(data);
    case "observations":
      if(count===2&&linkRef(link_ref))return {path:links+"/"+link_ref+"/observations",project:publishedObservations};
      break;
    case "assessments":
      if(count===2&&linkRef(link_ref))return {path:links+"/"+link_ref+"/assessments",project:publishedResults};
      break;
    case "attendanceOverview":case "absenceNotices":case "attendance":case "declareAttendance":return attendancePlan(data);
    case "followUp":return followUpPlan(data);
    case "statement":case "printStatement":case "requestStatement":return statementPlan(data);
    case "calendar":case "activities":case "participate":return activityPlan(data);
    case "intake":case "applications":case "apply":case "withdraw":return admissionsPlan(data);
    case "status":case "lock":case "enable":if(count===1)return {...gate,project:accessStatus};break;
    case "options":if(count===2&&typeof data.minutes==="number"&&idleOptions.includes(data.minutes))
      return {...gate,project:assertionOptions};break;
    case "disable_options":if(count===3&&consent)return {...gate,project:assertionOptions};break;
    case "verify":case "disable_verify":
      if((action==="verify"?count===3:count===5&&consent)&&reference(data.reference)&&proof(data.credential))
        return {...gate,project:accessStatus};
      break;
    case "activity":if(count===2&&["edit","submit","select"].some(event=>event===data.event))
      return {...gate,project:accessStatus};break;
    case "links":if(count===1)return {path:links,project:value=>({links:familyLinks(value)})};break;
    case "requests":if(count===1)return {path:requests,project:value=>({requests:familyRequests(value)})};break;
    case "summary":if(count===3&&linkRef(link_ref)&&typeof page==="number"&&Number.isInteger(page)&&page>=1&&page<=10000)
      return {path:links+"/"+link_ref+"/summary?page="+page,project:familySummary};break;
    case "respond":if(count===5&&linkRef(link_ref)&&key&&relationships.some(item=>item===decision)&&
      typeof expected_revision==="number"&&Number.isSafeInteger(expected_revision)&&expected_revision>0)
      return {path:links+"/"+link_ref+"/commands",body:{operation_key,expected_revision,action:decision},
        project:value=>{if(!record(value)||value.saved!==true)throw Error();return {saved:true};}};break;
    case "ask":if(count===4&&linkRef(link_ref)&&key&&typeof body==="string"&&body.trim()&&body.length<=1000)
      return {path:requests,body:{operation_key,link_ref,body},project:value=>{
        familyRequests({requests:[value]});return {saved:true};
      }};break;
  }
  throw Error();
}

export async function POST(request:Request){
  const origin=personalRequestOrigin(request);
  if(request.method!=="POST"||new URL(request.url).search||origin!=="https://nihiloba.com"||
     request.headers.has("sec-fetch-site")&&request.headers.get("sec-fetch-site")!=="same-origin")return fail(403);
  let token,device;
  try{
    token=cookie(request,PERSONAL_SESSION_COOKIE);
    device=cookie(request,deviceName);
    if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get("x-shida-session")!==personalSessionBinding(token)||
       device!==undefined&&!/^[A-Za-z0-9_-]{43}$/.test(device))return fail(401);
  }catch{return fail(401);}
  let target:Plan;
  try{
    const data=await command(request);
    if(!device&&data.action!=="status")return fail(403);
    target=plan(data);
  }catch{return fail(422);}
  try{
    const base=new URL(process.env.SHIDA_API_BASE_URL??"https://api.nihiloba.com");
    if(base.protocol!=="https:"||base.username||base.password)return fail(503);
    const id=device??randomBytes(32).toString("base64url");
    const response=await fetch(new URL("/api/dashboard/"+target.path,base.origin),{
      method:target.body?"POST":"GET",body:target.body?JSON.stringify(target.body):undefined,
      headers:{"Content-Type":"application/json",Accept:target.pdf?"application/pdf":"application/json",Origin:origin,
        Cookie:"shida_dashboard_session="+token,"X-Shida-Space-Device":id},
      cache:"no-store",redirect:"manual",signal:AbortSignal.timeout(12000)
    });
    if(response.status===409&&target.path.startsWith("parent-school-requests/admissions")){
      // Some account denials (such as pending deletion) also use 409.
      // Only a recognized school write conflict can keep the review open.
      const problem:unknown=await response.json().catch(()=>null);
      const reason=record(problem)&&record(problem.detail)?problem.detail.code:null;
      const canEdit=target.body&&["school_stale_revision","school_operation_conflict","school_enrollment_conflict"]
        .some(code=>code===reason);
      return fail(canEdit?409:403);
    }
    if(response.status!==200)return fail(response.status>=400?response.status:502);
    if(target.pdf){
      const headers=new Headers(PRIVATE_HEADERS);
      headers.set("Content-Type","application/pdf");
      headers.set("X-Content-Type-Options","nosniff");
      headers.set("Content-Disposition",target.path.endsWith("/reports/print")?
        'attachment; filename="school-report.pdf"':'attachment; filename="enrollment-statement.pdf"');
      return new Response(await statementBytes(response),{headers});
    }
    const result=target.project(await response.json());
    const headers=new Headers(PRIVATE_HEADERS);
    if(!device)headers.set("Set-Cookie",deviceName+"="+id+"; Path=/; Secure; HttpOnly; SameSite=Strict");
    return Response.json(result,{headers});
  }catch{return fail(503);}
}

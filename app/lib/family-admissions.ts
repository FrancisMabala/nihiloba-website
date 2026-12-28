import {linkRef,record} from "./children-access";

export const applicationStates=["submitted","incomplete","accepted","refused","withdrawn","enrolled"] as const;
export const documentStates=["not_required","requested","received"] as const;
export const schoolDestination=(v:unknown):v is string=>typeof v==="string"&&/^SCH_[A-Za-z0-9_-]{6,64}$/.test(v);
const ref=(v:unknown,prefix:string):v is string=>typeof v==="string"&&new RegExp("^"+prefix+"_[A-Za-z0-9_-]{1,76}$").test(v);
const positive=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0;
const text=(v:unknown,max=256):v is string=>typeof v==="string"&&!!v.trim()&&v.length<=max;
export const applicantName=(v:unknown,max:number):v is string=>text(v,max)&&/\p{L}/u.test(v)&&
  /^[\p{L}\p{M} ,.'’ʻʼ‐‑-]+$/u.test(v)&&!/\.[^ .]{2}/u.test(v);
const oneOf=<T extends string>(options:readonly T[],value:unknown):value is T=>options.some(item=>item===value);

export function intakeOptions(v:unknown,school:string){
  if(!record(v)||!schoolDestination(school)||v.school_ref!==school||!ref(v.actor_ref,"USR")||
    !text(v.school_name)||!text(v.conditions,8000)||!Array.isArray(v.classes)||!Array.isArray(v.renewal_links)||
    v.renewal_links.length>100||!v.classes.length&&v.renewal_links.length)throw Error();
  const offered=new Set<string>();
  const renewal_links=v.renewal_links.map(row=>{
    if(!record(row)||!linkRef(row.link_ref)||offered.has(row.link_ref)||!text(row.child_name,320))throw Error();
    offered.add(row.link_ref);
    return {link_ref:row.link_ref,child_name:row.child_name};
  });
  const ids=new Set<string>();
  const classes=v.classes.map(row=>{
    if(!record(row)||!ref(row.class_ref,"SCG")||!ref(row.year_ref,"SAY")||!text(row.class_name)||!text(row.year_name)||
      !positive(row.intake_revision)||ids.has(row.class_ref))throw Error();
    ids.add(row.class_ref);
    return {class_ref:row.class_ref,year_ref:row.year_ref,class_name:row.class_name,year_name:row.year_name,
      intake_revision:row.intake_revision};
  });
  return {actor_ref:v.actor_ref,school_ref:school,school_name:v.school_name,conditions:v.conditions,
    renewal_links,classes};
}
export function applicationList(v:unknown,offset:number){
  if(!record(v)||!ref(v.actor_ref,"USR")||!Array.isArray(v.applications)||v.applications.length>20||
    (v.next_offset!==null&&v.next_offset!==offset+20))throw Error();
  const applications=v.applications.map(row=>{
    if(!record(row)||!ref(row.application_ref,"SAD")||!positive(row.revision)||!text(row.school_name)||
      !text(row.class_name)||!text(row.year_name)||!text(row.pupil_name,320)||row.source!=="online"||
      !oneOf(applicationStates,row.status)||!oneOf(documentStates,row.birth_record)||
      !oneOf(documentStates,row.report_card)||typeof row.renewal!=="boolean")throw Error();
    return {application_ref:row.application_ref,revision:row.revision,school_name:row.school_name,
      class_name:row.class_name,year_name:row.year_name,pupil_name:row.pupil_name,status:row.status,source:row.source,
      renewal:row.renewal,birth_record:row.birth_record,report_card:row.report_card};
  });
  return {actor_ref:v.actor_ref,applications,next_offset:v.next_offset};
}

export function admissionsPlan(data:Record<string,unknown>){
  const path="parent-school-requests/admissions";
  const {action,school_ref,offset,expected_actor_ref,application_ref,expected_application_revision}=data;
  const count=Object.keys(data).length;
  if(action==="intake"&&count===2&&schoolDestination(school_ref))
    return {path:path+"/choices/"+school_ref,project:(v:unknown)=>intakeOptions(v,school_ref)};
  if(action==="applications"&&count===2&&typeof offset==="number"&&Number.isInteger(offset)&&
    offset>=0&&offset<=1000000&&offset%20===0)
    return {path:path+"?offset="+offset,project:(v:unknown)=>applicationList(v,offset)};
  if(!ref(expected_actor_ref,"USR"))throw Error();
  if(action==="withdraw"&&count===4&&ref(application_ref,"SAD")&&positive(expected_application_revision))
    return {path:path+"/withdraw",body:{expected_actor_ref,application_ref,expected_application_revision},
      project:(v:unknown)=>{if(!record(v)||v.withdrawn!==true)throw Error();return {saved:true};}};
  const {year_ref,class_ref,operation_key,expected_intake_revision,guardian_name,consent,pupil_name,link_ref}=data;
  if(action!=="apply"||count!==10||!schoolDestination(school_ref)||!ref(year_ref,"SAY")||!ref(class_ref,"SCG")||
    !positive(expected_intake_revision)||!applicantName(guardian_name,120)||consent!==true||
    typeof operation_key!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(operation_key)||
    !(linkRef(link_ref)&&pupil_name===undefined||applicantName(pupil_name,160)&&link_ref===undefined))throw Error();
  return {path,body:{expected_actor_ref,school_ref,year_ref,class_ref,operation_key,expected_intake_revision,
    guardian_name,consent,...(link_ref?{link_ref}:{pupil_name})},project:(v:unknown)=>{
    if(!record(v)||!ref(v.application_ref,"SAD")||typeof v.replayed!=="boolean")throw Error();
    return {saved:true};
  }};
}

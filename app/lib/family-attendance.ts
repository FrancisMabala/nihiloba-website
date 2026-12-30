import {linkRef,record} from "./children-access";

export const reports=["absent","late","sick"] as const;
const slots=["day","morning","afternoon"] as const;
const marks=["present","absent","late","unknown"] as const;
const revision=(n:unknown,min=1):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=min&&n<=2147483647;
function report(value:unknown){
  if(value===null)return null;
  const kind=reports.find(item=>item===value);
  if(!kind)throw Error();
  return kind;
}
function target(data:Record<string,unknown>){
  const {on,enrollment_ref,enrollment_revision,notice_ref,link_revision,report_revision}=data;
  if(typeof on!=="string"||!/^\d{4}-\d\d-\d\d$/.test(on)||new Date(on+"T00:00:00Z").toISOString().slice(0,10)!==on||
    typeof enrollment_ref!=="string"||!/^SEN_[a-zA-Z0-9_-]{1,76}$/.test(enrollment_ref)||
    typeof notice_ref!=="string"||!/^SATN_[a-zA-Z0-9_-]{1,75}$/.test(notice_ref)||
    !revision(enrollment_revision)||!revision(link_revision)||!revision(report_revision,0))throw Error();
  return {on,enrollment_ref,enrollment_revision,notice_ref,link_revision,report_revision};
}
export function familyAttendance(value:unknown){
  if(!record(value)||Object.keys(value).length!==8||!Array.isArray(value.marks)||value.marks.length>2)throw Error();
  const seen=new Set<string>();
  const entries=value.marks.map((row:unknown)=>{
    if(!record(row)||Object.keys(row).length!==2)throw Error();
    const slot=slots.find(key=>key===row.slot),mark=marks.find(key=>key===row.mark);
    if(!slot||!mark||seen.has(slot))throw Error();
    seen.add(slot);
    return {slot,mark};
  });
  if(seen.has("day")&&seen.size>1)throw Error();
  return {...target(value),marks:entries,reported:report(value.reported)};
}
export function absenceNotices(value:unknown){
  if(!record(value)||Object.keys(value).length!==2||typeof value.on!=="string"||
    !/^\d{4}-\d\d-\d\d$/.test(value.on)||new Date(value.on).toISOString().slice(0,10)!==value.on||
    !Array.isArray(value.notices)||value.notices.length>2)throw Error();
  const seen=new Set<string>();
  const notices=value.notices.map((row:unknown)=>{
    if(!record(row)||Object.keys(row).length!==2)throw Error();
    const slot=slots.find(key=>key===row.slot);
    if(!slot||seen.has(slot)||(row.status!=="absent"&&row.status!=="corrected"))throw Error();
    seen.add(slot);
    return {slot,status:row.status as "absent"|"corrected"};
  });
  if(seen.has("day")&&seen.size>1)throw Error();
  return {on:value.on,notices};
}
export function attendancePlan(data:Record<string,unknown>){
  if(!linkRef(data.link_ref))throw Error();
  const path="guardian-links/"+data.link_ref+"/attendance";
  if(data.action==="absenceNotices"&&Object.keys(data).length===2)
    return {path:path+"/notices",body:{action:"notices"},project:absenceNotices};
  if(data.action==="attendance"&&Object.keys(data).length===2)return {path,project:familyAttendance};
  if(data.action!=="declareAttendance"||Object.keys(data).length!==9)throw Error();
  const body={...target(data),kind:report(data.kind)};
  return {path,body,project:(value:unknown)=>{
    if(!record(value)||Object.keys(value).length!==1||value.report_revision!==body.report_revision+1)throw Error();
    return {report_revision:value.report_revision};
  }};
}

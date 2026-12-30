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
function period(v:unknown){
  if(!record(v)||Object.keys(v).length!==3||!revision(v.starts,0)||!revision(v.ends)||
    v.starts>=v.ends||v.ends>1440)throw Error();
  return {starts:v.starts,ends:v.ends};
}

export function attendanceOverview(value:unknown){
  if(!record(value)||Object.keys(value).length!==3||!Array.isArray(value.lessons)||
    !Array.isArray(value.notices)||value.lessons.length>1440||value.notices.length>1440)throw Error();
  const attendance=familyAttendance(value.attendance);
  const notices=value.lessons.length?[]:absenceNotices({on:attendance.on,notices:value.notices}).notices;
  if(notices.some(n=>!attendance.marks.some(m=>m.slot===n.slot&&(m.mark==="absent")===(n.status==="absent"))))
    throw Error();
  if(value.lessons.length&&attendance.marks.length)throw Error();
  const alerts=new Map<number,{ends:number;status:"absent"|"corrected"}>();
  if(value.lessons.length)for(const item of value.notices){
    const {starts,ends}=period(item);
    if(!record(item)||alerts.has(starts)||(item.status!=="absent"&&item.status!=="corrected"))throw Error();
    alerts.set(starts,{ends,status:item.status});
  }
  let end=0;
  const lessons=value.lessons.map((row:unknown)=>{
    const {starts,ends}=period(row);
    if(!record(row)||starts<end)throw Error();
    const mark=marks.find(m=>m===row.mark),notice=alerts.get(starts);
    if(!mark||notice&&(notice.ends!==ends||(mark==="absent")!==(notice.status==="absent")))throw Error();
    alerts.delete(starts);
    end=ends;
    return {starts,ends,mark,status:notice?.status};
  });
  if(alerts.size)throw Error();
  return {...attendance,notices,lessons};
}

export function attendancePlan(data:Record<string,unknown>){
  if(!linkRef(data.link_ref))throw Error();
  const path="guardian-links/"+data.link_ref+"/attendance";
  if(data.action==="attendanceOverview"&&Object.keys(data).length===2)
    return {path:path+"/notices",body:{action:"overview"},project:(value:unknown)=>{
      const {lessons,notices,...attendance}=attendanceOverview(value);
      return {attendance,lessons:lessons.map(({starts,ends,mark})=>({starts,ends,mark})),
        notices:lessons.length?lessons.flatMap(({starts,ends,status})=>status?[{starts,ends,status}]:[]):notices};
    }};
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

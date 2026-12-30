import {linkRef,record} from "./children-access";
import {text} from "./family-lessons";

const reference=(v:unknown):v is string=>typeof v==="string"&&/^STN_[A-Za-z0-9_-]{1,76}$/.test(v);
const purposes=["lesson","schedule","meeting","document"] as const;
export function familyTeacherNotices(v:unknown,after:string|null){
  if(!record(v)||Object.keys(v).length!==2||!Array.isArray(v.notices)||v.notices.length>50||
    !(v.next===null||reference(v.next)))throw Error();
  const seen=new Set<string>();
  const notices=v.notices.map((row:unknown)=>{
    if(!record(row)||Object.keys(row).length!==4||!reference(row.notice_ref)||row.notice_ref===after||
       seen.has(row.notice_ref)||!text(row.content,500)||
       /\b(?:tel|sms|mailto|whatsapp|ftp)\s*:|(?:[\p{L}\p{N}_-]+\.)+\p{L}{2,}\b|(?:\p{Nd}[\s()+./‐‑–—-]*){7}/iu.test(row.content.normalize("NFKC"))||
       typeof row.created_at!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(row.created_at)||
       !Number.isFinite(Date.parse(row.created_at)))throw Error();
    const purpose=purposes.find(key=>key===row.purpose);
    if(!purpose)throw Error();
    seen.add(row.notice_ref);
    return {notice_ref:row.notice_ref,purpose,content:row.content,created_at:row.created_at};
  });
  if(v.next!==null&&(notices.length!==50||notices[49].notice_ref!==v.next))throw Error();
  return {notices,next:v.next};
}
export function familyTeacherPlan(data:Record<string,unknown>){
  const after=data.after;
  if(Object.keys(data).length!==3||data.action!=="teacherNotices"||!linkRef(data.link_ref)||
    !(after===null||reference(after)))throw Error();
  return {path:"guardian-links/"+data.link_ref+"/teacher-notices",body:{after},
    project:(value:unknown)=>familyTeacherNotices(value,after)};
}

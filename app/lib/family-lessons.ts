import {heading} from "./family-results";
import {linkRef,record} from "./children-access";

const cursor=(v:unknown)=>v===null||(typeof v==="string"&&/^SLBE_[A-Za-z0-9_-]{1,75}$/.test(v));
export const date=(v:unknown):v is string=>typeof v==="string"&&/^\d{4}-\d\d-\d\d$/.test(v)&&
  Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function text(v:unknown,limit:number):v is string{
  return typeof v==="string"&&v.trim().length>0&&[...v].length<=limit&&
    !/\p{C}/u.test(v.replaceAll("\n",""))&&
    !/@|(?:https?:\/\/|www\.|data:|[a-z]{2,8}_[\p{L}\p{N}_-]{6,})|(?:\p{Nd}[\s()+.-]*){8}/iu.test(v.normalize("NFKC"));
}
export function familyLessons(v:unknown){
  if(!record(v)||Object.keys(v).length!==2||!cursor(v.next_ref)||!Array.isArray(v.entries)||
    v.entries.length>50||(v.next_ref!==null&&v.entries.length!==50))throw Error();
  const entries=v.entries.map((row:unknown)=>{
    if(!record(row)||Object.keys(row).length!==5||!text(row.body,4000)||
       !date(row.lesson_on)||(row.kind!=="homework"&&row.kind!=="summary"))throw Error();
    const due=row.due_on;
    if(due!==null&&!date(due))throw Error();
    if(row.kind==="homework"?due===null||due<row.lesson_on:due!==null)throw Error();
    const name=heading(row.subject);
    return {subject:text(name,80)?name:"—",lesson_on:row.lesson_on,due_on:due,body:row.body,kind:row.kind as "homework"|"summary"};
  });
  return {entries,next_ref:v.next_ref as string|null};
}
export function familyWeek(value:unknown,revision:number){
  if(!record(value)||Object.keys(value).length!==3||value.link_revision!==revision||
     !date(value.first_day)||!Array.isArray(value.lessons)||value.lessons.length>140)throw Error();
  const first=Date.parse(value.first_day);
  let previous=-1;
  const lessons=value.lessons.map((row:unknown)=>{
    if(!record(row)||Object.keys(row).length!==4||!date(row.day))throw Error();
    const {day,starts,ends}=row;
    const offset=(Date.parse(day)-first)/86400000;
    if(offset<0||offset>=7||typeof starts!=="number"||typeof ends!=="number"||
      !Number.isInteger(starts)||!Number.isInteger(ends)||starts<0||starts>=ends||ends>1440||
      offset*1440+starts<previous)throw Error();
    previous=offset*1440+ends;
    const subject=heading(row.subject);
    return {day,starts,ends,subject:subject==="—"||text(subject,80)?subject:"—"};
  });
  return {first_day:value.first_day,link_revision:revision,lessons};
}

export function lessonPlan(data:Record<string,unknown>){
  const revision=data.link_revision;
  if(data.action==="timetable"&&Object.keys(data).length===4&&data.notice===true&&linkRef(data.link_ref)&&
     typeof revision==="number"&&Number.isSafeInteger(revision)&&revision>0)
    return {path:"guardian-links/"+data.link_ref+"/timetable",body:{notice:true,link_revision:revision},
      project:(value:unknown)=>familyWeek(value,revision)};
  if(Object.keys(data).length!==4||data.action!=="lessons"||!linkRef(data.link_ref)||data.notice!==true||
     !cursor(data.after))throw Error();
  return {path:"guardian-links/"+data.link_ref+"/lesson-book",body:{notice:true,after:data.after},project:familyLessons};
}

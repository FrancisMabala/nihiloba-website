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
export function lessonPlan(data:Record<string,unknown>){
  if(Object.keys(data).length!==4||data.action!=="lessons"||!linkRef(data.link_ref)||data.notice!==true||
     !cursor(data.after))throw Error();
  return {path:"guardian-links/"+data.link_ref+"/lesson-book",body:{notice:true,after:data.after},project:familyLessons};
}

import {linkRef,record} from "./children-access";

function integer(value:unknown,min=1,max=2147483647):value is number {
  return typeof value==="number"&&Number.isInteger(value)&&value>=min&&value<=max;
}
function date(value:unknown):value is string {
  return typeof value==="string"&&/^\d{4}-\d\d-\d\d$/.test(value)&&
    new Date(value+"T00:00:00Z").toISOString().slice(0,10)===value;
}
function target(data:Record<string,unknown>){
  const {event_ref,enrollment_ref,event_revision,enrollment_revision,response_revision}=data;
  if(typeof event_ref!=="string"||!/^SCEV_[A-Za-z0-9_-]{1,75}$/.test(event_ref)||
     typeof enrollment_ref!=="string"||!/^SEN_[A-Za-z0-9_-]{1,76}$/.test(enrollment_ref)||
     !integer(event_revision)||!integer(enrollment_revision)||!integer(response_revision,0))throw Error();
  return {event_ref,enrollment_ref,event_revision,enrollment_revision,response_revision};
}
type Decision="consent"|"withdrawn";
function decision(value:unknown):Decision {
  if(value!=="consent"&&value!=="withdrawn")throw Error();
  return value;
}
export function activityPage(value:unknown){
  if(!record(value)||!integer(value.link_revision)||!integer(value.page,1,10000)||
      typeof value.has_next!=="boolean"||!Array.isArray(value.activities)||value.activities.length>20)throw Error();
  const seen=new Set<string>();
  const activities=value.activities.map((item:unknown)=>{
    if(!record(item))throw Error();
    const keys=target(item);
    const {title,start_date,end_date,start_time}=item;
    if(typeof title!=="string"||!title.trim()||title.length>160||!date(start_date)||!date(end_date)||
        end_date<start_date||start_time!==null&&(typeof start_time!=="string"||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(start_time))||seen.has(keys.event_ref))throw Error();
    seen.add(keys.event_ref);
    return {...keys,title,start_date,end_date,start_time,decision:item.decision===null?null:decision(item.decision)};
  });
  return {activities,link_revision:value.link_revision,page:value.page,has_next:value.has_next};
}
export function activityPlan(data:Record<string,unknown>){
  const {action,link_ref,page,link_revision}=data;
  if(!linkRef(link_ref))throw Error();
  const path="guardian-links/"+link_ref+"/activities";
  if(action==="activities"&&Object.keys(data).length===3&&integer(page,1,10000))
    return {path:path+"?page="+page,project:(value:unknown)=>{
      const result=activityPage(value);
      if(result.page!==page)throw Error();
      return result;
    }};
  const keys=target(data);
  if(action!=="participate"||!integer(link_revision)||data.notice!==true||Object.keys(data).length!==10)throw Error();
  const choice=decision(data.decision);
  return {path,body:{...keys,link_revision,decision:choice,notice:true},project:(value:unknown)=>{
    if(!record(value)||value.decision!==choice||value.response_revision!==keys.response_revision+1)throw Error();
    return {saved:true};
  }};
}

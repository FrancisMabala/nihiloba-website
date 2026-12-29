import {linkRef,record} from "./children-access";

const messages=["contact","meeting","support","resolved"] as const;
export function familyFollowUp(value:unknown){
  if(!record(value)||!Array.isArray(value.summaries)||value.summaries.length>20||
    typeof value.link_revision!=="number"||!Number.isSafeInteger(value.link_revision)||value.link_revision<1||
    typeof value.page!=="number"||!Number.isInteger(value.page)||value.page<1||value.page>10000||
    typeof value.has_next!=="boolean")throw Error();
  const summaries=value.summaries.map((item:unknown)=>{
    if(!record(item)||typeof item.date!=="string"||!/^\d{4}-\d\d-\d\d$/.test(item.date)||
      new Date(item.date+"T00:00:00Z").toISOString().slice(0,10)!==item.date)throw Error();
    const message=messages.find(key=>item.message===key);
    if(!message)throw Error();
    const phone=item.official_phone;
    if(phone!==undefined&&(typeof phone!=="string"||!/^\+[1-9][0-9]{7,14}$/.test(phone)))throw Error();
    return {date:item.date,message,...(phone?{official_phone:phone}:{})};
  });
  return {link_revision:value.link_revision,page:value.page,has_next:value.has_next,summaries};
}
export function followUpPlan(data:Record<string,unknown>){
  const {link_ref,page}=data;
  if(Object.keys(data).length!==3||!linkRef(link_ref)||typeof page!=="number"||
    !Number.isInteger(page)||page<1||page>10000)throw Error();
  return {path:"guardian-links/"+link_ref+"/follow-up?page="+page,project:(value:unknown)=>{
    const state=familyFollowUp(value);
    if(state.page!==page)throw Error();
    return state;
  }};
}

import {familyLessons} from "./family-lessons";
import {familyLinks} from "./children-access";
import {familyCall} from "./children-browser";

export async function lessonSnapshot(binding:string,link:string,revision:number,child:string,
  after:string|null,signal:AbortSignal){
  let lessons=null;
  try{
    lessons=familyLessons(await familyCall(binding,{action:"lessons",link_ref:link,notice:true,after},signal));
  }catch(error){
    if(signal.aborted||!(error instanceof Error)||!/^(?:403|409|5[0-9]{2})$/.test(error.message))throw error;
  }
  // Even a scoped retry must belong to the same verified relationship.
  const links=familyLinks(await familyCall(binding,{action:"links"},signal));
  if(!links.some(row=>row.link_ref===link&&row.revision===revision&&row.status==="verified"&&row.child_name===child))
    throw Error("changed");
  return lessons;
}

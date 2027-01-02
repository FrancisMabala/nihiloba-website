import {familyLessons,familyWeek} from "./family-lessons";
import {familyLinks} from "./children-access";
import {familyCall} from "./children-browser";

// Only compare a freshly authorized page with the last open one. No lesson text in checklist state.
export async function homeworkPage(data:ReturnType<typeof familyLessons>,after:string|null){
  if(!data.entries.some(row=>row.kind==="homework"))return null;
  try{
    const bytes=new TextEncoder().encode(JSON.stringify([after,data.entries]));
    const digest=await crypto.subtle.digest("SHA-256",bytes);
    return Array.from(new Uint8Array(digest)).join(".");
  }catch{return null;} // Reading lessons does not depend on browser digest support.
}

export async function lessonSnapshot(binding:string,link:string,revision:number,child:string,
  after:string|null,signal:AbortSignal){
  return familyRead(binding,link,revision,child,signal,async()=>
    familyLessons(await familyCall(binding,{action:"lessons",link_ref:link,notice:true,after},signal)));
}

export function weekSnapshot(binding:string,link:string,revision:number,child:string,signal:AbortSignal){
  return familyRead(binding,link,revision,child,signal,async()=>
    familyWeek(await familyCall(binding,{action:"timetable",link_ref:link,notice:true,link_revision:revision},signal),revision));
}

async function familyRead<T>(binding:string,link:string,revision:number,child:string,signal:AbortSignal,read:()=>Promise<T>){
  let lessons=null;
  try{
    lessons=await read();
  }catch(error){
    if(signal.aborted||!(error instanceof Error)||!/^(?:403|409|5[0-9]{2})$/.test(error.message))throw error;
  }
  // Even a scoped retry must belong to the same verified relationship.
  const links=familyLinks(await familyCall(binding,{action:"links"},signal));
  if(!links.some(row=>row.link_ref===link&&row.revision===revision&&row.status==="verified"&&row.child_name===child))
    throw Error("changed");
  return lessons;
}

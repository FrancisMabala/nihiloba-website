import {accessStatus,familyLinks,familyRequests} from "./children-access";

async function callResponse(binding:string,body:object,signal?:AbortSignal,keepalive=false){
  const timeout=AbortSignal.timeout(15000);
  const response=await fetch("/api/shida/personal/children/",{
    method:"POST",body:JSON.stringify(body),cache:"no-store",credentials:"same-origin",redirect:"error",keepalive,
    headers:{"Content-Type":"application/json","X-Shida-Session":binding},
    signal:signal?AbortSignal.any([signal,timeout]):timeout
  });
  if(!response.ok)throw Error(String(response.status));
  signal?.throwIfAborted();
  return response;
}

export async function familyDocument(binding:string,body:object,signal:AbortSignal){
  const response=await callResponse(binding,body,signal);
  if(response.headers.get("content-type")!=="application/pdf")throw Error();
  const file=await response.blob();
  signal.throwIfAborted();
  return file;
}

export async function familyCall(binding:string,body:object,signal?:AbortSignal,keepalive=false){
  const response=await callResponse(binding,body,signal,keepalive);
  const result:unknown=await response.json();
  signal?.throwIfAborted();
  return result;
}

export async function familySnapshot(binding:string,signal:AbortSignal){
  const read=async()=>familyLinks(await familyCall(binding,{action:"links"},signal));
  const links=await read();
  if(!links.some(row=>row.status==="verified"))return {links,threads:[]};
  const threads=familyRequests(await familyCall(binding,{action:"requests"},signal));
  // The account may have opted out of the extra proof. Do not mix an old
  // child list with an inbox from a different relationship snapshot.
  const current=await read();
  if(JSON.stringify(links)!==JSON.stringify(current))throw Error("changed");
  return {links:current,threads};
}

// A pending lock survives page navigation. The only persisted values are
// denial markers and a boolean used to suppress stale answers from other tabs.
const pending=new Map<string,Promise<boolean>>();
const interrupted=new Set<string>();
export async function familyKey(binding:string){
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("family-lock:"+binding));
  return "shida:closing:"+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
}
export function lockOutstanding(key:string){
  if(interrupted.has(key)||pending.has(key)||localStorage.getItem(key)!==null)return true;
  const probe=key+".test-"+crypto.randomUUID();
  localStorage.setItem(probe,"1");
  localStorage.removeItem(probe);
  return false;
}
// A first visit to an opted-out account is allowed only after the server
// confirms the preference. A missing resume marker on a returning device
// instead signals an interrupted restore, even when quota blocked a new write.
export function mayResumeFamily(key:string,off:boolean,verified:boolean){
  if(verified||(off&&localStorage.getItem(key+".visited")===null)){
    localStorage.setItem(key+".visited","1");
    localStorage.setItem(key+".resume","1");
  }
  return localStorage.getItem(key+".resume")==="1";
}
export function closeFamily(key:string,binding:string){
  const previous=pending.get(key);
  if(previous)return previous;
  const attempt=crypto.randomUUID();
  interrupted.add(key);
  let recorded=false;
  try{
    localStorage.removeItem(key+".resume");
    localStorage.setItem(key,attempt);
    recorded=true;
  }catch{ /* Always contact the server, including at quota. */ }
  const request=(async()=>{
    try{
      // Cancel pending consent, even on another device. Already-enabled
      // protection is idempotent and can still have an open ordinary proof.
      const current=accessStatus(await familyCall(binding,{action:"enable"},undefined,true));
      if(current.state==="protection_off")return false;
      const result=accessStatus(await familyCall(binding,{action:"lock"},undefined,true));
      if(result.state!=="locked")return false;
      if(recorded&&localStorage.getItem(key)===attempt)localStorage.removeItem(key);
      interrupted.delete(key);
      return !recorded||localStorage.getItem(key)===null;
    }catch{return false;}
  })();
  pending.set(key,request);
  void request.then(()=>{if(pending.get(key)===request)pending.delete(key);});
  return request;
}

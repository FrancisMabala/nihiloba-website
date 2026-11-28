"use client";
import {createContext,useContext,useMemo,useRef,useEffect,type ReactNode} from 'react';
import {profileIncompleteRequirements,type ProfileRequirement} from './public-profile-browser';
export class DashboardApiError extends Error {constructor(public kind:string,public status:number,public detail?:string,public missingProfileRequirements?:ProfileRequirement[]){super(kind);}}
type Api={binding:string;request:(path:string,init?:RequestInit)=>Promise<unknown>;download:(path:string)=>Promise<void>;file:(path:string,init?:RequestInit)=>Promise<File>};
const Context=createContext<Api|null>(null);
export function personalWenzePath(path:string){
 const clean=path.replace(/^wenze\/contexts\/personal\//,'');
 if(clean===path&&path.startsWith('wenze/'))throw new Error('Personal context required');
 const [name,query]=clean.split('?');return `/api/shida/personal/wenze/${name.replace(/\/$/,'')}/${query?'?'+query:''}`;
}
export function WenzeApiProvider({binding,onUnauthorized,children}:{binding:string;onUnauthorized:()=>void;children:ReactNode}){
 const failed=useRef(onUnauthorized);useEffect(()=>{failed.current=onUnauthorized;},[onUnauthorized]);
 const api=useMemo<Api>(()=>{
  // An ambiguous keyed command is retried with its original key and payload.
  const pending=new Map<string,{key:string;body:string}>();
  async function fetchPrivate(path:string,init:RequestInit={}){
   const mutation=!!init.method&&init.method!=='GET';const supplied=new Headers(init.headers).get("Idempotency-Key");const slot=`${init.method}:${path}`;
   const body=typeof init.body==='string'?init.body:'{}';
   let operation=supplied?{key:supplied,body}:pending.get(slot);
   if(mutation){if(operation&&operation.body!==body)throw new DashboardApiError('conflict',409);operation??={key:crypto.randomUUID(),body};if(!supplied)pending.set(slot,operation);}
   let response:Response;
   try{response=await fetch(personalWenzePath(path),{...init,cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(45000),headers:{Accept:'application/json','X-Shida-Session':binding,...(mutation?{'Content-Type':'application/json','Idempotency-Key':operation!.key}:{}),...init.headers},...(mutation?{body:operation!.body}:{})});}
   catch{throw new DashboardApiError('unavailable',503);}
   // Keep the key until the successful body has also been consumed. A truncated
   // 200 response can still represent a committed sale.
   if(!supplied&&!response.ok&&response.status<500)pending.delete(slot);
   if(response.status===401)failed.current();
   if(!response.ok){
    const detail=(await response.json().catch(()=>null))?.detail;
    const missing=response.status===409?profileIncompleteRequirements(detail):null;
    throw new DashboardApiError(response.status===409?'conflict':response.status===422?'validation':'unavailable',
     response.status,missing?'public_profile_incomplete':typeof detail==='string'?detail:undefined,missing??undefined);
   }
   return {response,complete:()=>!supplied&&pending.delete(slot)};
  }
  return {binding,file:async(path,init)=>{const {response,complete}=await fetchPrivate(path,init);const blob=await response.blob();complete();return new File([blob],downloadName(response,'wenze.pdf'),{type:response.headers.get('content-type')??'application/pdf'});},request:async(path,init)=>{const {response,complete}=await fetchPrivate(path,init);const data=await response.json();complete();return data;},download:async(path)=>{const {response,complete}=await fetchPrivate(path);const blob=await response.blob();complete();const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=downloadName(response,'wenze-report');link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}};
 },[binding]);
 return <Context.Provider value={api}>{children}</Context.Provider>;
}
function downloadName(response:Response,fallback:string){
 const header=response.headers.get('content-disposition')??'';
 const encoded=header.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
 if(encoded){try{return decodeURIComponent(encoded);}catch{/* Fall back to the plain filename. */}}
 return header.match(/filename="?([^";]+)/i)?.[1]??fallback;
}
export function useWenzeApi(){const api=useContext(Context);if(!api)throw new Error('Wenze session required');return api;}

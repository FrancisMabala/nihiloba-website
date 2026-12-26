"use client";
import {useEffect,useRef,useState} from "react";
import Image from "next/image";
import {MarketplaceImage} from "./marketplace-image";
import {workplaceCopy} from "../../lib/services-workplace-copy";
import type {ProviderLocale} from "../../lib/services-provider-copy";
import "./services-workplace.css";
type ShareOffering={public_ref:string;provider_ref:string;service_name:string;name:string;commune:string|null;is_active:string;visible_to_customers?:boolean;professional_profile?:{name:string;photo:string|null}};
export function ServicesSharing({base,binding,locale,offerings,refreshToken,onDenied,initialRef,onClose}:{base:string;binding:string;locale:ProviderLocale;offerings:ShareOffering[];refreshToken:number;onDenied:()=>void;initialRef:string;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{dialog.current?.showModal();},[]);
 const t=workplaceCopy[locale];const [target,setTarget]=useState(initialRef?"service":"profile"),[selected,setSelected]=useState(initialRef),[data,setData]=useState<{url:string;qr_image:string;name:string}|null>(null),[error,setError]=useState(""),[copied,setCopied]=useState(false),[attempt,setAttempt]=useState(0);
 const active=offerings.filter(row=>row.is_active==="yes"&&(target==="profile"||row.visible_to_customers===true));const row=active.find(row=>row.public_ref===selected)??(!selected||target==="profile"?active[0]:undefined);
 const pending=useRef<AbortController|null>(null);
 type ShareAction="open"|"copy"|"share"|"whatsapp"|"download";
 const [confirmed,setConfirmed]=useState<{action:ShareAction;expires:AbortSignal;controller:AbortController}|null>(null);
 useEffect(()=>{
  if(!confirmed)return;
  const expire=()=>setConfirmed(null);
  if(confirmed.expires.aborted)queueMicrotask(expire);
  else confirmed.expires.addEventListener("abort",expire,{once:true});
  return ()=>confirmed.expires.removeEventListener("abort",expire);
 },[confirmed]);
 const proceed={fr:"Continuer",en:"Continue",ln:"Koba",sw:"Endelea"}[locale];
 const load=async (controller:AbortController)=>{
  if(!row)throw Error();
  const response=await fetch(`${base}/${row.public_ref}/share?language=${locale}&target=${target}`,{credentials:"include",cache:"no-store",signal:controller.signal,headers:{"X-Shida-Session":binding}});
  if(controller.signal.aborted)throw Error();
  if(!response.ok){if([401,403].includes(response.status))onDenied();throw Error(response.status===409?"unpublished":"failed");}const value=await response.json();const url=new URL(value.url);if(url.protocol!=="https:"||url.hostname!=="nihiloba.com"||url.username||url.password||!url.pathname.includes("/shida/services/")||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value.qr_image))throw Error();const prefix=locale==="en"?"":"/"+locale;
 const path=target==="profile"?"/shida/services/providers/"+row.provider_ref:"/shida/services/"+row.public_ref;
 if(url.origin!=="https://nihiloba.com"||url.pathname.replace(/\/$/,"")!==prefix+path||url.search||url.hash&&!(target==="service"&&url.hash==="#booking"))throw Error();
 return value as {url:string;qr_image:string;name:string};
 };
 useEffect(()=>{
  const controller=new AbortController();
  pending.current=controller;
  queueMicrotask(()=>{if(!controller.signal.aborted){setData(null);setError("");setCopied(false);setConfirmed(null);}});
  if(row)void load(controller).then(value=>{if(!controller.signal.aborted)setData(value);}).catch(e=>{if(!controller.signal.aborted)setError(e.message==="unpublished"?t.unavailable:t.failed);});
  return()=>{pending.current?.abort();};
 },[base,binding,locale,row?.public_ref,row?.provider_ref,target,refreshToken,attempt]); // eslint-disable-line react-hooks/exhaustive-deps
 const ready=data&&data.url===expectedUrl()?data:null;
 function expectedUrl(){if(!row)return "";const u=new URL(data?.url||"https://nihiloba.com");const prefix=locale==="en"?"":"/"+locale;
  const expected=target==="profile"?"/shida/services/providers/"+row.provider_ref:"/shida/services/"+row.public_ref;
  return (u.pathname.replace(/\/$/,"")===prefix+expected)?u.href:"";
 }
 async function run(action:ShareAction){
  if(!ready)return;
  // A slow publication check can consume the browser's user gesture. Only
  // continue that exact action while its checked target is still current.
  const resume=confirmed?.action===action&&confirmed.controller===pending.current&&
   !confirmed.controller.signal.aborted&&!confirmed.expires.aborted;
  const controller=resume?confirmed.controller:new AbortController();
  setConfirmed(null);
  setError("");setCopied(false);
  try{
   let fresh=ready;
   if(!resume){
    pending.current?.abort();
    pending.current=controller;
    setData(null);
    fresh=await load(controller);
    if(controller.signal.aborted)return;
    if(fresh.url!==ready.url)throw Error();
    setData(fresh);
    if(action!=="download"&&navigator.userActivation?.isActive===false){
     setConfirmed({action,expires:AbortSignal.timeout(5000),controller});
     return;
    }
   }
   if(action==="copy"||(action==="share"&&!navigator.share)){
    await navigator.clipboard.writeText(fresh.url);
    if(!controller.signal.aborted)setCopied(true);
   }else if(action==="share")await navigator.share({title:fresh.name,url:fresh.url});
   else if(action==="download"){
    const anchor=document.createElement("a");
    anchor.download=`shida-${target}-qr.png`;anchor.href=fresh.qr_image;anchor.click();
   }else window.open(action==="open"?fresh.url:"https://wa.me/?text="+encodeURIComponent(fresh.name+" "+fresh.url),"_blank","noopener,noreferrer");
  }catch(e){if(!controller.signal.aborted&&!(e instanceof DOMException&&e.name==="AbortError"))setError(e instanceof Error&&e.message==="unpublished"?t.unavailable:t.failed);}
 }
 return <dialog ref={dialog} onClose={()=>{pending.current?.abort();onClose();}} aria-labelledby="svc-share-title" className="svc-share-dialog"><section className="svc-profile-sharing"><header><h2 id="svc-share-title">{t.sharing}</h2><button type="button" aria-label={{fr:"Fermer",en:"Close",ln:"Kanga",sw:"Funga"}[locale]} onClick={()=>dialog.current?.close()}>×</button></header><div className="svc-sharing-tabs" role="group" aria-label={t.sharing}><button type="button" aria-pressed={target==="profile"} onClick={()=>setTarget("profile")}>{t.profile}</button><button type="button" aria-pressed={target==="service"} onClick={()=>setTarget("service")}>{t.service}</button></div>
 {row&&<article className="svc-sharing-profile"><MarketplaceImage src={row.professional_profile?.photo??null} alt={row.name} fallback="S" sizes="80px"/><div><h2>{row.professional_profile?.name??row.name}</h2><p>{row.commune}</p></div></article>}
 {target==="service"&&<label>{t.service}<select value={row?.public_ref??""} onChange={e=>setSelected(e.target.value)}>{active.map(item=><option key={item.public_ref} value={item.public_ref}>{item.service_name}</option>)}</select></label>}
 {!row&&<p role="status">{t.unavailable}</p>}{error&&<p role="status">{error} <button type="button" onClick={()=>setAttempt(n=>n+1)}>{t.retry}</button></p>}
 {ready&&data&&<article className="svc-sharing-card"><div className="svc-sharing-qr"><Image src={data.qr_image} width={300} height={300} unoptimized alt={t.qr}/><h3>{data.name}</h3><p>{t.qr}</p></div><div className="svc-sharing-actions">{(["open","share","copy","whatsapp","download"] as const).map(action=><button type="button" className={action==="share"?"svc-primary":undefined} key={action} onClick={()=>void run(action)}>{confirmed?.action===action?proceed+" · ":""}{t[action]}{action==="open"?" ↗":""}</button>)}{copied&&<p role="status">{t.copied}</p>}</div></article>}
 </section></dialog>;
}

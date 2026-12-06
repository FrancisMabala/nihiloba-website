"use client";

import {useEffect,useRef,useState} from "react";
import {ShopIcon} from "./wenze-shop-icons";
import {servicesCatalogListCopy} from "../../lib/services-catalog-list-copy";

type Locale=keyof typeof servicesCatalogListCopy;

export function ServicesCatalogOptions({locale,name,publicHref,onShare,onPublication}:{locale:Locale;name:string;publicHref?:string;onShare?:()=>void;onPublication:()=>void}){
 const details=useRef<HTMLDetailsElement>(null),summary=useRef<HTMLElement>(null),[open,setOpen]=useState(false);
 const copy=servicesCatalogListCopy[locale];
 const close=()=>{details.current?.removeAttribute("open");setOpen(false);};
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(!details.current?.contains(event.target as Node))close();};
  const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();close();summary.current?.focus();}};
  document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);
  return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
 },[open]);
 return <details ref={details} className="svc-service-actions" onToggle={event=>setOpen(event.currentTarget.open)} onClick={event=>{if(event.target===event.currentTarget)close();}}>
  <summary ref={summary} aria-label={`${copy.options} · ${name}`}><span aria-hidden="true">•••</span></summary>
  <div className="svc-service-menu" role="group" aria-label={`${copy.options} · ${name}`} onClick={event=>{if(event.target===event.currentTarget)close();}}>
   <header><strong>{copy.options}</strong><p>{name}</p><button type="button" aria-label={copy.close} onClick={()=>{close();summary.current?.focus();}}><ShopIcon name="close"/></button></header>
   {publicHref&&<a href={publicHref} onClick={close}><ShopIcon name="eye"/>{copy.publicPage}</a>}
   {onShare&&<button type="button" onClick={()=>{close();onShare();}}><ShopIcon name="share"/>{copy.share}</button>}
   <button type="button" onClick={()=>{close();onPublication();}}><ShopIcon name="settings"/>{copy.publication}</button>
  </div>
 </details>;
}

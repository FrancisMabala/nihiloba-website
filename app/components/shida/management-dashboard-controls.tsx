"use client";
import {useEffect,useRef,useState,type ReactNode,type Ref} from "react";
import {ServicesRefreshIcon} from "./services-mobile-controls";
import {ShopIcon} from "./wenze-shop-icons";

export function ManagementRefreshButton({label,busy=false,onClick}:{label:string;busy?:boolean;onClick:()=>void}){
 return <button type="button" className="svc-refresh management-refresh" aria-label={label} aria-busy={busy} disabled={busy} onClick={onClick}><ServicesRefreshIcon/><span className="svc-refresh-label" aria-hidden="true">{label}</span></button>;
}

export function ManagementTabs({label,children,className="",tabRef}:{label:string;children:ReactNode;className?:string;tabRef?:Ref<HTMLElement>}){
 return <nav ref={tabRef} className={`management-tabs ${className}`} aria-label={label}>{children}</nav>;
}

export function ManagementContextMenu({label,name,closeLabel,children,className='',actionsClassName=''}:{label:string;name:string;closeLabel:string;children:ReactNode;className?:string;actionsClassName?:string}){
 const details=useRef<HTMLDetailsElement>(null),summary=useRef<HTMLElement>(null),[open,setOpen]=useState(false);
 const close=()=>{details.current?.removeAttribute('open');setOpen(false);};
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(!details.current?.contains(event.target as Node))close();};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();close();summary.current?.focus();}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
 },[open]);
 return <details ref={details} className={`management-context-menu ${className}`} onToggle={event=>setOpen(event.currentTarget.open)} onClick={event=>{if(event.target===event.currentTarget)close();}} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();close();summary.current?.focus();}}}>
  <summary ref={summary} aria-label={`${label} · ${name}`}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/></svg></summary>
  <div className={`management-context-actions ${actionsClassName}`} role="group" aria-label={`${label} · ${name}`} onClick={event=>{if((event.target as Element).closest('button,a'))close();}}>
   <header><strong>{label}</strong><p>{name}</p><button type="button" aria-label={closeLabel} onClick={()=>{close();summary.current?.focus();}}><ShopIcon name="close"/></button></header>
   {children}
  </div>
 </details>;
}

export function ManagementEmptyState({icon,message}:{icon:ReactNode;message:string}){
 return <div className="management-empty-state"><span className="management-empty-icon" aria-hidden="true">{icon}</span><p>{message}</p></div>;
}

export function ManagementStatusBadge({children,tone="neutral"}:{children:ReactNode;tone:"info"|"warning"|"success"|"danger"|"neutral"}){
 return <span className="management-status-badge" data-tone={tone}>{children}</span>;
}

export function ManagementLoadingState({label}:{label:string}){
 return <div className="management-loading-state" role="status" aria-live="polite"><span className="management-loading-mark" aria-hidden="true"/>{label}</div>;
}

export function ManagementDateLocation({date,location,locale,children}:{date:string;location:string;locale:string;children?:ReactNode}){
 return <div className="management-date-location"><span>{new Intl.DateTimeFormat(locale,{dateStyle:"full",timeZone:"UTC"}).format(new Date(`${date}T12:00:00Z`))}</span><span aria-hidden="true"> · </span>{children??<span>{location}</span>}</div>;
}

export function ManagementSummaryCard({label,value,icon,tone,onClick,className="",hint}:{label:string;value:ReactNode;icon:ReactNode;tone:"green"|"blue"|"amber"|"purple";onClick?:()=>void;className?:string;hint?:string}){
 const content=<><span className="management-summary-icon">{icon}</span><span className="management-summary-content"><span>{label}</span><strong>{value??"—"}</strong></span></>;
 const long=typeof value==="string"&&value.length>10||undefined;
 return onClick?<button type="button" title={hint} className={`shida-summary-card management-summary-card ${className}`} data-summary-tone={tone} data-value-long={long} onClick={onClick}>{content}</button>:<article className={`shida-summary-card management-summary-card ${className}`} data-summary-tone={tone} data-value-long={long}>{content}</article>;
}

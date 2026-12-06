"use client";
import type {ReactNode,Ref} from "react";
import {ServicesRefreshIcon} from "./services-mobile-controls";

export function ManagementRefreshButton({label,busy=false,onClick}:{label:string;busy?:boolean;onClick:()=>void}){
 return <button type="button" className="svc-refresh management-refresh" aria-label={label} aria-busy={busy} disabled={busy} onClick={onClick}><ServicesRefreshIcon/><span className="svc-refresh-label" aria-hidden="true">{label}</span></button>;
}

export function ManagementTabs({label,children,className="",tabRef}:{label:string;children:ReactNode;className?:string;tabRef?:Ref<HTMLElement>}){
 return <nav ref={tabRef} className={`management-tabs ${className}`} aria-label={label}>{children}</nav>;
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

'use client';

import {useEffect,useRef,useState,type MouseEvent} from 'react';

const sectionTimeoutMs=15_000;

// The parent workspace is keyed by account and locale. Keep each panel's
// request independent so a slow panel cannot delay or reset its neighbours.
export function useJobOverviewSection<T>(read:(signal:AbortSignal)=>Promise<T>,unauthorized:()=>void,revision:number){
 const [data,setData]=useState<T|null>(null);
 const [failed,setFailed]=useState(false);
 const [version,setVersion]=useState(0);
 const latest=useRef({read,unauthorized});
 useEffect(()=>{latest.current={read,unauthorized};});
 useEffect(()=>{
  const controller=new AbortController();
  const fail=()=>{setData(null);setFailed(true);};
  const timer=window.setTimeout(()=>{
   controller.abort();
   fail();
  },sectionTimeoutMs);
  latest.current.read(controller.signal).then(value=>{
   window.clearTimeout(timer);
   if(controller.signal.aborted)return;
   setData(value);
   setFailed(false);
  },err=>{
   window.clearTimeout(timer);
   if(controller.signal.aborted)return;
   if(err?.status===401)latest.current.unauthorized();
   else fail();
  });
  return ()=>{
   window.clearTimeout(timer);
   controller.abort();
  };
 },[revision,version]);
 function retry(event:MouseEvent<HTMLButtonElement>){
  const button=event.currentTarget;
  const heading=button.closest('section')?.querySelector<HTMLElement>('[data-overview-heading]');
  const fallback=button.closest('.job-search-workspace')?.querySelector<HTMLElement>('.search-counts a');
  (heading??fallback)?.focus();
  setFailed(false);
  setVersion(v=>v+1);
 }
 return {data,failed,retry};
}

export function OverviewPlaceholder({label}:{label:string}){
 return <div role="status" aria-label={label} className="job-overview-placeholder"/>;
}

// A successful retry may remove an empty panel. Keep keyboard navigation
// inside the overview only if the disappearing heading still has focus.
export function overviewHeading(node:HTMLHeadingElement|null){
 if(!node)return;
 return ()=>{
  if(document.activeElement===node){
   node.closest('.job-search-workspace')?.querySelector<HTMLElement>('.search-counts a')?.focus();
  }
 };
}

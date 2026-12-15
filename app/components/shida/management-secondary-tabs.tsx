"use client";

import {useEffect,useRef,type KeyboardEvent} from "react";
import "./management-secondary-tabs.css";

export type ManagementSecondaryTab<Key extends string>={key:Key;label:string;disabled?:boolean};

export function ManagementSecondaryTabs<Key extends string>({label,tabs,active,onNavigate,className=""}:{label:string;tabs:readonly ManagementSecondaryTab<Key>[];active:Key;onNavigate:(key:Key)=>void;className?:string}){
 const navigation=useRef<HTMLElement>(null);
 useEffect(()=>{
  const nav=navigation.current, selected=nav?.querySelector<HTMLElement>('[aria-current="page"]');
  if(!nav||!selected)return;
  function reveal(nav:HTMLElement,selected:HTMLElement){
  const outer=nav.getBoundingClientRect(),inner=selected.getBoundingClientRect();
  if(inner.left<outer.left)nav.scrollLeft-=outer.left-inner.left;
  else if(inner.right>outer.right)nav.scrollLeft+=inner.right-outer.right;
  }
  reveal(nav,selected);
  if(typeof ResizeObserver==='undefined')return;
  const observer=new ResizeObserver(()=>reveal(nav,selected));
  observer.observe(nav);
  return ()=>observer.disconnect();
 },[active]);
 function onKeyDown(event:KeyboardEvent<HTMLElement>){
  if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
  const buttons=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
  if(!buttons.length)return;
  const current=buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:(current+(event.key==="ArrowRight"?1:-1)+buttons.length)%buttons.length;
  event.preventDefault();buttons[next]?.focus();
 }
 return <nav ref={navigation} className={`shida-secondary-tabs ${className}`} aria-label={label} onKeyDown={onKeyDown}>{tabs.map(tab=><button type="button" key={tab.key} data-key={tab.key} disabled={tab.disabled} aria-current={tab.key===active?"page":undefined} onClick={()=>onNavigate(tab.key)}>{tab.label}</button>)}</nav>;
}

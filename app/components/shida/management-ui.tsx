"use client";
import {useEffect,useRef,useState,type ComponentProps,type ReactNode,type KeyboardEvent} from "react";
import {ManagementSearchField as CompactSearch} from "./management-search-field";
import "./management-ui.css";
export {CompactSearch};

type TitleProps=Omit<ComponentProps<"h1">,"style">;
export function ManagementTitle({className="",...props}:TitleProps){
 return <h1 className={`management-title ${className}`} {...props}/>;
}
export function ManagementHeader({title,children,...props}:Omit<ComponentProps<"header">,"title">&{title:ReactNode}){
 return <header {...props}><ManagementTitle>{title}</ManagementTitle>{children}</header>;
}

export type StripState={initialOffset?:number;onOffset?:(x:number)=>void};
export function HorizontalStrip({initialOffset=0,onOffset,children,className="",...props}:ComponentProps<"nav">&StripState){
 const row=useRef<HTMLElement>(null),left=useRef(initialOffset);
 useEffect(()=>{
  const el=row.current;
  if(!el)return;
  el.scrollLeft=left.current;
  const reveal=()=>{
   const selected=el.querySelector<HTMLElement>('[aria-pressed=true],[aria-current],[aria-selected=true]');
   if(!selected||!el.clientWidth)return;
   const box=el.getBoundingClientRect(),item=selected.getBoundingClientRect();
   if(item.left<box.left)el.scrollLeft+=item.left-box.left;
   else if(item.right>box.right)el.scrollLeft+=item.right-box.right;
  }
  const resize=typeof ResizeObserver==="undefined"?null:new ResizeObserver(reveal);
  const observe=()=>{resize?.disconnect();resize?.observe(el);for(const child of el.children)resize?.observe(child);reveal();}
  observe();
  const updates=new MutationObserver(records=>records.some(r=>r.type==="childList")?observe():reveal());
  updates.observe(el,{subtree:true,childList:true,attributeFilter:["aria-pressed","aria-selected","aria-current"]});
  return ()=>{updates.disconnect();resize?.disconnect();};
 },[]);
 return <nav {...props} className={`management-strip ${className}`} ref={row} onScroll={e=>{left.current=e.currentTarget.scrollLeft;onOffset?.(left.current);}}>{children}</nav>;
}
export type FilterItem<K extends string>={key:K;label:string;disabled?:boolean};
export function HorizontalFilterBar<K extends string>({items,value,onChange,label,className,mode="filter",panelId,...state}:StripState&{items:readonly FilterItem<K>[];value:K;onChange:(key:K)=>void;label:string;className?:string;mode?:"filter"|"navigation"|"tabs";panelId?:string}){
 const tabs=mode==="tabs";
 function move(e:KeyboardEvent<HTMLElement>){
  if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  const buttons=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
  const at=buttons.indexOf(document.activeElement as HTMLButtonElement);
  e.preventDefault();
  const next=buttons[e.key==="Home"?0:e.key==="End"?buttons.length-1:(at+(e.key==="ArrowLeft"?-1:1)+buttons.length)%buttons.length];
  next?.focus({preventScroll:true});if(tabs)next?.click();
 }
 return <HorizontalStrip role={tabs?"tablist":mode==="filter"?"group":undefined} aria-label={label} className={className} {...state} onKeyDown={move}>
  {items.map(({key,label,disabled})=><button type="button" disabled={disabled} key={key} data-key={key} role={tabs?"tab":undefined}
   aria-controls={tabs?panelId:undefined} id={tabs?`${panelId}-${key}`:undefined} tabIndex={tabs&&value!==key?-1:undefined}
   aria-pressed={mode==="filter"?value===key:undefined} aria-current={mode==="navigation"&&value===key?"page":undefined}
   aria-selected={tabs?value===key:undefined} onClick={()=>onChange(key)}><span>{label}</span></button>)}
 </HorizontalStrip>;
}
export const clientLabels={
 fr:["Rechercher un client","Effacer","Tous","Non lus","À suivre","Marquer à suivre","Retirer du suivi","Nouveau message"],
 en:["Find a customer","Clear","All","Unread","Follow up","Mark for follow-up","Remove follow-up","New message"],
 ln:["Luka kiliya","Longola","Nyonso","Etángami naino te","Ya kolanda","Tyá mpo na kolanda","Longola na bolandi","Nsango ya sika"],
 sw:["Tafuta mteja","Futa","Zote","Hazijasomwa","Fuatilia","Weka kwa ufuatiliaji","Ondoa ufuatiliaji","Ujumbe mpya"]
};
export function ClientToolbar({locale,query,onQuery,filter,onFilter,icon,writable=false,...state}:StripState&{locale:keyof typeof clientLabels;query:string;onQuery:(s:string)=>void;filter:string;onFilter:(s:string)=>void;icon?:ReactNode;writable?:boolean}){
 const [search,clear,all,unread,follow,,,compose]=clientLabels[locale];
 return <div className="management-clients">
  <CompactSearch icon={icon} label={search} clearLabel={clear} value={query} onChange={onQuery} onClear={()=>onQuery("")}/>
  <HorizontalFilterBar label={search} {...state} items={[{key:"all",label:all},{key:"unread",label:unread},{key:"follow",label:follow},...(writable?[{key:"new",label:compose}]:[])]} value={filter} onChange={onFilter}/>
 </div>;
}

export function FollowAction({locale,value,save,failed}:{locale:keyof typeof clientLabels;value:boolean;save:(next:boolean)=>Promise<void>;failed:string}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(false);
 const lock=useRef(false);
 return <><button type="button" disabled={busy} aria-pressed={value} onClick={async()=>{
  if(lock.current)return;
  lock.current=true;setBusy(true);setError(false);
  try{await save(!value);}catch{setError(true);}finally{lock.current=false;setBusy(false);}
 }}>{clientLabels[locale][value?6:5]}</button>{error&&<p role="alert">{failed}</p>}</>;
}

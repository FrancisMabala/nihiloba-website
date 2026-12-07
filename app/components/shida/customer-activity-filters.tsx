'use client';
import {useEffect,useRef,useState} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {SpaceIcon} from './account-space-icon';
import {activityModules,type ActivityModule} from '../../lib/customer-activity';
import {customerActivityCopy,customerActivityFilterCopy} from '../../lib/customer-activity-copy';
import './customer-activity-filters.css';

export type CustomerActivityFilterValue={module:ActivityModule;status:string;sort:'recent'|'oldest'};

export function CustomerActivityFilters({locale,value,onApply,showStatus=true}:{locale:MarketplaceLocale;value:CustomerActivityFilterValue;onApply:(next:CustomerActivityFilterValue)=>void;showStatus?:boolean}){
 const t=customerActivityCopy[locale],copy=customerActivityFilterCopy[locale];
 const [open,setOpen]=useState(false),[draft,setDraft]=useState(value);
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const active=Number(value.module!=='all')+Number(showStatus&&value.status!=='all')+Number(value.sort!=='recent');
 useEffect(()=>{
  if(!open)return;
  const element=dialog.current,opener=trigger.current;if(!element)return;
  const mobile=matchMedia('(max-width:700px)').matches;
  element.dataset.mobile=String(mobile);
  if(mobile){const previous=document.body.style.overflow;document.body.style.overflow='hidden';element.showModal();return()=>{element.close();document.body.style.overflow=previous;opener?.focus({preventScroll:true});};}
  if(opener){const bounds=opener.getBoundingClientRect(),width=Math.min(380,innerWidth-32);element.style.position='fixed';element.style.left=`${Math.max(16,Math.min(bounds.right-width,innerWidth-width-16))}px`;element.style.right='auto';element.style.top=`${bounds.bottom+8}px`;element.style.maxHeight=`${Math.max(180,innerHeight-bounds.bottom-24)}px`;}
  element.show();
  const outside=(event:PointerEvent)=>{if(!element.contains(event.target as Node)&&!opener?.contains(event.target as Node))setOpen(false)};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();setOpen(false)}};
  document.addEventListener('pointerdown',outside);
  document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);element.close();opener?.focus({preventScroll:true});};
 },[open]);
 function row(label:string,selected:boolean,onSelect:()=>void){return <button type="button" className="customer-activity-filter-option" aria-pressed={selected} onClick={onSelect}><span>{label}</span>{selected&&<SpaceIcon name="check"/>}</button>}
 return <div className="customer-activity-filter-shell">
  <button ref={trigger} type="button" className="customer-activity-filter-trigger" aria-label={`${copy.filters}${active?` (${active})`:''}`} aria-expanded={open} onClick={()=>{setDraft(value);setOpen(true)}}><SpaceIcon name="filters"/><span className="customer-activity-filter-label">{copy.filters}</span>{active>0&&<span className="customer-activity-filter-count" aria-hidden="true">{active}</span>}</button>
  {open&&<dialog ref={dialog} className="customer-activity-filter-dialog" aria-label={copy.filters} onCancel={event=>{event.preventDefault();setOpen(false)}}>
   <header><h2>{copy.filters}</h2><button type="button" aria-label={copy.close} onClick={()=>setOpen(false)}>×</button></header>
   {showStatus&&<section><h3>{t.status}</h3><div role="group" aria-label={t.status}>{(['all','ongoing','finished','cancelled_group'] as const).map(option=><div key={option}>{row(t[option],draft.status===option,()=>setDraft(current=>({...current,status:option})))}</div>)}</div></section>}
   <section><h3>{t.market}</h3><div role="group" aria-label={t.market}>{activityModules.map(option=><div key={option}>{row(option==='all'?t.allMarkets:t[option],draft.module===option,()=>setDraft(current=>({...current,module:option})))}</div>)}</div></section>
   <section><h3>{t.sort}</h3><div role="group" aria-label={t.sort}>{(['recent','oldest'] as const).map(option=><div key={option}>{row(t[option],draft.sort===option,()=>setDraft(current=>({...current,sort:option})))}</div>)}</div></section>
   <footer><button type="button" onClick={()=>setDraft({module:'all',status:'all',sort:'recent'})}>{copy.reset}</button><button type="button" onClick={()=>{onApply(draft);setOpen(false)}}>{copy.show}</button></footer>
  </dialog>}
 </div>;
}

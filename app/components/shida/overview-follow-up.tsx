'use client';
import {useEffect,useRef,useState} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {SpaceIcon} from './account-space-icon';
import {usePersonalNotificationCount} from '../../lib/personal-notification-count';
import {customerActivityCopy} from '../../lib/customer-activity-copy';
import './overview-follow-up.css';

const copy={
 en:{heading:'To follow',orders:'Orders in progress',requests:'Requests in progress',notifications:'New notifications',failed:'Your current activity could not be loaded.',retry:'Try again'},
 fr:{heading:'À suivre',orders:'Commandes en cours',requests:'Demandes en cours',notifications:'Nouvelles notifications',failed:'Votre activité en cours ne peut pas être chargée.',retry:'Réessayer'},
 ln:{heading:'Ya kolanda',orders:'Bakomande ezali kosalema',requests:'Masengi ezali kosalema',notifications:'Mayebisi ya sika',failed:'Tokoki kofungola makambo na yo ya sika te.',retry:'Meka lisusu'},
 sw:{heading:'Ya kufuatilia',orders:'Oda zinazoendelea',requests:'Maombi yanayoendelea',notifications:'Arifa mpya',failed:'Shughuli zako za sasa hazikuweza kupakiwa.',retry:'Jaribu tena'}
};
type Summary={orders:number;requests:number;total:number};
function valid(value:unknown):value is Summary{
 if(!value||typeof value!=='object')return false;
 const row=value as Summary;
 return Number.isSafeInteger(row.orders)&&row.orders>=0&&Number.isSafeInteger(row.requests)&&row.requests>=0&&row.total===row.orders+row.requests;
}
export function OverviewFollowUp({binding,locale,onUnauthorized}:{binding:string;locale:MarketplaceLocale;onUnauthorized:()=>void}){
 const t=copy[locale],prefix=locale==='en'?'':`/${locale}`,count=usePersonalNotificationCount(binding);
 const unauthorized=useRef(onUnauthorized);
 useEffect(()=>{unauthorized.current=onUnauthorized;},[onUnauthorized]);
 const [result,setResult]=useState<{binding:string;value:Summary}|null>(null),[failure,setFailure]=useState<string|null>(null),[revision,setRevision]=useState(0);
 const value=result?.binding===binding?result.value:null;
 useEffect(()=>{
  let active=true;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  fetch('/api/shida/personal/transactions/summary/',{credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'X-Shida-Session':binding}})
   .then(async response=>{if(response.status===401||response.status===403){if(active)unauthorized.current();return;}
    if(!response.ok)throw Error();const data:unknown=await response.json();if(!valid(data))throw Error();if(active){setResult({binding,value:data});setFailure(null);}})
   .catch(()=>{if(active)setFailure(binding);}).finally(()=>clearTimeout(timer));
  return()=>{active=false;controller.abort();clearTimeout(timer);};
 },[binding,revision]);
 const cards=[value?.orders?{label:t.orders,count:value.orders,icon:'orders' as const,href:`${prefix}/shida/space?view=customer-activity&type=orders&status=ongoing`}:null,
  value?.requests?{label:t.requests,count:value.requests,icon:'requests' as const,href:`${prefix}/shida/space?view=customer-activity&type=requests&status=ongoing`}:null,
  count&&count>0?{label:t.notifications,count,icon:'bell' as const,href:`${prefix}/shida/space?view=messages`}:null].filter(row=>row!==null);
 if(!cards.length&&failure!==binding)return null;
 return <section className="overview-follow-up" aria-label={t.heading}><h2>{t.heading}</h2>
  {failure===binding&&!value&&<p role="alert">{t.failed} <button type="button" onClick={()=>{setFailure(null);setRevision(n=>n+1);}}>{t.retry}</button></p>}
  {!!cards.length&&<div>{cards.map(row=><a href={row.href} key={row.icon}><SpaceIcon name={row.icon}/><span>{row.label}</span><strong>{row.count}</strong><span aria-hidden="true">›</span></a>)}</div>}
  <a className="overview-follow-up-explore" href={`${prefix}/shida`}>{customerActivityCopy[locale].explore} ↗</a>
 </section>;
}

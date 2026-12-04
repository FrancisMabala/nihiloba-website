'use client';

import {useEffect,useRef,useState} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {medaDestination} from '../../lib/meda-navigation';
import {medaExecutionCopy} from '../../lib/meda-execution-copy';
import type {MedaTransaction} from './meda-participation';

type Row={reference:string;listing:{title:string};agreement_mutual:true;transaction?:Pick<MedaTransaction,'status'|'role'|'actions'|'recovery'>|null};
type Page={items:Row[];has_more:boolean;page:number};
const copy={
 fr:{title:'Transports Meda confirmés',help:'Accords confirmés par les deux participants. Le paiement se règle directement entre utilisateurs.',view:'Voir la conversation',empty:'Aucun transport Meda confirmé.',failed:'Les transports Meda sont temporairement indisponibles.',retry:'Réessayer',previous:'Précédent',next:'Suivant'},
 en:{title:'Confirmed Meda transports',help:'Agreements confirmed by both participants. Payment is settled directly between users.',view:'View conversation',empty:'No confirmed Meda transport.',failed:'Meda transports are temporarily unavailable.',retry:'Retry',previous:'Previous',next:'Next'},
 ln:{title:'Bokumbi ya Meda endimami',help:'Bato nyonso mibale bandimi boyokani. Bafutaka bango moko, na nzela ya SHIDA te.',view:'Tala lisolo',empty:'Bokumbi ya Meda oyo endimami ezali te.',failed:'Bokumbi ya Meda ezali te sikoyo.',retry:'Meka lisusu',previous:'Ya liboso',next:'Ya sima'},
 sw:{title:'Usafiri wa Meda uliothibitishwa',help:'Makubaliano yamethibitishwa na washiriki wote wawili. Malipo hufanyika moja kwa moja kati yao.',view:'Tazama mazungumzo',empty:'Hakuna usafiri wa Meda uliothibitishwa.',failed:'Usafiri wa Meda haupatikani kwa sasa.',retry:'Jaribu tena',previous:'Iliyotangulia',next:'Inayofuata'},
} as const;
const nextActionOrder=['confirm_cancellation','dispute_cancellation','confirm_handover','confirm_custody','confirm_amendment','decline_amendment','depart','declare_delivery','confirm_receipt','propose_amendment','request_cancellation'] as const;
export function medaTransactionPresentation(locale:MarketplaceLocale,transaction:Pick<MedaTransaction,'status'|'actions'|'recovery'>){
 const t=medaExecutionCopy[locale];
 const status=transaction.status==='completed'?t.completed:transaction.status==='cancelled'?t.cancelled:
  transaction.status==='reserved'?t.reservedStatus:transaction.status==='handover_pending'||transaction.status==='handover_confirmed'?t.handover:
  transaction.status==='in_transit'?t.transit:transaction.status==='delivery_pending'?t.delivery:
  transaction.status==='cancellation_pending'?t.cancellation_pending:transaction.status==='discrepancy'?t.discrepancy:t.pending;
 const action=nextActionOrder.find(value=>transaction.actions.includes(value));
 return {status,next:action?`${t.nextAction}: ${t[action]}`:null,recovery:transaction.recovery==='support_required'?t.supportDisposition:transaction.recovery==='support_resolved'?t.supportResolved:null};
}

function valid(value:unknown):value is Page{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const data=value as Page;
 return Number.isSafeInteger(data.page)&&data.page>0&&typeof data.has_more==='boolean'&&Array.isArray(data.items)
  &&data.items.length<=12&&data.items.every(row=>row&&/^MEQ_[A-Za-z0-9_-]{1,60}$/.test(row.reference)
   &&row.agreement_mutual===true&&typeof row.listing?.title==='string'&&row.listing.title.length<=200
   &&(row.transaction==null||(typeof row.transaction.status==='string'&&row.transaction.status.length<=40
    &&(row.transaction.role==='sender'||row.transaction.role==='provider')&&Array.isArray(row.transaction.actions)
    &&row.transaction.actions.length<=12&&row.transaction.actions.every(action=>typeof action==='string'&&action.length<=40)
    &&(row.transaction.recovery==null||row.transaction.recovery==='support_required'||row.transaction.recovery==='support_resolved'))));
}

export function MedaConfirmedTransactions({binding,locale,onUnauthorized}:{binding:string;locale:MarketplaceLocale;onUnauthorized:()=>void}){
 const [page,setPage]=useState(1),[retry,setRetry]=useState(0);
 const [result,setResult]=useState<{key:string;data:Page}|null>(null),[error,setError]=useState<string|null>(null);
 const unauthorized=useRef(onUnauthorized);
 useEffect(()=>{unauthorized.current=onUnauthorized;},[onUnauthorized]);
 const key=`${binding}:${page}:${retry}`,data=result?.key===key?result.data:null,failed=error===key,t=copy[locale],e=medaExecutionCopy[locale];
 useEffect(()=>{
  const controller=new AbortController();let active=true;
  fetch(`/api/shida/personal/meda/enquiries/?state=transaction&page=${page}`,{
   credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'X-Shida-Session':binding},
  }).then(async response=>{
   if(response.status===401||response.status===403){if(active)unauthorized.current();return;}
   if(!response.ok)throw Error();
   const value:unknown=await response.json();if(!valid(value)||value.page!==page)throw Error();
   if(active)setResult({key,data:value});
  }).catch(()=>{if(active)setError(key)});
  return()=>{active=false;controller.abort()};
 },[binding,page,retry,key]);
 return <section className="customer-activity-meda-confirmed" aria-busy={!data&&!failed}>
  <h2>{t.title}</h2><p>{t.help}</p>
  {failed?<div role="alert"><p>{t.failed}</p><button type="button" onClick={()=>setRetry(value=>value+1)}>{t.retry}</button></div>
   :!data?<p role="status">…</p>
   :data.items.length?<div className="customer-activity-list">{data.items.map(row=><article className="customer-activity-card" key={row.reference}>
    <div className="customer-activity-main"><h3>{row.listing.title}</h3><p className="customer-activity-meta">{row.reference}</p>
     {row.transaction&&<p className="customer-activity-meta">{e.status}: {medaTransactionPresentation(locale,row.transaction).status} · {row.transaction.role==='sender'?e.sender:e.provider}</p>}
     {row.transaction&&medaTransactionPresentation(locale,row.transaction).next&&<p className="customer-activity-meta">{medaTransactionPresentation(locale,row.transaction).next}</p>}
     {row.transaction&&medaTransactionPresentation(locale,row.transaction).recovery&&<p className="customer-activity-meta">{medaTransactionPresentation(locale,row.transaction).recovery}</p>}
    </div>
    <div className="customer-activity-actions"><a className="customer-activity-primary" href={medaDestination(locale,'conversation',row.reference)}>{row.transaction?.actions.length?e.openConversation:t.view}</a></div>
   </article>)}</div>:<p>{t.empty}</p>}
  {data&&(page>1||data.has_more)&&<nav className="customer-activity-pages"><button type="button" disabled={page===1} onClick={()=>setPage(value=>value-1)}>{t.previous}</button><span>{page}</span><button type="button" disabled={!data.has_more} onClick={()=>setPage(value=>value+1)}>{t.next}</button></nav>}
 </section>;
}

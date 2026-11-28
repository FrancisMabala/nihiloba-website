'use client';
import {SharedProfileIdentity} from "./shared-public-profile";
import {PublicProfileReport} from "./public-profile-report";
import {sharedProfileCopy} from "../../lib/shared-public-profile-copy";

import Link from 'next/link';
import {useCallback,useEffect,useId,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {CheckoutDialog} from './wenze-checkout-dialog';
import {deliveryLabels} from './delivery-details';
import {useWenzeApi} from '../../lib/wenze-seller-api';
import {protectedWenzeOrderHref} from '../../lib/protected-wenze-order';
import {displayProposalMoney,isProposalConversion,isProposalDetail,isProposalMutation,isProposalReview,proposalAmount,proposalDecisions,type ProposalDecision,type ProposalDetail,type ProposalMethod,type ProposalReview,type ProposalScope,type ProposalSummary} from '../../lib/wenze-individual-proposal';
import {proposalCopy,proposalFailure} from '../../lib/wenze-individual-proposal-copy';
import {proposalCommand,proposalDetailQuery,proposalErrorCode,requestBuyerProposal} from '../../services/shida/wenze-proposal-client';
import type {WenzeLocale} from '../../lib/wenze-copy';
import './wenze-proposal.css';

type ProposalRequest=(path:string,init?:RequestInit)=>Promise<unknown>;
type Props={reference:string;locale:WenzeLocale;onChanged?:()=>void;conversationThread?:string;threadLink?:(summary:ProposalSummary)=>ReactNode};

export function BuyerIndividualProposal({reference,locale,binding,product,store,conversationThread,onChanged,threadLink}:Props&{binding:string;product?:string;store?:string}){
 const request=useCallback<ProposalRequest>((path,init)=>requestBuyerProposal(binding,path,init),[binding]);
 return <IndividualProposal reference={reference} locale={locale} role="buyer" binding={binding} product={product} store={store} request={request} conversationThread={conversationThread} onChanged={onChanged} threadLink={threadLink}/>;
}

export function SellerIndividualProposal({reference,locale,product,store,onChanged,conversationThread,threadLink}:Props&{product:string;store:string}){
 const {request:privateRequest,binding}=useWenzeApi();
 const base=`wenze/contexts/personal/stores/${encodeURIComponent(store)}/products/${encodeURIComponent(product)}/proposals`;
 const request=useCallback<ProposalRequest>((path,init)=>privateRequest(base+'/'+path,init),[base,privateRequest]);
 return <IndividualProposal reference={reference} locale={locale} role="seller" binding={binding} product={product} store={store} request={request} onChanged={onChanged} conversationThread={conversationThread} threadLink={threadLink}/>;
}

function IndividualProposal({reference,locale,role,binding,product,store,request,onChanged,conversationThread,threadLink}:Props&ProposalScope&{request:ProposalRequest;binding:string}){
 const t=proposalCopy[locale],id=useId();
 const [attempt,setAttempt]=useState(0);
 const [detail,setDetail]=useState<ProposalDetail|null>(null),[failure,setFailure]=useState<string|null>(null);
 const [olderBusy,setOlderBusy]=useState(false),[olderFailure,setOlderFailure]=useState('');
 const [decision,setDecision]=useState<ProposalDecision|null>(null);
 const [checkout,setCheckout]=useState(false);
 const [converted,setConverted]=useState<string|null>(null);
 const alive=useRef(true),olderLock=useRef(false),focusResult=useRef(false),heading=useRef<HTMLHeadingElement>(null);
 const scope:ProposalScope={role,product,store,reference,thread:conversationThread};
 const encoded=encodeURIComponent(reference);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]);
  void request(encoded+'?'+proposalDetailQuery(locale)+(conversationThread?'&event_limit=1':''),{signal}).then(value=>{
   if(!isProposalDetail(value,{role,product,store,reference,thread:conversationThread})||converted!==null&&value.order_ref!==converted)throw Error('proposal_detail_contract');
   if(active){setDetail(value);setFailure(null);}
  }).catch(error=>{if(active)setFailure(proposalFailure(locale,proposalErrorCode(error)));});
  return()=>{active=false;controller.abort();};
 },[encoded,locale,product,reference,request,role,store,attempt,converted,conversationThread]);
 useEffect(()=>{
  if(focusResult.current&&heading.current){focusResult.current=false;heading.current.focus();}
 },[detail,converted,failure]);

 function refresh(){
  setDetail(null);setFailure(null);setOlderFailure('');setAttempt(value=>value+1);
 }
 async function older(){
  const before=detail?.next_before_revision;
  if(!before||!detail||olderLock.current)return;
  const current=detail.revision;
  olderLock.current=true;setOlderBusy(true);setOlderFailure('');
  try{
   const value=await request(encoded+'?'+proposalDetailQuery(locale,before));
   if(!isProposalDetail(value,scope,before))throw Error('proposal_history_contract');
   if(!alive.current)return;
   if(value.revision!==current){refresh();return;}
   setDetail(previous=>previous?.next_before_revision===before&&previous.revision===current
    ?{...previous,events:[...previous.events,...value.events],next_before_revision:value.next_before_revision}:previous);
  }catch(error){if(alive.current)setOlderFailure(proposalFailure(locale,proposalErrorCode(error)));}
  finally{olderLock.current=false;if(alive.current)setOlderBusy(false);}
 }
 function changed(){
  focusResult.current=true;
  setDecision(null);setCheckout(false);onChanged?.();refresh();
 }

 const orderRef=converted??detail?.order_ref;
 const orderLink=orderRef&&(role==='buyer'
  ?protectedWenzeOrderHref(locale,{role:'customer',reference:orderRef})
  :store?protectedWenzeOrderHref(locale,{role:'seller',reference:orderRef,store}):null);

 if(!failure&&!detail&&!orderLink)return <p className="wenze-proposal" role="status">{t.loading}</p>;
 const canFinalize=detail?.viewer_role==='buyer'&&detail.status==='accepted_unreserved'&&!!detail.agreed_amount
  &&detail.allowed_actions.includes('finalize')&&detail.available_fulfillment_methods.length>0&&!orderLink;
 return <section className="wenze-proposal" aria-labelledby={id}>
  <header><h2 id={id} ref={heading} tabIndex={-1}>{t.title}</h2><p>{reference}</p></header>
  {orderLink&&<div role="status"><p>{t.orderCreated}</p><Link className="button button-primary" href={orderLink}>{t.viewOrder}</Link></div>}
  {failure&&<div role="alert"><p>{failure}</p><button type="button" onClick={refresh}>{t.retry}</button></div>}
  {!failure&&detail&&<>
   <p><SharedProfileIdentity value={detail.counterparty_profile} fallback={sharedProfileCopy[locale][role==="buyer"?"seller":"buyer"]}
    locale={locale} binding={binding} source={{kind:"wenze_proposal",reference:detail.reference}}/></p>
   <PublicProfileReport value={detail.counterparty_profile} locale={locale} binding={binding} source={{kind:"wenze_proposal",reference:detail.reference}}/>
   <dl className="wenze-proposal-facts">
    <div><dt>{t.state}</dt><dd>{detail.status_label}</dd></div>
    <div><dt>{t.advertised}</dt><dd>{displayProposalMoney(detail.advertised_amount,locale)}</dd></div>
    <div><dt>{t.current}</dt><dd>{displayProposalMoney(detail.current_amount,locale)}</dd></div>
    {detail.agreed_amount&&<div><dt>{t.agreed}</dt><dd>{displayProposalMoney(detail.agreed_amount,locale)}</dd></div>}
   </dl>
   {detail.status==='accepted_unreserved'&&!orderLink&&<p>{t.unreserved}</p>}
   {!conversationThread&&threadLink?.(detail)}
   <div className="wenze-proposal-actions">
    {proposalDecisions(detail).map(action=><button key={action} type="button" onClick={()=>setDecision(action)}>{t[action]}</button>)}
    {canFinalize&&<button type="button" className="button button-primary" onClick={()=>setCheckout(true)}>{t.review}</button>}
   </div>
   {!conversationThread&&<>
   <h3>{t.history}</h3>
   <ol className="wenze-proposal-history">{detail.events.map(event=><li key={event.reference}>
    <strong>{t[event.kind]} · {displayProposalMoney(event.agreed_amount??event.current_amount,locale)}</strong>
    <p>{t[event.actor]} · <time dateTime={event.created_at}>{new Intl.DateTimeFormat(locale==='ln'?'fr-CD':locale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(event.created_at))}</time></p>
    {event.note&&<p className="wenze-proposal-note">{event.note}</p>}
   </li>)}</ol>
   {detail.next_before_revision&&<button type="button" disabled={olderBusy} onClick={()=>void older()}>{olderBusy?t.busy:t.older}</button>}
   {olderFailure&&<p role="alert">{olderFailure}</p>}
   </>}
   {decision&&proposalDecisions(detail).includes(decision)&&<DecisionDialog key={decision+':'+detail.revision} decision={decision} detail={detail} scope={scope} locale={locale} request={request} onClose={()=>setDecision(null)} onChanged={changed}/>}
   {checkout&&canFinalize&&<ProposalCheckout key={detail.revision} detail={detail} locale={locale} request={request} onClose={()=>setCheckout(false)} onStale={changed} onConverted={order=>{setConverted(order);changed();}}/>}
  </>}
 </section>;
}

function DecisionDialog({decision,detail,scope,locale,request,onClose,onChanged}:{decision:ProposalDecision;detail:ProposalSummary;scope:ProposalScope;locale:WenzeLocale;request:ProposalRequest;onClose:()=>void;onChanged:()=>void}){
 const t=proposalCopy[locale];
 const [counter,setCounter]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[stale,setStale]=useState(false);
 const alive=useRef(true),lock=useRef(false),retry=useRef<{body:string;key:string}|null>(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 async function submit(event:FormEvent){
  event.preventDefault();
  if(lock.current||stale)return;
  const amount=decision==='counter'?proposalAmount(counter):null;
  if(decision==='counter'&&!amount){setError(t.invalidAmount);return;}
  const body={action:decision,expected_revision:detail.revision,...(amount?{amount}:{}),...(note.trim()?{note:note.trim()}:{})};
  const fingerprint=JSON.stringify(body);
  if(retry.current?.body!==fingerprint)retry.current={body:fingerprint,key:crypto.randomUUID()};
  const key=retry.current.key;
  lock.current=true;setBusy(true);setError('');
  try{
   const value=await request(encodeURIComponent(detail.reference)+'/actions?language='+locale,proposalCommand({...body,idempotency_key:key},key));
   if(!isProposalMutation(value,scope))throw Error('proposal_action_contract');
   if(alive.current)onChanged();
  }catch(caught){
   if(alive.current){
    const code=proposalErrorCode(caught);
    setError(proposalFailure(locale,code));
    setStale(['wenze_proposal_stale','wenze_unavailable','wenze_idempotency_conflict'].includes(code));
   }
  }finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 return <CheckoutDialog title={t[decision]} locale={locale} onClose={()=>{if(!lock.current)onClose();}}>
  <p>{t.current}: <strong>{displayProposalMoney(detail.current_amount,locale)}</strong></p>
  <form className="wenze-proposal-form" onSubmit={event=>void submit(event)}>
   {decision==='counter'&&<label>{t.amount} ({detail.current_amount.currency})<input required inputMode="decimal" maxLength={15} value={counter} disabled={busy||stale} onChange={event=>setCounter(event.currentTarget.value)}/></label>}
   <label>{t.note}<textarea maxLength={500} value={note} disabled={busy||stale} onChange={event=>setNote(event.currentTarget.value)}/></label>
   {error&&<p role="alert">{error}</p>}
   {stale?<button type="button" onClick={onChanged}>{t.retry}</button>:<button className="button button-primary" disabled={busy}>{busy?t.busy:t[decision]}</button>}
  </form>
 </CheckoutDialog>;
}

function ProposalCheckout({detail,locale,request,onClose,onStale,onConverted}:{detail:ProposalSummary;locale:WenzeLocale;request:ProposalRequest;onClose:()=>void;onStale:()=>void;onConverted:(reference:string)=>void}){
 const t=proposalCopy[locale],delivery=deliveryLabels[locale];
 const [method,setMethod]=useState<ProposalMethod|''>(''),[destination,setDestination]=useState({city:'',commune:'',address:'',quartier:'',area:'',landmark:'',instructions:''});
 const [review,setReview]=useState<ProposalReview|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[stale,setStale]=useState(false);
 const key=useRef<string|null>(null),alive=useRef(true),lock=useRef(false);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 async function submit(event:FormEvent){
  event.preventDefault();
  if(lock.current||!method||stale||!detail.available_fulfillment_methods.includes(method))return;
  lock.current=true;setBusy(true);setError('');
  const base=encodeURIComponent(detail.reference);
  try{
   if(!review){
    const cleaned=Object.fromEntries(Object.entries(destination).map(([field,value])=>[field,value.trim()]).filter(([,value])=>!!value));
    const value=await request(base+'/checkout-review',proposalCommand({expected_revision:detail.revision,fulfillment_method:method,...(method==='delivery'?{delivery:cleaned}:{})}));
    if(!isProposalReview(value,detail,method))throw Error('proposal_review_contract');
    if(alive.current){key.current=null;setReview(value);}
   }else{
    key.current??=crypto.randomUUID();
    const value=await request(base+'/finalize',proposalCommand({expected_revision:detail.revision,review_ref:review.review_ref,idempotency_key:key.current},key.current));
    if(!isProposalConversion(value,detail))throw Error('proposal_conversion_contract');
    if(alive.current)onConverted(value.order_ref);
   }
  }catch(caught){
   if(!alive.current)return;
   const code=proposalErrorCode(caught);
   setError(code==='validation_error'?t.invalidDetails:proposalFailure(locale,code));
   if(code==='wenze_checkout_review_stale'){setReview(null);key.current=null;}
   if(['wenze_proposal_stale','wenze_article_unavailable','wenze_unavailable','wenze_cash_not_available'].includes(code))setStale(true);
  }finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 return <CheckoutDialog title={t.review} locale={locale} onClose={()=>{if(!lock.current)onClose();}}>
  <p>{t.noPayment}</p>
  <form className="wenze-proposal-form" onSubmit={event=>void submit(event)}>
   <label>{t.method}<select value={method} required disabled={busy||stale||!!review} onChange={event=>setMethod(event.currentTarget.value as ProposalMethod)}>
    <option value="">—</option>{detail.available_fulfillment_methods.map(value=><option key={value} value={value}>{delivery[value]}</option>)}
   </select></label>
   {method==='delivery'&&!review&&(['city','commune','address','quartier','area','landmark','instructions'] as const).map(field=><label key={field}>{delivery[field]}<input required={field==='city'||field==='commune'||field==='address'} maxLength={field==='instructions'||field==='address'?500:120} disabled={busy||stale} value={destination[field]} onChange={event=>setDestination(previous=>({...previous,[field]:event.target.value}))}/></label>)}
   {review&&<dl className="wenze-proposal-facts">
    <div><dt>{t.agreed}</dt><dd>{displayProposalMoney(review.item_amount,locale)}</dd></div>
    <div><dt>{t.fees}</dt><dd>{review.delivery_fee_status==='pending'?t.feePending:review.delivery_fee?displayProposalMoney(review.delivery_fee,locale):'—'}</dd></div>
    <div><dt>{t.total}</dt><dd>{review.total?displayProposalMoney(review.total,locale):'—'}</dd></div>
   </dl>}
   {error&&<p role="alert">{error}</p>}
   {stale?<button type="button" onClick={onStale}>{t.retry}</button>:<button className="button button-primary" disabled={busy||!method}>{busy?t.busy:review?t.finalize:t.review}</button>}
  </form>
 </CheckoutDialog>;
}

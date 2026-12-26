'use client';
import {SharedProfileIdentity} from "./shared-public-profile";
import {PublicProfileReport} from "./public-profile-report";
import {TrustBlockControl} from './trust-block-control';
import Link from 'next/link';

import {useCallback,useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {wenzeConversationCopy} from '../../lib/wenze-conversation-copy';
import {proposalCopy} from '../../lib/wenze-individual-proposal-copy';
import {displayProposalMoney} from '../../lib/wenze-individual-proposal';
import {conversationBody,isConversationDetail,isConversationPage,isConversationRead,isConversationSend,isConversationSummary,isReceiptConversation,paymentReceiptFragment,type ConversationBucket,type ConversationDetail,type ConversationRole,type ConversationScope,type ConversationSection,type ConversationSummary} from '../../lib/wenze-conversation';
import {wenzeTransactionHref} from '../../lib/wenze-individual-transaction-copy';
import {r6Text} from '../../lib/wenze-r6-copy';
import {transactionStatusText} from '../../lib/transactions-copy';
import {ClientToolbar,FollowAction} from "./management-ui";
import {useDebouncedSearch} from "./management-search-field";
import {DashboardApiError} from '../../lib/wenze-seller-api';
import {PERSONAL_SESSION_EVENT} from '../../lib/personal-session-browser';
import {LOGIN_EVENT} from '../../lib/personal-login-browser';
import type {WenzeLocale} from '../../lib/wenze-copy';
import {requestConversation,requestConversationWhatsApp} from '../../services/shida/wenze-conversation-client';
import {TrustConversationReport} from './trust-conversation-report';
import {WenzeConversationSafety} from './wenze-conversation-safety';
import './wenze-conversation.css';

type Base={binding:string;locale:WenzeLocale;role:ConversationRole;product?:string;store?:string};
const words=(locale:WenzeLocale)=>wenzeConversationCopy[locale];
const participant=(locale:WenzeLocale,role:ConversationRole)=>words(locale)[role==='buyer'?'seller':'buyer'];
const time=(locale:WenzeLocale,value:string)=>new Intl.DateTimeFormat(locale==='ln'?'fr-CD':locale,{dateStyle:'short',timeStyle:'short'}).format(new Date(value));
const denied=(error:unknown)=>error instanceof DashboardApiError&&[401,403,404].includes(error.status);
const paymentEventsQuery={include_payment_events:'true'};
const sameConversation=(first:ConversationSummary,second:ConversationSummary)=>first.thread_ref===second.thread_ref
 &&first.order_ref===second.order_ref&&first.product_ref===second.product_ref&&first.store_ref===second.store_ref;
export const buckets=['all','pending','processed'] as const;
export function bucketLabel(locale:WenzeLocale,bucket:ConversationBucket){
 const t=words(locale);
 return bucket==='all'?t.all:bucket==='pending'?t.waiting:t.handled;
}
export function conversationStatus(locale:WenzeLocale,status:string){
 const p=proposalCopy[locale];
 switch(status){
  case 'ready':case 'preparing':case 'out_for_delivery':return r6Text(locale,status);
  case 'counter_offered':return p.countered;
  case 'accepted_unreserved':return p.accepted;
  case 'cancelled':return p.cancelled;
  case 'declined':return p.declined;
  case 'expired':return p.expired;
  case 'converted':return p.converted;
  default:return transactionStatusText(locale,status);
 }
}

export function WenzeConversationList({binding,locale,role,product,store,section,bucket,selected,changed,link}:{section:ConversationSection;bucket:ConversationBucket;selected?:string|null;changed:number;link:(row:ConversationSummary,content:ReactNode)=>ReactNode}&Base){
 const t=words(locale);
 const [query,setQuery]=useState(""),[filter,setFilter]=useState("all");
 const q=useDebouncedSearch(query.trim().slice(0,180));
 const listRequest=useRef<AbortController|null>(null);
 const scope=JSON.stringify({binding,locale,role,product,store,section,bucket,q,filter});
 const [loaded,setLoaded]=useState<{scope:string;items:ConversationSummary[];next:string|null;extended:boolean}|null>(null);
 const [failure,setFailure]=useState(''),[attempt,setAttempt]=useState(0),[moreBusy,setMoreBusy]=useState(false);
 const live=useRef(true),generation=useRef(0);
 useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
 const page=loaded?.scope===scope?loaded:null;
 const get=useCallback(async(before?:string,signal?:AbortSignal)=>{
  const value=await requestConversation(binding,locale,'',{role,section,bucket,
   ...(role==="seller"&&q?{q}:{}),...(role==="seller"&&filter==="unread"?{unread:"true"}:{}),
   ...(role==="seller"&&filter==="follow"?{follow_up:"true"}:{}),...(product?{product_ref:product}:{}),...(before?{before}:{})},undefined,signal);
  if(!isConversationPage(value,{role,product,store},section)||before&&value.next_cursor===before)throw Error('conversation_list');
  return value;
 },[binding,locale,role,product,store,section,bucket,q,filter]);
 useEffect(()=>{
  const epoch=++generation.current,controller=new AbortController();
  let listening=true;listRequest.current=controller;
  void get(undefined,AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])).then(result=>{
   if(listening&&generation.current===epoch){setLoaded(current=>{
    if(filter!=="all"||q||current?.scope!==scope||!current.extended)return {scope,items:result.items,next:result.next_cursor,extended:false};
    const first=result.items.map(row=>row.thread_ref);
    return {...current,items:[...result.items,...current.items.filter(row=>!first.includes(row.thread_ref))]};
   });setFailure('');}
  }).catch(error=>{if(listening&&generation.current===epoch){if(denied(error))setLoaded(null);setFailure(denied(error)?t.unavailable:t.failed);}});
  return()=>{listening=false;controller.abort();};
 },[scope,get,t,attempt,changed,filter,q]);
 async function more(){
  if(!page?.next||moreBusy)return;
  const before=page.next,epoch=generation.current;
  setMoreBusy(true);
  try{
   const result=await get(before,AbortSignal.any([listRequest.current!.signal,AbortSignal.timeout(15000)]));
   if(live.current&&epoch===generation.current)setLoaded(current=>current?.scope===scope&&current.next===before
    ?{scope,items:[...current.items,...result.items.filter(item=>!current.items.some(row=>row.thread_ref===item.thread_ref))],next:result.next_cursor,extended:true}:current);
  }catch{if(live.current&&epoch===generation.current)setFailure(t.failed);}
  finally{if(live.current)setMoreBusy(false);}
 }
 return <>
  {role==="seller"&&<ClientToolbar locale={locale} query={query} onQuery={setQuery} filter={filter} onFilter={setFilter}/>}
  {failure&&<p role="alert">{failure} <button type="button" onClick={()=>{setFailure('');setAttempt(n=>n+1);}}>{t.retry}</button></p>}
  {!page&&!failure&&<p role="status">{t.loading}</p>}
  {page&&!page.next&&!failure&&page.items.length===0&&<p>{t.empty}</p>}
  {!!page?.items.length&&<ol>{page.items.map(row=><li key={row.thread_ref} data-current={selected===row.thread_ref}>
   {link(row,<><SharedProfileIdentity value={row.counterparty_profile} fallback={participant(locale,role)} locale={locale}
      binding={binding} source={{kind:"wenze_thread",reference:row.thread_ref}}/>{!product&&row.product_title&&' · '+row.product_title}<time dateTime={row.last_activity_at}>{time(locale,row.last_activity_at)}</time>
    <span className="wzc-status">{conversationStatus(locale,row.status)}{row.current_amount&&' · '+displayProposalMoney(row.current_amount,locale)}</span>
    {!!row.unread_count&&<span className="wzc-unread">{t.unread} <span>{row.unread_count}</span></span>}
    {row.preview&&<p>{row.preview}</p>}</>)}
  </li>)}</ol>}
  {page?.next&&<button type="button" disabled={moreBusy} onClick={()=>void more()}>{t.more}</button>}
 </>;
}

type Locator={thread?:string;source?:ConversationScope['source']};
type WhatsAppTab={tab:Window;originalDocument:Document};
function ownsWhatsAppTab({tab,originalDocument}:WhatsAppTab){
 try{
  return !tab.closed&&tab.document===originalDocument&&tab.location.href==='about:blank'
   &&originalDocument.body.childNodes.length===0;
 }catch{return false;}
}
export function WenzeConversationView({binding,locale,role,product,store,thread,source,back,controls,onRead}:{back?:ReactNode;controls?:(detail:ConversationDetail,refresh:()=>void)=>ReactNode;onRead?:()=>void}&Base&Locator){
 const t=words(locale);
 const [detail,setDetail]=useState<ConversationDetail|null>(null),[failure,setFailure]=useState(''),[attempt,setAttempt]=useState(0);
 const [olderBusy,setOlderBusy]=useState(false),[olderError,setOlderError]=useState(false);
 const [body,setBody]=useState(''),[sending,setSending]=useState(false),[sendError,setSendError]=useState(''),[readError,setReadError]=useState(false);
 const [generation,setGeneration]=useState(0);
 const [visible,setVisible]=useState<string|null>(null),[readRetry,setReadRetry]=useState(0);
 const [handoffStatus,setHandoffStatus]=useState<{scope:object;state:'loading'|'failed'}|null>(null);
 const handoffHelpId=useId();
 const handoff=useRef<(WhatsAppTab&{controller:AbortController})|null>(null);
 const invalidatedBinding=useRef<string|null>(null);
 const loadController=useRef<AbortController|null>(null),olderController=useRef<AbortController|null>(null);
 const active=useRef(true),epoch=useRef(0),inFlight=useRef(false),readInFlight=useRef(false),lastRead=useRef('');
 const loadedThread=useRef<string|null>(null),readNotice=useRef(onRead);
 const composer=useRef<HTMLTextAreaElement>(null),hasLoadedOlder=useRef(false);
 const cursorNode=useRef<HTMLLIElement>(null),scrollbox=useRef<HTMLOListElement>(null),scrollMode=useRef<'bottom'|'preserve'|null>('bottom');
 const preserve=useRef<{height:number;top:number}|null>(null);
 const retry=useRef<{body:string;key:string}|null>(null);
 const kind=source?.kind,reference=source?.reference;
 const handoffKey=JSON.stringify([binding,locale,role,product,store,thread,kind,reference,
  detail?.thread_ref,detail?.store_ref,detail?.product_ref,detail?.order_ref,detail?.proposal_ref,detail?.inquiry_ref,detail?.can_handoff]);
 const handoffScope=useMemo(()=>({key:handoffKey}),[handoffKey]);
 const handoffState=handoffStatus?.scope===handoffScope?handoffStatus.state:null;
 const cancelHandoff=useCallback(()=>{
  const pending=handoff.current;
  if(!pending)return;
  handoff.current=null;
  pending.controller.abort();
  if(ownsWhatsAppTab(pending))pending.tab.close();
 },[]);
 useLayoutEffect(()=>cancelHandoff,[cancelHandoff,handoffScope]);
 useLayoutEffect(()=>{
  const invalidate=()=>{
   invalidatedBinding.current=binding;
   loadController.current?.abort();
   olderController.current?.abort();
   setDetail(current=>current&&isReceiptConversation(current)?null:current);
   cancelHandoff();
   setHandoffStatus(null);
  };
  const storage=(event:StorageEvent)=>{
   if(!event.key||[PERSONAL_SESSION_EVENT,LOGIN_EVENT,'shida-personal-login-unconfirmed'].includes(event.key))invalidate();
  };
  const events=[PERSONAL_SESSION_EVENT,LOGIN_EVENT,'shida-signout'];
  for(const event of events)window.addEventListener(event,invalidate,true);
  window.addEventListener('storage',storage,true);
  return()=>{
   for(const event of events)window.removeEventListener(event,invalidate,true);
   window.removeEventListener('storage',storage,true);
  };
 },[binding,cancelHandoff]);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 useEffect(()=>{readNotice.current=onRead;},[onRead]);
 const load=useCallback(async(signal:AbortSignal)=>{
  let selected=thread;
  let located:ConversationSummary|undefined;
  const scope:ConversationScope={role,product,store,source:kind&&reference?{kind,reference}:undefined};
  if(!selected&&scope.source){
   const match=scope.source;
   const value=match.kind==='order'
    ?await requestConversation(binding,locale,'open-order',{}, {order_ref:match.reference,...(product?{product_ref:product}:{})},signal)
    :await requestConversation(binding,locale,'resolve',{source:match.kind,reference:match.reference},undefined,signal);
   if(!isConversationSummary(value,match.kind==='order'?scope:{...scope,product:undefined}))throw Error('conversation_locator');
   selected=value.thread_ref;
   located=value;
  }
  if(!selected||signal.aborted)throw Error('conversation_locator');
  const query:Record<string,string>=product?{product_ref:product}:{};
  const detailScope={...scope,thread:selected};
  if(!located||!isReceiptConversation(located)){
   const legacy=await requestConversation(binding,locale,selected,query,undefined,signal);
   if(!isConversationDetail(legacy,detailScope))throw Error('conversation_detail');
   if(!isReceiptConversation(legacy))return legacy;
   located=legacy;
  }
  if(signal.aborted||invalidatedBinding.current===binding)throw Error('conversation_detail');
  const value=await requestConversation(binding,locale,selected,{...query,...paymentEventsQuery},undefined,signal);
  if(!isConversationDetail(value,detailScope,true)||!sameConversation(located,value))throw Error('conversation_detail');
  return value;
 },[binding,kind,locale,product,reference,role,store,thread]);
 useEffect(()=>{
  const current=++epoch.current,controller=new AbortController();
  loadController.current=controller;
  olderController.current?.abort();
  hasLoadedOlder.current=false;
  let listening=true;
  void load(AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])).then(value=>{
   if(!listening||controller.signal.aborted||epoch.current!==current)return;
   loadedThread.current=value.thread_ref;
   setDetail(value);setGeneration(current);setReadError(false);setFailure('');
  }).catch(error=>{if(listening&&!controller.signal.aborted&&epoch.current===current){if(denied(error)||error instanceof Error&&error.message.startsWith('conversation_')){loadedThread.current=null;setDetail(null);}setFailure(denied(error)?t.unavailable:t.failed);}});
  return()=>{listening=false;controller.abort();olderController.current?.abort();};
 },[load,attempt,t]);
 const refresh=useCallback(()=>{setFailure('');setAttempt(n=>n+1);},[]);
 useEffect(()=>{
  const focus=()=>{
   const box=scrollbox.current;
   const readingEarlier=hasLoadedOlder.current||!!box&&box.scrollTop+box.clientHeight+2<box.scrollHeight;
   if(document.visibilityState==='visible'&&!handoff.current&&!readingEarlier&&document.activeElement!==composer.current)refresh();
  };
  window.addEventListener('focus',focus);
  return()=>window.removeEventListener('focus',focus);
 },[refresh]);
 useEffect(()=>{
  const box=scrollbox.current;
  if(box&&scrollMode.current==='bottom')box.scrollTop=box.scrollHeight;
  if(box&&scrollMode.current==='preserve'&&preserve.current)box.scrollTop=preserve.current.top+box.scrollHeight-preserve.current.height;
  scrollMode.current=null;
 },[detail]);
 const through=detail?.read_through;
 useEffect(()=>{
  const node=cursorNode.current;
  if(!node||!through)return;
  let intersecting=false;
  const onVisibility=()=>setVisible(intersecting&&document.visibilityState==='visible'&&document.hasFocus()?through:null);
  const observer=new IntersectionObserver(entries=>{intersecting=entries.some(entry=>entry.isIntersecting);onVisibility();},{threshold:0.1});
  observer.observe(node);
  document.addEventListener('visibilitychange',onVisibility);
  window.addEventListener('focus',onVisibility);
  window.addEventListener('blur',onVisibility);
  return()=>{observer.disconnect();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('focus',onVisibility);window.removeEventListener('blur',onVisibility);};
 },[generation,through]);
 const threadRef=detail?.thread_ref,unread=detail?.unread_count;
 useEffect(()=>{
  if(!through||visible!==through||!threadRef||!unread||lastRead.current===through||readInFlight.current||epoch.current!==generation)return;
  if(document.visibilityState!=='visible'||!document.hasFocus())return;
  readInFlight.current=true;
  void requestConversation(binding,locale,threadRef+'/read',{}, {through}).then(value=>{
   if(!isConversationRead(value))throw Error('conversation_read');
   if(active.current&&epoch.current===generation){
    lastRead.current=through;setReadError(false);
    setDetail(current=>current?.thread_ref===threadRef&&current.read_through===through?{...current,unread_count:value.unread_count}:current);
    readNotice.current?.();
   }
  }).catch(()=>{if(active.current&&epoch.current===generation)setReadError(true);}).finally(()=>{
   readInFlight.current=false;
   if(active.current&&epoch.current!==generation)setReadRetry(value=>value+1);
  });
 },[binding,generation,locale,readRetry,threadRef,through,unread,visible]);
 async function older(){
  if(!detail?.next_cursor||olderController.current||epoch.current!==generation||invalidatedBinding.current===binding)return;
  const {next_cursor:before,thread_ref:target}=detail,current=epoch.current;
  const includePaymentEvents=isReceiptConversation(detail);
  const controller=new AbortController();
  olderController.current=controller;
  const isCurrent=()=>active.current&&!controller.signal.aborted&&current===epoch.current
   &&loadedThread.current===target&&invalidatedBinding.current!==binding;
  setOlderBusy(true);setOlderError(false);
  try{
   const result=await requestConversation(binding,locale,target,{before,...(product?{product_ref:product}:{}),
    ...(includePaymentEvents?paymentEventsQuery:{})},undefined,AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]));
   if(!isConversationDetail(result,{role,thread:target,product,store,source},includePaymentEvents)
    ||!sameConversation(detail,result)||result.next_cursor===before)throw Error('conversation_page');
   if(!isCurrent())return;
   hasLoadedOlder.current=true;
   const box=scrollbox.current;
   if(box){preserve.current={height:box.scrollHeight,top:box.scrollTop};scrollMode.current='preserve';}
   setDetail(previous=>previous?.next_cursor===before
    ?{...previous,timeline:[...result.timeline.filter(row=>!previous.timeline.some(item=>item.reference===row.reference)),...previous.timeline],next_cursor:result.next_cursor}:previous);
  }catch(error){
   if(!isCurrent())return;
   if(includePaymentEvents&&denied(error)){
    loadedThread.current=null;
    setDetail(null);
    setFailure(t.unavailable);
   }else setOlderError(true);
  }
  finally{
   if(olderController.current===controller){olderController.current=null;if(active.current)setOlderBusy(false);}
  }
 }
 async function submit(event:FormEvent){
  event.preventDefault();
  if(!detail?.can_send||inFlight.current)return;
  const normalized=conversationBody(body);
  if(!normalized){setSendError(t.invalidMessage);return;}
  if(retry.current?.body!==normalized)retry.current={body:normalized,key:crypto.randomUUID()};
  const key=retry.current.key,target=detail.thread_ref;
  const current=()=>active.current&&loadedThread.current===target&&retry.current?.key===key;
  inFlight.current=true;setSending(true);setSendError('');
  try{
   const value=await requestConversation(binding,locale,target+'/messages',{}, {body:normalized,idempotency_key:key});
   if(!isConversationSend(value,role,target,key))throw Error('conversation_send');
   if(current()){setBody('');retry.current=null;scrollMode.current='bottom';refresh();readNotice.current?.();}
  }catch(error){if(current()){setSendError(denied(error)?t.unavailable:t.sendFailed);}}
  finally{inFlight.current=false;if(active.current)setSending(false);}
 }
 async function continueOnWhatsApp(action:HTMLButtonElement){
  if(!detail?.can_handoff||loadedThread.current!==detail.thread_ref||handoff.current||epoch.current!==generation
   ||invalidatedBinding.current===binding)return;
  const hadFocus=document.activeElement===action;
  const tab=window.open('','_blank');
  if(!tab){setHandoffStatus({scope:handoffScope,state:'failed'});return;}
  tab.opener=null;
  const pending={controller:new AbortController(),tab,originalDocument:tab.document};
  handoff.current=pending;
  setHandoffStatus({scope:handoffScope,state:'loading'});
  try{
   const signal=AbortSignal.any([pending.controller.signal,AbortSignal.timeout(15000)]);
   const url=await requestConversationWhatsApp(binding,detail.thread_ref,signal);
   if(handoff.current!==pending)return;
   if(!ownsWhatsAppTab(pending)||epoch.current!==generation)throw Error('conversation_handoff');
   const link=pending.originalDocument.createElement('a');
   link.href=url;
   link.rel='noreferrer';
   pending.originalDocument.body.append(link);
   try{link.click();}finally{link.remove();}
   setHandoffStatus(null);
  }catch{
   if(handoff.current===pending){
    if(ownsWhatsAppTab(pending)){
     tab.close();
     const focus=document.activeElement;
     if(hadFocus&&action.isConnected&&(focus===action||focus===document.body))action.focus({preventScroll:true});
    }
    setHandoffStatus({scope:handoffScope,state:'failed'});
   }
  }finally{
   if(handoff.current===pending)handoff.current=null;
  }
 }
 const p=proposalCopy[locale];
 return <section className="wzc-detail" aria-label={t.title}>
  {back}
  <header><h2><SharedProfileIdentity value={detail?.counterparty_profile} fallback={participant(locale,role)} locale={locale}
    binding={binding} source={detail?{kind:"wenze_thread",reference:detail.thread_ref}:undefined}/></h2>{detail&&<><p>{detail.product_title}</p><p className="wzc-status">{conversationStatus(locale,detail.status)} · {detail.order_ref??detail.proposal_ref??detail.inquiry_ref}</p></>}</header>
  {detail&&<><PublicProfileReport value={detail.counterparty_profile} binding={binding} locale={locale} source={{kind:"wenze_thread",reference:detail.thread_ref}}/><TrustBlockControl locale={locale} binding={binding} marketplace="wenze" contextRef={detail.thread_ref}/><TrustConversationReport locale={locale} binding={binding} marketplace="wenze" threadRef={detail.thread_ref}/></>}
  {failure&&<p role="alert">{failure} <button type="button" onClick={refresh}>{t.retry}</button></p>}
  {!failure&&!detail&&<p role="status">{t.loading}</p>}
  {detail&&<>
   {role==="seller"&&typeof detail.follow_up==="boolean"&&<FollowAction key={detail.thread_ref} locale={locale} value={detail.follow_up} failed={t.failed} save={async follow_up=>{
    const ref=detail.thread_ref;
    try{
     const updated=await requestConversation(binding,locale,ref+"/follow-up",{},{workspace_ref:detail.store_ref,follow_up});
     if(!updated||typeof updated!=="object"||!("follow_up" in updated)||updated.follow_up!==follow_up)throw Error();
     if(!active.current)return;
     setDetail(row=>row?.thread_ref===ref?{...row,follow_up}:row);readNotice.current?.();
    }catch(error){if(denied(error)){setDetail(null);setFailure(t.unavailable);}throw error;}
   }}/>}
   {controls?.(detail,refresh)}
   <WenzeConversationSafety key={detail.thread_ref} locale={locale} threadRef={detail.thread_ref} body={body}/>
   <div className="wzc-detail-actions">
    <button type="button" onClick={refresh}>{t.refresh}</button>
    {detail.next_cursor&&<button type="button" disabled={olderBusy} onClick={()=>void older()}>{t.older}</button>}
   </div>
   {detail.can_handoff&&<div className="wzc-handoff">
    <button type="button" aria-describedby={handoffHelpId}
     aria-disabled={handoffState==='loading'} onClick={event=>void continueOnWhatsApp(event.currentTarget)}>{t.whatsappContinue}</button>
    <p id={handoffHelpId}>{t.whatsappHelp}</p>
    {handoffState==='loading'&&<p role="status">{t.whatsappLoading}</p>}
    {handoffState==='failed'&&<p role="alert">{t.whatsappFailed}</p>}
   </div>}
   {olderError&&<p role="alert">{t.failed}</p>}
   {detail.timeline.length?<ol className="wzc-timeline" ref={scrollbox} tabIndex={0} aria-label={t.title}>
    {detail.timeline.map(item=><li key={item.reference} ref={item.reference===through?cursorNode:undefined} data-own={item.actor_role===role} data-event={item.type!=='message'}>
     <strong>{item.type==='order_event'?(item.event==='payment_confirmed'?t.cashReceived:p.orderCreated):item.type==='proposal_event'?p[item.event as 'accepted']:item.actor_role===role?t.you:participant(locale,role)}</strong>
     {item.amount&&<p>{displayProposalMoney(item.amount,locale)}</p>}
     {item.body&&<p>{item.body}</p>}
     {item.type==='order_event'&&item.event==='payment_confirmed'&&detail.order_ref&&
      <p><Link className="button button-secondary" href={wenzeTransactionHref(locale,detail.order_ref)+'#'+paymentReceiptFragment}>{t.paymentReceipt}</Link></p>}
     <time dateTime={item.created_at}>{time(locale,item.created_at)}</time>
    </li>)}
   </ol>:<p>{t.empty}</p>}
   {readError&&<p role="alert">{t.readFailed} <button type="button" onClick={()=>setReadRetry(n=>n+1)}>{t.retry}</button></p>}
   {detail.can_send&&<form className="wzc-composer" onSubmit={event=>void submit(event)}>
    <label>{t.message}<textarea ref={composer} value={body} maxLength={1000} required rows={2} readOnly={sending} onChange={event=>{
     const value=event.currentTarget.value;
     setBody(value);
     if(retry.current?.body!==conversationBody(value))setSendError('');
    }}/></label>
    <button type="submit" className="button button-primary" disabled={sending||!conversationBody(body)}>{sendError?t.retry:t.send}</button>
    {sendError&&<p role="alert">{sendError}</p>}
   </form>}
  </>}
 </section>;
}

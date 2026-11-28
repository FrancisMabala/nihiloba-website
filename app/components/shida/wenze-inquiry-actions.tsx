'use client';

import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useWenzeBuyer} from './wenze-buyer';
import {conversationHref,inquiryContextHash,isConversationSummary,type ConversationSummary} from '../../lib/wenze-conversation';
import {wenzeConversationCopy} from '../../lib/wenze-conversation-copy';
import {requestConversation} from '../../services/shida/wenze-conversation-client';
import type {WenzeLocale} from '../../lib/wenze-copy';

export function WenzeInquiryActions({locale,summary}:{locale:WenzeLocale;summary:ConversationSummary}){
 if(!summary.product_ref||!summary.can_send)return null;
 const prefix=locale==='en'?'':'/'+locale;
 const path=prefix+'/shida/wenze/'+(locale==='fr'?'produits':'products')+'/'+encodeURIComponent(summary.product_ref)+'/';
 return <div className="wzc-detail-actions"><Link href={path+inquiryContextHash(summary.thread_ref,summary.product_ref)}>{wenzeConversationCopy[locale].article}</Link></div>;
}

export function WenzeInquiryEntry({locale,product}:{locale:WenzeLocale;product:string}){
 const buyer=useWenzeBuyer(),t=wenzeConversationCopy[locale];
 const [requested,setRequested]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const active=useRef(true);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 const binding=buyer.binding;
 useEffect(()=>{
  if(!requested||!binding)return;
  let live=true;
  const controller=new AbortController();
  void requestConversation(binding,locale,'inquiries',{}, {product_ref:product},AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])).then(value=>{
   if(!isConversationSummary(value,{role:'buyer',product})||value.kind!=='inquiry')throw Error('inquiry_scope');
   if(live&&active.current){setRequested(false);setBusy(false);window.location.assign(conversationHref(locale,'buyer',value.thread_ref,'requests'));}
  }).catch(()=>{if(live&&active.current){setError(t.unavailable);setRequested(false);setBusy(false);}});
  return()=>{live=false;controller.abort();};
 },[binding,locale,product,requested,t]);
 return <>
  <button className="button button-secondary" type="button" disabled={buyer.checking||busy&&!!binding} onClick={()=>{
   setError('');setRequested(true);setBusy(true);if(!binding)buyer.login();
  }}>{t.question}</button>
  {error&&<p role="alert">{error}</p>}
 </>;
}

'use client';

import {useLayoutEffect,useRef,useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {CheckoutDialog} from './wenze-checkout-dialog';
import {replaceInquiryHash,useWenzeInquiryContext} from './wenze-inquiry-context';
import {useWenzeBuyer} from './wenze-buyer';
import {wenzeConversationCopy} from '../../lib/wenze-conversation-copy';
import {conversationHref,matchingInquiryContext} from '../../lib/wenze-conversation';
import {buyerProposalHref,isProposalMutation,proposalAmount} from '../../lib/wenze-individual-proposal';
import {proposalCopy,proposalFailure} from '../../lib/wenze-individual-proposal-copy';
import {proposalCommand,proposalErrorCode,requestBuyerProposal} from '../../services/shida/wenze-proposal-client';
import type {WenzeLocale} from '../../lib/wenze-copy';
import './wenze-proposal.css';

export type ProposalEntryTerms={product:string;store:string;price:string;currency:string};

export function WenzeProposalEntry({terms,variant=null,locale,disabled=false}:{terms:ProposalEntryTerms;variant?:string|null;locale:WenzeLocale;disabled?:boolean}){
 const buyer=useWenzeBuyer(),t=proposalCopy[locale];
 const context=useWenzeInquiryContext(locale,buyer.binding,terms.product,terms.store);
 const [opened,setOpened]=useState<string|null>(null);
 const scope=[buyer.binding,terms.product,terms.store,variant,context.thread].join(':');
 return <>
  <button className="button button-secondary" type="button" disabled={disabled||buyer.checking||!!buyer.binding&&context.pending||context.invalid} onClick={()=>buyer.binding?setOpened(scope):buyer.login()}>{t.makeOffer}</button>
  {context.invalid&&<div role="alert"><p>{t.unavailable}</p><button type="button" onClick={()=>replaceInquiryHash()}>{wenzeConversationCopy[locale].clearInquiry}</button></div>}
  {opened===scope&&buyer.binding&&!disabled&&!context.pending&&!context.invalid&&<OfferForm key={scope} terms={terms} variant={variant} inquiryThread={context.thread} locale={locale} binding={buyer.binding} onClose={()=>setOpened(null)}/>}
 </>;
}

function OfferForm({terms,variant,locale,binding,onClose,inquiryThread}:{terms:ProposalEntryTerms;variant:string|null;locale:WenzeLocale;binding:string;onClose:()=>void;inquiryThread?:string}){
 const t=proposalCopy[locale],router=useRouter();
 const [amount,setAmount]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const alive=useRef(true),lock=useRef(false),retry=useRef<{body:string;key:string}|null>(null);
 useLayoutEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 async function submit(event:FormEvent){
  event.preventDefault();
  const current=()=>alive.current&&matchingInquiryContext(window.location.hash,terms.product,inquiryThread);
  if(lock.current||!current())return;
  const normalized=proposalAmount(amount);
  if(!normalized){setError(t.invalidAmount);return;}
  const body={product_ref:terms.product,...(variant?{variant_ref:variant}:{}),amount:normalized,...(inquiryThread?{inquiry_thread_ref:inquiryThread}:{}),...(note.trim()?{note:note.trim()}:{})};
  const fingerprint=JSON.stringify(body);
  if(retry.current?.body!==fingerprint)retry.current={body:fingerprint,key:crypto.randomUUID()};
  const key=retry.current.key;
  lock.current=true;setBusy(true);setError('');
  try{
   const value=await requestBuyerProposal(binding,'?language='+locale,proposalCommand({...body,idempotency_key:key},key));
   if(!isProposalMutation(value,{role:'buyer',product:terms.product,store:terms.store,variant}))throw Error('proposal_contract');
   if(inquiryThread&&value.proposal.thread_ref!==inquiryThread)throw Error('inquiry_proposal_thread');
   if(current()){onClose();router.push(inquiryThread?conversationHref(locale,'buyer',inquiryThread,'requests'):buyerProposalHref(locale,value.proposal.reference));}
  }catch(caught){if(alive.current)setError(proposalFailure(locale,proposalErrorCode(caught)));}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 return <CheckoutDialog title={t.makeOffer} locale={locale} onClose={()=>{if(!lock.current)onClose();}}>
  <p>{t.advertised}: <strong>{terms.price} {terms.currency}</strong></p>
  <form className="wenze-proposal-form" onSubmit={event=>void submit(event)}>
   <label>{t.amount} ({terms.currency})<input required inputMode="decimal" maxLength={15} value={amount} disabled={busy} onChange={event=>setAmount(event.currentTarget.value)}/></label>
   <label>{t.note}<textarea maxLength={500} value={note} disabled={busy} onChange={event=>setNote(event.currentTarget.value)}/></label>
   {error&&<p role="alert">{error}</p>}
   <button className="button button-primary" disabled={busy}>{busy?t.busy:t.sendOffer}</button>
  </form>
 </CheckoutDialog>;
}

'use client';

import {useEffect,useState} from 'react';
import {isConversationSummary,readInquiryContextHash} from '../../lib/wenze-conversation';
import {requestConversation} from '../../services/shida/wenze-conversation-client';
import type {WenzeLocale} from '../../lib/wenze-copy';

export function replaceInquiryHash(hash=''){
 window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search+hash);
 window.dispatchEvent(new HashChangeEvent('hashchange'));
}
export function useInquiryHash(){
 const [hash,setHash]=useState('');
 useEffect(()=>{
  const read=()=>setHash(window.location.hash);
  read();window.addEventListener('hashchange',read);
  return()=>window.removeEventListener('hashchange',read);
 },[]);
 return readInquiryContextHash(hash);
}
export async function verifyWenzeInquiry(locale:WenzeLocale,binding:string,product:string,store:string|undefined,thread:string,signal?:AbortSignal){
 const value=await requestConversation(binding,locale,thread,{product_ref:product,limit:'1'},undefined,signal);
 return isConversationSummary(value,{role:'buyer',product,store,thread})&&value.kind==='inquiry';
}
export function useWenzeInquiryContext(locale:WenzeLocale,binding:string|null,product:string,store?:string){
 const hash=useInquiryHash(),thread=hash?.product===product?hash.thread:undefined;
 const [checked,setChecked]=useState<{key:string;valid:boolean}|null>(null);
 const key=[binding,thread,product,store].join(':');
 useEffect(()=>{
  if(!thread||!binding)return;
  let active=true;
  const controller=new AbortController();
  void verifyWenzeInquiry(locale,binding,product,store,thread,AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])).then(valid=>{
   if(active)setChecked({key,valid});
  }).catch(()=>{if(active)setChecked({key,valid:false});});
  return()=>{active=false;controller.abort();};
 },[binding,key,locale,product,store,thread]);
 return {
  thread:thread&&checked?.key===key&&checked.valid?thread:undefined,
  requested:hash!==undefined,invalid:hash===null||!!hash&&hash.product!==product||!!thread&&checked?.key===key&&!checked.valid,
  pending:!!thread&&checked?.key!==key,
 };
}

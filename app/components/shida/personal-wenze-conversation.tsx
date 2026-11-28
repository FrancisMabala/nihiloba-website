'use client';

import {useState} from 'react';
import Link from 'next/link';
import {WenzeConversationList,WenzeConversationView,buckets,bucketLabel} from './wenze-conversation-view';
import {WenzeConversationWorkspace} from './wenze-conversation-workspace';
import {BuyerIndividualProposal,SellerIndividualProposal} from './wenze-proposal-view';
import {conversationHref,exactQueryRef,isConversationRef,isInquiryRef,type ConversationBucket,type ConversationRole,type ConversationScope} from '../../lib/wenze-conversation';
import {isProposalRef,isProposalStore} from '../../lib/wenze-individual-proposal';
import {isProtectedSellerOrderRef,protectedWenzeOrderHref} from '../../lib/protected-wenze-order';
import {wenzeConversationCopy} from '../../lib/wenze-conversation-copy';
import type {WenzeLocale} from '../../lib/wenze-copy';
import {WenzeInquiryActions} from './wenze-inquiry-actions';

type Selection={role:ConversationRole;thread?:string;store?:string;source?:ConversationScope['source'];category?:'orders'|'requests';list:boolean;bucket:ConversationBucket};
export function readPersonalConversation(query:Pick<URLSearchParams,'has'|'get'|'getAll'>):Selection|null|undefined{
 if(!['thread_ref','conversation_order','conversation_inquiry','conversation_list'].some(key=>query.has(key)))return;
 const role=query.get('role'),category=query.get('category'),bucket=query.get('conversation_bucket');
 if(query.getAll('role').length!==1||role!=='seller'&&role!=='customer'||query.getAll('conversation_list').length>1||query.has('conversation_list')&&query.get('conversation_list')!=='1')return null;
 const thread=exactQueryRef(query,'thread_ref',isConversationRef);
 const explicitOrder=exactQueryRef(query,'conversation_order',isProtectedSellerOrderRef);
 const exactOrder=exactQueryRef(query,'order_ref',isProtectedSellerOrderRef);
 const inquiry=exactQueryRef(query,'conversation_inquiry',isInquiryRef);
 const proposal=exactQueryRef(query,'proposal_ref',isProposalRef);
 const store=exactQueryRef(query,'store_ref',isProposalStore);
 const sources=[
  explicitOrder!==undefined&&{kind:'order' as const,reference:explicitOrder},exactOrder!==undefined&&{kind:'order' as const,reference:exactOrder},
  proposal!==undefined&&{kind:'proposal' as const,reference:proposal},inquiry!==undefined&&{kind:'inquiry' as const,reference:inquiry},
 ].filter(value=>value!==false);
 const source=sources[0];
 if(thread===null||sources.length>1||source&&!source.reference||store===null||store!==undefined&&(role!=='seller'||source?.kind!=='order')
  ||(exactOrder!==undefined||proposal!==undefined)&&!thread)return null;
 return {
  role:role==='seller'?'seller':'buyer',thread:thread??undefined,store:store??undefined,
  source:source?.reference?{kind:source.kind,reference:source.reference}:undefined,
  category:category==='orders'||category==='requests'?category:undefined,
  list:query.has('conversation_list'),bucket:bucket==='pending'||bucket==='processed'?bucket:'all',
 };
}
export function PersonalWenzeConversation({selection,locale,binding}:{selection:Selection;locale:WenzeLocale;binding:string}){
 const {role,thread,source,store,category,list,bucket}=selection;
 const selected=!!(thread||source);
 const [changed,setChanged]=useState(0);
 const t=wenzeConversationCopy[locale];
 const path=(reference?:string,filter=bucket,asList=list)=>{
  const href=conversationHref(locale,role,reference,category,asList);
  return asList&&filter!=='all'?href+'&conversation_bucket='+filter:href;
 };
 const back=<Link className="wzc-back" href={path()}>← {t.back}</Link>;
 const detail=selected&&<WenzeConversationView key={[binding,role,thread,source?.kind,source?.reference,store].join(':')}
  role={role} binding={binding} locale={locale} thread={thread} source={source} store={store} back={back}
  onRead={()=>setChanged(n=>n+1)} controls={(summary,refresh)=><>
   {summary.order_ref&&<div className="wzc-detail-actions"><Link href={protectedWenzeOrderHref(locale,role==='buyer'
    ?{role:'customer',reference:summary.order_ref}:{role:'seller',reference:summary.order_ref,store:summary.store_ref})}>{t.details}</Link></div>}
   {!summary.order_ref&&summary.proposal_ref&&(role==='buyer'
    ?<BuyerIndividualProposal key={[summary.thread_ref,summary.proposal_ref,summary.product_ref,summary.store_ref,summary.status,summary.current_amount?.amount].join(':')} reference={summary.proposal_ref} binding={binding} locale={locale} product={summary.product_ref??undefined} store={summary.store_ref} conversationThread={summary.thread_ref} onChanged={refresh}/>
    :summary.product_ref&&<SellerIndividualProposal key={[summary.thread_ref,summary.proposal_ref,summary.product_ref,summary.store_ref,summary.status,summary.current_amount?.amount].join(':')} reference={summary.proposal_ref} product={summary.product_ref} store={summary.store_ref} locale={locale} conversationThread={summary.thread_ref} onChanged={refresh}/>)}
   {role==='buyer'&&summary.kind==='inquiry'&&summary.product_ref&&<WenzeInquiryActions locale={locale} summary={summary}/>}
  </>}/>;
 return <WenzeConversationWorkspace locale={locale} selected={selected} detail={detail} list={<>
   <h2>{t.title}</h2>
   <Link className="wzc-back" href={path(undefined,'all',false)}>← {t.back}</Link>
   <nav className="wzc-filters" aria-label={t.title}>{buckets.map(value=><Link key={value} href={path(undefined,value,true)} aria-current={bucket===value?'page':undefined}>{bucketLabel(locale,value)}</Link>)}</nav>
   <WenzeConversationList key={[binding,role,category,bucket].join(':')} binding={binding} role={role} locale={locale} bucket={bucket} section={category==='requests'?'inquiries':category??'all'} selected={thread} changed={changed}
    link={(row,content)=><Link className="wzc-row" aria-current={thread===row.thread_ref?'page':undefined} href={path(row.thread_ref,bucket,true)}>{content}</Link>}/>
 </>}/>;
}

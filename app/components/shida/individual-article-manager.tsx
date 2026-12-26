'use client';
import {ManagementTitle} from "./management-ui";
import {SharedProfileIdentity} from "./shared-public-profile";
import {profileOrderSource} from "../../lib/shared-public-profile";

import Image from 'next/image';
import {lazy,Suspense,useCallback,useEffect,useRef,useState,type MouseEvent,type ReactNode} from 'react';
import {WenzeConversationList,WenzeConversationView,buckets,bucketLabel} from './wenze-conversation-view';
import {WenzeConversationWorkspace} from './wenze-conversation-workspace';
import {wenzeConversationCopy} from '../../lib/wenze-conversation-copy';
import {protectedWenzeOrderHref} from '../../lib/protected-wenze-order';
import {SellerIndividualProposal} from './wenze-proposal-view';
import {SpaceIcon} from './account-space-icon';
import {ArticleStatus,QuickListingMenu,type ArticleAction} from './quick-listing-card';
import {DashboardApiError,useWenzeApi} from '../../lib/wenze-seller-api';
import {articleManagerCopy} from '../../lib/individual-article-manager-copy';
import {articleActivityQuery,articleSections,articlePageSize,articleWorkspaceHref,canOpenArticleOrder,isArticleActivity,readArticleListLocation,readArticleLocation,type ArticleActivity,type ArticleLocation} from '../../lib/individual-article-manager';
import {articleListingState} from '../../lib/quick-sell-listing';
import {articleListingCopy,listingCopy} from '../../lib/wenze-listings-copy';
import {quickSellCopy} from '../../lib/quick-sell-copy';
import {paymentText} from '../../lib/wenze-payment-copy';
import {displayProposalMoney} from '../../lib/wenze-individual-proposal';
import {leaveWork} from '../../lib/wenze-work';
import productCategories from '../../lib/wenze-product-categories.json';
import type {WenzeLocale} from '../../lib/wenze-copy';
import './individual-article-manager.css';

const SellerDetail=lazy(()=>import('./wenze-r6-workspace').then(module=>({default:module.WenzeR6Workspace})));
type Article=Parameters<typeof ArticleStatus>[0]['item']&{public_ref:string;price_negotiable:string;category:string};
type Props={
 item:Article;storeRef:string;activityPath:string;locale:WenzeLocale;publicHref:string;location:string;
 fulfillment?:string|null;payments?:string[];busy:boolean;
 refreshItem:()=>void;onEdit:()=>void;onPhotos:()=>void;onAction:(action:ArticleAction,returnFocus:()=>HTMLElement|null)=>void;
};
const blank=new URLSearchParams();
const query=()=>typeof window==='undefined'?blank:new URLSearchParams(window.location.search);

export function IndividualArticleManager({item,storeRef,activityPath,locale,publicHref,location,fulfillment,payments,busy,refreshItem,onEdit,onPhotos,onAction}:Props){
 const t=articleManagerCopy[locale],labels=articleListingCopy[locale],sell=quickSellCopy[locale],state=articleListingState(item);
 const {binding,request}=useWenzeApi(),chat=wenzeConversationCopy[locale];
 const [chatChanged,setChatChanged]=useState(0);
 const [position,setPosition]=useState(()=>readArticleLocation(query()));
 const [list]=useState(()=>readArticleListLocation(query()));
 const [attempt,setAttempt]=useState(0),[result,setResult]=useState<{key:string;data:ArticleActivity}|null>(null);
 const [failure,setFailure]=useState<{key:string;denied:boolean}|null>(null);
 const [brokenPhoto,setBrokenPhoto]=useState('');
 const [totals,setTotals]=useState<{orders?:number;inquiries?:number}>({});
 const visibility=useRef<HTMLButtonElement>(null),heading=useRef<HTMLHeadingElement>(null),panel=useRef<HTMLDivElement>(null),focusPanel=useRef(false);
 const detailChanged=useRef(false);
 const {section,offset,proposal,thread,conversationOrder,bucket='all'}=position;
 const chatSelected=thread!==undefined||conversationOrder!==undefined;
 const proposalSelected=proposal!==undefined;
 const activityQuery=articleActivityQuery(locale,position);
 const key=`${activityPath}:${activityQuery}:${attempt}`;
 const data=result?.key===key?result.data:null,failed=failure?.key===key?failure:null;
 const activeOrder=data&&position.order&&canOpenArticleOrder(data,position.order)?position.order:null;
 const orderMissing=!!position.order&&!!data&&!activeOrder;
 const url=(next:ArticleLocation)=>articleWorkspaceHref(locale,list,item.public_ref,next);
 const back=articleWorkspaceHref(locale,list);
 const dateText=(date:string)=>new Intl.DateTimeFormat(locale==='ln'?'fr-CD':locale,{dateStyle:'medium'}).format(new Date(date));
 const date=(value:string|null)=>value?<time dateTime={value}>{dateText(value)}</time>:null;

 useEffect(()=>{
  if(proposalSelected)return;
  let active=true;
  void request(`${activityPath}?${activityQuery}`).then(value=>{
   if(!active)return;
   if(!isArticleActivity(value,item.public_ref,{section,offset,order:null}))throw Error('article_activity_contract');
   setResult({key,data:value});
   setTotals(previous=>value.section==='overview'?{orders:value.counts.orders,inquiries:value.counts.price_proposals}:{...previous,[value.section]:value.total});
  }).catch(error=>{
   if(active)setFailure({key,denied:error instanceof DashboardApiError&&[401,403,404].includes(error.status)});
  });
  return()=>{active=false;};
 },[request,activityPath,activityQuery,item.public_ref,key,section,offset,proposalSelected]);
 const refreshAfterDetail=useCallback((next:ArticleLocation)=>{
  if(next.order||next.proposal!==undefined||next.thread!==undefined||next.conversationOrder!==undefined||!detailChanged.current)return;
  detailChanged.current=false;
  refreshItem();
  setAttempt(value=>value+1);
 },[refreshItem]);
 useEffect(()=>{
  const restore=()=>{
   const next=readArticleLocation(query());
   refreshAfterDetail(next);
   focusPanel.current=true;setPosition(next);
  };
  window.addEventListener('popstate',restore);
  return()=>window.removeEventListener('popstate',restore);
 },[refreshAfterDetail]);
 useEffect(()=>{
  if(focusPanel.current){focusPanel.current=false;panel.current?.focus();}
 },[position]);

 async function navigate(next:ArticleLocation){
  if(url(next)===url(position)&&next.thread===thread&&next.conversationOrder===conversationOrder&&next.proposal===proposal)return false;
  if(!await leaveWork())return false;
  refreshAfterDetail(next);
  focusPanel.current=true;
  window.history.pushState(window.history.state,'',url(next));
  setPosition(next);
  return true;
 }
 function click(event:MouseEvent<HTMLAnchorElement>,next:ArticleLocation){
  if(event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  event.preventDefault();
  void navigate(next);
 }
 function detail(reference:string,label:string,individual=false){
  const next=individual?{...position,order:null,proposal:reference}:{...position,order:reference};
  return <a href={url(next)} onClick={event=>click(event,next)} aria-label={`${label} · ${reference}`}>{label}</a>;
 }

 const photo=item.photos[0]?.url;
 const paymentLabels=payments?.map(method=>paymentText(locale,method)).filter(Boolean);
 const fulfillmentLabel=fulfillment==='pickup'||fulfillment==='delivery'?sell[fulfillment]:fulfillment==='pickup_and_delivery'?sell.both:null;
 const categoryLabel=productCategories.find(category=>category.code===item.category)?.labels[locale];
 const nextVisibility=state.online?'hide':state.mayShow?'show':null;
 const visibilityReason=state.archived?t.restoreArchive:state.sold?t.restoreSold:state.active&&!item.photos.length?t.restorePhoto:t.restoreUnavailable;
 const information:[string,ReactNode][]=[
  [sell.price,`${item.price} ${item.currency}`],
  [sell.condition,sell[item.condition as 'used']||sell.other],
  [sell.category,categoryLabel||t.missing],
  [t.location,location||t.missing],
  [sell.fulfillment,fulfillmentLabel||t.missing],
  [paymentText(locale,'title'),paymentLabels?.length?paymentLabels.join(' · '):t.missing],
  [t.negotiable,item.price_negotiable==='yes'?t.yes:item.price_negotiable==='no'?t.no:t.missing],
 ];
 const activityPosition={section,offset,order:null,bucket};
 const activityBack=<a className="wzc-back" href={url(activityPosition)} onClick={event=>click(event,activityPosition)}>← {chat.back}</a>;
 const conversationSource=conversationOrder?{kind:'order' as const,reference:conversationOrder}:position.order?{kind:'order' as const,reference:position.order}:proposal?{kind:'proposal' as const,reference:proposal}:undefined;
 const selectedChat=thread||conversationOrder? <WenzeConversationView key={[binding,thread,conversationOrder,proposal,position.order].join(':')} binding={binding} locale={locale} role="seller" product={item.public_ref} store={storeRef}
  thread={thread??undefined} source={conversationSource} back={activityBack}
  onRead={()=>setChatChanged(value=>value+1)} controls={(summary,refresh)=><>
   {summary.order_ref&&<div className="wzc-detail-actions"><a href={protectedWenzeOrderHref(locale,{role:'seller',store:storeRef,reference:summary.order_ref})}>{chat.details}</a></div>}
   {!summary.order_ref&&summary.proposal_ref&&<SellerIndividualProposal key={summary.proposal_ref+':'+summary.status+':'+(summary.current_amount?.amount??'')} reference={summary.proposal_ref} locale={locale} product={item.public_ref} store={storeRef} conversationThread={summary.thread_ref}
    onChanged={()=>{detailChanged.current=true;setChatChanged(value=>value+1);refresh();}}/>}
  </>}/>:<section className="wzc-detail">{activityBack}<p role="alert">{chat.unavailable}</p></section>;
 const pairedChat=section!=='overview'&&!position.order&&!proposalSelected||chatSelected;
 const contextualRecords=<>
   {!position.order&&data?.section==='orders'&&<section className="iam-records">
    <h2>{t.orders}</h2>
    {data.items.length===0&&<p>{data.total?t.outOfPage:t.noOrders}</p>}
    <ul className="iam-activity">{data.items.map((row,index)=><li key={row.reference??index}>
     <strong>{t.order}{row.reference&&` · ${row.reference}`}</strong>
     <span className="iam-state">{row.status_label}</span>
     <p><SharedProfileIdentity value={row.counterparty_profile} locale={locale} fallback={t.buyer} binding={binding}
      source={row.reference?profileOrderSource(row.reference,"seller"):undefined}/> · {sell[row.fulfillment_method]}{row.created_at&&<> · {date(row.created_at)}</>}</p>
     <dl>
      <div><dt>{t.quantity}</dt><dd>{row.article_quantity}</dd></div>
      {row.article_amount&&<div><dt>{row.article_amount_basis==='matching_lines'?t.articleAmount:t.agreedAmount}</dt><dd>{displayProposalMoney(row.article_amount,locale)}</dd></div>}
      {row.seller_order_total&&<div><dt>{t.orderTotal}</dt><dd>{displayProposalMoney(row.seller_order_total,locale)}</dd></div>}
     </dl>
     {row.reference&&detail(row.reference,t.viewOrder)}
     {row.reference&&row.conversation_available&&<a href={url({...activityPosition,conversationOrder:row.reference})} onClick={event=>click(event,{...activityPosition,conversationOrder:row.reference})}>{chat.title}</a>}
    </li>)}</ul>
   </section>}
   {!position.order&&data?.section==='inquiries'&&<section className="iam-records">
    <h2>{t.inquiries}</h2><p>{t.proposalHelp}</p>
    {data.items.length===0&&<p>{data.total?t.outOfPage:t.noProposals}</p>}
    <ul className="iam-activity">{data.items.map((row,index)=><li key={row.reference??index}>
     <strong>{t.proposal}{row.reference&&` · ${row.reference}`}</strong>
     <span className="iam-state">{row.status_label}</span>
     <p><SharedProfileIdentity value={row.counterparty_profile} locale={locale} fallback={t.buyer} binding={binding}
      source={row.reference?profileOrderSource(row.reference,"seller"):undefined}/>{(row.updated_at??row.created_at)&&<> · {date(row.updated_at??row.created_at)}</>}</p>
     <dl>
      {row.advertised_amount&&<div><dt>{t.advertised}</dt><dd>{displayProposalMoney(row.advertised_amount,locale)}</dd></div>}
      {row.buyer_proposed_amount&&<div><dt>{t.offered}</dt><dd>{displayProposalMoney(row.buyer_proposed_amount,locale)}</dd></div>}
      {row.seller_counter_amount&&<div><dt>{t.countered}</dt><dd>{displayProposalMoney(row.seller_counter_amount,locale)}</dd></div>}
     </dl>
     {row.reference&&detail(row.reference,t.viewProposal,row.individual_proposal)}
    </li>)}</ul>
   </section>}
   {!position.order&&data&&data.section!=='overview'&&(offset>0||data.next_offset!==null)&&<nav className="iam-paging" aria-label={t.pagination}>
    {offset>0&&<button type="button" onClick={()=>navigate({...activityPosition,offset:Math.max(0,offset-articlePageSize)})}>{t.previous}</button>}
    {data.next_offset!==null&&<button type="button" onClick={()=>navigate({...activityPosition,offset:data.next_offset!})}>{t.next}</button>}
   </nav>}
 </>;
 const returnToActivity=()=>{void navigate(activityPosition);};

 return <section className="iam" aria-labelledby="iam-title">
  <a className="iam-back" href={back} onClick={event=>{
   if(event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
   event.preventDefault();
   void leaveWork().then(allowed=>{if(allowed)window.location.assign(back);});
  }}>← {t.back}</a>
  <header className="iam-header">
   <div className="iam-image">{photo&&photo!==brokenPhoto?<Image unoptimized src={photo} width={116} height={92} alt="" referrerPolicy="no-referrer" onError={()=>setBrokenPhoto(photo)}/>:<SpaceIcon name="orders"/>}</div>
   <div className="iam-identity">
    <ManagementTitle ref={heading} tabIndex={-1} id="iam-title">{item.name}</ManagementTitle>
    <strong>{item.price} {item.currency}</strong>
    <p>{[sell[item.condition as 'used']||sell.other,location].filter(Boolean).join(' · ')}</p>
    <ArticleStatus item={item} locale={locale}/>
   </div>
   <div className="iam-header-actions">
    {state.active&&<button className="button button-primary" type="button" disabled={busy} onClick={onEdit}>{sell.edit}</button>}
    {state.online&&<a className="button" href={publicHref}>{listingCopy[locale].view}</a>}
    {(state.active||state.archived)&&<QuickListingMenu headerActions item={item} locale={locale} busy={busy} href={publicHref} onEdit={onEdit} onPhotos={onPhotos} onAction={onAction}/>}
   </div>
  </header>
  <nav className="iam-tabs" aria-label={t.sections}>
   {articleSections.map(value=>{
    const next={section:value,offset:0,order:null};
    return <a key={value} href={url(next)} aria-current={section===value?'page':undefined} onClick={event=>click(event,next)}>
     {t[value]}{value!=='overview'&&totals[value]!==undefined&&<span>{totals[value]}</span>}
    </a>;
   })}
  </nav>
  <div className="iam-panel" ref={panel} tabIndex={-1}>
   {pairedChat&&section!=='overview'&&<WenzeConversationWorkspace locale={locale} selected={chatSelected} detail={selectedChat} list={<>
    <h2>{chat.title}</h2>
    {section==='inquiries'&&<nav className="wzc-filters" aria-label={t.inquiries}>{buckets.map(value=>{
     const next={...activityPosition,bucket:value,offset:0};
     return <a key={value} aria-current={bucket===value?'page':undefined} href={url(next)} onClick={event=>click(event,next)}>{bucketLabel(locale,value)}</a>;
    })}</nav>}
    <WenzeConversationList key={[binding,item.public_ref,section,bucket].join(':')} binding={binding} locale={locale} role="seller" product={item.public_ref} store={storeRef} section={section} bucket={bucket} selected={thread} changed={chatChanged}
     link={(row,content)=>{const next={...activityPosition,thread:row.thread_ref};return <a className="wzc-row" aria-current={thread===row.thread_ref?'page':undefined} href={url(next)} onClick={event=>click(event,next)}>{content}</a>;}}/>
    {bucket==='all'&&contextualRecords}
   </>}/>}
   {chatSelected&&section==='overview'&&selectedChat}
   {!chatSelected&&<>
   {proposalSelected&&<>
    <a href={url(activityPosition)} onClick={event=>click(event,activityPosition)}>← {t.backToSection}</a>
    {proposal?<SellerIndividualProposal key={proposal} reference={proposal} locale={locale} product={item.public_ref} store={storeRef} onChanged={()=>{detailChanged.current=true;}}
     threadLink={summary=>{const next={...activityPosition,thread:summary.thread_ref,proposal:summary.reference};return <a href={url(next)} onClick={event=>click(event,next)}>{chat.title}</a>;}}/>:<p role="alert">{t.unavailable}</p>}
   </>}
   {!proposalSelected&&<>
   {position.order&&(failed||orderMissing)&&<a href={url({...position,order:null})} onClick={event=>click(event,{...position,order:null})}>← {t.backToSection}</a>}
   {failed&&<p role="alert">{failed.denied?t.unavailable:t.activityFailed} {!failed.denied&&<button type="button" onClick={()=>setAttempt(value=>value+1)}>{t.retry}</button>}</p>}
   {!failed&&!data&&(!pairedChat||!!position.order)&&<p role="status">{t.loading}</p>}
   {orderMissing&&<p role="alert">{t.unavailable}</p>}
   {activeOrder&&<Suspense fallback={<p role="status">{t.loading}</p>}><SellerDetail key={activeOrder} context="personal" locale={locale} initialView="orders" initialStore={storeRef} initialOrder={activeOrder} ordersOnly detailBack={returnToActivity} conversationLink={order=>{
    const next={...activityPosition,conversationOrder:order.reference};
    return <a className="button button-secondary" href={url(next)} onClick={event=>click(event,next)}>{chat.title}</a>;
   }} onDetailMutation={()=>{detailChanged.current=true;}}/></Suspense>}
   {!position.order&&section==='overview'&&<div className="iam-overview">
    {data?.section==='overview'&&<>
     <section className="iam-attention"><h2>{t.attention}</h2>
      {data.attention.length?<ul className="iam-activity">{data.attention.map((row,index)=><li key={`${row.kind}:${row.reference??index}`}>
       <strong>{row.kind==='order'?t.order:t.proposal}{row.reference&&` · ${row.reference}`}</strong>
       <span>{row.status_label} {date(row.activity_at)}</span>
       {row.reference&&detail(row.reference,row.kind==='order'?t.viewOrder:t.viewProposal,row.individual_proposal)}
      </li>)}</ul>:<p>{t.noAttention}</p>}
     </section>
     <dl className="iam-summary">
      {([[t.inProgress,data.counts.orders_in_progress],[t.openProposals,data.counts.price_proposals_open],[t.ordersToHandle,data.counts.orders_action_required],[t.proposalsToHandle,data.counts.price_proposals_action_required]] as const).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
     </dl>
    </>}
    <section className="iam-visibility"><h2>{t.visibility}</h2>
     <p>{state.online?t.visible:t.hidden}</p>
     {nextVisibility?<button ref={visibility} type="button" disabled={busy} onClick={()=>onAction(nextVisibility,()=>visibility.current??heading.current)}>{labels[nextVisibility]}</button>:<p>{visibilityReason}</p>}
    </section>
    <section className="iam-information"><h2>{t.saleInfo}</h2><dl>{information.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
   </div>}
   </>}
   </>}
  </div>
 </section>;
}

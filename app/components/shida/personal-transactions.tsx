'use client';
import {SharedProfileIdentity} from "./shared-public-profile";
import {profileOrderSource,usesSharedCounterparty} from "../../lib/shared-public-profile";
import {sharedProfileCopy} from "../../lib/shared-public-profile-copy";
import Image from 'next/image';
import {useRouter,useSearchParams} from 'next/navigation';
import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {PersonalWenzeConversation,readPersonalConversation} from './personal-wenze-conversation';
import {conversationHref,orderConversationHref} from '../../lib/wenze-conversation';
import {wenzeConversationCopy} from '../../lib/wenze-conversation-copy';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
import {TrustActivityPanel} from './trust-activity-panel';
import {TrustSafetyStatus} from './trust-safety-status';
import {TrustProviderResponse} from './trust-provider-response';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {transactionText} from '../../lib/transactions-copy';
import {isOverview,transactionDetail,transactionAmount,transactionLink,transactionProposalHref,transactionStatus,type Transaction,type TransactionCategory,type TransactionOverview} from '../../lib/personal-transactions';
import {readBuyerProposal} from '../../lib/wenze-individual-proposal';
import {proposalCopy} from '../../lib/wenze-individual-proposal-copy';
import {isProtectedSellerOrderRef,readProtectedWenzeOrder} from '../../lib/protected-wenze-order';
import {leaveWork,WenzeLeaveDialog} from '../../lib/wenze-work';
import './transactions-design.css';
const BuyerProposal=lazy(()=>import('./wenze-proposal-view').then(module=>({default:module.BuyerIndividualProposal})));
const WenzeR6Workspace=lazy(()=>import('./wenze-r6-workspace').then(module=>({default:module.WenzeR6Workspace})));
const WenzeSelectedOrder=lazy(()=>import('./wenze-buyer-orders').then(module=>({default:module.WenzeSelectedOrder})));
const RestaurantCustomerOrders=lazy(()=>import('./restaurant-customer-orders').then(module=>({default:module.RestaurantCustomerOrders})));
const icons:Record<Transaction['kind'],SpaceIconName>={wenze:'shop',negotiated:'shop',food:'restaurant',food_receipt:'receipts',reservation:'restaurant',application:'management',posted:'requests',service:'requests',booking:'tool',bill:'receipts',hotel:'home',transport:'orders',housing:'home',visit:'home'};
type TransactionsProps={binding:string;locale:MarketplaceLocale;initialRole?:'customer'|'seller'};
export function TransactionCounterparty({item,locale,binding}:{
 item:Transaction;locale:MarketplaceLocale;binding:string;
}){
 if((item.kind==="wenze"||item.kind==="negotiated")&&usesSharedCounterparty(item)){
  const role=item.role==="seller"?"seller":"buyer";
  return <><SharedProfileIdentity value={item.counterparty_profile} locale={locale}
   fallback={sharedProfileCopy[locale][role==="seller"?"buyer":"seller"]} binding={binding}
   source={item.reference?profileOrderSource(item.reference,role):undefined}/> · </>;
 }
 return item.merchant_name&&item.merchant_name!==item.title?<>{item.merchant_name} · </>:null;
}
export function PersonalTransactions(props:TransactionsProps){
 const router=useRouter(),query=useSearchParams();
 const selectedConversation=query?readPersonalConversation(query):undefined;
 if(selectedConversation!==undefined)return selectedConversation
  ?<PersonalWenzeConversation binding={props.binding} locale={props.locale} selection={selectedConversation}/>
  :<p role="alert">{wenzeConversationCopy[props.locale].unavailable}</p>;
 const detail=query?readProtectedWenzeOrder(query):undefined;
 const proposal=query?readBuyerProposal(query):undefined;
 if(detail===undefined&&proposal===undefined)return <TransactionsOverview {...props}/>;
 const {locale,binding,initialRole='customer'}=props;
 const back=`${locale==='en'?'':'/'+locale}/shida/space/?view=transactions&role=${detail?.role??initialRole}`;
 const backText=transactionText(locale,'previous'),loading=transactionText(locale,'loading');
 if(proposal!==undefined){
  const href=(locale==='en'?'':'/'+locale)+'/shida/space/?view=transactions&role=customer&category=requests';
  return <section><a href={href}>← {backText}</a>{proposal?<Suspense fallback={<p role="status">{loading}</p>}><BuyerProposal key={binding+':'+proposal} binding={binding} locale={locale} reference={proposal}
  threadLink={summary=><a href={conversationHref(locale,'buyer',summary.thread_ref,'requests')+'&proposal_ref='+summary.reference}>{wenzeConversationCopy[locale].title}</a>}/></Suspense>:<p role="alert">{proposalCopy[locale].unavailable}</p>}</section>;
 }
 const leave=()=>{void leaveWork().then(allowed=>{if(allowed)router.push(back);});};
 if(!detail)return <section><a href={back}>← {backText}</a><p role="alert">{transactionText(locale,'failed')}</p></section>;
 return <Suspense fallback={<p role="status">{loading}</p>}>
  {detail.role==='seller'?<><WenzeLeaveDialog locale={locale}/><WenzeR6Workspace key={binding+':'+detail.store+':'+detail.reference} context="personal" locale={locale} initialView="orders" initialStore={detail.store} initialOrder={detail.reference} ordersOnly detailBack={leave} conversationLink={order=><a className="button button-secondary" href={orderConversationHref(locale,'seller',order.reference,order.shop_reference)}>{wenzeConversationCopy[locale].title}</a>}/></>
   :<section><a href={back}>← {backText}</a><WenzeSelectedOrder key={binding+':'+detail.reference} binding={binding} reference={detail.reference} locale={locale} exactReference/></section>}
 </Suspense>;
}

function TransactionsOverview({binding,locale,initialRole='customer'}:TransactionsProps){
 const chat=wenzeConversationCopy[locale];
 const t=(key:Parameters<typeof transactionText>[1])=>transactionText(locale,key),prefix=locale==='en'?'':`/${locale}`;
 const [role,setRole]=useState<'customer'|'seller'>(initialRole),[selection,setSelected]=useState<{binding:string;item:Transaction}|null>(null);
 const selected=selection?.binding===binding?selection.item:null;
 const panel=useRef<HTMLElement>(null),trigger=useRef<HTMLElement|null>(null);
 useEffect(()=>{if(selected)panel.current?.focus();},[selected]);
 function select(item:Transaction){trigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null;setSelected({binding,item});}
 function closeSelection(){setSelected(null);requestAnimationFrame(()=>trigger.current?.focus());}
 const [category,setCategory]=useState<TransactionCategory>('orders'),[sort,setSort]=useState('recent'),[page,setPage]=useState(1),[attempt,setAttempt]=useState(0);
 const [result,setResult]=useState<{key:string;data:TransactionOverview}|null>(null),[failure,setFailure]=useState('');
 const key=`${binding}:${locale}:${role}:${category}:${sort}:${page}:${attempt}`,data=result?.key===key?result.data:null,failed=failure===key;
 useEffect(()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);let active=true;
  fetch(`/api/shida/personal/transactions/?role=${role}&category=${category}&sort=${sort}&page=${page}&page_size=10&language=${locale}`,{headers:{'X-Shida-Session':binding},credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(async response=>{if(!response.ok)throw Error();const value:unknown=await response.json();if(!isOverview(value))throw Error();if(active)setResult({key,data:value});}).catch(()=>{if(active)setFailure(key);}).finally(()=>clearTimeout(timer));
  return()=>{active=false;clearTimeout(timer);controller.abort();};
 },[binding,locale,role,category,sort,page,attempt,key]);
 useEffect(()=>{
  function restore(){
   const params=new URLSearchParams(window.location.search),value=params.get('category');
   setRole(params.get('role')==='seller'?'seller':'customer');
   setCategory(value==='requests'||value==='documents'?value:'orders');setPage(1);setSelected(null);
  }
  restore();window.addEventListener('popstate',restore);return()=>window.removeEventListener('popstate',restore);
 },[]);
 function navigate(nextRole:'customer'|'seller',nextCategory:TransactionCategory){
  if(nextRole===role&&nextCategory===category)return;
  const url=new URL(window.location.href);
  url.searchParams.set('role',nextRole);url.searchParams.set('category',nextCategory);
  window.history.pushState(null,'',url);setRole(nextRole);setCategory(nextCategory);setPage(1);setSelected(null);
 }
 function filter(value:TransactionCategory){navigate(role,value);}
 function row(item:Transaction){
  const proposalHref=transactionProposalHref(item,locale);
  const inquiry=!item.individual_proposal&&item.kind==='negotiated'&&item.status==='awaiting_agreement';
  const action=item.role==='seller'?(inquiry?'viewRequest':'viewSale'):item.kind==='bill'?'viewBill':item.kind==='food_receipt'?'viewReceipt':item.category==='orders'?'viewOrder':['booking','reservation','hotel','visit'].includes(item.kind)?'viewReservation':'viewRequest';
  const date=item.date&&Number.isFinite(Date.parse(item.date))?new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(item.date)):'—';
  const tone=['completed','delivered','collected','accepted','confirmed','hired'].includes(item.status.toLowerCase())?'positive':['pending','awaiting_agreement','submitted','open'].includes(item.status.toLowerCase())?'waiting':['preparing','in_progress','in_review'].includes(item.status.toLowerCase())?'progress':'neutral';
  const marketplace=item.kind==='wenze'?'wenze':item.kind==='food'||item.kind==='reservation'?'restaurant':item.kind==='booking'?'services':null;
  const trustRef=item.reference&&((marketplace==='wenze'&&isProtectedSellerOrderRef(item.reference))||(marketplace==='restaurant'&&/^(ROD|RRS)_[A-Za-z0-9_-]+$/.test(item.reference))||(marketplace==='services'&&/^[A-Za-z0-9_-]{4,100}$/.test(item.reference)));
  return <article className="tx-row" key={item.id} data-kind={item.kind}><span className="tx-icon"><SpaceIcon name={icons[item.kind]}/></span><div className="tx-identity"><strong>{item.title||t(item.kind)}</strong><span className={`tx-status tx-status-${tone}`}>{inquiry?t('inquiry'):transactionStatus(item,locale)}</span><small><TransactionCounterparty item={item} locale={locale} binding={binding}/><time dateTime={item.date??undefined}>{date}</time></small>{marketplace&&trustRef&&item.reference&&<TrustActivityPanel locale={locale} binding={binding} marketplace={marketplace} reference={item.reference} title={item.title} completed={['completed','delivered','collected','confirmed'].includes(item.status.toLowerCase())} seller={item.role==='seller'}/>}</div><div className="tx-date">{item.currency&&item.amount!==null&&<strong>{transactionAmount(item,locale)}</strong>}</div>{proposalHref?<a className="tx-action" href={proposalHref}>{t('viewRequest')}</a>:['hotel','transport','housing','visit'].includes(item.kind)?<details className="tx-detail"><summary className="tx-action">{t('review')}</summary><div>{Object.entries(item.details??{}).map(([name,value])=><p key={name}>{t(name as Parameters<typeof t>[0])}: {transactionDetail(name,value,locale)}</p>)}<p>{t('chatManagement')}</p></div></details>:item.role==='seller'?<button className="tx-action" onClick={()=>select(item)}>{t(action)}</button>:item.reference&&['wenze','food'].includes(item.kind)?<button className="tx-action" aria-pressed={selected?.id===item.id} onClick={()=>select(item)}>{t(action)}</button>:<a className="tx-action" href={transactionLink(item,locale)} aria-label={`${t(action)} — ${item.title||t(item.kind)}${item.reference?' · '+item.reference:''}`}>{t(action)}</a>}{item.conversation_available&&item.reference&&<a className="tx-action" href={orderConversationHref(locale,item.role==='seller'?'seller':'buyer',item.reference,item.role==='seller'?item.store_reference??undefined:undefined)}>{chat.title}</a>}</article>;
 }
 return <div className={`tx-overview ${selected&&role==='customer'?'tx-has-selection':''}`} aria-busy={!data&&!failed}>
  <nav className="tx-filters tx-roles" aria-label={t('intro')}>{(['customer','seller'] as const).map(value=><button key={value} aria-pressed={role===value} onClick={()=>navigate(value,'orders')}>{t(value==='seller'?'sellerRole':'customerRole')}</button>)}</nav>
  <a className="wzc-back" href={conversationHref(locale,role==='seller'?'seller':'buyer',undefined,category==='requests'?'requests':category==='orders'?'orders':undefined,true)}>{chat.title}</a>
  <TrustSafetyStatus locale={locale} binding={binding}/>
  {role==='seller'&&<TrustProviderResponse locale={locale} binding={binding}/>}
  {role==='seller'&&<p className="space-intro">{t('sellerIntro')}</p>}
  {selected&&role==='seller'&&<section><button onClick={()=>{setSelected(null);setAttempt(n=>n+1);}}>{t('previous')}</button><Suspense fallback={<p role="status">{t('loading')}</p>}><WenzeR6Workspace key={selected.id} ordersOnly context="personal" locale={locale} initialView="orders" initialStore={selected.store_reference??undefined} initialOrder={selected.reference??undefined}/></Suspense></section>}
  <div className="tx-master-detail"><div className="tx-master">
  {role==='customer'?<TransactionSummary locale={locale} counts={data?.counts} category={category} onSelect={filter}/>:category==='requests'||!!data?.counts.requests?<nav className="tx-filters" aria-label={t('intro')}>{(['orders','requests'] as const).map(value=><button key={value} aria-pressed={value===category} onClick={()=>filter(value)}>{t(value)}</button>)}</nav>:null}
  {failed?<section className="tx-message" role="alert"><p>{t('failed')}</p><button onClick={()=>setAttempt(n=>n+1)}>{t('retry')}</button></section>:!data?<p className="tx-message" role="status">{t('loading')}</p>:data.counts.all===0?<section className="tx-empty">{role==='customer'&&<Image unoptimized src="/images/shida/transactions-empty.svg" alt="" width="210" height="103"/>}<h2>{t(role==='seller'?'sellerEmpty':'empty')}</h2><a className="tx-explore" href={role==='seller'?`${prefix}/shida/space/?view=listings`:`${prefix}/shida/`}>{t(role==='seller'?'myListings':'explore')}</a></section>:<>
   <section aria-label={t('recent')}><div className="tx-heading"><h2>{role==='seller'&&category==='orders'?t('sales'):t(category)}</h2><label>{t('sort')}<select value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}><option value="recent">{t('newest')}</option><option value="oldest">{t('oldest')}</option></select></label></div>{data.items.length?<div className="tx-list">{data.items.map(row)}</div>:<p className="tx-message">{t(category==='documents'?'noDocuments':category==='requests'?'noRequests':'noOrders')}</p>}
   {(page>1||data.has_more)&&<nav className="tx-pagination" aria-label={t('page')}><button disabled={page===1} onClick={()=>setPage(n=>n-1)}>{t('previous')}</button><span>{t('page')} {page}</span><button disabled={!data.has_more} onClick={()=>setPage(n=>n+1)}>{t('next')}</button></nav>}</section>
   {category==='documents'&&<p className="tx-note">{t('documentNote')}</p>}
  </>}
 </div>{selected&&role==='customer'&&selected.reference&&<section className="tx-selected" ref={panel} tabIndex={-1} aria-label={t('viewOrder')}><button className="tx-action" onClick={closeSelection}>{t('previous')}</button><Suspense fallback={<p role="status">{t('loading')}</p>}>{selected.kind==='wenze'?<WenzeSelectedOrder key={`${binding}:${selected.id}`} binding={binding} reference={selected.reference} locale={locale}/>:selected.kind==='food'?<RestaurantCustomerOrders key={`${binding}:${selected.id}`} locale={locale} orderRef={selected.reference} embedded/>:null}</Suspense><a className="tx-action" href={transactionLink(selected,locale)}>{t('viewOrder')} →</a></section>}</div>
 </div>;
}

/** Counts belong to the authenticated overview, never the currently rendered page. */
export function TransactionSummary({locale,counts,category,onSelect}:{locale:MarketplaceLocale;counts?:TransactionOverview['counts'];category:TransactionCategory;onSelect:(value:TransactionCategory)=>void}){
 const t=(key:Parameters<typeof transactionText>[1])=>transactionText(locale,key);
 return <div className="tx-summary">{(['orders','requests','documents'] as const).map((name,index)=><button className={`tx-summary-card tx-summary-${name}`} key={name} type="button" onClick={()=>onSelect(name)} disabled={!counts} aria-pressed={category===name}>
  <span className="tx-icon"><SpaceIcon name={(['orders','requests','receipts'] as const)[index]}/></span>
  <span className="tx-summary-label">{t(name)}</span><strong>{counts?counts[name]:'—'}</strong>

 </button>)}</div>;
}

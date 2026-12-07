'use client';
import Image from 'next/image';
import {useSearchParams} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
import {customerActivityCopy,activityStatus} from '../../lib/customer-activity-copy';
import {activityHref,activityModules,financialDocumentHref,isActivityEnvelope,type ActivityEnvelope,type ActivityModule,type ActivityRow,type ActivitySection} from '../../lib/customer-activity';
import {transactionAmount,transactionDetail,transactionStatus} from '../../lib/personal-transactions';
import {transactionText} from '../../lib/transactions-copy';
import {transactionCopy} from '../../lib/wenze-individual-transaction-copy';
import {orderConversationHref} from '../../lib/wenze-conversation';
import {MedaConfirmedTransactions} from './meda-confirmed-transactions';
import {ManagementSegmentedControl} from './management-segmented-control';
import {CustomerActivityFilters,type CustomerActivityFilterValue} from './customer-activity-filters';
import {ManagementSecondaryTabs} from './management-secondary-tabs';
import {CompactEmptyState} from './compact-empty-state';
import './customer-activity-space.css';

type Props={binding:string;locale:MarketplaceLocale;mode:'activity'|'financial-history';onUnauthorized:()=>void};
const icons:Record<Exclude<ActivityModule,'all'>,SpaceIconName>={wenze:'shop',restaurants:'restaurant',services:'tool',meda:'meda',accommodation:'home',transport:'orders'};
const sections:ActivitySection[]=['all','payments','income','documents'];
function dateText(date:string|null,locale:MarketplaceLocale){
 if(!date||!Number.isFinite(Date.parse(date)))return null;
 return new Intl.DateTimeFormat(locale==='ln'?'fr':locale,{dateStyle:'medium'}).format(new Date(date));
}
function paymentText(item:ActivityRow,locale:MarketplaceLocale){
 const t=customerActivityCopy[locale];
 return item.payment_method==='cash'?t.paymentCash:item.payment_method==='external_mobile_money'?t.paymentMobile:item.payment_method==='external_card'?t.paymentCard:t.paymentUnknown;
}
function documentText(item:ActivityRow,locale:MarketplaceLocale){
 switch(item.document_kind){
  case 'order-confirmation':return transactionCopy[locale].orderConfirmation;
  case 'payment-receipt':return transactionCopy[locale].receipt;
  case 'transaction-summary':return transactionCopy[locale].summary;
  case 'order-receipt':return transactionText(locale,'food_receipt');
  case 'service-bill':return transactionText(locale,'bill');
  default:return null;
 }
}
function statusText(item:ActivityRow,locale:MarketplaceLocale){
 if(['wenze','negotiated','food','reservation'].includes(item.kind)&&item.status!=='disputed')return transactionStatus(item as Parameters<typeof transactionStatus>[0],locale);
 return activityStatus(locale,item.status);
}
export function CustomerActivitySpace({binding,locale,mode,onUnauthorized}:Props){
 const params=useSearchParams();
 const t=customerActivityCopy[locale],financial=mode==='financial-history';
 const unauthorized=useRef(onUnauthorized);
 useEffect(()=>{unauthorized.current=onUnauthorized;},[onUnauthorized]);
 const [module,setModule]=useState<ActivityModule>(()=>activityModules.find(value=>value===params?.get('module'))??'all');
 const [type,setType]=useState<'all'|'orders'|'requests'>(()=>params?.get('type')==='orders'||params?.get('type')==='requests'?params.get('type') as 'orders'|'requests':'all');
 const [status,setStatus]=useState(()=>['all','ongoing','finished','cancelled_group'].includes(params?.get('status')??'')?params!.get('status')!:'all'),[section,setSection]=useState<ActivitySection>('all');
 const [sort,setSort]=useState<'recent'|'oldest'>(()=>params?.get('sort')==='oldest'?'oldest':'recent'),[page,setPage]=useState(()=>{const value=Number(params?.get('page'));return Number.isSafeInteger(value)&&value>=1&&value<=10000?value:1;}),[attempt,setAttempt]=useState(0);
 const [result,setResult]=useState<{key:string;data:ActivityEnvelope}|null>(null),[error,setError]=useState<string|null>(null);
 const key=[binding,locale,mode,module,type,status,section,sort,page,attempt].join(':');
 const data=result?.key===key?result.data:null,failed=error===key;
 useEffect(()=>{
  if(financial)return;
  const url=new URL(window.location.href);
  for(const [name,value] of Object.entries({module,type,status,sort,page:String(page)})){
   if(value==='all'||value==='recent'||name==='page'&&value==='1')url.searchParams.delete(name);
   else url.searchParams.set(name,value);
  }
  window.history.replaceState(window.history.state,'',url);
 },[financial,module,type,status,sort,page]);
 useEffect(()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);let active=true;
  const query=new URLSearchParams({module,page:String(page),page_size:'10',sort,language:locale});
  query.set(financial?'section':'status',financial?section:status);
  if(!financial)query.set('type',type);
  fetch(`/api/shida/personal/transactions/${mode}/?${query}`,{credentials:'same-origin',cache:'no-store',signal:controller.signal,
   headers:{'X-Shida-Session':binding}}).then(async response=>{
    if(response.status===401||response.status===403){if(active)unauthorized.current();return;}
    if(!response.ok)throw Error();
    const value:unknown=await response.json();if(!isActivityEnvelope(value,mode))throw Error();
    if(active)setResult({key,data:value});
   }).catch(()=>{if(active)setError(key);}).finally(()=>clearTimeout(timer));
  return()=>{active=false;clearTimeout(timer);controller.abort();};
 },[binding,locale,mode,module,type,status,section,sort,page,attempt,key,financial]);
 const changeModule=(value:ActivityModule)=>{setModule(value);setPage(1);};
 const applyFilters=(next:CustomerActivityFilterValue)=>{setModule(next.module);setStatus(next.status);setSort(next.sort);setPage(1);};
 const activeFilters=[!financial&&status!=='all'?`${t.status}: ${t[status as 'ongoing'|'finished'|'cancelled_group']}`:null,module!=='all'?`${t.market}: ${t[module]}`:null,sort!=='recent'?`${t.sort}: ${t.oldest}`:null].filter(Boolean).join(' · ');
 function card(item:ActivityRow){
  const href=activityHref(item,locale),document=financial?financialDocumentHref(item,locale):null;
  const back=new URLSearchParams({view:'customer-activity',module,type,status,sort,page:String(page)});
  const destination=!financial&&href?.includes('/shida/wenze/orders/')?`${href}?back=${encodeURIComponent(back.toString())}`:href;
  const date=dateText(item.date,locale);
  const amount=item.amount!=null&&item.currency?transactionAmount(item as Parameters<typeof transactionAmount>[0],locale,!financial):null;
  return <article key={item.id} className="customer-activity-card">
   {(destination||financial&&document)&&<a className="customer-activity-row-link" href={destination??document??'#'} aria-label={`${item.title||(item.kind==='inquiry'?t.inquiry:t[item.module])} · ${item.reference??''}`}/>}
   <span className="customer-activity-icon">{item.thumbnail_url?<Image src={item.thumbnail_url} width={52} height={52} unoptimized alt="" loading="lazy"/>:<SpaceIcon name={icons[item.module]}/>}</span>
   <div className="customer-activity-main"><span className="customer-activity-market">{t[item.module]}</span>
    <h2>{item.title||(item.kind==='inquiry'?t.inquiry:t[item.module])}</h2>
    {item.kind==='wenze'&&item.item_count!=null&&item.item_count>1&&<p>{new Intl.NumberFormat(locale==='ln'?'fr':locale).format(item.item_count)} {t.items}</p>}
    {item.merchant_name&&item.merchant_name!==item.title&&<p>{item.merchant_name}</p>}
    <p className="customer-activity-meta">{item.reference&&<span>{item.reference}</span>}{date&&<time dateTime={item.date??undefined}>{date}</time>}</p>
    {financial&&documentText(item,locale)&&<small>{documentText(item,locale)}</small>}
    {financial&&item.section!=='documents'&&<small>{paymentText(item,locale)}</small>}
    {financial&&item.module==='wenze'&&item.payment_method==='cash'&&<small className="customer-activity-payment-warning">{t.paymentCaveat}</small>}
   </div>
   <div className="customer-activity-side"><span className="customer-activity-status" data-status={item.status}>{!financial&&<i aria-hidden="true"/>}{financial?activityStatus(locale,item.status):statusText(item,locale)}</span>
    {amount&&<strong className="customer-activity-amount">{amount}</strong>}
    <div className="customer-activity-actions">{destination&&!financial&&<a className="customer-activity-primary" href={destination}>{item.kind==='reservation'||item.kind==='booking'||item.kind==='hotel'?t.viewReservation:item.category==='requests'?t.viewRequest:t.viewOrder}</a>}
     {document&&document!==href&&<a href={document}>{t.document}</a>}
     {!financial&&item.conversation_available&&item.reference&&<a href={orderConversationHref(locale,'buyer',item.reference)}>{t.conversation}</a>}
     {!href&&Object.keys(item.details??{}).length>0&&<details><summary>{t.details}</summary>{Object.entries(item.details??{}).filter(([name])=>['check_in','check_out','guests','rooms','visit_date','visit_time'].includes(name)).map(([name,value])=><p key={name}>{transactionText(locale,name as 'check_in'|'check_out'|'guests'|'rooms'|'visit_date'|'visit_time')}: {transactionDetail(name,value,locale)}</p>)}</details>}
    </div>
   </div>
  </article>;
 }
 return <section className={`customer-activity-space ${financial?'is-financial':'is-orders'}`} aria-busy={!data&&!failed}>
  {financial&&<ManagementSecondaryTabs className="customer-financial-tabs" label={t.section} tabs={sections.map(value=>({key:value,label:t[value]}))} active={section} onNavigate={value=>{setSection(value);setPage(1);}}/>}
  {!financial&&<><div className="customer-activity-toolbar"><ManagementSegmentedControl label={t.type} value={type} onChange={value=>{setType(value);setPage(1)}} options={(['all','orders','requests'] as const).map(value=>({value,label:t[value]}))}/><CustomerActivityFilters locale={locale} value={{module,status,sort}} onApply={applyFilters}/></div>{activeFilters&&<p className="customer-activity-active-filters">{activeFilters}</p>}</>}
  {financial&&<div className="customer-financial-toolbar"><CustomerActivityFilters locale={locale} value={{module,status:'all',sort}} showStatus={false} onApply={next=>{changeModule(next.module);setSort(next.sort);}}/>{activeFilters&&<span className="customer-activity-active-filters">{activeFilters}</span>}</div>}
  {financial&&section==='all'&&(module==='all'||module==='meda')&&<MedaConfirmedTransactions binding={binding} locale={locale} onUnauthorized={onUnauthorized}/>}
  {failed?<div role="alert" className="customer-activity-message"><p>{t.failed}</p><button type="button" onClick={()=>setAttempt(value=>value+1)}>{t.retry}</button></div>
   :!data?<p role="status" className="customer-activity-message">{t.loading}</p>
   :!data.items.length?financial?<CompactEmptyState icon={<SpaceIcon name="wallet"/>} title={t.financialEmptyTitle} description={t.financialEmptyHelp} action={<a href={`${locale==='en'?'':`/${locale}`}/shida`}>{t.explore}</a>}/>:<div className="customer-activity-message"><p>{t.empty}</p><a href={`${locale==='en'?'':`/${locale}`}/shida`}>{t.explore}</a></div>
   :<div className="customer-activity-list">{data.items.map(card)}</div>}
  {financial&&data&&<details className="customer-financial-info"><summary><SpaceIcon name="info"/>{t.financialInfo}</summary><p>{t.paymentCaveat} {t.noTotals}</p></details>}
  {data&&(page>1||data.has_more)&&<nav className="customer-activity-pages" aria-label={t.page}><button disabled={page===1} onClick={()=>setPage(value=>value-1)}>{t.previous}</button><span>{t.page} {page}</span><button disabled={!data.has_more} onClick={()=>setPage(value=>value+1)}>{t.next}</button></nav>}
 </section>;
}

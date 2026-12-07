'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {savedItemsCopy} from '../../lib/saved-items-copy';
import {savedItemPrice} from '../../lib/saved-item-price';
import {safePublicImageUrl} from '../../lib/safe-public-url';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
import {MarketplaceImage} from './marketplace-image';
import {ManagementSecondaryTabs} from './management-secondary-tabs';
import {ShidaHeartIcon} from './shida-heart-icon';
import {useConfirmation} from './confirmation-dialog';
import './saved-items-space.css';

type Item={kind:string;reference:string|null;name:string|null;available:boolean;removal_key:string;price?:string|null;currency?:string|null;seller?:string|null;location?:string|null;thumbnail_urls?:string[]|null;out_of_stock?:boolean};
type Page={items:Item[];page:number;has_more:boolean};
type Filter='all'|'wenze';
const filters:Filter[]=['all','wenze'];
const icons:Record<string,SpaceIconName>={wenze_product:'shop',wenze_store:'shop',restaurant:'restaurant',service:'tool',job:'management',apartment:'home',hotel:'business',education:'business'};
const illustrations:Record<string,string>={wenze_product:'/images/wenze-welcome-shop.svg',wenze_store:'/images/wenze-welcome-shop.svg',restaurant:'/images/shida/restaurant-meal.svg',service:'/shida/services-onboarding-professions.png',apartment:'/images/apartment-creation-building.svg',hotel:'/shida/shida-hotel.png'};
function itemHref(kind:string,reference:string,locale:MarketplaceLocale){
 const root=`${locale==='en'?'':`/${locale}`}/shida/`,ref=encodeURIComponent(reference);
 const paths:Record<string,string>={wenze_product:`wenze/${locale==='fr'?'produits':'products'}/${ref}`,wenze_store:`wenze/${ref}`,restaurant:`restaurants/${ref}`,service:`services/providers/${ref}`,job:`emplois/${ref}`,apartment:`appartements/${ref}`,hotel:`hotels/${ref}`,education:`ecole/${ref}`};
 return paths[kind]?root+paths[kind]:null;
}
export function SavedItemsSpace({locale,binding}:{locale:MarketplaceLocale;binding:string}){
 const t=savedItemsCopy[locale],{request:confirm,confirmation}=useConfirmation(locale);
 const [filter,setFilter]=useState<Filter>('all'),[page,setPage]=useState(1),[data,setData]=useState<Page|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(false),[notice,setNotice]=useState(''),[removing,setRemoving]=useState(0);
 const viewEpoch=useRef(0);
 const load=useCallback(async(signal?:AbortSignal)=>{
  const epoch=viewEpoch.current;
  setLoading(true);setError(false);
  try{
   const query=new URLSearchParams({page:String(page),page_size:'20'});
   if(filter!=='all')query.set('target_type',filter);
   const response=await fetch(`/api/shida/personal/saved-items/?${query}`,{headers:{'X-Shida-Session':binding},cache:'no-store',signal});
   if(!response.ok)throw Error(String(response.status));
   const value=await response.json() as Page;
   if(!signal?.aborted&&epoch===viewEpoch.current)setData(current=>page>1&&current?{...value,items:[...current.items,...value.items]}:value);
  }catch{if(!signal?.aborted&&epoch===viewEpoch.current)setError(true);}finally{if(!signal?.aborted&&epoch===viewEpoch.current)setLoading(false);}
 },[binding,filter,page]);
 useEffect(()=>{const controller=new AbortController();queueMicrotask(()=>{if(!controller.signal.aborted)void load(controller.signal);});return()=>controller.abort();},[load]);
 async function remove(item:Item){
  if(removing)return;
  const epoch=viewEpoch.current,index=data?.items.findIndex(row=>row.removal_key===item.removal_key)??0;
  setRemoving(value=>value+1);
  setData(current=>current?{...current,items:current.items.filter(row=>row.removal_key!==item.removal_key)}:current);setNotice(t.removed);
  try{
   const response=await fetch(`/api/shida/personal/saved-items/${item.removal_key}/`,{method:'DELETE',headers:{'X-Shida-Session':binding},cache:'no-store'});
   if(!response.ok)throw Error(String(response.status));
   if(epoch!==viewEpoch.current)return;
   viewEpoch.current++;
   if(page===1)void load();else{setData(null);setPage(1);}
  }catch{if(epoch===viewEpoch.current){setData(current=>current&&!current.items.some(row=>row.removal_key===item.removal_key)?{...current,items:[...current.items.slice(0,index),item,...current.items.slice(index)]}:current);setNotice(t.failed);}}
  finally{setRemoving(value=>Math.max(0,value-1));}
 }
 const unavailable=data?.items.filter(item=>!item.available)??[];
 async function removeUnavailable(items:Item[]){
  setRemoving(value=>value+1);
  try{
   for(const item of items){
    const response=await fetch(`/api/shida/personal/saved-items/${item.removal_key}/`,{method:'DELETE',headers:{'X-Shida-Session':binding},cache:'no-store'});
    if(!response.ok)throw Error(t.failed);
   }
   setNotice(t.removed);
  }catch{setNotice(t.failed);}
  finally{viewEpoch.current++;setData(null);setPage(1);if(page===1)void load();setRemoving(value=>Math.max(0,value-1));}
 }
 function row(item:Item){
  const href=item.reference&&item.available?itemHref(item.kind,item.reference,locale):null;
  const photo=item.available?item.thumbnail_urls?.map(safePublicImageUrl).find(Boolean)??null:null;
  const price=savedItemPrice(item.price,item.currency,locale);
  return <article className="saved-item" key={item.removal_key}>
   {href&&<a href={href} className="saved-item-link" aria-label={item.name??t.unavailable}/>}
   <div className="saved-item-visual" aria-hidden="true">{photo||illustrations[item.kind]?<MarketplaceImage key={photo??item.kind} src={photo} fallbackSrc={illustrations[item.kind]} alt="" fallback={t.unavailable} sizes="64px"/>:<SpaceIcon name={icons[item.kind]??'bookmark'}/>}</div>
   <div className="saved-item-body"><h3>{item.available?item.name:t.unavailable}</h3>{item.seller&&<p>{item.seller}</p>}{item.location&&<p>{item.location}</p>}{price&&<strong className="saved-item-price">{price}</strong>}{item.out_of_stock&&<p className="saved-item-state">{t.soldOut}</p>}</div>
   <button type="button" className="saved-item-remove" disabled={removing>0} aria-label={`${t.remove}: ${item.name??t.unavailable}`} onClick={()=>void remove(item)}><ShidaHeartIcon filled/></button>
  </article>;
 }
 return <section className="saved-items-space" aria-label={t.title}>
  <ManagementSecondaryTabs label={t.title} className="saved-items-filters" tabs={filters.map(key=>({key,label:t[key],disabled:removing>0}))} active={filter} onNavigate={key=>{if(filter===key)return;viewEpoch.current++;setFilter(key);setPage(1);setData(null);setNotice('');}}/>
  {notice&&<p role={notice===t.failed?'alert':'status'} className="saved-items-notice">{notice}</p>}
  {loading&&<p role="status">{t.loading}</p>}
  {error&&<p role="alert">{t.failed} <button type="button" onClick={()=>void load()}>↻</button></p>}
  {!loading&&!error&&data&&<>{data.items.length?<>
   <div className="saved-items-list">{data.items.filter(item=>item.available).map(row)}</div>
   {unavailable.length>0&&<section className="saved-items-unavailable" aria-label={t.unavailableSection}><div className="saved-items-section-heading"><h2>{t.unavailableSection} ({unavailable.length})</h2><button type="button" disabled={removing>0} onClick={()=>confirm({title:t.removeUnavailableTitle,description:t.removeUnavailableDescription,confirmLabel:t.removeUnavailable,severity:'warning',onConfirm:()=>removeUnavailable(unavailable)})}>{t.removeUnavailable}</button></div><div className="saved-items-list">{unavailable.map(row)}</div></section>}
  </>:<div className="saved-items-empty"><h2>{t.empty}</h2><p>{t.emptyHelp}</p><a href={`${locale==='en'?'':`/${locale}`}/shida/`}>{t.explore}</a></div>}
   {data.has_more&&<button type="button" className="saved-items-more" disabled={removing>0} onClick={()=>{viewEpoch.current++;setPage(value=>value+1);}}>{t.more}</button>}
  </>}
  {confirmation}
 </section>;
}

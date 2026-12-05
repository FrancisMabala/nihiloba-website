'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {savedItemsCopy} from '../../lib/saved-items-copy';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
import './saved-items-space.css';

type Item={kind:string;reference:string|null;name:string|null;available:boolean;removal_key:string;price?:string|null;currency?:string|null;seller?:string|null;location?:string|null;out_of_stock?:boolean};
type Page={items:Item[];page:number;has_more:boolean};
type Filter='all'|'wenze';
const filters:Filter[]=['all','wenze'];
const icons:Record<string,SpaceIconName>={wenze_product:'shop',wenze_store:'shop',restaurant:'restaurant',service:'tool',job:'management',apartment:'home',hotel:'business',education:'business'};
function itemHref(kind:string,reference:string,locale:MarketplaceLocale){
 const root=`${locale==='en'?'':'/'+locale}/shida/`,ref=encodeURIComponent(reference);
 const paths:Record<string,string>={wenze_product:`wenze/${locale==='fr'?'produits':'products'}/${ref}`,wenze_store:`wenze/${ref}`,restaurant:`restaurants/${ref}`,service:`services/providers/${ref}`,job:`emplois/${ref}`,apartment:`appartements/${ref}`,hotel:`hotels/${ref}`,education:`ecole/${ref}`};
 return paths[kind]?root+paths[kind]:null;
}
export function SavedItemsSpace({locale,binding}:{locale:MarketplaceLocale;binding:string}){
 const t=savedItemsCopy[locale];
 const [filter,setFilter]=useState<Filter>('all'),[page,setPage]=useState(1),[data,setData]=useState<Page|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(false),[notice,setNotice]=useState(''),[removing,setRemoving]=useState(0);
 const viewEpoch=useRef(0);
 const load=useCallback(async(signal?:AbortSignal)=>{
  setLoading(true);setError(false);
  try{
   const query=new URLSearchParams({page:String(page),page_size:'20'});
   if(filter!=='all')query.set('target_type',filter);
   const response=await fetch(`/api/shida/personal/saved-items/?${query}`,{headers:{'X-Shida-Session':binding},cache:'no-store',signal});
   if(!response.ok)throw Error(String(response.status));
   const value=await response.json() as Page;
   if(!signal?.aborted)setData(current=>page>1&&current?{...value,items:[...current.items,...value.items]}:value);
  }catch{if(!signal?.aborted)setError(true);}finally{if(!signal?.aborted)setLoading(false);}
 },[binding,filter,page]);
 useEffect(()=>{const controller=new AbortController();queueMicrotask(()=>{if(!controller.signal.aborted)void load(controller.signal);});return()=>controller.abort();},[load]);
 async function remove(item:Item){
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
 return <section className="saved-items-space" aria-label={t.title}>
  <nav className="saved-items-filters" aria-label={t.title}>{filters.map(key=><button type="button" key={key} aria-pressed={filter===key} onClick={()=>{if(filter===key)return;viewEpoch.current++;setFilter(key);setPage(1);setData(null);setNotice('');}}>{t[key]}</button>)}</nav>
  {notice&&<p role="status" className="saved-items-notice">{notice}</p>}
  {loading&&<p role="status">{t.loading}</p>}
  {error&&<p role="alert">{t.failed} <button type="button" onClick={()=>void load()}>↻</button></p>}
  {!loading&&!error&&data&&<>{data.items.length?<div className="saved-items-grid">{data.items.map(item=>{
   const href=item.reference&&item.available?itemHref(item.kind,item.reference,locale):null;
   return <article className="saved-item" key={item.removal_key}><div className="saved-item-visual" aria-hidden="true"><SpaceIcon name={icons[item.kind]??'bookmark'}/></div><div className="saved-item-body">
    {href?<a href={href} className="saved-item-title">{item.name}</a>:<strong className="saved-item-title">{t.unavailable}</strong>}
    {item.seller&&<p>{item.seller}</p>}{item.location&&<p>{item.location}</p>}
    {item.price&&item.currency&&<p className="saved-item-price">{item.price} {item.currency}</p>}
    {item.out_of_stock&&<p className="saved-item-state">{t.soldOut}</p>}
    <button type="button" className="saved-item-remove" aria-label={`${t.remove}: ${item.name??t.unavailable}`} onClick={()=>void remove(item)}><span aria-hidden="true">♥</span></button>
   </div></article>})}</div>:<div className="saved-items-empty"><h2>{t.empty}</h2><p>{t.emptyHelp}</p><a href={`${locale==='en'?'':'/'+locale}/shida/`}>{t.explore}</a></div>}
   {data.has_more&&<button type="button" className="saved-items-more" disabled={removing>0} onClick={()=>{viewEpoch.current++;setPage(value=>value+1);}}>{t.more}</button>}
  </>}
 </section>;
}

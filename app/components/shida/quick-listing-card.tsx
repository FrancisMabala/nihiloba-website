'use client';
import Image from 'next/image';
import {useState} from 'react';
import {SpaceIcon} from './account-space-icon';
import {ProfessionalShare} from './professional-share';
import {QuickListingActions} from './quick-listing-actions';
import {listingCopy,articleListingCopy} from '../../lib/wenze-listings-copy';
import {quickSellCopy} from '../../lib/quick-sell-copy';
import {articleListingState} from '../../lib/quick-sell-listing';
import type {WenzeLocale} from '../../lib/wenze-copy';

export type ArticleAction='hide'|'show'|'sold'|'archive'|'restore';
type Listing=Parameters<typeof articleListingState>[0]&{name:string;price:string;currency:string;condition:string};
type Actions={item:Listing;locale:WenzeLocale;href:string;onEdit:()=>void;busy:boolean;onAction:(action:ArticleAction,returnFocus:()=>HTMLElement|null)=>void;onPhotos:()=>void};

export function QuickListingCard({item,locale,location,href,manageHref,onEdit,busy,onAction,onPhotos}:{location:string;manageHref:string}&Actions){
 const [failed,setFailed]=useState(false),a=articleListingCopy[locale],t=quickSellCopy[locale];
 return <article className="qs-listing-card">
  <div className="qs-listing-image">{item.photos[0]&&!failed?<Image unoptimized src={item.photos[0].url} width={120} height={96} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<SpaceIcon name="orders"/>}</div>
  <div className="qs-listing-content">
   <h3>{item.name}</h3>
   <strong className="qs-price">{item.price} {item.currency}</strong>
   <p className="qs-listing-meta">{t[item.condition as 'used']||t.other}{location&&<> · {location}</>}</p>
   <ArticleStatus item={item} locale={locale}/>

  </div>
  <div className="qs-listing-controls">
   <a className="button button-primary qs-manage" href={manageHref}>{a.manage}</a>
   <QuickListingMenu item={item} locale={locale} href={href} onEdit={onEdit} busy={busy} onAction={onAction} onPhotos={onPhotos}/>
  </div>
 </article>;
}

export function ArticleStatus({item,locale}:{item:Listing;locale:WenzeLocale}){
 const l=listingCopy[locale],a=articleListingCopy[locale],state=articleListingState(item);
 const visibility=state.archived?a.archivedState:state.online?a.online:state.hidden?a.hiddenState:l.unpublished;
 const commercial=state.sold?a.soldState:state.unavailable?a.unavailableState:null;
 return <>
  <div className="qs-state-list">
   <span className={`qs-listing-state qs-state-${state.online?'available':'unpublished'}`}>{visibility}</span>
   {state.pending&&<span className="qs-listing-state qs-state-pending">{l.pending}</span>}
   {commercial&&<span className={`qs-listing-state qs-state-${state.sold?'sold':'unpublished'}`}>{commercial}</span>}
  </div>
  {state.sold&&item.sale_provenance&&<p className="qs-provenance">{l[item.sale_provenance]}</p>}
 </>;
}

export function QuickListingMenu({item,locale,href,onEdit,busy,onAction,onPhotos,headerActions=false}:Actions&{headerActions?:boolean}){
 const l=listingCopy[locale],a=articleListingCopy[locale],t=quickSellCopy[locale],state=articleListingState(item);
 return <QuickListingActions locale={locale} name={item.name}>{(close,returnFocus)=>{
  const act=(action:()=>void)=>()=>{close();action();};
  return <>
   {state.online&&<>{!headerActions&&<a href={href}>{l.view}</a>}<ProfessionalShare locale={locale} path={href} name={item.name}/></>}
   {state.active&&<>
    {!headerActions&&<button type="button" disabled={busy} onClick={act(onEdit)}>{t.edit}</button>}
    <button type="button" disabled={busy} onClick={act(onPhotos)}>{l.photos}</button>
    {state.online&&<button type="button" disabled={busy} onClick={act(()=>onAction('hide',returnFocus))}>{a.hide}</button>}
    {state.mayShow&&<button type="button" disabled={busy} onClick={act(()=>onAction('show',returnFocus))}>{a.show}</button>}
    {state.mayMarkSold&&<button type="button" disabled={busy} onClick={act(()=>onAction('sold',returnFocus))}>{t.sold}</button>}
    {!state.pending&&<button type="button" className="qs-context-warning" disabled={busy} onClick={act(()=>onAction('archive',returnFocus))}>{l.archive}</button>}
   </>}
   {state.archived&&<button type="button" disabled={busy} onClick={act(()=>onAction('restore',returnFocus))}>{l.restore}</button>}
  </>;
 }}</QuickListingActions>;
}

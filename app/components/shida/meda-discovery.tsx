'use client';
import {sharedProfileCopy} from "../../lib/shared-public-profile-copy";
import {MedaIdentityLabel} from './meda-identity-label';
import Image from 'next/image';
import Link from 'next/link';
import {useLinkStatus} from 'next/link';
import {useEffect,useId,useRef,useState} from 'react';
import {IllustratedMarketplaceHero} from './illustrated-marketplace-hero';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
import {PersonalListingStatus} from './personal-listing-status';
import {medaCopy,type MedaLocale} from '../../lib/meda-copy';
import {medaDiscoveryCopy,medaEntryCopy} from '../../lib/meda-discovery-copy';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {medaDestination} from '../../lib/meda-navigation';
import {discoveryCities} from '../../lib/discovery-copy';
import type {MedaListing} from './meda-listing-form';
import './stay-travel-discovery.css';

export const medaCategoryIcon:Record<MedaListing['category'],SpaceIconName>={luggage:'luggage',airport:'plane',container:'container'};
function MedaManagePending(){const {pending}=useLinkStatus();return <span className="meda-manage-pending" aria-hidden="true">{pending?'…':'→'}</span>}
export type MedaPublicPreview=Pick<MedaListing,'reference'|'title'|'category'|'side'|'origin_city'|'origin_country'|'destination_city'|'destination_country'|'departure_at'|'capacity'|'unit'|'price'|'currency'> & {
 price_basis:MedaListing['price_basis']|'free';
 desired_date?:string|null;weight_kg?:string|number|null;
 publisher_profile?:{display_name:string;avatar?:{url:string}|null}|null;
};
export type MedaFilters={origin:string;destination:string;category:string;side:string;after:string};
export const defaultMedaFilters:MedaFilters={origin:'',destination:'',category:'',side:'',after:''};
export function readMedaFilters(params:URLSearchParams):MedaFilters{return {origin:(params.get('origin')??'').slice(0,100),destination:(params.get('destination')??'').slice(0,100),category:['luggage','airport','container'].includes(params.get('category')??'')?params.get('category')!:'',side:['request','offer'].includes(params.get('side')??'')?params.get('side')!:'',after:/^\d{4}-\d{2}-\d{2}$/.test(params.get('after')??'')?params.get('after')!:''};}
export function routeLabel(value:string,locale:MedaLocale){if(!/^[A-Z]{2}$/.test(value))return value;try{return new Intl.DisplayNames([locale==='ln'?'fr':locale],{type:'region'}).of(value)??value}catch{return value}}
export function medaDate(value:string|null,locale:MedaLocale){return value&&Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat(locale==='ln'?'fr':locale,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value)):medaDiscoveryCopy[locale].unknownDate;}
export function MedaHero({locale}:{locale:MedaLocale}){return <IllustratedMarketplaceHero tone="meda" className="meda-hero" title="Meda" slogan="Mema to tinda biloko na SHIDA!" intro={medaDiscoveryCopy[locale].intro} art={<Image src="/shida/meda.webp" alt="" width={800} height={411} loading="eager" unoptimized/>}/>;}
export function MedaEntryActions({locale}:{locale:MedaLocale}){
 const words=medaEntryCopy[locale],destination=medaDestination(locale,'create');
 return <nav className="meda-entry-actions" aria-label={medaDiscoveryCopy[locale].creation}>
  <a href={`${destination}&intent=request`}><SpaceIcon name="meda"/><span><strong>{words.send}</strong><small>{words.sendHelp}</small></span></a>
  <a href={`${destination}&intent=offer`}><SpaceIcon name="luggage"/><span><strong>{words.offer}</strong><small>{words.offerHelp}</small></span></a>
 </nav>;
}
export function MedaInvitation({locale,side}:{locale:MedaLocale;side?:string}){
 const intent=side==="offer"?"request":side==="request"?"offer":null;
 return <aside className="meda-invitation" data-meda-invitation>
  <a className="button button-primary" href={medaDestination(locale,"create")+(intent?"&intent="+intent:"")}>
   <span aria-hidden="true">+</span> {medaCopy[locale].create}
  </a>
 </aside>;
}

/** Uses the shared country reference API and the homepage's city suggestions. Free city text remains supported. */
function RouteField({label,value,onChange,locale}:{label:string;value:string;onChange:(value:string)=>void;locale:MedaLocale}){
 const id=useId(),[countries,setCountries]=useState<{code:string;name:string}[]>([]),display=routeLabel(value,locale);
 useEffect(()=>{const controller=new AbortController();const timer=setTimeout(()=>{void fetch(`/api/shida/registration-reference/?${new URLSearchParams({language:locale,q:value})}`,{signal:controller.signal,cache:'no-store'}).then(async r=>r.ok?r.json():null).then(data=>{if(!controller.signal.aborted)setCountries(Array.isArray(data?.items)?data.items:[])}).catch(()=>{});},180);return()=>{clearTimeout(timer);controller.abort();}},[value,locale]);
 return <label className="meda-route-field"><SpaceIcon name="pin"/><span>{label}<input value={display} list={id} placeholder={medaDiscoveryCopy[locale].routeHint} maxLength={100} onChange={e=>onChange(countries.find(c=>c.name===e.target.value)?.code??e.target.value)}/></span><datalist id={id}>{discoveryCities.map(city=><option key={city} value={city}/>)}{countries.map(c=><option key={c.code} value={c.name}/>)}</datalist></label>;
}
export function MedaSearch({locale,filters,setFilters,onSearch,busy}:{locale:MedaLocale;filters:MedaFilters;setFilters:(v:MedaFilters)=>void;onSearch:(v:MedaFilters)=>void;busy:boolean}){
 const t=medaCopy[locale],v=medaDiscoveryCopy[locale],extra=useRef<HTMLDetailsElement>(null);
 const [draftOrigin,setDraftOrigin]=useState(filters.origin),[draftDestination,setDraftDestination]=useState(filters.destination),[draftAfter,setDraftAfter]=useState(filters.after);
 const change=(values:Partial<MedaFilters>)=>{const next={...filters,...values};setFilters(next);onSearch(next)};
 const active=[filters.origin,filters.destination,filters.category,filters.after,filters.side].filter(Boolean).length;
 return <form className="meda-search" role="search" aria-label={t.search} onSubmit={e=>{e.preventDefault();const next={...filters,origin:draftOrigin,destination:draftDestination,after:draftAfter};setFilters(next);onSearch(next);if(extra.current)extra.current.open=false;}}>
  <div className="meda-sides" role="group" aria-label={v.listingTypes}>
   {(["offer","request"] as const).map(side=>{
    const send=side==="offer",words=medaEntryCopy[locale];
    return <button key={side} type="button" aria-pressed={filters.side===side} disabled={busy}
     onClick={()=>change({side,origin:draftOrigin,destination:draftDestination})}>
     <SpaceIcon name={send?"meda":"luggage"}/>
     <span><strong>{send?words.send:words.offer}</strong><small>{send?words.sendHelp:words.offerHelp}</small></span>
    </button>;
   })}
   <button className="meda-all" type="button" aria-pressed={!filters.side} disabled={busy} onClick={()=>change({side:""})}>{v.allListings}</button>
   <Link href={medaDestination(locale,"mine")}>{t.mine}</Link>
  </div>
  <div className="mp-search-primary meda-route-search"><RouteField label={v.origin} value={draftOrigin} onChange={setDraftOrigin} locale={locale}/><RouteField label={v.destination} value={draftDestination} onChange={setDraftDestination} locale={locale}/><button type="submit" className="button button-primary" disabled={busy}>{t.search}</button>
   <button type="button" className="meda-swap" disabled={busy} aria-label={{fr:"Inverser le trajet",en:"Swap origin and destination",ln:"Balolá nzela",sw:"Badilisha mwelekeo"}[locale]} onClick={()=>{setDraftOrigin(draftDestination);setDraftDestination(draftOrigin)}}>⇅</button></div>
  <details ref={extra} className="marketplace-advanced-filters meda-filter-details"><summary><SpaceIcon name="filters"/>{v.filters}{(filters.category||filters.side||filters.after)&&<span className="meda-filter-count">{[filters.category,filters.side,filters.after].filter(Boolean).length}</span>}</summary><div className="meda-filter-options"><div className="meda-categories" role="group" aria-label={t.all}>{(['','luggage','airport','container'] as const).map(category=><button key={category} type="button" aria-pressed={filters.category===category} disabled={busy} onClick={()=>change({category})}><SpaceIcon name={category?medaCategoryIcon[category]:'grid'}/>{category==='airport'?v.airport:category?t[category]:v.all}</button>)}</div><label>{t.after}<input type="date" value={draftAfter} onChange={e=>setDraftAfter(e.target.value)}/></label><button className="button button-primary" disabled={busy}>{t.search}</button></div></details>
  {active>0&&<div className="mp-active-filters meda-active-filters" aria-label={v.active}><span>{v.active}: {active}</span>{filters.origin&&<span>{v.origin}: {routeLabel(filters.origin,locale)}</span>}{filters.destination&&<span>{v.destination}: {routeLabel(filters.destination,locale)}</span>}{filters.after&&<span>{t.after}: {filters.after}</span>}<button type="button" disabled={busy} onClick={()=>{setDraftOrigin('');setDraftDestination('');setDraftAfter('');setFilters(defaultMedaFilters);onSearch(defaultMedaFilters)}}>{v.reset}</button></div>}
 </form>;
}
export function MedaResultCard({row,locale,binding,busy,onOpen,selected=false}:{row:Omit<MedaListing,'price_basis'>&{price_basis:MedaPublicPreview['price_basis']};locale:MedaLocale;binding?:string;busy:boolean;onOpen:()=>void;selected?:boolean}){
 const t=medaCopy[locale],c=medaIntentionCopy[locale],x=medaParticipationCopy[locale];
 const basis=row.price_basis==='kg'?'kg':row.price_basis==='m3'?'m³':row.price_basis==='package'?x.package:t.total;
 const firstCarton=row.details?.cartons?.[0];
  return <article className="meda-card meda-result" data-side={row.side} data-selected={selected}><p className="meda-eyebrow">{c[row.side]} · {c[row.category]}</p><h2><button type="button" aria-current={selected?'true':undefined} onClick={onOpen} disabled={busy}>{row.title}</button></h2><MedaIdentityLabel value={row.publisher_profile} fallback={sharedProfileCopy[locale].publisher} binding={binding} reference={row.reference}/><p className="meda-route">{row.origin_city}, {row.origin_country} → {row.destination_city}, {row.destination_country}</p>{row.details?.already_at_airport&&<strong className="meda-urgent">{c.urgent}</strong>}<p>{row.side==='request'&&row.category!=='airport'?(row.details?.desired_date??c.flexible):<time dateTime={row.details?.journey_date??row.departure_at??undefined}>{medaDate(row.details?.journey_date??row.departure_at,locale)}{row.category==='airport'&&row.departure_at?` · ${new Date(row.departure_at).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit',timeZone:row.details?.timezone??'UTC'})} (${row.details?.timezone??'UTC'})`:''}</time>}</p>{row.side==='offer'&&row.capacity!==null&&<p>{Number(row.capacity).toLocaleString(locale)} {row.unit==='m3'?'m³':'kg'}</p>}{row.side==='request'&&<p className="meda-result-description">{row.details?.objects?.contents??row.description}</p>}<strong className="meda-price">{firstCarton?`${firstCarton.price} ${firstCarton.currency} / ${x.package}`:row.price_basis==='free'||row.details?.pricing_mode==='free'?c.free:row.price===null?t.negotiable:Number(row.price)===0?c.free:`${Number(row.price).toLocaleString(locale)} ${row.currency??''} / ${basis}`}</strong></article>;
}
export function MedaPublicCard({row,locale,onOpen}:{row:MedaPublicPreview;locale:MedaLocale;onOpen:()=>void}){
 const t=medaCopy[locale],c=medaIntentionCopy[locale],x=medaParticipationCopy[locale];
 const unit=row.price_basis==='kg'?'kg':row.price_basis==='m3'?'m³':row.price_basis==='package'?x.package:t.total;
 const avatar=row.publisher_profile?.avatar?.url;
 const photo=avatar?.startsWith(`/api/meda/listings/${row.reference}/avatar/`)?avatar.replace('/api/meda/','/api/shida/meda/'):null;
 return <article className="meda-card meda-public-card" data-side={row.side}>
  <div className="meda-public-media" aria-hidden="true"><Image src={`/images/meda/categories/${row.category}.webp`} alt="" width={320} height={180}/></div>
  <p className="meda-eyebrow"><SpaceIcon name={medaCategoryIcon[row.category]}/>{c[row.side]} · {c[row.category]}</p>
  <h2><Link prefetch={false} href={(locale==="en"?"":"/"+locale)+"/shida/meda/"+encodeURIComponent(row.reference)+"/"}>{row.title}</Link></h2>
   {row.publisher_profile&&<p className="meda-public-person">{photo&&<Image src={photo} alt="" width={40} height={40} unoptimized/>}<span>{row.publisher_profile.display_name}</span></p>}
  <p className="meda-route">{row.origin_city}, {row.origin_country} → {row.destination_city}, {row.destination_country}</p>
   <p>{medaDate(row.desired_date??row.departure_at,locale)}</p>
  {row.side==='offer'&&row.capacity!==null&&<p>{Number(row.capacity).toLocaleString(locale)} {row.unit==='m3'?'m³':'kg'}</p>}
  {row.side==='request'&&row.weight_kg!==null&&row.weight_kg!==undefined&&<p>{Number(row.weight_kg).toLocaleString(locale)} kg</p>}
  <strong className="meda-price">{row.price_basis==='free'?c.free:row.price===null?t.negotiable:Number(row.price)===0?c.free:`${Number(row.price).toLocaleString(locale)} ${row.currency??''}`}</strong>
  {row.price!==null&&row.price_basis!=='free'&&<small>{unit}</small>}
  <button type="button" onClick={onOpen}>{t.details}</button>
 </article>;
}
export function MedaListingRow({row,locale,returnFilters,sourceTab='all'}:{row:MedaListing;locale:MedaLocale;returnFilters?:{status:string;side:string;page:number};sourceTab?:'all'|'meda'}){
 const t=medaCopy[locale],v=medaDiscoveryCopy[locale],c=medaIntentionCopy[locale];
 const routePending={fr:'Trajet à préciser',en:'Route to be added',ln:'Nzela ekoyebana',sw:'Njia itaongezwa'}[locale];
 const origin=row.origin_city?.trim()||row.origin_country?.trim()||'',destination=row.destination_city?.trim()||row.destination_country?.trim()||'';
 const route=origin&&destination?`${origin} → ${destination}`:origin?`${v.origin}: ${origin} · ${routePending}`:destination?`${v.destination}: ${destination} · ${routePending}`:routePending;
 const title=row.title?.trim()||route;
 const illustration=`/images/meda/categories/${row.category}.webp`;
 const back=new URLSearchParams();if(returnFilters?.status)back.set('meda_status',returnFilters.status);if(returnFilters?.side)back.set('meda_side',returnFilters.side);if(returnFilters&&returnFilters.page>1)back.set('meda_page',String(returnFilters.page));
 const manage=`${medaDestination(locale,'review',row.reference)}&meda_back=1&meda_source=${sourceTab}${back.size?`&${back}`:''}`;
 return <article className="personal-listing meda-listing-row" data-kind="meda"><div className="listing-thumbnail"><Image src={illustration} width={64} height={64} alt=""/></div><div className="listing-identity"><small>{row.side==='request'?t.request:t.offer} · {t[row.category]}</small><h2>{title}</h2><small>{route}{(row.details?.journey_date||row.departure_at)&&` · ${v.departure}: ${medaDate(row.details?.journey_date??row.departure_at,locale)}`}</small></div><div className="listing-meta">{row.side==='offer'&&row.capacity!==null&&row.capacity!==undefined&&<span>{Number(row.capacity).toLocaleString(locale)} {row.unit==='m3'?'m³':'kg'} {v.capacityOffer}</span>}{typeof row.enquiry_count==='number'&&<a href={medaDestination(locale,'enquiries',undefined,row.reference)}>{v.received.replace('{n}',String(row.enquiry_count))}</a>}</div><div className="listing-controls"><PersonalListingStatus status={row.status} label={row.status==='paused'||row.status==='withdrawn'?c[row.status]:t[row.status]}/><Link className="button" href={manage} scroll={false}>{row.status==='draft'?v.draft:v.manage}<MedaManagePending/></Link></div></article>;
}

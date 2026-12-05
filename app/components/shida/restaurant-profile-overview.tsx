'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {refinementCopy} from '../../lib/restaurant-refinement-copy';
import type {Establishment} from '../../lib/restaurant-seller';
import type {RestaurantLocale} from '../../services/shida/restaurants-client';
import {restaurantText} from '../../lib/restaurant-seller-copy';
import {restaurantPath} from '../../lib/restaurant-i18n';
import './restaurant-profile-flat.css';

const copy={
 fr:{published:'Statut enregistré : publié',unpublished:'Statut enregistré : non publié',share:'Partager',testPublic:'Tester la page publique',available:'Page publique accessible',notPublic:'Page publique indisponible',checkError:'Visibilité publique non vérifiée',visibility:'Visibilité de l’adresse',public:'Adresse publique',broad:'Zone générale, adresse précise masquée',services:{eat_there:'Sur place',takeaway:'À emporter',pickup:'Retrait',delivery:'Livraison'},photo:'Ajouter ou changer la photo'},
 en:{published:'Saved status: published',unpublished:'Saved status: unpublished',share:'Share',testPublic:'Test public page',available:'Public page available',notPublic:'Public page unavailable',checkError:'Public availability not verified',visibility:'Address visibility',public:'Public address',broad:'General area, exact address hidden',services:{eat_there:'Dine in',takeaway:'Takeaway',pickup:'Pickup',delivery:'Delivery'},photo:'Add or change photo'},
 ln:{published:'Ezali kobombama lokola ebimi',unpublished:'Ezali kobombama lokola ebimi te',share:'Kabola',testPublic:'Meka lokasa ya bato nyonso',available:'Lokasa ya bato nyonso ezali',notPublic:'Lokasa ya bato nyonso ezali te',checkError:'Komonana na bato nyonso etalelami te',visibility:'Ndenge adresi emonanaka',public:'Adresi ya bato nyonso',broad:'Etuka monene, adresi ya sikisiki ebombami',services:{eat_there:'Kolya awa',takeaway:'Komema bilei',pickup:'Kozwa bilei',delivery:'Kotindela'},photo:'Bakisa to bongola foto'},
 sw:{published:'Hali iliyohifadhiwa: imechapishwa',unpublished:'Hali iliyohifadhiwa: haijachapishwa',share:'Shiriki',testPublic:'Jaribu ukurasa wa umma',available:'Ukurasa wa umma unapatikana',notPublic:'Ukurasa wa umma haupatikani',checkError:'Upatikanaji wa umma haujathibitishwa',visibility:'Uonekano wa anwani',public:'Anwani ya umma',broad:'Eneo la jumla, anwani kamili imefichwa',services:{eat_there:'Kula hapa',takeaway:'Chakula cha kubeba',pickup:'Kuchukua',delivery:'Uwasilishaji'},photo:'Ongeza au badili picha'},
} as const;

export function RestaurantProfileOverview({selected,locale,photo,onPhoto,onEdit,onAddressEdit,onPreview,onSettings,onShare,publication}:{selected:Establishment;locale:RestaurantLocale;photo?:ReactNode;onPhoto?:()=>void;onEdit?:()=>void;onAddressEdit?:()=>void;onPreview?:()=>void;onSettings?:()=>void;onShare?:()=>void;publication:ReactNode}){
 const c=refinementCopy[locale],s=copy[locale],t=(key:string)=>restaurantText(locale,key),p=selected.profile;
 const [expanded,setExpanded]=useState(false);
 const publicKey=`${selected.public_ref}:${selected.revision}`;
 const [publicCheck,setPublicCheck]=useState<{key:string;state:'checking'|'available'|'unavailable'|'error'}>({key:'',state:'checking'});
 const publicState=publicCheck.key===publicKey?publicCheck.state:'checking';
 const [attempt,setAttempt]=useState(0);
 const description=p.description?.trim()??'';
 const truncated=description.length>220;
 const summary=truncated&&!expanded?`${description.slice(0,217).trimEnd()}…`:description;
 const published=selected.status==='active';
 useEffect(()=>{if(!published)return;const controller=new AbortController();const timer=setTimeout(()=>{setPublicCheck({key:publicKey,state:'checking'});void fetch(`/api/shida/restaurant-public-status/${encodeURIComponent(selected.public_ref)}`,{cache:'no-store',signal:controller.signal}).then(async response=>{if(!response.ok)throw new Error('unavailable');const data=await response.json() as {available?:boolean};setPublicCheck({key:publicKey,state:data.available===true?'available':'unavailable'});}).catch(()=>{if(!controller.signal.aborted)setPublicCheck({key:publicKey,state:'error'});});},0);return()=>{clearTimeout(timer);controller.abort();};},[published,selected.public_ref,publicKey,attempt]);
 const address=[p.address_visibility==='public'?p.public_address:null,p.quartier,p.commune&&p.city?`${p.commune}, ${p.city}`:p.commune||p.city,p.country_code==='CD'?'RDC':p.country_code].filter((value):value is string=>Boolean(value));
 const modes=p.service_modes?.split(',').map(mode=>mode.trim()).filter(Boolean)??[];
 return <section className="rst-profile-overview" aria-label={c.profile}>
  <header className="rst-profile-identity"><div className="rst-profile-photo">{onPhoto?<button type="button" className="rst-profile-photo-action" aria-label={s.photo} onClick={onPhoto}>{photo}<span aria-hidden="true" className="rst-profile-camera">📷</span></button>:photo}</div><div className="rst-profile-intro"><h2>{p.name||c.profile}</h2><p>{p.food_business_type&&t(p.food_business_type)} · {published?s.published:s.unpublished}</p></div></header>
  {description&&<div className="rst-profile-description"><p>{summary}</p>{truncated&&<button type="button" className="rst-text-button" aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)}>{expanded?c.cancel:c.viewMore}</button>}</div>}
  <div className="rst-actions rst-profile-actions">{onEdit&&<button type="button" onClick={onEdit}>{t('edit')}</button>}{onPreview&&<button type="button" onClick={onPreview}>{c.preview}</button>}{published&&<a href={restaurantPath(locale,`/${encodeURIComponent(selected.public_ref)}`)} target="_blank" rel="noopener noreferrer">{s.testPublic}</a>}{published&&onShare&&<button type="button" onClick={onShare}>{s.share}</button>}</div>
  {published&&<p className="rst-profile-availability" role="status">{publicState==='checking'?c.loading:publicState==='available'?s.available:publicState==='unavailable'?s.notPublic:s.checkError}{publicState==='error'&&<button type="button" className="rst-text-button" onClick={()=>setAttempt(value=>value+1)}>{c.retry}</button>}</p>}
  <section className="rst-profile-section"><h3>{c.address}</h3><div>{address.length>0&&<address>{address.map((line,index)=><span key={index}>{line}</span>)}</address>}<p><strong>{s.visibility}:</strong> {p.address_visibility==='public'?s.public:s.broad}</p>{p.address_visibility==='public'&&p.landmark&&<p>{p.landmark}</p>}</div>{onAddressEdit&&<button type="button" onClick={onAddressEdit} aria-label={`${t('edit')} · ${c.address}`}>{t('edit')}</button>}</section>
  <section className="rst-profile-section"><h3>{c.services}</h3><div>{modes.length?<ul>{modes.map(mode=><li key={mode}>{mode in s.services?s.services[mode as keyof typeof s.services]:mode}</li>)}</ul>:<p>{c.noServices}</p>}</div>{onSettings&&<button type="button" onClick={onSettings} aria-label={`${t('edit')} · ${c.services}`}>{t('edit')}</button>}</section>
  <section className="rst-profile-publication"><h3>{c.publication}</h3>{selected.missing_publication_fields.length>0&&<p>{t('missing')}: {selected.missing_publication_fields.map(t).join(', ')}</p>}{publication}</section>
 </section>;
}

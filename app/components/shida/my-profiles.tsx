'use client';
import Image from 'next/image';
import {useEffect,useState} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import type {ActivityData} from '../../lib/use-personal-activity-data';
import {myProfilesCopy} from '../../lib/my-profiles-copy';
import {overviewEntries} from '../../lib/overview-records';
import {PUBLIC_PROFILE_IMAGE_LIMIT,publicProfileAssetRef,publicProfileRequest,type PublicProfileOwner} from '../../lib/public-profile-browser';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
import {CustomerIdentity,CustomerReceipts} from './customer-receipts';
import './my-profiles.css';

type Candidate={reference:string;type:'professional'|'occasional_work';archived:boolean};
type ProfileRow={key:string;href:string;name:string;detail?:string;image?:string|null;icon:SpaceIconName;archived?:boolean};

function AccountPhoto({binding}:{binding:string}){
 const [url,setUrl]=useState('');
 useEffect(()=>{const controller=new AbortController();let object='';
  void publicProfileRequest(binding,'',{signal:controller.signal}).then(response=>response.json() as Promise<PublicProfileOwner>)
   .then(owner=>owner.avatar?.asset_ref&&publicProfileAssetRef.test(owner.avatar.asset_ref)?publicProfileRequest(binding,`/avatar/${owner.avatar.asset_ref}`,{signal:controller.signal}):null)
   .then(response=>response?.blob()).then(blob=>{if(blob&&!controller.signal.aborted&&blob.size>0&&blob.size<=PUBLIC_PROFILE_IMAGE_LIMIT&&['image/jpeg','image/png','image/webp'].includes(blob.type)){object=URL.createObjectURL(blob);setUrl(object);}}).catch(()=>{});
  return()=>{controller.abort();if(object)URL.revokeObjectURL(object);};
 },[binding]);
 return <span className="my-profile-photo" aria-hidden="true">{url?<Image unoptimized src={url} alt="" width={52} height={52}/>:<SpaceIcon name="people"/>}</span>;
}

function ProfileGroup({title,rows,view,archived}:{title:string;rows:ProfileRow[];view:string;archived:string}){
 if(!rows.length)return null;
 return <div className="my-profile-group"><h3>{title}</h3><ul className="my-profile-list">{rows.map(row=><li key={row.key}><a href={row.href}>
  <span className="my-profile-row-photo" aria-hidden="true">{row.image?<Image unoptimized src={row.image} alt="" width={44} height={44}/>:<SpaceIcon name={row.icon}/>}</span>
  <span className="my-profile-row-text"><strong>{row.name}</strong>{row.detail&&<small>{row.detail}</small>}{row.archived&&<small className="my-profile-archived">{archived}</small>}</span>
  <span className="my-profile-view">{view}</span></a></li>)}</ul></div>;
}

export function MyProfiles({locale,binding,name,data,onRetry}:{locale:MarketplaceLocale;binding:string;name:string;data:ActivityData|null;onRetry:()=>void}){
 const c=myProfilesCopy[locale],prefix=locale==='en'?'':`/${locale}`,base=`${prefix}/shida/space`;
 const [candidates,setCandidates]=useState<Candidate[]|null>(null),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),12000);let active=true;
  void fetch(`/api/shida/personal/candidate/?language=${locale}`,{cache:'no-store',credentials:'same-origin',signal:abort.signal,headers:{'X-Shida-Session':binding}}).then(async response=>{
   if(!response.ok)throw Error();const result=await response.json();
   if(!Array.isArray(result.profiles)||result.profiles.some((row:Candidate)=>!/^CND_[A-Za-z0-9_-]+$/.test(row.reference)||!['professional','occasional_work'].includes(row.type)||typeof row.archived!=='boolean'))throw Error();
   if(active){setCandidates(result.profiles);setFailed(false);}
  }).catch(()=>{if(active)setFailed(true);}).finally(()=>clearTimeout(timer));
  return()=>{active=false;abort.abort();clearTimeout(timer);};
 },[binding,locale,attempt]);
 const items=data?.items.filter(row=>!row.individual)??[];
 const travel=overviewEntries(locale,[],{listings:[],properties:[],travel:data?.travel??[],seeker:undefined});
 const jobs:ProfileRow[]=[...(candidates??[]).map(profile=>({key:profile.reference,href:`${base}?view=job-search&section=profiles&profile=${profile.type}&record=${encodeURIComponent(profile.reference)}`,name:profile.type==='professional'?c.professional:c.occasional,icon:'people' as const,archived:profile.archived})),...(data?.employerProfiles??[]).map(row=>({key:row.offer_ref,href:`${base}?view=listings&kind=manage&offer=${encodeURIComponent(row.offer_ref)}#personal-employer-photo`,name:c.publisher,detail:row.title??undefined,icon:'people' as const}))];
 const marketRows=(market:'wenze'|'restaurants'|'services',icon:SpaceIconName):ProfileRow[]=>items.filter(row=>row.market===market).map(row=>({key:row.market+':'+(row.providerRef??row.ref),href:`${prefix}/shida/seller/${row.market}?${row.query}`,name:row.name,icon,image:row.image,archived:row.status==='inactive'}));
 const meda:ProfileRow[]=data?.markets.includes('meda')&&((data.counts?.listings??0)+(data.counts?.listing_drafts??0)>0)?[{key:'meda',href:`${base}?view=listings`,name:c.medaListings,icon:'meda'}]:[];
 const other:ProfileRow[]=[...travel.map(row=>({key:row.kind+row.ref,href:row.url,name:row.name||c.whatsapp,detail:c.whatsapp,icon:row.kind==='hotel'?'business' as const:'people' as const})),...(data?.counts?.apartments?[{key:'housing',href:`${prefix}/shida/appartements/mes-logements/`,name:c.housing,icon:'home' as const}]:[])];
 const hasRows=jobs.length+items.length+meda.length+other.length>0;
 const group=(title:string,rows:ProfileRow[])=><ProfileGroup title={title} rows={rows} view={c.view} archived={c.archived}/>;
 return <div className="my-profiles"><section className="my-profile-identity"><AccountPhoto key={binding} binding={binding}/><div><h2>{name}</h2><p>{c.personal}</p></div><a href={`${base}?view=settings#passkey-profile`}>{c.modify}</a></section>
  <CustomerIdentity locale={locale} binding={binding}/>
  <CustomerReceipts locale={locale} binding={binding}/>
  <section className="my-profile-marketplaces" aria-label={c.marketplaces}>{(!data||!candidates)&&!failed&&<p role="status">{c.loading}</p>}
   {(data?.failed||failed)&&<p role="alert">{c.error} <button onClick={()=>{setAttempt(value=>value+1);onRetry();}}>{c.retry}</button></p>}
   {group(c.employment,jobs)}
   {group('Wenze',marketRows('wenze','shop'))}
   {group(c.restaurants,marketRows('restaurants','restaurant'))}
   {group('Services',marketRows('services','tool'))}
   {group('Meda',meda)}
   {group(c.other,other)}
   {data&&!data.failed&&candidates?.length===0&&!hasRows&&<p>{c.empty}</p>}
   <div className="my-profile-extra">{candidates?.length===0&&<a href={`${base}?view=job-search&section=profiles`}>{c.candidate}</a>}
    {data?.employerProfilesMore&&<a href={`${base}?view=listings`}>{c.more}</a>}
    {data?.business&&<a href="https://business.nihiloba.com/">{c.organization}</a>}</div>
  </section>
 </div>;
}

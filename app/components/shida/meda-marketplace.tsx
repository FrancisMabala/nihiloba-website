'use client';
import {MedaIdentityLabel} from "./meda-identity-label";
import {MedaRelayPreference} from './meda-relay-preference';

import {PublicTrustReputation} from './public-trust-reputation';
import {TrustBlockControl} from './trust-block-control';
import {TrustActivityPanel} from './trust-activity-panel';
import {TrustProviderResponse} from './trust-provider-response';
import {WenzeConversationSafety,mentionsExternalConversation} from './wenze-conversation-safety';
import {sharedProfileCopy} from "../../lib/shared-public-profile-copy";
import {useRouter} from 'next/navigation';
import {useCallback,useEffect,useLayoutEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {WenzeBuyerProvider,useWenzeBuyer} from './wenze-buyer';
import {medaSenderCopy} from '../../lib/meda-sender-copy';
import {medaReviewCopy} from '../../lib/meda-review-copy';
import {MedaAirportUrgency,MedaListingForm,medaCivilDate,type MedaListing as Listing} from './meda-listing-form';
import {MedaAgreement,MedaReport,MedaPhoto,type MedaPhotoCache,type MedaCall,type MedaEnquiry as Enquiry} from './meda-participation';
import {MedaTransportInitiation,MedaProposalReview,MedaNegotiation,NegotiationFacts,negotiationStatus} from './meda-transport-proposal';
import {MedaTransportExecution} from './meda-transport-execution';
import {medaExecutionCopy} from '../../lib/meda-execution-copy';
import {MedaQuestionForm,MedaShipmentForm,MedaShipmentSummary} from './meda-initiation';
import {medaInitiationCopy} from '../../lib/meda-initiation-copy';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {medaCopy,medaHistoryCopy,type MedaLocale} from '../../lib/meda-copy';
import {medaDeliveryCopy} from '../../lib/meda-delivery-copy';
import {MedaHero,MedaEntryActions,MedaInvitation,MedaSearch,MedaResultCard,MedaPublicCard,medaDate,defaultMedaFilters,readMedaFilters,type MedaFilters,type MedaPublicPreview} from './meda-discovery';
import {SpaceIcon} from './account-space-icon';
import {ListingArtwork} from './listing-artwork';
import {medaDiscoveryCopy,medaPublicAccessCopy} from '../../lib/meda-discovery-copy';
import {medaManagementCopy} from '../../lib/meda-management-copy';
import {MedaPublication} from '../../lib/meda-publication';
import {medaOfferCopy} from '../../lib/meda-offer-copy';
import {medaProviderReviewCopy} from '../../lib/meda-provider-review-copy';
import {medaContainerCopy} from '../../lib/meda-container-copy';
import {medaLuggageCopy} from '../../lib/meda-luggage-copy';
import {MedaLuggageFacts} from './meda-luggage-facts';
import {ContainerTermsFacts} from './meda-container-offer';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {medaDestination} from '../../lib/meda-navigation';
import {MedaConversationState} from '../../lib/meda-conversation-state';
import {MedaIdentityGate,type MedaIdentity} from './meda-identity-gate';
import {medaIdentityCopy} from '../../lib/meda-identity-copy';
import './meda.css';
import './wenze-conversation.css';

type Page<T>={items:T[];page:number;has_more:boolean};
type View='browse'|'mine'|'enquiries'|'create'|'detail'|'conversation'|'review';

const ownerArchiveCopy={
 en:{archive:'Remove from My Listings',archiveHelp:'Remove this retired listing from My Listings? Existing conversations and transactions remain available',browseCategory:'Find in transport requests'},
 fr:{archive:'Supprimer de Mes annonces',archiveHelp:'Supprimer cette annonce retirée de Mes annonces ? Les conversations et transactions existantes restent accessibles',browseCategory:'Voir dans les demandes de transport'},
 ln:{archive:'Longola na Ba annonces na ngai',archiveHelp:'Longola annonce oyo elongolami na Ba annonces na ngai ? Masolo mpe ba transactions ya kala ekotikala',browseCategory:'Tala na ba demandes ya transport'},
 sw:{archive:'Ondoa kwenye matangazo yangu',archiveHelp:'Ondoa tangazo hili lililoondolewa kwenye matangazo yangu? Mazungumzo na miamala ya awali itabaki',browseCategory:'Tazama katika maombi ya usafiri'},
} as const;

function medaReturnHref(href:string){
 if(typeof window==='undefined')return href;
 const target=new URL(href,location.origin),source=new URLSearchParams(location.search);
 for(const key of ['meda_back','meda_source','meda_status','meda_side','meda_page']){const value=source.get(key);if(value)target.searchParams.set(key,value);}
 return target.pathname+target.search;
}

function medaErrorCode(error:unknown,listingValues?:object){
 const code=error instanceof Error?error.message:'error';
 const details=(listingValues as Pick<Listing,'details'>|undefined)?.details;
 if(details?.pricing_mode&&details.luggage_handover_local
  &&(code==='meda_airport_time_ambiguous'||code==='meda_airport_time_nonexistent'))return 'meda_luggage_handover_clock_change';
 return code;
}

export function MedaMarketplace({locale,embedded=false,activity=false}:{locale:MedaLocale;embedded?:boolean;activity?:boolean}){
 return <WenzeBuyerProvider locale={locale} loginMessage={medaCopy[locale].login}><Bound locale={locale} embedded={embedded} activity={activity}/></WenzeBuyerProvider>;
}
function Bound({locale,embedded,activity}:{locale:MedaLocale;embedded:boolean;activity:boolean}){const actor=useWenzeBuyer();return <Workspace key={actor.binding??'public'} locale={locale} actor={actor} embedded={embedded} activity={activity}/>;}
function Workspace({locale,actor,embedded,activity}:{locale:MedaLocale;activity:boolean;actor:ReturnType<typeof useWenzeBuyer>;embedded:boolean}){
 const router=useRouter();
 const navigateEditorExit=useCallback((href:string)=>router.push(href),[router]);
 const c=medaIntentionCopy[locale],v=medaDiscoveryCopy[locale],t=medaCopy[locale],prefix=locale==='en'?'':'/'+locale;
 const [view,setView]=useState<View>('browse'),[listings,setListings]=useState<Page<Listing>|null>(null),[visitorListings,setVisitorListings]=useState<Page<MedaPublicPreview>|null>(null),[enquiries,setEnquiries]=useState<Page<Enquiry>|null>(null);
 const [selected,setSelected]=useState<Listing|null>(null),[conversation,setConversation]=useState<Enquiry|null>(null),[editing,setEditing]=useState<Listing|null>(null);
 const [enquiryListing,setEnquiryListing]=useState<string|null>(null);
 const [identity,setIdentity]=useState<MedaIdentity|null>(null),[identityState,setIdentityState]=useState<'idle'|'loading'|'ready'|'error'>('idle');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[closing,setClosing]=useState(false);
 const [filters,setFilters]=useState<MedaFilters>(defaultMedaFilters);
 const [searchRevision,setSearchRevision]=useState(0);
 const alive=useRef(true),locked=useRef(false),generation=useRef(0),messageKey=useRef(crypto.randomUUID());
 const conversationState=useRef(new MedaConversationState());
 const [publication]=useState(()=>new MedaPublication());
 const fieldError=(code:string)=>{
  const review=medaReviewCopy[locale],errors:Record<string,string>={meda_photos_required:medaSenderCopy[locale].photosRequired,meda_declaration_required:review.declarationRequired,meda_route_required:review.routeMissing,meda_title_required:review.titleMissing,meda_description_required:review.descriptionMissing,meda_sender_details_required:review.detailsMissing,meda_airport_details_required:review.airportMissing};
  const offer=medaOfferCopy[locale];
  Object.assign(errors,{meda_airport_unsupported:offer.searchAirport,meda_airport_time:offer.airportTime,meda_airport_time_nonexistent:offer.nonexistent,meda_airport_time_ambiguous:offer.ambiguous,meda_handover_before_departure:offer.airportOrder,meda_container_details_required:offer.dateOrder});
  errors.meda_luggage_handover_clock_change=medaLuggageCopy[locale].deadlineClockChange;
  errors.meda_container_terms_required=medaContainerCopy[locale].termsRequired;
  return errors[code]??(Object.hasOwn(t,code)?t[code as keyof typeof t]:t.error);
 };
 function navigate(next:View,reference?:string,listingFilter?:string|null){
  const messages=next==='conversation'||next==='enquiries';
  conversationState.current.select(next==='conversation'&&reference?reference:null);
  if(next==='browse'&&embedded){router.push(`${prefix}/shida/meda/`);return;}
  if(next!=='browse'&&next!=='detail'&&(!embedded||messages!==activity)){router.push(medaDestination(locale,next,reference,listingFilter));return;}
  setView(next);setClosing(false);setNotice('');setError('');
  const q=new URLSearchParams(embedded?(activity?'view=messages&market=meda':'view=listings&tab=meda'):'');
  if(embedded){const current=new URLSearchParams(location.search);for(const key of ['meda_back','meda_source','meda_status','meda_side','meda_page']){const value=current.get(key);if(value)q.set(key,value);}}
  if(!embedded)for(const key of ['origin','destination','category','side','after']){const value=new URLSearchParams(location.search).get(key);if(value)q.set(key,value);}
  if(next!=='browse')q.set(embedded?'meda_view':'view',next);if(reference)q.set('ref',reference);if(listingFilter)q.set('listing',listingFilter);
  history.replaceState(null,'',location.pathname+(q.size?'?'+q:''));
 }
 async function call(path:string,body?:object,privateCall=true){
  const response=await fetch(`/api/shida/${privateCall?'personal/':''}meda/${path}`,{method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(15000),headers:{...(privateCall?{'x-shida-session':actor.binding??''}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  const data=await response.json();if(!response.ok){if(response.status===401)actor.login();throw Object.assign(Error(data.detail??'error'),{status:response.status});}return data;
 }
 async function refreshIdentity(){
  const status:MedaIdentity=await call('identity/');
  if(alive.current){setIdentity(status);setIdentityState('ready');}
  return status;
 }
 async function conversationCall(path:string,body?:object){
  // Agreement and private handover forms have their own pending state. Commit
  // their response here, with the selection captured before the request starts.
  const ticket=conversationState.current.begin();
  const data=await call(path,body);
  if(alive.current&&path.startsWith('enquiries/')){const accepted=conversationState.current.accept(ticket,data);if(accepted)setConversation(accepted);}
  return data;
 }
 function enterConversation(data:Enquiry){
  conversationState.current.select(data.reference);const accepted=conversationState.current.accept(conversationState.current.begin(),data);
  if(accepted){setConversation(accepted);navigate('conversation',data.reference);}
 }
 async function work(action:()=>Promise<void>,listingValues?:object){if(locked.current)return;locked.current=true;setBusy(true);setError('');setNotice('');try{await action();}catch(e){if(alive.current)setError(medaErrorCode(e,listingValues));}finally{locked.current=false;if(alive.current)setBusy(false);}}
 async function load(next:'browse'|'mine'|'enquiries',page=1,listingFilter:string|null=null,searchFilters=filters){
  navigate(next,undefined,listingFilter);setEnquiryListing(listingFilter);setListings(null);setVisitorListings(null);setEnquiries(null);if(!actor.binding&&next!=='browse')return;
  await work(async()=>{const params=new URLSearchParams({page:String(page)});if(next==='enquiries'&&listingFilter)params.set('listing',listingFilter);if(next==='browse')for(const [key,value] of Object.entries(searchFilters))if(value)params.set(key,value);
   if(next==='browse'){const url=new URL(location.href);for(const [key,value] of Object.entries(searchFilters)){if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);}history.replaceState(null,'',url);}
   // The public projection has civil-day filters and the same preview for every viewer.
   // The private discovery endpoint still accepts timestamps for legacy callers.
   const data=await call(`${next==='enquiries'?'enquiries':'listings'}/?${params}`,undefined,next!=='browse');
    if(alive.current){if(next==='enquiries')setEnquiries(data);else if(next==='browse')setVisitorListings(data);else setListings(data);}
  });
 }
 async function openListing(row:Listing){await work(async()=>{const detail:Listing=row.revision?row:await call(`discovery/${row.reference}/?member_preview=1`);if(alive.current){setSelected(detail);navigate(detail.revision?'review':'detail',detail.reference);}});}
  async function openBrowseListing(reference:string){if(!actor.binding){navigate('detail',reference);actor.login();return;}await work(async()=>{const detail:Listing=await call(`discovery/${reference}/?member_preview=1`);if(alive.current){setSelected(detail);navigate('detail',reference);}});}
 async function openEnquiry(reference:string){
  if(!actor.binding){navigate('conversation',reference);actor.login();return;}
  await work(async()=>{conversationState.current.select(reference);const ticket=conversationState.current.begin();const data:Enquiry=await call(`enquiries/${reference}/`);if(alive.current){const accepted=conversationState.current.accept(ticket,data);if(accepted){setConversation(accepted);navigate('conversation',reference);const last=data.messages?.at(-1);if(last)await call(`enquiries/${reference}/read/`,{message_ref:last.reference});}}});
 }
  useEffect(()=>{if(actor.checking)return;alive.current=true;const ticket=++generation.current;
  const params=new URLSearchParams(location.search),next=params.get(embedded?'meda_view':'view')??(embedded?(activity?'enquiries':'mine'):null),reference=params.get('ref');
  async function initial(){
   if(!embedded&&['mine','create','review','enquiries','conversation'].includes(next??'')){router.replace(medaDestination(locale,next!,reference??undefined,params.get('listing')));return;}
   const initialFilters=readMedaFilters(params);setFilters(initialFilters);
    if(!actor.binding){if(embedded)return;if(next==='detail'&&reference){navigate('detail',reference);actor.login();return;}await load('browse',1,null,initialFilters);return;}
   if(next==='create'){if(reference){await work(async()=>{const row=await call(`listings/${reference}/`);if(alive.current&&ticket===generation.current){setEditing(row);setView('create');}});}else setView('create');return;}
   if((next==='enquiries'||next==='mine'||next==='conversation'||next==='review')&&!actor.binding){setView(next==='review'?'mine':next);return;}
   if(next==='conversation'&&reference){await openEnquiry(reference);return;}
   if((next==='detail'||next==='review')&&reference){await work(async()=>{if(next==='detail'){const row=await call(`discovery/${reference}/?member_preview=1`);if(alive.current&&ticket===generation.current){setSelected(row);setView('detail');}}
    else {const row:Listing=await call(`listings/${reference}/`);if(alive.current&&ticket===generation.current){setSelected(row);setView('review');}}});return;}
   await load(next==='enquiries'||next==='mine'?next:'browse',1,params.get('listing'),initialFilters);
  }
  // Effect replay can supersede this setup before its locked read completes.
  // Only the current setup may acquire the work lock; keep response guards too.
  queueMicrotask(()=>{if(alive.current&&ticket===generation.current)void initial();});return()=>{alive.current=false;};
 // Each authenticated identity remounts this workspace, clearing private data.
 // eslint-disable-next-line react-hooks/exhaustive-deps
  },[actor.checking]);
 function ownerListDestination(){const params=new URLSearchParams(location.search),fromAll=params.get('meda_source')==='all';const url=new URL(fromAll?`${prefix}/shida/space/?view=listings`:medaDestination(locale,'mine'),location.origin);for(const key of ['meda_status','meda_side','meda_page']){const value=params.get(key);if(value)url.searchParams.set(key,value)}return url.pathname+url.search;}
 async function listingAction(action:'publish'|'close'|'pause'|'resume'|'withdraw'|'archive'){
  if(!selected)return;await work(async()=>{const row=await call(`listings/${selected.reference}/`,{action,revision:selected.revision});if(alive.current){if(action==='archive'){window.location.assign(ownerListDestination());return;}setSelected({...row,enquiry_count:selected.enquiry_count});setClosing(false);setNotice(t.saved);setView('review');}},selected);
 }
  async function saveListing(values:Parameters<MedaPublication['save']>[2],operation:Parameters<MedaPublication['save']>[3],publish:Parameters<MedaPublication['save']>[4],declaration?:Parameters<MedaPublication['save']>[6]){
   let airportExpired=false;
   await work(async()=>{
    try{
     const result=await publication.save(call,editing,values,operation,publish,row=>{if(alive.current){setEditing(row);if(row.status==='draft')setNotice(c.savedDraft);const url=new URL(location.href);url.searchParams.set('ref',row.reference);history.replaceState(null,'',url);}},declaration);
     if(alive.current){setSelected(result);navigate('review',result.reference);setNotice(result.suspended?medaReviewCopy[locale].suspended:result.status==='published'&&publish?medaReviewCopy[locale].published:t.saved);}
    }catch(error){
     const listing=values as Pick<Listing,'category'|'side'>;
     if(listing.category==='airport'&&listing.side==='offer'&&error instanceof Error&&error.message==='meda_expired'){
      airportExpired=true;
      return;
     }
     throw error;
    }
   },values);
   if(airportExpired)return 'airport-expired' as const;
  }
  async function saveDraftAndStay(values:Parameters<MedaPublication['save']>[2],operation:Parameters<MedaPublication['save']>[3]){
   if(locked.current)throw new Error('busy');
   locked.current=true;setBusy(true);setError('');
   try{
    if(editing&&editing.status!=='draft'){
     // Existing photo references are bound to the original listing. New uploads can follow the draft.
     const data=values as Pick<Listing,'details'>,objects=data.details?.objects;
     const originalPhotos=new Set(editing.details?.objects?.photos??[]);
     const photos=objects?.photos.filter(ref=>!originalPhotos.has(ref))??[];
     const draftValues=objects?{...data,details:{...data.details,objects:{...objects,photos,actual_contents_confirmed:photos.length>0&&photos.length===objects.photos.length&&objects.actual_contents_confirmed}}}:values;
     await call('listings/',{operation_key:operation,values:draftValues});
    }else{
     await publication.save(call,editing,values,operation,false,()=>{});
    }
   }catch(error){if(alive.current)setError(medaErrorCode(error,values));throw error;}
   finally{locked.current=false;if(alive.current)setBusy(false);}
  }
  function editListing(){publication.reset();setEditing(selected);navigate('create',selected?.reference);}
 async function send(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!actor.binding){actor.login();return;}if(!conversation)return;const form=event.currentTarget,body=String(new FormData(form).get('message')??'');
  await work(async()=>{
   const ticket=conversationState.current.begin();
   const data=await call(`enquiries/${conversation.reference}/messages/`,{body,operation_key:messageKey.current});messageKey.current=crypto.randomUUID();
   if(alive.current){const accepted=conversationState.current.accept(ticket,data);if(!accepted)return;setConversation(accepted);setNotice(t.persisted);form.reset();}
  });
 }
 async function refreshListing(){
  if(!selected)return;
  await work(async()=>{const row:Listing=await call(`discovery/${selected.reference}/?member_preview=1`);if(alive.current)setSelected(row);});
 }
 async function initiationCall(path:string,body?:object){
  try{return await call(path,body);}
  catch(error){
   if(error instanceof Error&&error.message==='meda_identity_required'&&alive.current){
    setIdentityState('loading');
    void refreshIdentity().catch(()=>{if(alive.current)setIdentityState('error');});
   }
   throw error;
  }
 }
 useEffect(()=>{if(view==='detail')document.querySelector<HTMLElement>('.meda-detail')?.focus({preventScroll:true});},[view,selected?.reference]);
 useEffect(()=>{
   if(!actor.binding||!['create','detail','conversation'].includes(view))return;
   let active=true;queueMicrotask(()=>{if(active)setIdentityState('loading');});
  void call('identity/').then((status:MedaIdentity)=>{if(active&&alive.current){setIdentity(status);setIdentityState('ready');}})
   .catch(()=>{if(active&&alive.current)setIdentityState('error');});
  return()=>{active=false;};
 // The actor binding remounts this workspace; only entry into an active Meda view starts this check.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[actor.binding,view]);
  const identityPanel=(cancel:()=>void,onReady?:()=>void)=>identityState==='loading'||identityState==='idle'?<p role="status">{medaIdentityCopy[locale].loading}</p>:
  identityState==='error'||!identity?<div role="alert"><p>{medaIdentityCopy[locale].error}</p><button onClick={()=>{setIdentityState('loading');void refreshIdentity().catch(()=>setIdentityState('error'));}}>{medaIdentityCopy[locale].retry}</button></div>:
   <MedaIdentityGate key={`${identity.revision}:${identity.first_name}:${identity.family_name}`} locale={locale} binding={actor.binding??''} identity={identity} onRefresh={refreshIdentity} onContinue={onReady??(()=>void refreshIdentity())} onCancel={cancel}/>;
 const privateView=view!=='browse'&&view!=='detail';
 const searched=Boolean(filters.origin||filters.destination||filters.category||filters.after||filters.side);
 useEffect(()=>{if(view!=='conversation'||!conversation?.reference||!actor.binding)return;let active=true;const id=window.setInterval(()=>{if(document.hidden||locked.current)return;const ticket=conversationState.current.begin();void call(`enquiries/${conversation.reference}/`).then(async data=>{if(active&&alive.current){const accepted=conversationState.current.accept(ticket,data);if(!accepted)return;setConversation(accepted);const last=data.messages?.at(-1);if(last)await call(`enquiries/${conversation.reference}/read/`,{message_ref:last.reference});}}).catch(()=>{});},15000);return()=>{active=false;window.clearInterval(id)};
 // The actor binding remounts the workspace and invalidates all private requests.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[view,conversation?.reference,actor.binding]);
 return <section className={`meda market-surface${embedded?' meda-embedded':''}`} lang={locale}><div className="container">
  {view==='browse'&&!embedded&&<><MedaHero locale={locale}/><MedaEntryActions locale={locale}/></>}
  {embedded&&['mine','enquiries'].includes(view)&&<div className="meda-private-heading"><a href={activity?medaDestination(locale,'enquiries'):medaDestination(locale,'mine')}>← {activity?v.backMessages:v.backListings}</a><a href={`${prefix}/shida/meda/`}>{t.browse} →</a>{view==='mine'&&<a className="button button-primary" href={medaDestination(locale,'create')}>{t.create}</a>}</div>}
  {view==='enquiries'&&<h1>{v.conversations}</h1>}
  {busy&&<p role="status">{t.loading}</p>}{error&&<div className="meda-error" role="alert">{fieldError(error)} {view!=='create'&&<button type="button" disabled={busy} onClick={()=>{const params=new URLSearchParams(location.search),ref=params.get('ref');if(params.get(embedded?'meda_view':'view')==='review'&&ref)void work(async()=>{const row=await call(`listings/${ref}/`);if(alive.current){setSelected(row);setView('review');}});else if(view==='conversation'&&conversation)void openEnquiry(conversation.reference);else void load(view==='enquiries'?'enquiries':privateView?'mine':'browse');}}>{t.retry}</button>}</div>}{notice&&<p role="status">{notice}</p>}
  {view==='browse'&&<MedaSearch key={`${filters.origin}|${filters.destination}|${filters.after}|${searchRevision}`} locale={locale} filters={filters} setFilters={setFilters} busy={busy} onSearch={next=>void load('browse',1,null,next)}/>}
  {!actor.binding&&view==='browse'&&<p className="meda-public-access"><SpaceIcon name="lock"/>{medaPublicAccessCopy[locale]}</p>}
  <div className={(view==='browse'||view==='detail')&&!embedded?'meda-list-detail'+(view==='detail'?' meda-detail-open':''):undefined}>
  {(view==='browse'||view==='mine'||(view==='detail'&&listings))&&<div className="meda-list-column">
   {view==='browse'&&visitorListings&&visitorListings.items.length>0&&<h2 className="meda-results-title">{filters.side==='request'?v.requests:filters.side==='offer'?v.results:v.allListings}</h2>}
    <div className="meda-results-list">{view==='mine'?listings?.items.map(row=><MedaResultCard key={row.reference} row={row} locale={locale} binding={actor.binding??undefined} busy={busy} selected={selected?.reference===row.reference} onOpen={()=>void openListing(row)}/>):visitorListings?.items.map(row=><MedaPublicCard key={row.reference} row={row} locale={locale} onOpen={()=>void openBrowseListing(row.reference)}/>)}</div>
    {(view==='mine'?listings:visitorListings)?.items.length===0&&!busy&&!error&&<div className="meda-empty"><h2>{view==='mine'?t.empty:searched?v.noMatch:v.noListings}</h2>{view==='browse'&&searched&&<button onClick={()=>{setSearchRevision(value=>value+1);setFilters(defaultMedaFilters);void load('browse',1,null,defaultMedaFilters)}}>{v.reset}</button>}{view==='browse'&&<MedaInvitation locale={locale}/>}</div>}
    <Pagination data={view==='mine'?listings:visitorListings} t={t} busy={busy} load={page=>void load(view==='mine'?'mine':'browse',page)}/>
  </div>}
   {/* These callbacks access refs only after user events, never during render. */}
   {/* eslint-disable-next-line react-hooks/refs */}
   {view==='create'&&(identityState==='ready'&&identity?.eligible?<MedaListingForm call={call} binding={actor.binding??''} locale={locale} identity={identity} initial={editing} initialSide={new URLSearchParams(typeof window==='undefined'?'':location.search).get('intent')==='offer'?'offer':'request'} busy={busy} onCancel={()=>void load('mine')} onSave={(...args)=>saveListing(...args)} onSaveDraftStay={saveDraftAndStay} onNavigate={navigateEditorExit}/>:identityPanel(()=>void load('mine')))}
   {view==='review'&&selected&&<MedaOwnerManagement key={selected.reference} listing={selected} locale={locale} binding={actor.binding??''} busy={busy} onBack={()=>router.push(ownerListDestination())} onOpenEnquiry={openEnquiry} onEdit={editListing} onAction={listingAction}/>}
  {view==='detail'&&selected&&<div className="meda-detail" role="region" aria-label={t.details} tabIndex={-1}><div className="meda-panel"><button type="button" onClick={()=>void load(selected.can_manage?'mine':'browse')}>{t.back}</button><p className="meda-eyebrow">{t[selected.category]} · {t[selected.side]}</p><h2>{selected.title}</h2><p>{selected.suspended?medaReviewCopy[locale].suspended:selected.status==='paused'||selected.status==='withdrawn'?c[selected.status]:t[selected.status]}</p>{actor.binding&&<MedaDetailGallery key={selected.reference} photos={selected.details?.objects?.photos??[]} binding={actor.binding} locale={locale}/>}<h2 className="meda-detail-mobile-title">{selected.title}</h2><p className="meda-route">{selected.origin_city}, {selected.origin_country} → {selected.destination_city}, {selected.destination_country}</p><div className="meda-detail-mobile-summary"><span>{medaDetailDate(selected,locale)}</span>{selected.side==="request"&&selected.details?.objects?.weight_kg!==null&&selected.details?.objects?.weight_kg!==undefined&&<span>{selected.details.objects.weight_kg} kg</span>}{selected.side==="offer"&&selected.capacity!==null&&<span>{selected.capacity} {selected.unit==="m3"?"m³":"kg"}</span>}</div><div className="meda-detail-mobile-publisher"><MedaIdentityLabel value={selected.publisher_profile} fallback={sharedProfileCopy[locale].publisher} binding={actor.binding??undefined} reference={selected.reference}/></div>{selected.details?.already_at_airport&&<strong className="meda-urgent">{c.urgent}</strong>}{selected.description&&<p className="meda-description">{selected.description}</p>}{actor.binding&&selected.side==='offer'&&selected.sender_message&&<p className="meda-carrier-message"><strong>{medaProviderReviewCopy[locale].messageTitle}</strong><br/>{selected.sender_message}</p>}{actor.binding&&selected.carrier_message&&<p className="meda-carrier-message"><strong>{medaReviewCopy[locale].message}</strong><br/>{selected.carrier_message}</p>}{!selected.details?.pricing_mode&&selected.details?.conditions&&<p>{selected.details.conditions}</p>}<ListingFacts listing={selected} locale={locale}/>{view==='detail'&&selected.side==='offer'&&actor.binding&&<PublicTrustReputation locale={locale} marketplace="meda" subject={selected.reference} binding={actor.binding}/>}{view==='detail'&&selected.side==='offer'&&selected.can_manage&&actor.binding&&<TrustProviderResponse locale={locale} binding={actor.binding}/>}
{!selected.can_manage&&<MedaReport locale={locale} reference={selected.reference} call={call} binding={actor.binding} kind="publication"/>}</div><aside className="meda-panel" id="meda-detail-actions">
   <MedaIdentityLabel value={selected.publisher_profile} fallback={sharedProfileCopy[locale].publisher} binding={actor.binding??undefined} reference={selected.reference}/>
   <span>{selected.side==='request'?v.listedBudget:v.listedPrice}</span><strong className="meda-detail-price">{medaDetailPrice(selected,locale)}</strong>
   <p className="meda-route">{selected.origin_city}, {selected.origin_country} → {selected.destination_city}, {selected.destination_country}</p>
   {selected.can_manage?<a className="button button-primary" href={medaReturnHref(medaDestination(locale,"review",selected.reference))}>{medaInitiationCopy[locale].manage}</a>:actor.binding&&selected.status==='published'&&!selected.suspended&&selected.revision?
    <MedaDetailActions key={selected.reference} listing={selected} locale={locale} binding={actor.binding} call={initiationCall} onSaved={enterConversation} onRefresh={refreshListing}
     // eslint-disable-next-line react-hooks/refs -- the callback reads refs only on user actions
     eligible={identityState==='ready'&&Boolean(identity?.eligible)} gate={identityPanel(()=>void load('browse'))}/>:
    actor.binding?<p>{medaInitiationCopy[locale].unavailable}</p>:<button disabled={actor.checking} onClick={actor.login}>{t.signIn}</button>}
   {closing&&<div role="alert"><p>{c.withdrawHelp}</p><button disabled={busy} onClick={()=>void listingAction('withdraw')}>{c.withdraw}</button><button disabled={busy} onClick={()=>setClosing(false)}>{t.cancel}</button></div>}
  </aside>{!selected.can_manage&&actor.binding&&selected.status==='published'&&!selected.suspended&&selected.revision&&<div className="meda-detail-mobile-action"><span>{medaDetailPrice(selected,locale)}</span><button type="button" className="button button-primary" onClick={()=>{const target=document.getElementById('meda-detail-actions');target?.querySelector<HTMLButtonElement>('.meda-actions>.button-primary')?.click();requestAnimationFrame(()=>target?.scrollIntoView({block:'start',behavior:'smooth'}));}}>{selected.side==='offer'?medaInitiationCopy[locale].request:medaIntentionCopy[locale].propose}</button></div>}</div>}
  </div>
  {view==='enquiries'&&<><div className="meda-grid">{enquiries?.items.map(item=><article className="meda-card" key={item.reference}><h2>{item.listing.title}</h2><p>{item.listing.origin_city} → {item.listing.destination_city}</p><p>{item.unread} {t.unread}</p><p>{item.can_reply?t.published:t.closed}</p><button disabled={busy} onClick={()=>void openEnquiry(item.reference)}>{t.details}</button><MedaIdentityLabel value={item.counterparty_profile} fallback={t.other} binding={actor.binding??undefined}/></article>)}</div>{enquiries?.items.length===0&&<p className="meda-empty">{t.emptyEnquiries}</p>}<Pagination data={enquiries} t={t} busy={busy} load={page=>void load('enquiries',page,enquiryListing)}/></>}
  {/* Identity recovery callbacks access refs only after user events. */}
  {/* eslint-disable-next-line react-hooks/refs */}
  {view==='conversation'&&conversation&&<div className="meda-conversation meda-panel"><button onClick={()=>void load('enquiries')}>{v.backMessages}</button><header className="meda-conversation-summary"><h2>{(conversation.listing_snapshot??conversation.listing).title}</h2><MedaIdentityLabel value={conversation.counterparty_profile} fallback={t.other} binding={actor.binding??undefined}/><p>{(conversation.listing_snapshot??conversation.listing).origin_city} → {(conversation.listing_snapshot??conversation.listing).destination_city}</p><p>{t[(conversation.listing_snapshot??conversation.listing).category]} · {conversation.transaction?medaExecutionCopy[locale].agreement:t.notBooking}</p>{conversation.listing_changed&&<p role="status">{c.changed}</p>}</header><WenzeConversationSafety key={conversation.reference} locale={locale} threadRef={conversation.reference} body=""/><MedaConversationHistory key={conversation.reference} conversation={conversation} locale={locale} busy={busy} onOlder={()=>void work(async()=>{const ticket=conversationState.current.begin(conversation.older!);const result=await call(`enquiries/${conversation.reference}/?before=${encodeURIComponent(conversation.older!)}`);if(alive.current){const accepted=conversationState.current.accept(ticket,result);if(accepted)setConversation(accepted);}})}/>{actor.binding&&<MedaRelayPreference key={actor.binding} binding={actor.binding} locale={locale}/>}{actor.binding&&conversation.shipment_request&&<MedaShipmentSummary shipment={conversation.shipment_request} locale={locale} binding={actor.binding}/>}<MedaProposalReview key={`${conversation.reference}:${conversation.proposal?.version??0}`} locale={locale} conversation={conversation} call={conversationCall} binding={actor.binding??''}/><MedaNegotiation key={`${conversation.reference}:${conversation.proposal?.version??0}`} locale={locale} conversation={conversation} call={conversationCall}/>{actor.binding&&<MedaTransportExecution key={`${conversation.reference}:${conversation.agreement?.version??0}`} locale={locale} conversation={conversation} call={conversationCall} binding={actor.binding}/>}{conversation.thread_kind!=='question'&&conversation.proposal?.protocol!==2&&conversation.agreement?.confirmation_available!==false&&<MedaAgreement key={`${conversation.reference}:${(conversation.agreement as {version?:number})?.version??0}`} locale={locale} conversation={conversation} call={conversationCall} binding={actor.binding??''} onSaved={setConversation}/>} {actor.binding&&conversation.agreement?.completed_at&&<div id="trust-review"><TrustActivityPanel locale={locale} binding={actor.binding} marketplace="meda" reference={conversation.reference} title={(conversation.listing_snapshot??conversation.listing).title} completed seller={(conversation.role==='requester')!==(conversation.listing.side==='offer')}/></div>}<MedaReport key={conversation.reference} locale={locale} reference={conversation.reference} call={call} binding={actor.binding} kind="conversation" allowContentSubstitution={conversation.thread_kind!=='question'&&(conversation.listing.side==='offer'?conversation.role==='owner':conversation.role==='requester')}/>{actor.binding&&<TrustBlockControl locale={locale} binding={actor.binding} marketplace="meda" contextRef={conversation.reference}/>}{conversation.can_reply?<MessageForm t={t} busy={busy} onSubmit={send} label={t.reply} locale={locale}/>:conversation.reply_block_reason==='meda_identity_required'?identityPanel(()=>void load('enquiries'),()=>void openEnquiry(conversation.reference)):<p>{conversation.transaction?medaExecutionCopy[locale].readOnlyTransaction:t.readOnly}</p>}{conversation.status==='open'&&conversation.proposal?.protocol!==2&&!conversation.transaction&&<button disabled={busy} onClick={()=>setClosing(true)}>{t.closeEnquiry}</button>}{closing&&<div><p>{t.closeNote}</p><button disabled={busy} onClick={()=>void work(async()=>{await conversationCall(`enquiries/${conversation.reference}/close/`,{revision:conversation.revision});if(alive.current)setClosing(false);})}>{t.confirmClose}</button><button disabled={busy} onClick={()=>setClosing(false)}>{t.cancel}</button></div>}</div>}
  {view!=='create'&&<footer className="meda-notes"><p className="meda-safety"><SpaceIcon name="shield"/>{v.safety}</p><details><summary>{v.explanation}</summary><p>{t.payment}</p><p>{t.safety}</p><a href={`${prefix}/shida/space/?view=support`}>{t.support}</a></details></footer>}
 </div></section>;
}
type HistoryPosition={first:string|undefined;anchor:string|undefined;offset:number;top:number;following:boolean};
export function captureMedaHistoryPosition(region:HTMLDivElement):HistoryPosition{
 const rows=Array.from(region.querySelectorAll<HTMLElement>('[data-message-ref]')),top=region.getBoundingClientRect().top;
 const anchor=rows.find(row=>row.getBoundingClientRect().bottom>top);
 return {first:rows[0]?.dataset.messageRef,anchor:anchor?.dataset.messageRef,offset:anchor?anchor.getBoundingClientRect().top-top:0,top:region.scrollTop,following:region.scrollHeight-region.clientHeight-region.scrollTop<=48};
}
export function restoreMedaHistoryPosition(region:HTMLDivElement,previous:HistoryPosition|null):HistoryPosition{
 const rows=Array.from(region.querySelectorAll<HTMLElement>('[data-message-ref]'));
 // New messages follow only readers already at the end. Prepending older pages
 // preserves the visible message, even if a newer message arrived concurrently.
 if(!previous||!previous.first||(previous.following&&previous.first===rows[0]?.dataset.messageRef))region.scrollTop=region.scrollHeight;
 else {
  const anchor=rows.find(row=>row.dataset.messageRef===previous.anchor);
  region.scrollTop=anchor?region.scrollTop+anchor.getBoundingClientRect().top-region.getBoundingClientRect().top-previous.offset:previous.top;
 }
 return captureMedaHistoryPosition(region);
}
export function MedaConversationHistory({conversation,locale,busy,onOlder}:{conversation:Enquiry;locale:MedaLocale;busy:boolean;onOlder:()=>void}){
 const t=medaCopy[locale],x=medaParticipationCopy[locale],copy=medaHistoryCopy[locale],intent=medaIntentionCopy[locale];
 const replacedVersions = new Set(conversation.messages?.flatMap(message =>
  message.event?.replaces_version ? [message.event.replaces_version] : []));

 const region=useRef<HTMLDivElement>(null),position=useRef<HistoryPosition|null>(null);
 const date=(value:string)=>new Intl.DateTimeFormat(locale==='ln'?'fr':locale,{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
 useLayoutEffect(()=>{if(region.current)position.current=restoreMedaHistoryPosition(region.current,position.current);},[conversation.messages]);
 useEffect(()=>{
  if(!region.current||typeof ResizeObserver==='undefined')return;
  const observer=new ResizeObserver(()=>{if(region.current)position.current=restoreMedaHistoryPosition(region.current,position.current);});
  observer.observe(region.current);const list=region.current.querySelector('ol');if(list)observer.observe(list);return()=>observer.disconnect();
 },[]);
 function remember(){if(region.current)position.current=captureMedaHistoryPosition(region.current);}
 function latest(){if(!region.current)return;region.current.scrollTop=region.current.scrollHeight;remember();region.current.focus({preventScroll:true});}
 return <div className="meda-history">
  <div className="meda-history-actions">{conversation.older&&<button type="button" disabled={busy} onClick={onOlder}>{t.older}</button>}<button type="button" onClick={latest}>{copy.latest}</button></div>
  <div className="meda-history-scroll" ref={region} role="region" aria-label={copy.history} tabIndex={0} onScroll={remember} onToggle={remember}>
   <ol className="meda-messages">{conversation.messages?.map(message=><li key={message.reference} data-message-ref={message.reference} data-mine={message.mine}><strong>{message.mine?t.you:t.other}</strong>{message.event?.kind?.startsWith('negotiation_')&&message.event.status&&<p>
    <strong>{intent.proposal} · {x.version} {message.event.version} · {negotiationStatus(locale,
     message.event.status)}</strong>
   </p>}{message.event?.pricing&&message.event.route&&message.event.values&&<details>
    <summary>{t.details}</summary>
    {message.event.version!==undefined&&<p>{negotiationStatus(locale,
     replacedVersions.has(message.event.version)?'superseded':
     conversation.proposal?.protocol===2&&conversation.proposal.version===message.event.version
      ? conversation.proposal.status : message.event.status??'proposed')}</p>}
    <NegotiationFacts locale={locale} pricing={message.event.pricing} route={message.event.route} values={message.event.values}/>
   </details>}<p>{message.body||(message.event?.kind?.startsWith('negotiation_')?'':message.event?.kind?message.event.kind==='shipment_requested'?medaInitiationCopy[locale].sent:message.event.kind.startsWith('proposal_')?(message.event.kind==='proposal_accept'?intent.acceptedStatus:message.event.kind==='proposal_decline'?intent.declined:intent.proposal):x[message.event.kind==='handover'?'handover_event':message.event.kind]??x.agreement:'')}</p>{message.event?.values&&!message.event.pricing&&<details><summary>{x.agreement}</summary><p>{message.event.values.objects.contents}</p><p>{message.event.values.objects.weight_kg} kg · {message.event.values.objects.packages} {x.packages}</p><p>{message.event.values.price} {message.event.values.currency}</p><p>{message.event.values.collection}</p><p>{message.event.values.destination}</p><p>{message.event.values.conditions}</p>{message.event.values.estimated_arrival&&<p>{intent.arrival}: {date(message.event.values.estimated_arrival)}</p>}{message.event.values.inclusions&&<p>{intent.inclusions}: {message.event.values.inclusions}</p>}</details>}{message.event?.handover&&<details><summary>{x.handover_event}</summary><p>{message.event.handover.contact}</p><p>{message.event.handover.address}</p></details>}<time dateTime={message.created_at}>{date(message.created_at)}</time>{message.mine&&message.delivery_status&&<span className="meda-message-delivery" aria-label={(medaDeliveryCopy[locale][message.delivery_status]??medaDeliveryCopy[locale].unknown)}>{(medaDeliveryCopy[locale][message.delivery_status]??medaDeliveryCopy[locale].unknown)}</span>}</li>)}</ol>
  </div>
 </div>;
}

function MedaDetailActions({listing,locale,binding,call,onSaved,onRefresh,eligible,gate}:{
 listing:Listing;locale:MedaLocale;binding:string;call:MedaCall;onSaved:(data:Enquiry)=>void;
 onRefresh:()=>Promise<void>;eligible:boolean;gate:ReactNode;
}){
 const t=medaInitiationCopy[locale],primary=listing.side==='offer'?t.request:medaIntentionCopy[locale].propose;
 const [action,setAction]=useState<'transport'|'question'|null>(null);
 const [opened,setOpened]=useState({transport:false,question:false});
 const panel=useRef<HTMLDivElement>(null);
 function select(value:'transport'|'question'){
  setOpened(current=>({...current,[value]:true}));
  setAction(value);
 }
 useEffect(()=>{if(action)panel.current?.focus();},[action]);
 const props={listing,locale,binding,call,onSaved,onRefresh};
 return <>
  <div className="meda-actions">
   <button type="button" className="button button-primary" aria-pressed={action==='transport'} onClick={()=>select('transport')}>{primary}</button>
   <button type="button" className="button" aria-pressed={action==='question'} onClick={()=>select('question')}>{t.question}</button>
  </div>
  {action&&<div ref={panel} tabIndex={-1} className="meda-initiation-panel">
   <h3>{action==='question'?t.question:primary}</h3>
   <div hidden={!eligible}>{opened.transport&&<div hidden={action!=='transport'}>
    {listing.side==='offer'?<MedaShipmentForm {...props}/>:<MedaTransportInitiation {...props}/>}
   </div>}{opened.question&&<div hidden={action!=='question'}><MedaQuestionForm {...props}/></div>}</div>
   {!eligible&&gate}
  </div>}
 </>;
}

type Copy=typeof medaCopy[MedaLocale];
function Pagination({data,t,busy,load}:{data:Page<unknown>|null;t:Copy;busy:boolean;load:(page:number)=>void}){return data&&<nav className="meda-pagination" aria-label={t.browse}>{data.page>1&&<button disabled={busy} onClick={()=>load(data.page-1)}>{t.previous}</button>}{data.has_more&&<button disabled={busy} onClick={()=>load(data.page+1)}>{t.next}</button>}</nav>;}
function MessageForm({t,busy,onSubmit,label,locale}:{t:Copy;busy:boolean;onSubmit:(event:FormEvent<HTMLFormElement>)=>void;label:string;locale:MedaLocale}){
 const [draft,setDraft]=useState('');
 const warning={fr:'Pour votre sécurité, poursuivez vos échanges sur SHIDA ou via notre assistant WhatsApp officiel. Les accords conclus en dehors de ces canaux peuvent être difficiles à vérifier en cas de problème.',en:'For your safety, continue on SHIDA or through our official WhatsApp assistant. Agreements made outside these channels may be difficult to verify if a problem occurs.',ln:'Mpo na kobatela yo, kobá kosolola na SHIDA to na mosungi na biso ya WhatsApp. Boyokani ya libanda ekoki kozala mpasi mpo na kotala soki mokakatano ebimi.',sw:'Kwa usalama wako, endelea kwenye SHIDA au kupitia msaidizi wetu rasmi wa WhatsApp. Makubaliano nje ya njia hizi yanaweza kuwa magumu kuthibitisha tatizo linapotokea.'};
 return <form onSubmit={onSubmit} onReset={()=>setDraft('')}><label>{t.message}<textarea name="message" required minLength={1} maxLength={2000} rows={4} disabled={busy} value={draft} onChange={event=>setDraft(event.target.value)}/></label><p className="meda-hint">{t.privacy}</p>{mentionsExternalConversation(draft)&&<p className="wzc-safety-external" role="status">{warning[locale]}</p>}<button disabled={busy} className="button button-primary">{label}</button></form>;
}

function MedaDetailGallery({photos,binding,locale}:{photos:string[];binding:string;locale:MedaLocale}){
 const [active,setActive]=useState(0),dialog=useRef<HTMLDialogElement>(null),touchStart=useRef<number|null>(null),swiped=useRef(false);
 const [cache]=useState<MedaPhotoCache>(()=>({urls:new Map(),pending:new Map(),controllers:new Set()}));
 useEffect(()=>()=>{for(const controller of cache.controllers)controller.abort();for(const url of cache.urls.values())URL.revokeObjectURL(url);cache.urls.clear();},[cache]);
 if(!photos.length)return null;
 const index=Math.min(active,photos.length-1),words=medaParticipationCopy[locale],t=medaCopy[locale];
 return <div className="meda-detail-gallery" aria-label={words.photos}>
  <button type="button" className="meda-gallery-main" onClick={()=>{if(swiped.current){swiped.current=false;return;}dialog.current?.showModal();}} onTouchStart={event=>{swiped.current=false;touchStart.current=event.touches[0]?.clientX??null;}} onTouchEnd={event=>{const end=event.changedTouches[0]?.clientX;if(touchStart.current===null||end===undefined)return;const distance=end-touchStart.current;touchStart.current=null;if(Math.abs(distance)>45&&photos.length>1){swiped.current=true;setActive((index+(distance<0?1:photos.length-1))%photos.length);}}} aria-label={words.photos}><MedaPhoto key={photos[index]} reference={photos[index]} binding={binding} locale={locale} shared={cache}/></button>
  {photos.length>1&&<div className="meda-gallery-thumbnails">{photos.map((ref,i)=><button type="button" key={ref} aria-label={`${words.photos} ${i+1}`} aria-pressed={i===index} onClick={()=>setActive(i)}><MedaPhoto reference={ref} binding={binding} locale={locale} shared={cache}/></button>)}</div>}
  <dialog ref={dialog} className="meda-gallery-dialog" aria-label={words.photos}><button type="button" onClick={()=>dialog.current?.close()}>{t.cancel}</button><MedaPhoto key={photos[index]} reference={photos[index]} binding={binding} locale={locale} shared={cache}/>{photos.length>1&&<div><button type="button" onClick={()=>setActive((index+photos.length-1)%photos.length)}>{t.previous}</button><button type="button" onClick={()=>setActive((index+1)%photos.length)}>{t.next}</button></div>}</dialog>
 </div>;
}

export function medaDetailPrice(listing:Listing,locale:MedaLocale){
 const firstCarton=listing.category==='container'&&listing.side==='offer'?listing.details?.cartons?.[0]:null;
 if(firstCarton)return `${Number(firstCarton.price).toLocaleString(locale)} ${firstCarton.currency} / ${medaParticipationCopy[locale].package}`;
 if(listing.details?.pricing_mode==='free'||Number(listing.price)===0&&listing.price!==null)return medaIntentionCopy[locale].free;
 if(listing.price===null)return medaCopy[locale].negotiable;
 const unit=listing.price_basis==='kg'?'kg':listing.price_basis==='m3'?'m³':listing.price_basis==='package'?medaParticipationCopy[locale].package:medaCopy[locale].total;
 return `${Number(listing.price).toLocaleString(locale)} ${listing.currency??''} / ${unit}`;
}

export function medaDetailDate(listing:Listing,locale:MedaLocale){
 if(listing.side==='request'&&listing.category!=='airport')return listing.details?.desired_date??(listing.details?.flexible?medaIntentionCopy[locale].flexible:medaDiscoveryCopy[locale].unknownDate);
 if(listing.category==='airport'&&listing.departure_at&&Number.isFinite(Date.parse(listing.departure_at)))return new Intl.DateTimeFormat(locale==='ln'?'fr':locale,{day:'numeric',month:'short',year:'numeric',timeZone:listing.details?.timezone??'UTC'}).format(new Date(listing.departure_at));
 return medaDate(listing.details?.journey_date??listing.departure_at??null,locale);
}

function ListingFacts({listing,locale,owner=false}:{listing:Listing;locale:MedaLocale;owner?:boolean}){
 const d=listing.details??{},x=medaParticipationCopy[locale],t=medaCopy[locale],c=medaIntentionCopy[locale];
 const date=(value:string)=>new Date(value).toLocaleString(locale,{timeZone:d.timezone??'UTC'});
 const civil=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)?medaCivilDate(value,locale):date(value);
 const sender=listing.side==='request',container=listing.category==='container',airport=listing.category==='airport';
 const dateOnly=!airport&&!d.journey_time?d.journey_date:null;
 return <dl>{sender&&!airport?<><dt>{owner?c.desired:medaDiscoveryCopy[locale].desiredDate}</dt><dd>{medaDetailDate(listing,locale)}</dd></>:dateOnly?<><dt>{t.departure}</dt><dd>{medaCivilDate(dateOnly,locale)}</dd></>:<>{listing.departure_at&&<><dt>{airport?c.flightDate:t.departure}</dt><dd>{date(listing.departure_at)} · {d.timezone??'UTC'}</dd></>}{listing.deadline_at&&(airport||!d.pricing_mode)&&<><dt>{airport?c.handoverDeadline:t.deadline}</dt><dd>{date(listing.deadline_at)} · {d.timezone??'UTC'}{airport&&!sender&&listing.revision&&['draft','published','paused'].includes(listing.status)?<MedaAirportUrgency deadline={Date.parse(listing.deadline_at)} locale={locale}/>:null}</dd></>}</>}
 {d.neighbourhood&&<><dt>{c.neighbourhood}</dt><dd>{d.neighbourhood}</dd></>}
 {!sender&&listing.capacity!==null&&<><dt>{t.capacity}</dt><dd>{listing.capacity} {listing.unit==='m3'?'m³':'kg'}</dd></>}
 {owner&&listing.price!==null&&<><dt>{sender?c.budget:t.price}</dt><dd>{Number(listing.price)===0?c.free:`${listing.price} ${listing.currency} / ${listing.price_basis==='kg'?'kg':listing.price_basis==='m3'?'m³':listing.price_basis==='package'?x.package:t.total}`}</dd></>}
 {airport&&<><dt>{x.departureAirport}</dt><dd>{d.departure_airport_code} · {d.departure_airport}</dd>{d.arrival_airport&&<><dt>{x.arrivalAirport}</dt><dd>{d.arrival_airport}</dd></>}</>}{(d.airline||d.flight)&&<><dt>{x.flight}</dt><dd>{d.airline} {d.flight}</dd></>}
 {airport&&!sender&&d.final_destination_city&&d.final_destination_country&&<><dt>{medaOfferCopy[locale].finalDestinationFact}</dt><dd>{d.final_destination_city}, {d.final_destination_country}</dd></>}
 {sender&&d.objects&&<>{d.objects.weight_kg!==null&&<><dt>{x.weight}</dt><dd>{d.objects.weight_kg} kg</dd></>}{d.objects.packages!==null&&<><dt>{x.packages}</dt><dd>{d.objects.packages}</dd></>}{d.objects.dimensions_cm&&<><dt>{x.dimensions}</dt><dd>{d.objects.dimensions_cm}</dd></>}</>}
 {container&&!sender&&<>{owner&&d.collection_area&&<><dt>{x.collectionArea}</dt><dd>{d.collection_area}</dd></>}{d.collection_from&&<><dt>{c.collectionFrom} / {c.collectionTo}</dt><dd>{d.collection_from} – {d.collection_to}</dd></>}{d.collection_mode&&<><dt>{c.collectionMode}</dt><dd>{c[d.collection_mode as keyof typeof c]}</dd></>}{(d.arrival_from||d.arrival_to)&&<><dt>{c.arrival}</dt><dd>{[d.arrival_from,d.arrival_to].filter((value):value is string=>Boolean(value)).map(civil).join(' – ')}</dd></>}<ContainerTermsFacts locale={locale} details={d} owner={owner} deliveryRoute={listing.delivery_route}/></>}
 {d.pricing_mode&&<MedaLuggageFacts details={d} locale={locale}/>}
 {!sender&&!d.pricing_mode&&<>{d.restrictions&&<><dt>{c.restrictions}</dt><dd>{d.restrictions}</dd></>}{d.size_limits&&<><dt>{c.sizeLimits}</dt><dd>{d.size_limits}</dd></>}{d.payment_methods?.length?<><dt>{c.payments}</dt><dd>{d.payment_methods.map(k=>c[k as keyof typeof c]).join(' · ')}</dd></>:null}{d.payment_timing&&<><dt>{c.timing}</dt><dd>{d.payment_timing}</dd></>}{(!container||owner)&&d.included_costs&&<><dt>{c.included}</dt><dd>{d.included_costs}</dd></>}{(!container||owner)&&d.excluded_costs&&<><dt>{c.excluded}</dt><dd>{d.excluded_costs}</dd></>}</>}
 {!d.pricing_mode&&d.accepted_objects?.length?<><dt>{x.accepted}</dt><dd>{d.accepted_objects.map(k=>x[k]).join(' · ')}</dd></>:null}{d.included_services?.length?<><dt>{x.included}</dt><dd>{d.included_services.map(k=>x[k]).join(' · ')}</dd></>:null}{d.handover&&<><dt>{x.handover}</dt><dd>{x[d.handover]}</dd></>}
 </dl>;
}

function MedaOwnerManagement({listing,locale,binding,busy,onBack,onOpenEnquiry,onEdit,onAction}:{listing:Listing;locale:MedaLocale;binding:string;busy:boolean;onBack:()=>void;onOpenEnquiry:(reference:string)=>Promise<void>;onEdit:()=>void;onAction:(action:'publish'|'close'|'pause'|'resume'|'withdraw'|'archive')=>Promise<void>}){
 const words=medaManagementCopy[locale],extra=ownerArchiveCopy[locale],t=medaCopy[locale];
 const [tab,setTab]=useState<'requests'|'details'|'history'>('requests');
 const [page,setPage]=useState(1),[requests,setRequests]=useState<Page<Enquiry>|null>(null),[requestError,setRequestError]=useState(false),[retry,setRetry]=useState(0);
 const [menu,setMenu]=useState(false),[confirm,setConfirm]=useState<'close'|'withdraw'|'archive'|null>(null),[copied,setCopied]=useState(false);
 useEffect(()=>{if(tab!=='requests'||!binding)return;const controller=new AbortController();const params=new URLSearchParams({page:String(page),listing:listing.reference});
  void fetch(`/api/shida/personal/meda/enquiries/?${params}`,{headers:{'x-shida-session':binding},cache:'no-store',signal:controller.signal}).then(async response=>{if(!response.ok)throw Error();const data=await response.json();if(!controller.signal.aborted){setRequests(data);setRequestError(false)}}).catch(()=>{if(!controller.signal.aborted)setRequestError(true)});return()=>controller.abort();
 },[binding,listing.reference,page,retry,tab]);
 const publicHref=`${locale==='en'?'':'/'+locale}/shida/meda/?view=detail&ref=${encodeURIComponent(listing.reference)}`;
 const publicCategoryHref=`${locale==='en'?'':'/'+locale}/shida/meda/?side=${listing.side}&category=${listing.category}`;
 async function share(){if(listing.status!=='published'||listing.suspended||listing.photo_remediation_required)return;const url=new URL(publicHref,location.origin).toString();try{await navigator.clipboard.writeText(url);setCopied(true);setMenu(false);}catch{setCopied(false);}}
 const status=words[listing.status];
 const ownerPhotos=listing.details?.objects?.photos??[];
 const inactiveNotice=listing.status==='withdrawn'?words.withdrawnNotice:listing.status==='expired'?words.expiredNotice:listing.status==='closed'?words.closedNotice:listing.status==='paused'?words.pausedNotice:listing.status==='draft'?words.draftNotice:null;
 const containerDetails=listing.category==='container'&&listing.side==='offer'?listing.details:null;
 const firstCarton=containerDetails?.cartons?.[0];
 const cartonSummary=firstCarton?`${firstCarton.name||`${firstCarton.length_cm} × ${firstCarton.width_cm} × ${firstCarton.height_cm} cm`}${containerDetails?.cartons&&containerDetails.cartons.length>1?` (+${containerDetails.cartons.length-1})`:''}`:null;
 return <section className="meda-owner-manage" aria-label={words.heading}>
  <header className="meda-owner-header"><button type="button" className="meda-owner-back" onClick={onBack}>← {t.mine}</button><h1>{words.heading}</h1><div className="meda-owner-menu"><button type="button" aria-expanded={menu} aria-label={words.actions} onClick={()=>setMenu(value=>!value)}>⋮</button>{menu&&<div role="group" aria-label={words.actions}>{['draft','published','paused'].includes(listing.status)&&<button disabled={busy} onClick={()=>{setMenu(false);onEdit()}}>{listing.status==='draft'?words.continue:words.edit}</button>}{listing.status==='published'&&!listing.suspended&&!listing.photo_remediation_required&&<button onClick={()=>void share()}>{words.share}</button>}{listing.status==='published'&&<button disabled={busy} onClick={()=>{setMenu(false);void onAction('pause')}}>{words.pause}</button>}{listing.status==='paused'&&<button disabled={busy} onClick={()=>{setMenu(false);onEdit()}}>{words.resume}</button>}{['published','paused'].includes(listing.status)&&<button disabled={busy} onClick={()=>{setMenu(false);setConfirm('close')}}>{words.complete}</button>}{['draft','published','paused'].includes(listing.status)&&<button disabled={busy} onClick={()=>{setMenu(false);setConfirm('withdraw')}}>{words.withdraw}</button>}{['withdrawn','closed'].includes(listing.status)&&!listing.archived&&<button className="listing-danger" disabled={busy} onClick={()=>{setMenu(false);setConfirm('archive')}}>{extra.archive}</button>}</div>}</div></header>
  {copied&&<p role="status">{words.linkCopied}</p>}
  <article className="meda-owner-summary meda-panel"><div className="meda-owner-summary-top"><span>{t[listing.category]} · {listing.side==='request'?words.request:words.offer}</span><strong className="listing-status" data-status={listing.status}>{status}</strong></div><div className="meda-owner-summary-main"><div className="meda-owner-art">{ownerPhotos[0]&&binding?<MedaPhoto reference={ownerPhotos[0]} binding={binding} locale={locale}/>:<ListingArtwork marketplace="meda" category={listing.category}/>}</div><div><h2>{listing.title}</h2><p>{listing.origin_city}, {listing.origin_country} → {listing.destination_city}, {listing.destination_country}</p></div></div><dl className="meda-owner-facts">{containerDetails?.collection_from&&<div><dt>{medaIntentionCopy[locale].collectionFrom} / {medaIntentionCopy[locale].collectionTo}</dt><dd>{medaCivilDate(containerDetails.collection_from,locale)} – {containerDetails.collection_to?medaCivilDate(containerDetails.collection_to,locale):''}</dd></div>}{(listing.details?.journey_date||listing.departure_at)&&<div><dt>{t.departure}</dt><dd>{medaCivilDate(listing.details?.journey_date??listing.departure_at??'',locale)}</dd></div>}{cartonSummary&&<div><dt>{medaIntentionCopy[locale].cartons}</dt><dd>{cartonSummary}</dd></div>}{listing.capacity!==null&&!firstCarton&&<div><dt>{words.capacity}</dt><dd>{listing.capacity} {listing.unit==='m3'?'m³':'kg'}</dd></div>}{(listing.price!==null||firstCarton)&&<div><dt>{listing.side==='request'?words.budget:words.pricing}</dt><dd>{medaDetailPrice(listing,locale)}</dd></div>}</dl>{(listing.status==='published'||['draft','paused'].includes(listing.status))&&<div className="meda-owner-actions">{listing.status==='published'&&!listing.suspended&&!listing.photo_remediation_required&&<><a className="button" href={medaReturnHref(publicHref)}>{words.view}</a>{listing.side==='request'&&<a className="button" href={publicCategoryHref}>{extra.browseCategory}</a>}</>}{['draft','published','paused'].includes(listing.status)&&<button className="button button-primary" disabled={busy} onClick={onEdit}>{listing.status==='draft'?words.continue:words.edit}</button>}</div>}</article>
  {inactiveNotice&&<aside className="meda-owner-notice" role="status">{inactiveNotice}</aside>}
  {confirm&&<div className="meda-panel" role="alert"><p>{confirm==='archive'?extra.archiveHelp:confirm==='withdraw'?words.withdraw+'?':words.complete+'?'}</p><button disabled={busy} onClick={()=>{const action=confirm;setConfirm(null);void onAction(action)}}>{confirm==='archive'?extra.archive:t.confirmClose}</button><button onClick={()=>setConfirm(null)}>{t.cancel}</button></div>}
  <nav className="meda-owner-tabs" aria-label={words.heading}>{(['requests','details','history'] as const).map(value=><button type="button" key={value} aria-current={tab===value?'page':undefined} onClick={()=>setTab(value)}>{words[value]} {value==='requests'&&typeof listing.enquiry_count==='number'?`(${listing.enquiry_count})`:''}</button>)}</nav>
  {tab==='requests'&&<section className="meda-panel" aria-label={words.requests}>{requestError?<p role="alert">{t.error} <button onClick={()=>setRetry(value=>value+1)}>{t.retry}</button></p>:!requests?<p role="status">{t.loading}</p>:requests.items.length===0?<div className="meda-owner-empty"><SpaceIcon name="orders"/><h2>{words.noRequests}</h2><p>{listing.status==='published'?words.noRequestsActive:words.noRequestsInactive}</p></div>:<>{requests.items.map(item=><article className="meda-owner-request" key={item.reference}><strong>{item.counterparty_profile?.display_name??t.other}</strong><span>{item.status==='open'?t.published:t.closed}</span><button onClick={()=>void onOpenEnquiry(item.reference)}>{t.details}</button></article>)}<div className="meda-owner-pagination">{page>1&&<button onClick={()=>{setRequests(null);setPage(value=>value-1)}}>{t.previous}</button>}{requests.has_more&&<button onClick={()=>{setRequests(null);setPage(value=>value+1)}}>{t.next}</button>}</div></>}</section>}
  {tab==='details'&&<section className="meda-panel" aria-label={words.details}><h2>{words.route}</h2><p>{listing.origin_city}, {listing.origin_country} → {listing.destination_city}, {listing.destination_country}</p>{listing.photo_remediation_required&&['draft','published','paused'].includes(listing.status)&&<p className="meda-hint">{listing.status==='draft'&&listing.side==='request'?medaOfferCopy[locale].draftPhotoNotice:medaSenderCopy[locale].photoRemediation}</p>}<div className="meda-photos">{listing.details?.objects?.photos?.map((ref:string)=><MedaPhoto locale={locale} key={ref} reference={ref} binding={binding}/>)}</div>{listing.sender_message&&<p className="meda-carrier-message"><strong>{medaProviderReviewCopy[locale].messageTitle}</strong><br/>{listing.sender_message}</p>}{listing.carrier_message&&<p className="meda-carrier-message"><strong>{medaReviewCopy[locale].message}</strong><br/>{listing.carrier_message}</p>}<ListingFacts listing={listing} locale={locale} owner/>{listing.description&&<><h2>{words.conditions}</h2><p>{listing.description}</p></>}</section>}
  {tab==='history'&&<section className="meda-panel" aria-label={words.history}>{listing.created_at?<p className="meda-owner-history-event"><strong>{words.created}</strong><time dateTime={listing.created_at}>{new Date(listing.created_at).toLocaleString(locale)}</time></p>:null}<p>{words.noHistory}</p></section>}
 </section>;
}

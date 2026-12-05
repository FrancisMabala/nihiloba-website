'use client';
import type {SharedPublicProfile} from "../../lib/shared-public-profile";
import {useEffect,useId,useRef,useState,type FormEvent,type ReactNode} from 'react';
import Image from 'next/image';
import {RegistrationCountry} from './registration-country';
import {medaCopy,type MedaLocale} from '../../lib/meda-copy';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {medaSenderCopy} from '../../lib/meda-sender-copy';
import {medaReviewCopy} from '../../lib/meda-review-copy';
import {medaOfferCopy} from '../../lib/meda-offer-copy';
import {luggageGoods,luggageHandovers,medaLuggageCopy} from '../../lib/meda-luggage-copy';
import {useWorkDraft,WenzeLeaveDialog,leaveWork} from '../../lib/wenze-work';
import {MedaPhoto,emptyObjects,type Objects,type MedaCall,type MedaPhotoCache} from './meda-participation';
import {CurrentPhoto,type MedaIdentity} from './meda-identity-gate';
import {MedaProviderRecap} from './meda-provider-recap';
import {medaProviderReviewCopy} from '../../lib/meda-provider-review-copy';
import {ContainerCartons,ContainerCollection,ContainerConditions,type ContainerTerms} from './meda-container-offer';
import {medaContainerCopy} from '../../lib/meda-container-copy';
import {baggageTypes,categoryArt} from '../../lib/meda-publication-options';
import {medaPublicationCopy} from '../../lib/meda-publication-copy';
type Dimensions={length_cm:string|number|null;width_cm:string|number|null;height_cm:string|number|null};
type LuggagePricing='paid'|'negotiable'|'free';
type SenderObjects=Objects&{dimensions?:Dimensions|null;volume_m3?:string|number|null;actual_contents_confirmed?:boolean};
const dimensionKeys=['length_cm','width_cm','height_cm'] as const;
const photoAccept='image/jpeg,image/png,image/webp';

function legacyDimensions(value:string):Dimensions|null{
 const match=value.match(/^\s*(\d+(?:[.,]\d{1,2})?)\s*[x×]\s*(\d+(?:[.,]\d{1,2})?)\s*[x×]\s*(\d+(?:[.,]\d{1,2})?)\s*$/i);
 if(!match)return null;
 const [length_cm,width_cm,height_cm]=match.slice(1).map(part=>Number(part.replace(',','.')));
 if([length_cm,width_cm,height_cm].some(part=>part<0.01||part>10000))return null;
 return {length_cm,width_cm,height_cm};
}

function readPhoto(file:File){
 return new Promise<string>((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(String(reader.result).split(',')[1]);
  reader.onerror=()=>reject(reader.error);
  reader.readAsDataURL(file);
 });
}

function ListingPhotos({locale,binding,photos,confirmed,onChange,onConfirm,onBusy,call,photoCache,containerOffer=false}:{containerOffer?:boolean;locale:MedaLocale;binding:string;photos:string[];confirmed?:boolean;onChange:(photos:string[])=>void;onConfirm?:(checked:boolean)=>void;onBusy:(busy:boolean)=>void;call:MedaCall;photoCache:MedaPhotoCache}){
 const t=medaCopy[locale],x=medaParticipationCopy[locale],s=medaSenderCopy[locale],id=useId();
 const maxPhotos=onConfirm?5:1;
 const [busy,setBusy]=useState(false),[error,setError]=useState<'invalid'|'upload'|null>(null);
 const pending=useRef<{file:File;key:string;replace?:string}|null>(null),inFlight=useRef(false);
 async function upload(selected:NonNullable<typeof pending.current>){
  if(inFlight.current)return;
  inFlight.current=true;
  setBusy(true);
  onBusy(true);
  setError(null);
  try{
   const data=await readPhoto(selected.file);
   const result=await call('photos/',{operation_key:selected.key,mime:selected.file.type,data});
   onChange(selected.replace?photos.map(ref=>ref===selected.replace?result.reference:ref):[...photos,result.reference]);
   pending.current=null;
  }catch{
   setError('upload');
  }finally{
   inFlight.current=false;
   setBusy(false);
   onBusy(false);
  }
 }
 function choose(file:File|undefined,replace?:string){
  if(!file||inFlight.current)return;
  if(file.size===0||file.size>5*1024*1024||!photoAccept.split(',').includes(file.type)){
   pending.current=null;
   setError('invalid');
   return;
  }
  const selected={file,key:crypto.randomUUID(),replace};
  pending.current=selected;
  void upload(selected);
 }
 function picker(label:string,replace?:string,camera=false){
  return <label className="meda-photo-picker">
   <span>{label}</span>
   <input type="file" accept={photoAccept} capture={camera?'environment':undefined}
    aria-describedby={id} disabled={busy||(!replace&&photos.length>=maxPhotos)}
    onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';choose(file,replace);}}/>
  </label>;
 }
 return <section className="meda-sender-photos">
  <h3>{onConfirm?x.photos:containerOffer?medaContainerCopy[locale].photoTitle:medaLuggageCopy[locale].luggagePhoto}</h3>
  <p id={id}>{onConfirm?s.photoHelp:containerOffer?medaContainerCopy[locale].photoHelp:medaLuggageCopy[locale].luggagePhotoHelp} {x.memberPhotos}</p>
  <div className="meda-photos">{photos.map((ref,index)=><div className="meda-sender-photo" key={ref}>
   <MedaPhoto locale={locale} reference={ref} binding={binding} shared={photoCache}/>
   {picker(`${s.replace} ${index+1}`,ref)}
   <button type="button" disabled={busy} onClick={()=>{
    if(pending.current?.replace===ref){pending.current=null;setError(null);}
    onChange(photos.filter(photo=>photo!==ref));
   }}>{x.remove} {index+1}</button>
  </div>)}</div>
  <div className="meda-photo-pickers">{picker(s.gallery)}{picker(s.camera,undefined,true)}</div>
  {busy&&<div role="status">{x.uploading}<progress aria-label={x.uploading}/></div>}
  {error&&<div>
   <p role="alert">{error==='invalid'?s.invalidPhoto:x.error}</p>
   {error==='upload'&&<button type="button" onClick={()=>{if(pending.current)void upload(pending.current);}}>{t.retry}</button>}
   <button type="button" onClick={()=>{pending.current=null;setError(null);}}>{s.dismiss}</button>
  </div>}
  {onConfirm&&<label className="meda-choice"><input type="checkbox" checked={confirmed} disabled={!photos.length||busy}
   onChange={event=>onConfirm(event.currentTarget.checked)}/>{s.confirmation}</label>}
 </section>;
}
export type MedaCarton={name?:string;packaging_supplier?:'provider'|'customer'|'both';packaging_charge?:string|number|null;length_cm:string|number|null;width_cm:string|number|null;height_cm:string|number|null;price:string|number|null;currency:string|null;max_weight_kg:string|number|null;supplied:boolean};
export type MedaDetails={container_terms?:ContainerTerms|null;schema_version?:number;pricing_mode?:LuggagePricing|null;size_dimensions?:Partial<Dimensions>|null;other_goods?:string;handover_modes?:string[];baggage_types?:string[];luggage_handover_local?:string;objects?:SenderObjects;volume_unknown?:boolean;departure_certainty?:string;journey_date?:string|null;journey_time?:string|null;arrival_from?:string|null;arrival_to?:string|null;collection_area?:string;handover?:string;max_weight_kg?:string|number|null;accepted_objects?:string[];included_services?:string[];conditions?:string;departure_airport?:string;arrival_airport?:string;airline?:string;flight?:string;timezone?:string;desired_date?:string|null;flexible?:boolean;neighbourhood?:string;already_at_airport?:boolean;departure_airport_code?:string;arrival_airport_code?:string;departure_local?:string;handover_local?:string;departure_fold?:number|null;handover_fold?:number|null;final_destination_city?:string;final_destination_country?:string;collection_from?:string|null;collection_to?:string|null;collection_mode?:string;cartons?:MedaCarton[];bulky?:{basis:'object'|'m3'|'quote';price:string|number|null;currency:string|null}|null;accepted_goods?:string;restrictions?:string;destination_mode?:string;destination_charges?:string;payment_methods?:string[];payment_timing?:string;included_costs?:string;excluded_costs?:string;size_limits?:string};
export type MedaListing={delivery_route?:{city:string|null;country:string};publisher_profile?:SharedPublicProfile|null;photo_remediation_required?:boolean;declaration_required?:boolean;carrier_message?:string;sender_message?:string;suspended?:boolean;archived?:boolean;can_manage?:boolean;reference:string;revision?:number;enquiry_count?:number;created_at?:string;status:'draft'|'published'|'closed'|'expired'|'paused'|'withdrawn';title:string;side:'offer'|'request';category:'luggage'|'airport'|'container';origin_country:string;origin_city:string;destination_country:string;destination_city:string;departure_at:string|null;deadline_at:string|null;capacity:string|number|null;unit:'kg'|'m3';description:string;price:string|number|null;currency:string|null;price_basis:'kg'|'m3'|'total'|'package'|'discuss'|null;details?:MedaDetails};
type Airport={code:string;name:string;city:string;country:string;timezone:string};
export const medaCurrencies=['CDF','USD','EUR','GBP','CAD','CHF','SEK','ZAR'];
export function localMedaDate(value?:string|null,timezone?:string,includeSeconds=false){
 if(!value)return '';
 const parts=new Intl.DateTimeFormat('sv-SE',{
  timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',second:includeSeconds?'2-digit':undefined,hourCycle:'h23',
 }).formatToParts(new Date(value));
 const get=(type:string)=>parts.find(part=>part.type===type)?.value;
 const seconds=get('second');
 return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}${seconds&&seconds!=='00'?':'+seconds:''}`;
}

function medaLocalDateInput(value?:string|null,timezone?:string){
 if(!value||/^\d{4}-\d{2}-\d{2}$/.test(value))return value??'';
 return localMedaDate(value,timezone).slice(0,10);
}

export function medaCivilDate(value:string,locale:MedaLocale){
 return new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value.slice(0,10)+'T00:00:00Z'));
}

export function medaWallTimeInstants(local:string,zone?:string){
 if(!zone||!local)return [];
 const wallTime=Date.parse(local+'Z');
 if(!Number.isFinite(wallTime))return [];
 const formatter=new Intl.DateTimeFormat('en',{timeZone:zone,timeZoneName:'longOffset'});
 const offsetAt=(instant:number)=>{
  const label=formatter.formatToParts(instant).find(part=>part.type==='timeZoneName')?.value;
  const offset=label?.match(/^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/);
  return offset?(offset[1]==='-'?-1:1)*(Number(offset[2])*3600+Number(offset[3])*60+Number(offset[4]??0))*1000:0;
 };
 // Probe both sides of the local date, then count the offsets that round-trip.
 const day=86400000;
 const offsets=new Set([wallTime-day,wallTime,wallTime+day].map(offsetAt));
 return [...offsets].map(offset=>wallTime-offset).filter(instant=>wallTime-offsetAt(instant)===instant).sort((a,b)=>a-b);
}

export function isMedaWallTimeAmbiguous(local:string,zone?:string){return medaWallTimeInstants(local,zone).length>1;}
export function isMedaLuggageDeadlineUnclear(local:string,zone:string){return medaWallTimeInstants(local,zone).length!==1;}

export const AIRPORT_URGENCY_HOURS=24;

export function MedaAirportUrgency({deadline,locale}:{deadline:number;locale:MedaLocale}){
 const [urgentDeadline,setUrgentDeadline]=useState<number|null>(null);
 useEffect(()=>{
  if(!Number.isFinite(deadline))return;
  const threshold=AIRPORT_URGENCY_HOURS*3600000;
  let timer:number;
  const update=()=>{
   const remaining=deadline-Date.now();
   setUrgentDeadline(remaining>0&&remaining<=threshold?deadline:null);
   if(remaining>0)timer=window.setTimeout(update,Math.min(remaining>threshold?remaining-threshold:remaining,2147483647));
  };
  timer=window.setTimeout(update,0);
  return()=>window.clearTimeout(timer);
 },[deadline]);
 return urgentDeadline===deadline?<strong className="meda-urgent">{medaOfferCopy[locale].airportDeadlineSoon}</strong>:null;
}

function airportHandoverInstant(details:MedaDetails){
 return medaWallTimeInstants(details.handover_local??'',details.timezone)[details.handover_fold??0];
}

function airportForLegacy(airports:Airport[],text?:string){
 const legacy=text?.trim().toUpperCase();
 return legacy?airports.find(a=>[a.code,a.name,`${a.name} (${a.code})`,`${a.city} (${a.code})`].some(label=>label.toUpperCase()===legacy)):undefined;
}

export function MedaListingForm({locale,initial,identity,initialSide='request',busy,onSave,onSaveDraftStay,onCancel,onNavigate,call,binding}:{locale:MedaLocale;initial:MedaListing|null;identity?:MedaIdentity|null;initialSide?:'offer'|'request';busy:boolean;onSave:(values:object,operation:string,publish:boolean,declaration?:{accepted:true;version:1;category:MedaListing['category']})=>Promise<void|'airport-expired'>;onSaveDraftStay?:(values:object,operation:string)=>Promise<void>;onCancel:()=>void;onNavigate?:(href:string)=>void;call:MedaCall;binding:string}){
 const t=medaCopy[locale],x=medaParticipationCopy[locale],c=medaIntentionCopy[locale],s=medaSenderCopy[locale],r=medaReviewCopy[locale],o=medaOfferCopy[locale],l=medaLuggageCopy[locale],d=initial?.details??{},k=medaContainerCopy[locale],p=medaProviderReviewCopy[locale],publication=medaPublicationCopy[locale];
 const operation=useRef(crypto.randomUUID()),form=useRef<HTMLFormElement>(null),previousStep=useRef(0),callRef=useRef(call);callRef.current=call;
 const providerMessageId=useId();
 const photoCache=useRef<MedaPhotoCache>({urls:new Map(),pending:new Map(),controllers:new Set()});
 useEffect(()=>{const cache=photoCache.current;return()=>{for(const controller of cache.controllers)controller.abort();for(const url of cache.urls.values())URL.revokeObjectURL(url);cache.urls.clear();cache.pending.clear();cache.controllers.clear();};},[]);
 const [validation,setValidation]=useState(''),[invalidField,setInvalidField]=useState(''),[attemptedStep,setAttemptedStep]=useState<number|null>(null),[dirty,setDirty]=useState(false),[changeToken,setChangeToken]=useState(0),[uploading,setUploading]=useState(false),[step,setStep]=useState(0),[category,setCategory]=useState<MedaListing['category']|''>(initial?.category??''),[side,setSide]=useState(initial?.side??initialSide);
 const [from,setFrom]=useState(initial?.origin_country??''),[to,setTo]=useState(initial?.destination_country??''),[basis,setBasis]=useState<'kg'|'total'|'discuss'>(initial?.price_basis==='total'?'total':'kg'),[free,setFree]=useState(initial?.price!=null&&Number(initial.price)===0),[objects,setObjects]=useState<SenderObjects>(initial?.side==='request'?d.objects??{...emptyObjects,contents:initial.description}:emptyObjects);
 const [flexible,setFlexible]=useState(d.flexible??(Boolean(initial)&&!d.desired_date)),[airports,setAirports]=useState<Airport[]>([]),[airportCode,setAirportCode]=useState(d.departure_airport_code??''),[arrivalAirportCode,setArrivalAirportCode]=useState(d.arrival_airport_code??''),[finalCountry,setFinalCountry]=useState(d.final_destination_country??''),[airportQuery,setAirportQuery]=useState(''),[arrivalQuery,setArrivalQuery]=useState(''),[airportError,setAirportError]=useState(false),[airportAttempt,setAirportAttempt]=useState(0);
 const [routeSummary,setRouteSummary]=useState(''),[carrierMessage,setCarrierMessage]=useState(initial?.carrier_message??''),[senderMessage,setSenderMessage]=useState(initial?.sender_message??''),[offerTitle,setOfferTitle]=useState<string|null>(initial?.side==='offer'&&initial.title?initial.title:null),[declared,setDeclared]=useState(false);
 const [airportVisited,setAirportVisited]=useState(initial?.category==='airport');
 const [cartons,setCartons]=useState<MedaCarton[]>(d.cartons??[]),[bulky,setBulky]=useState(Boolean(d.bulky)),[bulkyBasis,setBulkyBasis]=useState(d.bulky?.basis??'quote'),[review,setReview]=useState<ReturnType<typeof values>|null>(null);
 const sender=side==='request',airport=category==='airport',container=category==='container',containerOffer=container&&!sender,photosReady=objects.photos.length>0&&objects.actual_contents_confirmed===true;
 const providerPublicEdit=!sender&&initial?.status==='published';
 const providerSaveLabel=!sender&&initial?.status==='paused'?p.saveChanges:t.save;
 const storedLuggageOffer=initial?.side==='offer'&&initial.category==='luggage';
 const storedAirportOffer=initial?.side==='offer'&&initial.category==='airport';
 const airportOffer=airport&&!sender;
 const luggageOffer=!sender&&category==='luggage'&&(!storedLuggageOffer||Boolean(d.pricing_mode));
 const structuredOffer=luggageOffer||airportOffer;
 const storedContainer=initial?.side==='offer'&&initial.category==='container';
 const legacyContainer=containerOffer&&storedContainer&&!d.container_terms;
 const legacyContainerRate=storedContainer&&initial.price!=null&&Number(initial.price)>0
  &&(initial.price_basis==='kg'||initial.price_basis==='m3');
 const [containerRoute,setContainerRoute]=useState<ReturnType<typeof values>|null>(null);
 const [airportRoute,setAirportRoute]=useState<MedaDetails|null>(null);
 const [pricingMode,setPricingMode]=useState<LuggagePricing>(d.pricing_mode??(storedAirportOffer&&Number(initial?.price)===0&&initial?.price!=null?'free':storedAirportOffer&&initial?.price==null?'negotiable':'paid'));
 const [paymentReset,setPaymentReset]=useState(pricingMode==='free'?1:0);
 const unsupportedAirportBasis=storedAirportOffer&&initial?.price!=null
  &&Number(initial.price)>0&&initial.price_basis!=='kg'&&initial.price_basis!=='package';
 const paymentCleared=paymentReset>0;
 const [otherGoods,setOtherGoods]=useState(Boolean((storedLuggageOffer||storedAirportOffer)&&d.accepted_objects?.includes('other')));
 const [beforeDeparture,setBeforeDeparture]=useState(Boolean(d.handover_modes?.includes('before_departure')));
 const [luggagePhotos,setLuggagePhotos]=useState(storedLuggageOffer||storedAirportOffer||storedContainer?d.objects?.photos??[]:[]);
 const dimensions=objects.dimensions??legacyDimensions(objects.dimensions_cm);
 const airportInfo=airports.find(a=>a.code===airportCode)??(!sender&&!airportCode?airportForLegacy(airports,d.departure_airport):undefined);
 const zone=airportInfo?.timezone??d.timezone;
 const nonAirZone=d.timezone??(initial?'UTC':Intl.DateTimeFormat().resolvedOptions().timeZone);
 const luggageDeadlineInput=d.luggage_handover_local?.slice(0,16)??'';
 const legacyDeparture=initial?.side==='offer'&&initial.category===category&&!airport&&!d.journey_date?initial.departure_at:null;
 const localDeparture=localMedaDate(legacyDeparture,nonAirZone,true);
 const initialJourneyDate=d.journey_date??localDeparture.slice(0,10);
 const initialJourneyTime=d.journey_time??localDeparture.slice(11);
 const initialArrivalFrom=medaLocalDateInput(d.arrival_from,nonAirZone);
 const initialArrivalTo=medaLocalDateInput(d.arrival_to,nonAirZone);
 const arrivalAirportInfo=airports.find(a=>a.code===arrivalAirportCode)??(!arrivalAirportCode?airportForLegacy(airports,d.arrival_airport):undefined);
 const [generatedTitle,setGeneratedTitle]=useState('');
 const [airportTimes,setAirportTimes]=useState<Partial<Record<'departure_local'|'handover_local',string>>>({});
 const initialSnapshot=useRef<string|null>(null);
 function snapshot(){return JSON.stringify({fields:form.current?Array.from(new FormData(form.current).entries()).filter(([name])=>name!=='declaration'&&(sender||name!=='title')):[],category,side,from,to,airportCode,arrivalAirportCode,finalCountry,objects,flexible,cartons,bulky,bulkyBasis,free,basis,carrierMessage,senderMessage,offerTitle,pricingMode,otherGoods,beforeDeparture,luggagePhotos});}
 useEffect(()=>{if(initialSnapshot.current===null)initialSnapshot.current=snapshot();setDirty(snapshot()!==initialSnapshot.current);
 // Form data is sampled after each committed input and controlled-state update.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[changeToken,category,side,from,to,airportCode,arrivalAirportCode,finalCountry,objects,flexible,cartons,bulky,bulkyBasis,free,basis,carrierMessage,senderMessage,offerTitle,pricingMode,paymentReset,otherGoods,beforeDeparture,luggagePhotos]);
 useWorkDraft(dirty,t.error);
 const guardedEntry=useRef(false),lastField=useRef<HTMLElement|null>(null);
 useEffect(()=>{
  if(!dirty||!onNavigate)return;
  // A same-document entry keeps the live editor mounted while Back is confirmed.
  const key='medaOfferEditor';
  const restore=()=>history.pushState({...history.state,[key]:true},'',location.href);
  if(!guardedEntry.current){restore();guardedEntry.current=true;}
  let pending=false;
  const confirm=async(action:()=>void)=>{
   if(pending)return;
   pending=true;
   const approved=await leaveWork();
   if(!approved){pending=false;requestAnimationFrame(()=>lastField.current?.focus({preventScroll:true}));return;}
   setDirty(false);
   requestAnimationFrame(action);
  };
  const click=(event:MouseEvent)=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const anchor=event.target instanceof Element?event.target.closest('a[href]'):null;
   if(!(anchor instanceof HTMLAnchorElement)||anchor.hasAttribute('download')||anchor.target&&anchor.target!=='_self')return;
   const url=new URL(anchor.href);
   if(url.origin!==location.origin||url.pathname===location.pathname&&url.search===location.search)return;
   event.preventDefault();
   event.stopPropagation();
   void confirm(()=>onNavigate(url.pathname+url.search+url.hash));
  };
  const back=()=>{
   if(history.state?.[key])return;
   restore();
   void confirm(()=>history.go(-2));
  };
  window.addEventListener('click',click,true);
  window.addEventListener('popstate',back);
  return()=>{
   window.removeEventListener('click',click,true);
   window.removeEventListener('popstate',back);
  };
 },[dirty,onNavigate]);
 useEffect(()=>{if(previousStep.current!==step){form.current?.querySelector<HTMLElement>('[aria-current="step"]')?.focus();previousStep.current=step;}},[step]);
 useEffect(()=>{if(!airport||airports.length)return;let active=true;void callRef.current('airports/').then(value=>{if(active){setAirports((value as unknown as {items:Airport[]}).items);setAirportError(false);}}).catch(()=>{if(active)setAirportError(true);});return()=>{active=false;};},[airport,airportAttempt,airports.length]);
 const field=(label:string,element:ReactNode)=><label>{label}{element}</label>;
 const dateField=(name:string,label:string,required:boolean,value:string)=><div className="meda-date-field"><label>{label}<input type="date" name={name} required={required} aria-invalid={invalidField===name} aria-describedby={invalidField===name?'meda-date-error-'+name:undefined} defaultValue={value}/></label>{invalidField===name&&validation&&<small id={'meda-date-error-'+name} className="meda-field-error">{validation}</small>}</div>;
 const input=(name:string,label:string,required=false,maxLength=100,initialValue?:string|number|null)=>field(label,<input name={name} required={required} minLength={required?(name==='title'&&sender?1:name.endsWith('_city')?2:3):undefined} maxLength={maxLength} defaultValue={initialValue??''}/>);
 const text=(name:string,label:string,required=false,initialValue?:string,maxLength=1500)=>field(label,<textarea name={name} required={required} minLength={required?3:undefined} maxLength={maxLength} rows={3} defaultValue={initialValue??''}/>);
 const containerMode=(name:string,label:string,keys:('pickup'|'dropoff'|'both'|'collection'|'delivery')[],value?:string)=>
  field(label,<select name={name} required defaultValue={value??''}><option value="" disabled>{label}</option>
   {keys.map(key=><option key={key} value={key}>{c[key]}</option>)}
  </select>);

 const currency=(name:string,value?:string|null)=>field(t.currency,<select name={name} defaultValue={value??'USD'}>{medaCurrencies.map(k=><option key={k}>{k}</option>)}</select>);
 const airportTime=(name:'departure_local'|'handover_local',label:string,initialTime:string,initialFold?:number|null)=>{
  const local=airportTimes[name]??initialTime;
  const foldName=name==='departure_local'?'departure_fold':'handover_fold';
  const keepFold=local===initialTime&&(!d.timezone||d.timezone===zone);
  return <>{field(label,<input name={name} type="datetime-local" step={sender?undefined:"any"} required value={local} onChange={event=>{
   const value=event.currentTarget.value;
   setAirportTimes(current=>({...current,[name]:value}));
  }}/>)}
  {isMedaWallTimeAmbiguous(local,zone)&&<div className="meda-form-wide" key={`${zone}:${local}`}>
   <p>{o.ambiguous}</p>{field(`${label} · ${c.fold}`,<select name={foldName} required defaultValue={keepFold?initialFold??'':''}><option value="">—</option><option value="0">{c.firstClock}</option><option value="1">{c.secondClock}</option></select>)}
  </div>}</>;
 };
 function values(){
  const f=new FormData(form.current!),get=(key:string)=>String(f.get(key)??'');
  // Preserve the stored instants until the author changes the civil departure.
  const preserveLegacyDeparture=Boolean(!sender&&legacyDeparture&&get('journey_date')===initialJourneyDate
   &&(container||get('journey_time')===initialJourneyTime));
  const arrival=(key:'arrival_from'|'arrival_to',defaultDate:string)=>preserveLegacyDeparture&&get(key)===defaultDate?d[key]??null:get(key)||null;
  const price=sender?(get('budget')||null):containerOffer?(storedContainer?initial.price:null):structuredOffer?(pricingMode==='paid'?get('price')||null:null):free?'0':get('price')||null;
  const priceBasis:MedaListing['price_basis']=containerOffer?(storedContainer?initial.price_basis:'discuss'):structuredOffer
   ?pricingMode==='free'?null:pricingMode==='negotiable'||price===null||!get('luggage_price_basis')?'discuss':get('luggage_price_basis')==='package'?'package':'kg'
   :price===null?'discuss':sender||free?'total':basis;
  const [length_cm,width_cm,height_cm]=dimensionKeys.map(get);
  const dimensions=length_cm||width_cm||height_cm?{length_cm:length_cm||null,width_cm:width_cm||null,height_cm:height_cm||null}:null;
  const completeDimensions=Boolean(length_cm&&width_cm&&height_cm);
  const volume=container?get('volume_m3')||null:null;
  const parcel:SenderObjects={
   ...objects,
   weight_kg:get('weight_kg')||null,
   packages:get('packages')?Number(get('packages')):null,
   dimensions,
   dimensions_cm:completeDimensions?`${length_cm} × ${width_cm} × ${height_cm}`:get('legacy_dimensions'),
   volume_m3:volume,
   actual_contents_confirmed:photosReady,
  };
  const details:MedaDetails&{objects:SenderObjects}={schema_version:2,objects:sender?parcel:emptyObjects,volume_unknown:(sender&&!volume&&!dimensions)||containerOffer,neighbourhood:sender?d.neighbourhood??'':'',desired_date:sender&&!airport&&!flexible?get('desired_date')||null:null,flexible:sender&&!airport&&flexible,timezone:airport?zone??'UTC':nonAirZone};
  if(airport)Object.assign(details,{departure_airport_code:airportInfo?.code??airportCode,departure_airport:airportInfo?.name??d.departure_airport??'',arrival_airport:sender?get('arrival_airport'):arrivalAirportInfo?.name??d.arrival_airport??'',arrival_airport_code:sender&&get('arrival_airport')===d.arrival_airport?d.arrival_airport_code:sender?undefined:arrivalAirportInfo?.code??arrivalAirportCode,departure_local:get('departure_local'),handover_local:sender?'':get('handover_local'),departure_fold:get('departure_fold')===''?null:Number(get('departure_fold')),handover_fold:get('handover_fold')===''?null:Number(get('handover_fold')),final_destination_city:sender?'':get('final_destination_city'),final_destination_country:sender?'':finalCountry,already_at_airport:sender&&f.has('already_at_airport'),airline:get('airline'),flight:sender?d.flight??'':get('flight')});
  if(!sender)Object.assign(details,{accepted_goods:get('accepted_goods'),restrictions:get('restrictions'),size_limits:get('size_limits'),payment_methods:f.getAll('payment_methods').map(String),payment_timing:get('payment_timing'),included_costs:get('included_costs'),excluded_costs:get('excluded_costs')});
  if(storedLuggageOffer&&!sender&&category==='luggage'&&!luggageOffer)Object.assign(details,{accepted_objects:d.accepted_objects,conditions:d.conditions,included_services:d.included_services,handover:d.handover,destination_charges:d.destination_charges});
  if(structuredOffer){
   const sizeDimensions=Object.fromEntries(dimensionKeys.flatMap(key=>get(`size_${key}`)?[[key,get(`size_${key}`)]]:[]));
   const deadline=get('luggage_handover_local');
   Object.assign(details,{
    objects:{...emptyObjects,photos:luggagePhotos},
    pricing_mode:pricingMode,accepted_objects:f.getAll('accepted_objects').map(String),
    other_goods:get('other_goods'),size_dimensions:Object.keys(sizeDimensions).length?sizeDimensions:null,
    conditions:get('conditions'),
    ...(luggageOffer?{baggage_types:f.getAll('baggage_types').map(String),max_weight_kg:get('max_weight_kg')||null}:{}),
    destination_mode:get('destination_mode')||d.destination_mode||'agree',
    handover_modes:airportOffer?['before_departure',...f.getAll('handover_modes').map(String)]:f.getAll('handover_modes').map(String),
    ...(luggageOffer?{luggage_handover_local:deadline&&deadline===luggageDeadlineInput?d.luggage_handover_local:deadline}:{}),
   });
  }
  if(!sender&&!airport)Object.assign(details,{journey_date:preserveLegacyDeparture?null:get('journey_date')||null,...(!container?{journey_time:preserveLegacyDeparture?null:get('journey_time')||null,airline:get('airline'),flight:get('flight')}:{})});
  if(containerOffer){
   const feeMode=get('container_fee') as NonNullable<ContainerTerms['delivery_fee']>['mode']|'';
   const feeAmount=get('container_fee_amount')||null;
   const terms:ContainerTerms={
    dropoff_area:get('container_dropoff'),pickup_area:get('container_pickup'),
    destination_delivery_area:get('container_delivery_area'),destination_arrangements:get('container_arrangements'),
    delivery_fee:feeMode?{mode:feeMode,amount:feeAmount,currency:feeAmount?get('container_fee_currency'):null}:null,
    accepted_goods:f.getAll('container_goods') as NonNullable<ContainerTerms['accepted_goods']>,
    other_goods:get('container_other_goods'),
    included_services:f.getAll('container_included') as NonNullable<ContainerTerms['included_services']>,
    excluded_services:f.getAll('container_excluded') as NonNullable<ContainerTerms['excluded_services']>,
    payment_timing:(get('container_timing')||null) as ContainerTerms['payment_timing'],
   };
   Object.assign(details,{
    objects:{...emptyObjects,photos:luggagePhotos},
    collection_area:legacyContainer?get('collection_area'):d.collection_area??'',collection_from:get('collection_from')||null,collection_to:get('collection_to')||null,
    collection_mode:get('collection_mode')||'agree',arrival_from:arrival('arrival_from',initialArrivalFrom),arrival_to:arrival('arrival_to',initialArrivalTo),
    cartons,bulky:bulky?{basis:bulkyBasis,price:bulkyBasis==='quote'?null:get('bulky_price')||null,currency:bulkyBasis==='quote'?null:get('bulky_currency')}:null,
    accepted_goods:legacyContainer?get('accepted_goods'):d.accepted_goods??'',
    payment_timing:legacyContainer?get('payment_timing'):d.payment_timing??'',
    included_costs:legacyContainer?get('included_costs'):d.included_costs??'',
    excluded_costs:legacyContainer?get('excluded_costs'):d.excluded_costs??'',
    destination_mode:get('destination_mode')||'agree',
    destination_charges:legacyContainer?get('destination_charges'):d.destination_charges??'',
    ...(!legacyContainer?{container_terms:terms}:{}),
   });
  }
  const unit:MedaListing['unit']=containerOffer&&storedContainer?initial.unit:container?'m3':'kg';
  return {title:sender?get('title'):offerTitle??generatedTitle,side,category,origin_country:sender?from:airport?airportInfo?.country??initial?.origin_country??'':from,origin_city:sender?get('origin_city'):airport?airportInfo?.city??initial?.origin_city??'':get('origin_city'),destination_country:sender?to:airport?arrivalAirportInfo?.country??initial?.destination_country??'':to,destination_city:sender?get('destination_city'):airport?arrivalAirportInfo?.city??initial?.destination_city??'':get('destination_city'),departure_at:preserveLegacyDeparture?legacyDeparture:null,deadline_at:preserveLegacyDeparture?initial?.deadline_at??null:null,capacity:sender?null:containerOffer?(storedContainer?initial.capacity:null):get('capacity')||null,unit,description:sender?objects.contents:containerOffer?storedContainer?initial.description:'':get('accepted_goods'),price,currency:price===null?null:containerOffer&&storedContainer?initial.currency:get(sender?'budget_currency':'currency'),price_basis:priceBasis,details,...(sender?{carrier_message:carrierMessage}:{sender_message:senderMessage})};
 }
 function validateAirportRoute(details:MedaDetails){
  const flight=medaWallTimeInstants(details.departure_local??'',details.timezone)[details.departure_fold??0];
  const deadline=airportHandoverInstant(details);
  const message=flight===undefined||deadline===undefined?o.nonexistent:deadline<=Date.now()?o.airportExpired:deadline>=flight?o.airportOrder:'';
  if(!message)return true;
  setValidation(message);
  setStep(0);
  return false;
 }
 function next(){
  if(uploading)return;
  setValidation('');
  setInvalidField('');setAttemptedStep(step);
  const current=step===1?values():null;
  if(airportOffer&&current&&!validateAirportRoute(current.details))return;
  if(step===1&&!sender&&!structuredOffer&&!new FormData(form.current!).has('payment_methods')){
   setValidation(`${c.payments}: ${t.meda_invalid}`);
   form.current?.querySelector<HTMLInputElement>('[name=payment_methods]')?.focus();return;
  }
  const stepFields=form.current?.querySelector(`[data-step="${step}"]`);
  const invalid=Array.from(stepFields?.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select')??[]).find(field=>!field.checkValidity());
  if(invalid){setValidation(t.meda_invalid);setInvalidField(invalid.name);invalid.closest('details')?.setAttribute('open','');invalid.focus();invalid.reportValidity();return;}
  if(step===0&&!category){setValidation(s.chooseCategory);form.current?.querySelector<HTMLInputElement>('[name=transport]')?.focus();return;}
  if(step===0&&!sender){
   const data=new FormData(form.current!),get=(name:string)=>String(data.get(name)??'');
   if(airport){if(!airportInfo||!arrivalAirportInfo){setValidation(o.searchAirport);return;}if(Boolean(get('final_destination_city'))!==Boolean(finalCountry)){setValidation(o.finalDestination);return;}}
   if(airportOffer){
    const details=values().details;
    if(!validateAirportRoute(details))return;
    setAirportRoute(details);
   }
   const dateError=containerOffer?get('collection_from')>get('collection_to')?['collection_to',c.collectionTo]:get('collection_to')>get('journey_date')?['journey_date',o.plannedDeparture]:get('arrival_to')&&!get('arrival_from')?['arrival_from',o.arrivalFrom]:get('arrival_from')&&get('arrival_from')<get('journey_date')?['arrival_from',o.arrivalFrom]:get('arrival_to')&&get('arrival_to')<get('arrival_from')?['arrival_to',o.arrivalTo]:null:null;
   if(dateError){const [name,label]=dateError;setInvalidField(name);setValidation(`${label}: ${name==='arrival_from'&&!get('arrival_from')?o.arrivalStartRequired:name==='arrival_to'?o.arrivalOrder:o.dateOrder}`);form.current?.querySelector<HTMLInputElement>(`[name=${name}]`)?.focus();return;}
   if(containerOffer)setContainerRoute(values());
  }
  if(airport&&sender&&step===1&&(!airportInfo||airportInfo.country!==from)){setValidation(c.airportSelect);form.current?.querySelector<HTMLSelectElement>('[name=departure_airport_code]')?.focus();return;}
  if(step===1&&sender){
   const fields=dimensionKeys.map(name=>form.current?.querySelector<HTMLInputElement>(`[name=${name}]`));
   if(fields.some(field=>field?.value)&&fields.some(field=>!field?.value)){
    setValidation(s.completeDimensions);fields.find(field=>!field?.value)?.focus();return;
   }
  }
  if(step===0&&(sender||structuredOffer||containerOffer)){
   const data=new FormData(form.current!);
   const fromName=form.current?.querySelector<HTMLInputElement>('#meda-from-country')?.value||from;
   const toName=form.current?.querySelector<HTMLInputElement>('#meda-to-country')?.value||to;
   setRouteSummary(`${data.get('origin_city')}, ${fromName} → ${data.get('destination_city')}, ${toName}`);
  }
  if(current){
   if(containerOffer&&!legacyContainer){
    if(!current.details.container_terms?.accepted_goods?.length){
     setValidation(k.goodsRequired);form.current?.querySelector<HTMLInputElement>('[name=container_goods]')?.focus();return;
    }
    const incomplete=cartons.findIndex(row=>!row.name?.trim()||!row.length_cm||!row.width_cm||!row.height_cm||!(Number(row.price)>0));
    if(incomplete!==-1){
     setValidation(k.cartonNeedsUpdate);form.current?.querySelectorAll<HTMLButtonElement>('.meda-container-carton-card button:first-child')[incomplete]?.focus();return;
    }
    if(!cartons.length&&!bulky&&!legacyContainerRate){setValidation(k.pricingRequired);return;}
   }else if(legacyContainer&&!cartons.length){setValidation(k.legacyCartonRequired);return;}
   if(structuredOffer){
    const deadline=current.details.luggage_handover_local;
    const date=current.details.journey_date??initialJourneyDate;
    const time=current.details.journey_time??(current.departure_at?initialJourneyTime:'');
    const normalizeTime=(value:string)=>value.length===5?`${value}:00`:value;
    const lateDeadline=deadline&&(time
     ?`${deadline.slice(0,11)}${normalizeTime(deadline.slice(11))}`>=`${date}T${normalizeTime(time)}`
     :deadline.slice(0,10)>=date);
    const invalid=(!current.details.accepted_objects?.length&&['accepted_objects',l.chooseGoods])
     ||(pricingMode!=='free'&&!current.details.payment_methods?.length&&['payment_methods',l.choosePayment])
     ||(luggageOffer&&!current.details.handover_modes?.length&&['handover_modes',l.chooseHandover])
     ||(deadline&&isMedaLuggageDeadlineUnclear(deadline,nonAirZone)&&['luggage_handover_local',l.deadlineClockChange])
     ||(lateDeadline&&['luggage_handover_local',l.deadlineOrder]);
    if(invalid){const [field,message]=invalid;setValidation(message);form.current?.querySelector<HTMLInputElement>(`[name=${field}]`)?.focus();return;}
   }
   if(!sender&&category){
    const kind=c[category],date=current.details.journey_date??current.details.departure_local?.slice(0,10)??(current.departure_at?initialJourneyDate:'');
    const firstCarton=current.details.cartons?.[0];
    const capacity=containerOffer&&!firstCarton?(bulky?c.quote:legacyContainerRate?`${current.price} ${current.currency} / ${current.price_basis==='m3'?t.m3:t.kg}`:''):firstCarton?`${firstCarton.length_cm} × ${firstCarton.width_cm} × ${firstCarton.height_cm} cm${cartons.length>1?` (+${cartons.length-1})`:''}`:`${current.capacity} kg`;
    const destination=current.details.final_destination_city||current.destination_city;
    const suffix=` · ${date?medaCivilDate(date,locale)+' · ':''}${capacity}`;
    const cityLimit=Math.floor((120-kind.length-suffix.length-6)/2);
    const shorten=(city:string)=>city.length<=cityLimit?city:city.slice(0,cityLimit-1).trimEnd()+'…';
    setGeneratedTitle(`${kind} · ${shorten(current.origin_city)} → ${shorten(destination)}${suffix}`);
   }
   setReview(current);setDeclared(false);
  }setAttemptedStep(null);setStep(Math.min(2,step+1));}
 async function saveDraft(){
  if(busy||uploading)return;
  if(!category){setValidation(s.chooseCategory);return;}
  setValidation('');
  if(await onSave(values(),operation.current,false)==='airport-expired'){
   setValidation(o.airportExpired);
   setStep(0);
  }
 }
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy||uploading)return;if(step<2){next();return;}const publish=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='publish';
  const current=values();
  if(airportOffer&&(publish||providerPublicEdit)&&!validateAirportRoute(current.details))return;
  if((publish||providerPublicEdit)&&!sender){
   const title=form.current?.querySelector<HTMLInputElement>('[name=title]');
   if(title&&(!title.reportValidity()||title.value.trim().length<3)){setValidation(r.titleMissing);title.focus();return;}
  }
  if(publish&&sender&&!photosReady){setValidation(s.photosRequired);return;}
  if(!declared&&(publish||initial?.status==='published')){setValidation(r.declarationRequired);return;}
  const result=await onSave(current,operation.current,publish,declared&&category?{accepted:true,version:1,category}:undefined);
  if(result==='airport-expired'){setValidation(o.airportExpired);setStep(0);}
 }

 const route=(departure:boolean)=> {
  const name=departure?'from':'to',id=`meda-${name}-country`;
  return <>
   <div className="meda-country-field"><label htmlFor={id}>{departure?t.fromCountry:t.toCountry}</label>
    <RegistrationCountry id={id} value={departure?from:to} onChange={departure?value=>{setFrom(value);if(value&&airportInfo&&airportInfo.country!==value)setAirportCode('');}:setTo} locale={locale} required/>
   </div>
   {input(departure?'origin_city':'destination_city',departure?t.fromCity:t.toCity,true,100,departure?initial?.origin_city:initial?.destination_city)}
  </>;
 };
 const airportSelect=field(sender?s.currentAirport:c.airportSelect,<select name="departure_airport_code" required value={airportCode} onChange={e=>{
  const code=e.target.value,a=airports.find(item=>item.code===code);
  setAirportCode(code);
  if(a){
   setFrom(a.country);
   const city=form.current?.elements.namedItem('origin_city') as HTMLInputElement|null;
   if(city&&!city.value)city.value=a.city;
  }
 }}><option value="">{c.airportSelect}</option>{airports.filter(a=>!from||a.country===from).map(a=><option key={a.code} value={a.code}>{a.code} · {a.name} ({a.city})</option>)}</select>);
 const offerAirport=(arrival:boolean)=>{const query=arrival?arrivalQuery:airportQuery,selected=arrival?(arrivalAirportInfo?.code??arrivalAirportCode):(airportInfo?.code??airportCode),setSelected=arrival?setArrivalAirportCode:setAirportCode;
  return <div className="meda-airport-picker"><label>{arrival?o.arrivalAirport:o.departureAirport}<input type="search" value={query} placeholder={o.searchAirport} onChange={event=>arrival?setArrivalQuery(event.target.value):setAirportQuery(event.target.value)}/></label><label>{arrival?o.arrivalAirport:o.departureAirport}<select required value={selected} onChange={event=>setSelected(event.target.value)}><option value="">{(arrival?d.arrival_airport:d.departure_airport)||o.searchAirport}</option>{airports.filter(a=>a.code===selected||`${a.name} ${a.city} ${a.code}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())).map(a=><option key={a.code} value={a.code}>{a.code} · {a.name} ({a.city}, {a.country})</option>)}</select></label></div>;};
 const airportLoadError=airportError&&<p role="alert">{c.airportUnavailable} <button type="button" onClick={()=>setAirportAttempt(v=>v+1)}>{t.retry}</button></p>;
 const airWarning=<aside className="meda-warning meda-sender-warning"><strong>{s.warningTitle}</strong><p>{s.warning}</p></aside>;
 const airportRouteFacts=(details:MedaDetails,showUrgency:boolean)=>{
  const local=(value?:string)=>value?`${medaCivilDate(value,locale)} · ${value.slice(11)}`:'';
  return <dl className="meda-airport-route-facts">
   <dt>{o.departureAirport}</dt><dd>{details.departure_airport_code} · {details.departure_airport}</dd>
   <dt>{o.arrivalAirport}</dt><dd>{details.arrival_airport_code} · {details.arrival_airport}</dd>
   <dt>{o.flightTime}</dt><dd>{local(details.departure_local)} · {details.timezone}</dd>
   <dt className="meda-airport-deadline">{o.handover}</dt><dd className="meda-airport-deadline">{local(details.handover_local)} · {details.timezone}
    {showUrgency&&<MedaAirportUrgency deadline={airportHandoverInstant(details)??NaN} locale={locale}/>}
   </dd>
  </dl>;
 };
 const offerAirWarning=<aside className="meda-warning meda-form-wide"><strong>{s.warningTitle}</strong><p>{o.airWarning}</p></aside>;
 const familyInitial=Array.from(identity?.family_name??'')[0];
 const providerName=identity?.first_name?`${identity.first_name}${familyInitial?` ${familyInitial}.`:''}`:initial?.publisher_profile?.display_name;
 const recapTitle=<label className="meda-offer-title">{o.reviewTitle}
  <input name="title" required minLength={3} maxLength={120} value={offerTitle??generatedTitle} onChange={event=>setOfferTitle(event.currentTarget.value)}/>
 </label>;
 const changeStep=(nextStep:number)=>{setValidation('');setInvalidField('');setAttemptedStep(null);if(nextStep<2)setDeclared(false);setStep(nextStep);};
 return <><WenzeLeaveDialog locale={locale} title={sender?undefined:o.leave} onSave={async()=>{if(!onSaveDraftStay||!category||uploading)throw new Error('draft unavailable');await onSaveDraftStay(values(),operation.current);operation.current=crypto.randomUUID();initialSnapshot.current=snapshot();setDirty(false);}}/><form ref={form} className="meda-panel meda-form meda-publication-form" data-attempted={attemptedStep===step?'true':undefined} noValidate onFocus={event=>{lastField.current=event.target;}} onChange={event=>{setChangeToken(v=>v+1);if(event.target instanceof HTMLInputElement&&event.target.name===invalidField){setInvalidField('');setValidation('');}if(!(event.target instanceof HTMLInputElement&&event.target.name==='declaration'))setDeclared(false);}} onSubmit={e=>void submit(e)}><header className="meda-publication-header"><div><h2>{sender?s.title:o.title}</h2>{category&&<p><strong>{sender?s[category]:c[category]}</strong>{routeSummary&&` · ${routeSummary}`}</p>}</div>{category&&<Image src={categoryArt[category]} alt="" width={420} height={190} priority/>}</header><ol className="meda-form-steps">{[publication.route,sender?publication.parcel:publication.details,publication.review].map((label,index)=><li key={label} aria-current={step===index?'step' :undefined} tabIndex={-1}><span aria-hidden="true">{index<step?'✓':index+1}</span>{label}</li>)}</ol><fieldset disabled={busy}>
 <div className="meda-form-grid" data-step="0" hidden={step!==0}>
  <fieldset className="meda-intentions meda-form-wide" disabled={Boolean(initial&&initial.status!=='draft')}><legend>{c.intention}</legend>{(['request','offer'] as const).map(k=><label className="meda-choice" key={k}><input type="radio" name="intention" checked={side===k} onChange={()=>setSide(k)}/>{c[k]}</label>)}</fieldset>
  <fieldset className={`meda-intentions meda-form-wide${sender?' meda-sender-categories':' meda-offer-categories'}`} disabled={Boolean(initial&&initial.status!=='draft')}><legend>{sender?c.transport:o.transport}</legend>{(['luggage','airport','container'] as const).map(k=><label className="meda-choice" key={k}><input type="radio" name="transport" value={k} checked={category===k} onChange={()=>{setCategory(k);if(k==='airport')setAirportVisited(true);}}/><Image src={categoryArt[k]} alt="" width={64} height={48}/><strong>{sender?s[k]:c[k]}</strong>{!sender&&<small>{k==='luggage'?o.luggageHelp:k==='airport'?o.airportHelp:o.containerHelp}</small>}</label>)}</fieldset>
 {containerOffer&&<p className="meda-form-wide"><strong>{c.containerOffer}</strong></p>}
  {sender?<>
  <fieldset className="meda-sender-route"><legend>{s.origin}</legend>{route(true)}</fieldset>
  <fieldset className="meda-sender-route"><legend>{s.destination}</legend>{route(false)}</fieldset>
  </>:airport?<>{offerAirport(false)}{offerAirport(true)}{airportLoadError}</>:category?<>{route(true)}{route(false)}</>:null}
  {!sender&&airport&&<>
  {airportTime('departure_local',o.flightTime,d.departure_local||localMedaDate(initial?.departure_at,zone),d.departure_fold)}
  {airportTime('handover_local',o.handover,d.handover_local||localMedaDate(initial?.deadline_at,zone),d.handover_fold)}
 <p className="meda-hint">{c.airportZone} {zone}</p>
  {input('final_destination_city',o.finalDestination,false,100,d.final_destination_city)}
  <div className="meda-country-field"><label htmlFor="meda-final-country">{o.finalDestination}</label><RegistrationCountry id="meda-final-country" value={finalCountry} onChange={setFinalCountry} locale={locale}/></div>
 {input('airline',`${x.airline} (${c.optional})`,false,100,d.airline)}
  {input('flight',`${x.flight} (${c.optional})`,false,30,d.flight)}<aside className="meda-warning meda-form-wide"><strong>{s.warningTitle}</strong><p>{o.airWarning}</p></aside></>}
  {!sender&&category&&!airport&&<>{dateField('journey_date',containerOffer?o.plannedDeparture:o.journeyDate,true,initialJourneyDate)}{!containerOffer&&<>{field(o.journeyTime,<input name="journey_time" type="time" step="any" defaultValue={initialJourneyTime}/>)}{input('airline',`${x.airline} (${c.optional})`,false,100,d.airline)}{input('flight',`${x.flight} (${c.optional})`,false,30,d.flight)}<aside className="meda-warning meda-form-wide"><strong>{s.warningTitle}</strong><p>{o.airWarning}</p></aside></>}</>}
  {containerOffer&&<>
   {legacyContainer?<>
    {containerMode('collection_mode',c.collectionMode,['pickup','dropoff','both'],d.collection_mode)}
    {input('collection_area',o.collectionArea,true,150,d.collection_area)}
   </>:<ContainerCollection locale={locale} details={d}/>}
   {dateField('collection_from',c.collectionFrom,true,d.collection_from??'')}
   {dateField('collection_to',c.collectionTo,true,d.collection_to??'')}
   {dateField('arrival_from',o.arrivalFrom,false,initialArrivalFrom)}
   {dateField('arrival_to',o.arrivalTo,false,initialArrivalTo)}
  </>}
 </div>
 <div className="meda-form-grid" data-step="1" hidden={step!==1}>
 {sender?<>
  <div className="meda-sender-route-summary meda-form-wide">
   {routeSummary}
   <button type="button" onClick={()=>changeStep(0)}>{s.editRoute}</button>
  </div>
  {category!=='container'&&category&&airWarning}
  {input('title',c.objectName,true,120,initial?.title)}
  {field(container?s.merchandise:s.description,<textarea name="contents" required minLength={3} maxLength={1500} rows={3}
    value={objects.contents} onChange={event=>{
     const contents=event.currentTarget.value;
     setObjects(current=>({...current,contents,actual_contents_confirmed:false}));
    }}/>)}
  {field(x.weight,<input name="weight_kg" type="number" required={!container} min="0.001" max="1000000" step="0.001" defaultValue={objects.weight_kg??''}/>)}
  {field(s.quantity,<input name="packages" type="number" required min="1" max="10000" step="1" defaultValue={objects.packages??''}/>)}
  <fieldset className="meda-sender-dimensions meda-form-wide">
   <legend>{s.dimensions}</legend>
   {dimensionKeys.map((key,index)=><label key={key}>{[c.length,c.width,c.height][index]}
    <input name={key} type="number" min="0.01" max="10000" step="0.01" defaultValue={dimensions?.[key]??''}/>
   </label>)}
   {!dimensions&&objects.dimensions_cm&&input('legacy_dimensions',s.legacyDimensions,false,200,objects.dimensions_cm)}
  </fieldset>
  <label hidden={!container}>{s.volume}<input name="volume_m3" type="number" min="0.001" max="1000000" step="0.001" disabled={!container} defaultValue={objects.volume_m3??''}/></label>
  {airportVisited&&<fieldset className="meda-sender-timing meda-form-wide" hidden={!airport} disabled={!airport}>
   {airportSelect}{airportLoadError}
   {input('arrival_airport',s.arrivalAirport,false,100,d.arrival_airport)}
   {airportTime('departure_local',s.arrivalTime,d.departure_local||localMedaDate(initial?.category==='airport'?initial.departure_at:null,zone),d.departure_fold)}
   <p className="meda-hint">{s.airportZone} {zone}</p>
   {input('airline',`${x.airline} (${c.optional})`,false,100,d.airline)}
   <label className="meda-choice meda-form-wide"><input type="checkbox" name="already_at_airport" defaultChecked={d.already_at_airport}/>{c.already}</label>
  </fieldset>}
  <fieldset className="meda-sender-timing meda-form-wide" hidden={airport} disabled={airport}>
   <label className="meda-choice"><input type="checkbox" checked={flexible} onChange={e=>setFlexible(e.target.checked)}/>{c.flexible}</label>
   <label hidden={flexible}>{container?s.shipmentDate:s.desiredDate}
    <input type="date" name="desired_date" required={!flexible} disabled={flexible} defaultValue={d.desired_date??''}/>
   </label>
  </fieldset>
  {field(s.budget,<input name="budget" type="number" min="0" max="1000000000" step="0.01" placeholder={s.discuss} defaultValue={initial?.price??''}/>)}
  {currency('budget_currency',initial?.currency)}
  <ListingPhotos locale={locale} binding={binding} photos={objects.photos} confirmed={objects.actual_contents_confirmed===true} call={call} photoCache={photoCache.current}
   onChange={photos=>{setObjects(current=>({...current,photos,actual_contents_confirmed:false}));setDirty(true);}}
   onConfirm={actual_contents_confirmed=>setObjects(current=>({...current,actual_contents_confirmed}))} onBusy={setUploading}/>
 </>:structuredOffer?<>
  <div className={`meda-sender-route-summary meda-form-wide${airportOffer?' meda-airport-route-card':''}`}>
   {airportOffer?(airportRoute&&airportRouteFacts(airportRoute,step===1)):routeSummary}
   <button type="button" onClick={()=>changeStep(0)}>{s.editRoute}</button>
  </div>
  {offerAirWarning}
  {luggageOffer&&<fieldset className="meda-baggage-options meda-form-wide"><legend>{publication.availableBaggage}</legend><p className="meda-hint">{publication.baggageHelp}</p><div className="meda-illustrated-grid">{baggageTypes.map(item=><label className="meda-illustrated-choice" key={item.key}><input type="checkbox" name="baggage_types" value={item.key} defaultChecked={d.baggage_types?.includes(item.key)}/><Image src={item.image} alt="" width={200} height={160}/><strong>{publication[item.key]}</strong></label>)}</div></fieldset>}
  {field(publication.capacity,<input name="capacity" type="number" required min="0.001" max="1000000" step="0.001" defaultValue={initial?.capacity??''}/>)}
  {luggageOffer&&field(publication.maxParcelWeight,<input name="max_weight_kg" type="number" min="0.001" max="1000000" step="0.001" defaultValue={d.max_weight_kg??''}/>)}
  <details className="meda-luggage-dimensions meda-form-wide">
   <summary>{c.sizeLimits}</summary>
   <div>{dimensionKeys.map((key,index)=><label key={key}>{[c.length,c.width,c.height][index]}
    <input name={`size_${key}`} type="number" min="0.01" max="10000" step="0.01" defaultValue={d.size_dimensions?.[key]??''}/>
   </label>)}</div>
  </details>
  <fieldset className="meda-choice-group"><legend>{l.pricing}</legend>
   {(['paid','negotiable','free'] as const).map(mode=><label className="meda-choice" key={mode}>
    <input name="pricing_mode" type="radio" value={mode} checked={pricingMode===mode} onChange={()=>{
     setPricingMode(mode);
     if(mode==='free')setPaymentReset(reset=>reset+1);
    }}/>{mode==='paid'?l.paid:mode==='negotiable'?t.negotiable:c.free}
   </label>)}
  </fieldset>
  <fieldset className="meda-luggage-price meda-form-wide" hidden={pricingMode!=='paid'} disabled={pricingMode!=='paid'} key={paymentReset}>
   {field(l.amount,<input name="price" type="number" required min="0.01" max="1000000000" step="0.01" defaultValue={paymentCleared?'':initial?.price??''}/>)}
   {currency('currency',paymentCleared?null:initial?.currency)}
   {field(t.basis,<select name="luggage_price_basis" required defaultValue={!paymentCleared&&unsupportedAirportBasis?'':!paymentCleared&&initial?.price_basis==='package'?'package':'kg'}><option value="" disabled>{t.basis}</option><option value="kg">{l.perKg}</option><option value="package">{l.perPackage}</option></select>)}
  </fieldset>
  <fieldset className="meda-choice-group"><legend>{c.accepted}</legend>
   {luggageGoods.map(kind=><label className="meda-choice" key={kind}>
    {kind==='other'?<input type="checkbox" name="accepted_objects" value={kind} checked={otherGoods} onChange={event=>setOtherGoods(event.target.checked)}/>:<input type="checkbox" name="accepted_objects" value={kind} defaultChecked={(storedLuggageOffer||storedAirportOffer)&&d.accepted_objects?.includes(kind)}/>}
    {kind==='other'?c.other:l[kind]}
   </label>)}
   <label className="meda-form-wide" hidden={!otherGoods}>{l.otherGoods}<input name="other_goods" disabled={!otherGoods} maxLength={120} defaultValue={d.other_goods??''}/></label>
  </fieldset>
  <details className="meda-form-wide meda-publication-optional"><summary>{publication.optionalInformation}</summary>
   {text('restrictions',`${c.restrictions} (${c.optional})`,false,d.restrictions,300)}
   {text('conditions',l.conditions,false,d.conditions,300)}
  </details>
  {pricingMode!=='free'&&<>
   <fieldset className="meda-choice-group"><legend>{c.payments}</legend>{(['cash','mobile_money','bank_transfer','other'] as const).map(kind=><label className="meda-choice" key={kind}>
    <input type="checkbox" name="payment_methods" value={kind} defaultChecked={!paymentCleared&&d.payment_methods?.includes(kind)}/>{c[kind]}
   </label>)}</fieldset>
   {field(c.timing,<select name="payment_timing" required defaultValue={!paymentCleared&&d.payment_timing&&['handover','destination','agree'].includes(d.payment_timing)?d.payment_timing:''}>
    <option value="" disabled>{c.timing}</option><option value="handover">{l.handoverPayment}</option><option value="destination">{l.destinationPayment}</option><option value="agree">{l.agreePayment}</option>
   </select>)}
   <p className="meda-hint">{t.payment}</p>
  </>}
  {airportOffer?<label className="meda-choice meda-form-wide"><input type="checkbox" name="handover_modes" value="at_destination" defaultChecked={d.handover_modes?.includes('at_destination')}/>{o.airportDestinationHandover}</label>:<fieldset className="meda-choice-group"><legend>{l.handover}</legend>
   {luggageHandovers.map(mode=><label className="meda-choice" key={mode}>
    {mode==='before_departure'?<input type="checkbox" name="handover_modes" value={mode} checked={beforeDeparture} onChange={event=>setBeforeDeparture(event.target.checked)}/>:<input type="checkbox" name="handover_modes" value={mode} defaultChecked={d.handover_modes?.includes(mode)}/>}
    {l[mode]}
   </label>)}
   <label className="meda-form-wide" hidden={!beforeDeparture}>{l.deadline}<input name="luggage_handover_local" type="datetime-local" disabled={!beforeDeparture} defaultValue={luggageDeadlineInput}/></label>
   <p className="meda-hint meda-form-wide">{l.handoverHelp}</p>
  </fieldset>}
  {field(publication.destinationHandover,<select name="destination_mode" defaultValue={d.destination_mode??'agree'}>{(['collection','delivery','both','agree'] as const).map(key=><option key={key} value={key}>{publication[key==='collection'?'pickup':key]}</option>)}</select>)}
  <p className="meda-hint">{publication.destinationHint}</p>
  <p className="meda-hint">{l.identity}</p>
  <details className="meda-form-wide meda-publication-optional"><summary>{publication.offerPhotos}</summary><ListingPhotos locale={locale} binding={binding} photos={luggagePhotos} call={call} photoCache={photoCache.current} onChange={setLuggagePhotos} onBusy={setUploading}/></details>
 </>:<>
 {!container&&<>{field(`${t.capacity} (kg)`,<input name="capacity" type="number" required min="0.001" max="1000000" step="0.001" defaultValue={initial?.capacity??''}/>)}{input('size_limits',c.sizeLimits,false,200,d.size_limits)}</>}
 {containerOffer?<>
  {containerRoute&&<section className="meda-sender-route-summary">
   <div><strong>{containerRoute.origin_city} → {containerRoute.destination_city}</strong>
    <p>{c.collectionFrom} {medaCivilDate(containerRoute.details.collection_from??'',locale)} · {c.collectionTo} {medaCivilDate(containerRoute.details.collection_to??'',locale)}</p>
    <p>{o.plannedDeparture} · {medaCivilDate(containerRoute.details.journey_date??initialJourneyDate,locale)}</p>
   </div>
   <button type="button" onClick={()=>changeStep(0)}>{r.editRoute}</button>
  </section>}
  <aside className="meda-warning meda-form-wide"><strong>{k.safetyTitle}</strong><p>{k.safety}</p></aside>
  <ContainerCartons locale={locale} cartons={cartons} onChange={setCartons} currencies={medaCurrencies} legacy={legacyContainer}/>
  {legacyContainerRate&&<p><strong>{initial.price} {initial.currency} / {initial.price_basis==='m3'?t.m3:t.kg}</strong></p>}
  <label className="meda-choice"><input type="checkbox" checked={bulky} onChange={e=>setBulky(e.target.checked)}/>{k.quote}</label>
  {bulky&&(legacyContainer||d.bulky?.basis&&d.bulky.basis!=='quote')&&<>
   {field(c.bulky,<select value={bulkyBasis} onChange={e=>setBulkyBasis(e.target.value as typeof bulkyBasis)}>
    {(['object','m3','quote'] as const).map(key=><option value={key} key={key}>{c[key]}</option>)}
   </select>)}
   {bulkyBasis!=='quote'&&<>{field(t.price,<input name="bulky_price" required type="number" min={legacyContainer?'0':'.01'} max="1000000000" step=".01" defaultValue={d.bulky?.price??''}/>)}{currency('bulky_currency',d.bulky?.currency)}</>}
  </>}
  {legacyContainer?<>
   {text('accepted_goods',c.accepted,true,d.accepted_goods??initial?.description,1000)}
   {containerMode('destination_mode',c.destinationMode,['collection','delivery','both'],d.destination_mode)}
   {text('destination_charges',c.destinationCharges,true,d.destination_charges,1000)}
   {text('payment_timing',c.timing,true,d.payment_timing,1000)}
   {text('included_costs',c.included,true,d.included_costs,1000)}
   {text('excluded_costs',c.excluded,true,d.excluded_costs,1000)}
  </>:<ContainerConditions locale={locale} details={d} currencies={medaCurrencies}/>}
  <details className="meda-form-wide meda-publication-optional"><summary>{publication.optionalInformation}</summary>
   {text('restrictions',c.restrictions,false,d.restrictions,legacyContainer?1500:500)}
   <ListingPhotos locale={locale} binding={binding} photos={luggagePhotos} call={call} photoCache={photoCache.current}
    onChange={setLuggagePhotos} onBusy={setUploading} containerOffer/>
  </details>
 </>:<>
  {text('accepted_goods',c.accepted,true,d.accepted_goods??initial?.description)}
  {text('restrictions',c.restrictions,false,d.restrictions)}
  <><label className="meda-choice"><input type="checkbox" checked={free} onChange={e=>setFree(e.target.checked)}/>{c.free}</label>{!free&&<>{field(t.basis,<select value={basis} onChange={e=>setBasis(e.target.value as typeof basis)}>{['kg','total'].map(k=><option key={k} value={k}>{x[k]??t[k as keyof typeof t]}</option>)}</select>)}{basis!=='discuss'&&field(t.price,<input name="price" type="number" required min="0.01" max="1000000000" step="0.01" defaultValue={initial?.price??''}/>)}</>}{currency('currency',initial?.currency)}</>
  {text('payment_timing',c.timing,true,d.payment_timing)}{text('included_costs',c.included,false,d.included_costs)}{text('excluded_costs',c.excluded,false,d.excluded_costs)}
 </>}
 <fieldset className="meda-choice-group"><legend>{c.payments}</legend>{(['cash','bank_transfer','mobile_money','other'] as const).map(key=><label className="meda-choice" key={key}><input type="checkbox" name="payment_methods" value={key} defaultChecked={d.payment_methods?.includes(key)}/>{c[key]}</label>)}</fieldset>
 <p className="meda-hint">{t.payment}</p>
 </>}
 <p className="meda-hint">{t.privacy}</p>
 </div>
 <div className="meda-form-review" data-step="2" hidden={step!==2}>
  {!sender&&(!review||!category?recapTitle:<MedaProviderRecap locale={locale} category={category} offer={review}
   title={recapTitle}
   identity={<div className="meda-review-identity">
    {identity?.photo&&<CurrentPhoto binding={binding}/>}
    <span>{providerName&&<strong>{providerName}</strong>}
    <small>{t.offer}</small></span>
   </div>}
   airportRoute={airportOffer?airportRouteFacts(review.details,step===2):undefined}
   photos={review.details.objects.photos.length>0&&<div className="meda-review-photos">
    {review.details.objects.photos.map(ref=><MedaPhoto key={ref} locale={locale} reference={ref} binding={binding} shared={photoCache.current}/>)}
   </div>}
   displayDate={value=>medaCivilDate(medaLocalDateInput(value,review.details.timezone),locale)}
   onEditRoute={()=>changeStep(0)} onEditTerms={()=>changeStep(1)}
  />)}
  {sender&&review&&category&&<div>
   <h3>{r.yourListing}</h3>
   <div className="meda-review-identity"><CurrentPhoto binding={binding}/><span><strong>{identity?.first_name?`${identity.first_name} ${identity.family_name?.[0]??''}.`:initial?.publisher_profile?.display_name??r.identity}</strong><small>{c[side]} · {s[category]}</small></span></div>
   <h4>{review.title}</h4>
   {review.details.objects.photos.length>0&&<div className="meda-review-photos">{review.details.objects.photos.map(ref=><MedaPhoto key={ref} locale={locale} reference={ref} binding={binding} shared={photoCache.current}/>)}</div>}
   <div className="meda-review-row"><p>{`${review.origin_city}, ${review.origin_country} → ${review.destination_city}, ${review.destination_country}`}</p><button type="button" onClick={()=>changeStep(0)}>{r.editRoute}</button></div>
   <p>{review.details.departure_local?`${review.details.departure_local.replace('T',' ')} · ${zone}`:review.details.desired_date??c.flexible}</p>
   {airport&&<p>{review.details.departure_airport}{review.details.arrival_airport&&` → ${review.details.arrival_airport}`}{review.details.airline&&` · ${review.details.airline}`}</p>}
   {review.details.already_at_airport&&<strong>{c.urgent}</strong>}
   <div className="meda-review-row"><p><strong>{r.content}</strong><br/>{review.description}</p><button type="button" onClick={()=>changeStep(1)}>{r.editParcel}</button></div>
   <dl className="meda-sender-review-facts">
    {review.details.objects.weight_kg&&<><dt>{x.weight}</dt><dd>{review.details.objects.weight_kg} kg</dd></>}
    <dt>{s.quantity}</dt><dd>{review.details.objects.packages}</dd>
    {review.details.objects.dimensions_cm&&<><dt>{s.dimensions}</dt><dd>{review.details.objects.dimensions_cm}</dd></>}
    {review.details.objects.volume_m3&&<><dt>{s.volume}</dt><dd>{review.details.objects.volume_m3} m³</dd></>}
    <dt>{x.photos}</dt><dd>{objects.photos.length}</dd>
   </dl>
   {review.price!==null?<p><strong>{review.price} {review.currency}</strong></p>:<p>{r.priceDiscuss}</p>}
  </div>}
  {!sender&&<div className="meda-review-message">
   <label htmlFor={providerMessageId}>{p.message}</label>
   <textarea id={providerMessageId} value={senderMessage} maxLength={500} rows={3}
    aria-describedby={`${providerMessageId}-hint`} onChange={event=>setSenderMessage(event.currentTarget.value)}/>
   <small id={`${providerMessageId}-hint`} aria-live="off">{senderMessage.length} / 500 · {r.messageHint}</small>
  </div>}
  {sender&&<label className="meda-review-message">{r.message}<textarea value={carrierMessage} maxLength={500} rows={3} onChange={event=>setCarrierMessage(event.currentTarget.value)}/><small>{carrierMessage.length} / 500 · {r.messageHint}</small></label>}
  {category&&<aside className="meda-review-safety">
   <h3>{sender||!container?r.safety:k.safetyTitle}</h3>
   <p>{sender?(container?r.containerSafety:r.airSafety):(container?k.safety:o.airWarning)}</p>
   <label className="meda-choice"><input name="declaration" type="checkbox" checked={declared} onChange={event=>setDeclared(event.currentTarget.checked)}/>
    {sender?r.declaration:container?p.containerDeclaration:p.airDeclaration}
   </label>
  </aside>}
  <p className="meda-hint">{sender?r.publicPreview:p.preview}</p>
  {sender&&!photosReady&&<p className="meda-hint">{s.photosRequired}</p>}
  {!providerPublicEdit&&<p className="meda-hint">{t.draftNote}</p>}
  <div className="meda-form-submit">
   <button className="button button-primary" type="submit" value={providerPublicEdit?'update':'publish'} disabled={uploading||!declared||sender&&!photosReady}>
    {providerPublicEdit?p.saveChanges:t.publish}
   </button>
   {!providerPublicEdit&&<button className="button button-secondary" type="submit" disabled={uploading||Boolean(sender&&initial?.status==='published'&&!declared)}>
    {sender?r.saveDraft:providerSaveLabel}
   </button>}
  </div>
 </div>
 {(sender||structuredOffer||containerOffer)&&dirty&&initial&&['published','paused'].includes(initial.status)&&(sender?objects.photos:luggagePhotos).some(ref=>d.objects?.photos.includes(ref))&&<p className="meda-hint">{sender?o.copyPhotoNotice:l.copyPhoto}</p>}
 {validation&&<p className="meda-form-error" role="alert">{validation}</p>}<div className="meda-actions">{step>0?<button type="button" className="meda-action-back" onClick={()=>changeStep(step-1)}>{t.previous}</button>:<button type="button" className="meda-action-back" onClick={()=>void leaveWork().then(ok=>{if(ok)onCancel();})}>{t.cancel}</button>}{(sender||structuredOffer||containerOffer)&&step<2&&(!initial||initial.status==='draft')&&<button type="button" className="meda-action-draft" disabled={uploading||!category} onClick={()=>void saveDraft()}>{r.saveDraft}</button>}{step<2&&<button type="button" className="button button-primary meda-action-next" disabled={uploading} onClick={next}>{structuredOffer&&step===1?l.next:t.next} <span aria-hidden="true">→</span></button>}</div>
 </fieldset></form></>;
}

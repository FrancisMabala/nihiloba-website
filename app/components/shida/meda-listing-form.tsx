'use client';
import type {SharedPublicProfile} from "../../lib/shared-public-profile";
import {useEffect,useId,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {RegistrationCountry} from './registration-country';
import {medaCopy,type MedaLocale} from '../../lib/meda-copy';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {medaSenderCopy} from '../../lib/meda-sender-copy';
import {medaReviewCopy} from '../../lib/meda-review-copy';
import {useWorkDraft,WenzeLeaveDialog,leaveWork} from '../../lib/wenze-work';
import {MedaPhoto,emptyObjects,type Objects,type MedaCall,type MedaPhotoCache} from './meda-participation';
import {CurrentPhoto,type MedaIdentity} from './meda-identity-gate';
type Dimensions={length_cm:string|number|null;width_cm:string|number|null;height_cm:string|number|null};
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

function SenderPhotos({locale,binding,photos,confirmed,onChange,onConfirm,onBusy,call,photoCache}:{locale:MedaLocale;binding:string;photos:string[];confirmed:boolean;onChange:(photos:string[])=>void;onConfirm:(checked:boolean)=>void;onBusy:(busy:boolean)=>void;call:MedaCall;photoCache:MedaPhotoCache}){
 const t=medaCopy[locale],x=medaParticipationCopy[locale],s=medaSenderCopy[locale],id=useId();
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
    aria-describedby={id} disabled={busy||(!replace&&photos.length>=5)}
    onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value='';choose(file,replace);}}/>
  </label>;
 }
 return <section className="meda-sender-photos">
  <h3>{x.photos}</h3>
  <p id={id}>{s.photoHelp} {x.memberPhotos}</p>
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
  <label className="meda-choice"><input type="checkbox" checked={confirmed} disabled={!photos.length||busy}
   onChange={event=>onConfirm(event.currentTarget.checked)}/>{s.confirmation}</label>
 </section>;
}
export type MedaCarton={length_cm:string|number;width_cm:string|number;height_cm:string|number;price:string|number;currency:string;max_weight_kg:string|number|null;supplied:boolean};
export type MedaDetails={schema_version?:number;objects?:SenderObjects;volume_unknown?:boolean;departure_certainty?:string;arrival_from?:string|null;arrival_to?:string|null;collection_area?:string;handover?:string;max_weight_kg?:string|number|null;accepted_objects?:string[];included_services?:string[];conditions?:string;departure_airport?:string;arrival_airport?:string;airline?:string;flight?:string;timezone?:string;desired_date?:string|null;flexible?:boolean;neighbourhood?:string;already_at_airport?:boolean;departure_airport_code?:string;arrival_airport_code?:string;departure_local?:string;handover_local?:string;departure_fold?:number|null;handover_fold?:number|null;collection_from?:string|null;collection_to?:string|null;collection_mode?:string;cartons?:MedaCarton[];bulky?:{basis:'object'|'m3'|'quote';price:string|number|null;currency:string|null}|null;accepted_goods?:string;restrictions?:string;destination_mode?:string;destination_charges?:string;payment_methods?:string[];payment_timing?:string;included_costs?:string;excluded_costs?:string;size_limits?:string};
export type MedaListing={publisher_profile?:SharedPublicProfile|null;photo_remediation_required?:boolean;declaration_required?:boolean;carrier_message?:string;suspended?:boolean;reference:string;revision?:number;enquiry_count?:number;status:'draft'|'published'|'closed'|'expired'|'paused'|'withdrawn';title:string;side:'offer'|'request';category:'luggage'|'airport'|'container';origin_country:string;origin_city:string;destination_country:string;destination_city:string;departure_at:string|null;deadline_at:string|null;capacity:string|number|null;unit:'kg'|'m3';description:string;price:string|number|null;currency:string|null;price_basis:'kg'|'m3'|'total'|'package'|'discuss'|null;details?:MedaDetails};
type Airport={code:string;name:string;city:string;country:string;timezone:string};
export const medaCurrencies=['CDF','USD','EUR','GBP','CAD','CHF','SEK','ZAR'];
export function localMedaDate(value?:string|null,timezone?:string){if(!value)return '';if(timezone){const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));const get=(type:string)=>parts.find(p=>p.type===type)?.value;return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;}const date=new Date(value);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)}
const carton=():MedaCarton=>({length_cm:'',width_cm:'',height_cm:'',price:'',currency:'USD',max_weight_kg:null,supplied:false});

export function MedaListingForm({locale,initial,identity,initialSide='request',busy,onSave,onCancel,call,binding}:{locale:MedaLocale;initial:MedaListing|null;identity?:MedaIdentity|null;initialSide?:'offer'|'request';busy:boolean;onSave:(values:object,operation:string,publish:boolean,declaration?:{accepted:true;version:1;category:MedaListing['category']})=>Promise<void>;onCancel:()=>void;call:MedaCall;binding:string}){
 const t=medaCopy[locale],x=medaParticipationCopy[locale],c=medaIntentionCopy[locale],s=medaSenderCopy[locale],r=medaReviewCopy[locale],d=initial?.details??{};
 const operation=useRef(crypto.randomUUID()),form=useRef<HTMLFormElement>(null),previousStep=useRef(0),callRef=useRef(call);callRef.current=call;
 const photoCache=useRef<MedaPhotoCache>({urls:new Map(),pending:new Map(),controllers:new Set()});
 useEffect(()=>{const cache=photoCache.current;return()=>{for(const controller of cache.controllers)controller.abort();for(const url of cache.urls.values())URL.revokeObjectURL(url);cache.urls.clear();cache.pending.clear();cache.controllers.clear();};},[]);
 const [validation,setValidation]=useState(''),[dirty,setDirty]=useState(false),[uploading,setUploading]=useState(false),[step,setStep]=useState(0),[category,setCategory]=useState<MedaListing['category']|''>(initial?.category??''),[side,setSide]=useState(initial?.side??initialSide);
 const [from,setFrom]=useState(initial?.origin_country??''),[to,setTo]=useState(initial?.destination_country??''),[basis,setBasis]=useState(initial?.price_basis==='total'?'total':'kg'),[free,setFree]=useState(initial?.price===0||initial?.price==='0'),[objects,setObjects]=useState<SenderObjects>(d.objects??{...emptyObjects,contents:initial?.description??''});
 const [flexible,setFlexible]=useState(d.flexible??(Boolean(initial)&&!d.desired_date)),[airports,setAirports]=useState<Airport[]>([]),[airportCode,setAirportCode]=useState(d.departure_airport_code??''),[airportError,setAirportError]=useState(false),[airportAttempt,setAirportAttempt]=useState(0);
 const [routeSummary,setRouteSummary]=useState(''),[carrierMessage,setCarrierMessage]=useState(initial?.carrier_message??''),[declared,setDeclared]=useState(false);
 const [airportVisited,setAirportVisited]=useState(initial?.category==='airport');
 const [cartons,setCartons]=useState<MedaCarton[]>(d.cartons?.length?d.cartons:[carton()]),[bulky,setBulky]=useState(Boolean(d.bulky)),[bulkyBasis,setBulkyBasis]=useState(d.bulky?.basis??'quote'),[review,setReview]=useState<ReturnType<typeof values>|null>(null);
 const sender=side==='request',airport=category==='airport',container=category==='container',containerOffer=container&&!sender,photosReady=objects.photos.length>0&&objects.actual_contents_confirmed===true;
 const dimensions=objects.dimensions??legacyDimensions(objects.dimensions_cm);
 const airportInfo=airports.find(a=>a.code===airportCode),zone=airportInfo?.timezone??d.timezone;
 useWorkDraft(dirty,t.error);
 useEffect(()=>{if(previousStep.current!==step){form.current?.querySelector<HTMLElement>('[aria-current="step"]')?.focus();previousStep.current=step;}},[step]);
 useEffect(()=>{if(!airport||airports.length)return;let active=true;void callRef.current('airports/').then(value=>{if(active){setAirports((value as unknown as {items:Airport[]}).items);setAirportError(false);}}).catch(()=>{if(active)setAirportError(true);});return()=>{active=false;};},[airport,airportAttempt,airports.length]);
 const field=(label:string,element:ReactNode)=><label>{label}{element}</label>;
 const input=(name:string,label:string,required=false,maxLength=100,initialValue?:string|number|null)=>field(label,<input name={name} required={required} minLength={required?(name==='title'&&sender?1:name.endsWith('_city')?2:3):undefined} maxLength={maxLength} defaultValue={initialValue??''}/>);
 const text=(name:string,label:string,required=false,initialValue?:string)=>field(label,<textarea name={name} required={required} minLength={required?3:undefined} maxLength={1500} rows={3} defaultValue={initialValue??''}/>);
 const select=(name:string,label:string,keys:string[],value?:string)=>field(label,<select name={name} required defaultValue={value&&keys.includes(value)?value:initial?'':keys[0]}><option value="" disabled>{label}</option>{keys.map(k=><option key={k} value={k}>{c[k as keyof typeof c]??x[k]}</option>)}</select>);
 const currency=(name:string,value?:string|null)=>field(t.currency,<select name={name} defaultValue={value??'USD'}>{medaCurrencies.map(k=><option key={k}>{k}</option>)}</select>);
 const datetime=(name:string,label:string,required:boolean,value?:string|null)=>field(label,<input name={name} type="datetime-local" required={required} defaultValue={value??''}/>);
 function values(){
  const f=new FormData(form.current!),get=(key:string)=>String(f.get(key)??''),iso=(key:string)=>get(key)?new Date(get(key)).toISOString():null;
  const price=sender?(get('budget')||null):containerOffer?null:free?'0':basis==='discuss'?null:get('price');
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
  const details:MedaDetails&{objects:SenderObjects}={schema_version:2,objects:sender?parcel:emptyObjects,volume_unknown:(sender&&!volume&&!dimensions)||containerOffer,neighbourhood:sender?d.neighbourhood??'':'',desired_date:sender&&!airport&&!flexible?get('desired_date')||null:null,flexible:sender&&!airport&&flexible,timezone:airport?zone??'UTC':Intl.DateTimeFormat().resolvedOptions().timeZone};
  if(airport)Object.assign(details,{departure_airport_code:airportCode,departure_airport:airportInfo?.name??d.departure_airport??'',arrival_airport:get('arrival_airport'),arrival_airport_code:sender&&get('arrival_airport')===d.arrival_airport?d.arrival_airport_code:undefined,departure_local:get('departure_local'),handover_local:sender?'':get('handover_local'),departure_fold:get('departure_fold')===''?null:Number(get('departure_fold')),handover_fold:get('handover_fold')===''?null:Number(get('handover_fold')),already_at_airport:sender&&f.has('already_at_airport'),airline:get('airline'),flight:sender?d.flight??'':get('flight')});
  if(!sender)Object.assign(details,{accepted_goods:get('accepted_goods'),restrictions:get('restrictions'),size_limits:get('size_limits'),payment_methods:f.getAll('payment_methods').map(String),payment_timing:get('payment_timing'),included_costs:get('included_costs'),excluded_costs:get('excluded_costs')});
  if(containerOffer)Object.assign(details,{collection_area:get('collection_area'),collection_from:get('collection_from')||null,collection_to:get('collection_to')||null,collection_mode:get('collection_mode'),arrival_from:iso('arrival_from'),arrival_to:iso('arrival_to'),cartons,bulky:bulky?{basis:bulkyBasis,price:bulkyBasis==='quote'?null:get('bulky_price'),currency:bulkyBasis==='quote'?null:get('bulky_currency')}:null,destination_mode:get('destination_mode'),destination_charges:get('destination_charges')});
  return {title:get('title'),side,category,origin_country:from,origin_city:get('origin_city'),destination_country:to,destination_city:get('destination_city'),departure_at:sender||airport?null:iso('departure_at'),deadline_at:sender||airport||containerOffer?null:iso('departure_at'),capacity:sender||containerOffer?null:get('capacity'),unit:container?'m3':'kg',description:sender?objects.contents:get('accepted_goods'),price,currency:price===null?null:get(sender?'budget_currency':'currency'),price_basis:price===null?'discuss':sender?'total':free?'total':basis,details,...(sender?{carrier_message:carrierMessage}:{})};
 }
 function next(){if(uploading)return;setValidation('');if(step===1&&!sender&&!new FormData(form.current!).has('payment_methods')){setValidation(`${c.payments}: ${t.meda_invalid}`);form.current?.querySelector<HTMLInputElement>('[name=payment_methods]')?.focus();return;}const current=form.current?.querySelector(`[data-step="${step}"]`);const invalid=Array.from(current?.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select')??[]).find(e=>!e.checkValidity());if(invalid){invalid.reportValidity();return;}if(step===0&&!category){setValidation(s.chooseCategory);form.current?.querySelector<HTMLInputElement>('[name=transport]')?.focus();return;}
  if(airport&&(!sender||step===1)&&(!airportInfo||airportInfo.country!==from)){setValidation(c.airportSelect);form.current?.querySelector<HTMLSelectElement>('[name=departure_airport_code]')?.focus();return;}
  if(step===1&&sender){
   const fields=dimensionKeys.map(name=>form.current?.querySelector<HTMLInputElement>(`[name=${name}]`));
   if(fields.some(field=>field?.value)&&fields.some(field=>!field?.value)){
    setValidation(s.completeDimensions);fields.find(field=>!field?.value)?.focus();return;
   }
  }
  if(step===0&&sender){
   const data=new FormData(form.current!);
   const fromName=form.current?.querySelector<HTMLInputElement>('#meda-from-country')?.value||from;
   const toName=form.current?.querySelector<HTMLInputElement>('#meda-to-country')?.value||to;
   setRouteSummary(`${data.get('origin_city')}, ${fromName} → ${data.get('destination_city')}, ${toName}`);
  }
  if(step===1){setReview(values());setDeclared(false);}setStep(Math.min(2,step+1));}
 async function saveDraft(){if(busy||uploading)return;if(!category){setValidation(s.chooseCategory);return;}setValidation('');await onSave(values(),operation.current,false);}
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy||uploading)return;if(step<2){next();return;}const publish=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='publish';
  if(publish&&sender&&!photosReady){setValidation(s.photosRequired);return;}
  if(sender&&!declared&&(publish||initial?.status==='published')){setValidation(r.declarationRequired);return;}
  await onSave(values(),operation.current,publish,sender&&declared&&category?{accepted:true,version:1,category}:undefined);}
 const fold=(name:string,value?:number|null)=><details className="meda-form-wide"><summary>{c.fold}</summary><p>{c.foldHelp}</p>{field(c.fold,<select name={name} defaultValue={value??''}><option value="">—</option><option value="0">{c.firstClock}</option><option value="1">{c.secondClock}</option></select>)}</details>;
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
 const airportLoadError=airportError&&<p role="alert">{c.airportUnavailable} <button type="button" onClick={()=>setAirportAttempt(v=>v+1)}>{t.retry}</button></p>;
 const airWarning=<aside className="meda-warning meda-sender-warning"><strong>{s.warningTitle}</strong><p>{s.warning}</p></aside>;
 const changeStep=(nextStep:number)=>{setValidation('');if(nextStep<2)setDeclared(false);setStep(nextStep);};
 return <><WenzeLeaveDialog locale={locale}/><form ref={form} className="meda-panel meda-form" noValidate onChange={event=>{setDirty(true);if(!(event.target instanceof HTMLInputElement&&event.target.name==='declaration'))setDeclared(false);}} onSubmit={e=>void submit(e)}><h2>{sender?s.title:initial?c.edit:t.create}</h2><ol className="meda-form-steps">{(sender?s.steps:c.steps).split('|').map((label,index)=><li key={label} aria-current={step===index?'step':undefined} tabIndex={-1}><span aria-hidden="true">{index<step?'✓':index+1}</span>{label}</li>)}</ol><fieldset disabled={busy}>
 <div className="meda-form-grid" data-step="0" hidden={step!==0}>
 <fieldset className="meda-intentions meda-form-wide" disabled={Boolean(initial&&initial.status!=='draft')}><legend>{c.intention}</legend>{(['request','offer'] as const).map(k=><label className="meda-choice" key={k}><input type="radio" name="intention" checked={side===k} onChange={()=>{setSide(k);setDirty(true);}}/>{c[k]}</label>)}</fieldset>
 <fieldset className={`meda-intentions meda-form-wide${sender?' meda-sender-categories':''}`} disabled={Boolean(initial&&initial.status!=='draft')}><legend>{c.transport}</legend>{(['luggage','airport','container'] as const).map(k=><label className="meda-choice" key={k}><input type="radio" name="transport" value={k} checked={category===k} onChange={()=>{setCategory(k);if(k==='airport')setAirportVisited(true);setDirty(true);}}/>{sender?s[k]:c[k]}</label>)}</fieldset>
 {containerOffer&&<p className="meda-form-wide"><strong>{c.containerOffer}</strong></p>}
 {!sender&&input('title',t.titleLabel,true,120,initial?.title)}
 {sender?<>
  <fieldset className="meda-sender-route"><legend>{s.origin}</legend>{route(true)}</fieldset>
  <fieldset className="meda-sender-route"><legend>{s.destination}</legend>{route(false)}</fieldset>
 </>:<>{route(true)}{route(false)}</>}
 {!sender&&airport&&<>{airportSelect}{airportLoadError}{input('arrival_airport',x.arrivalAirport,true,100,d.arrival_airport)}
 {datetime('departure_local',c.flightDate,true,d.departure_local||localMedaDate(initial?.departure_at,zone))}
 {fold('departure_fold',d.departure_fold)}
 {datetime('handover_local',c.handoverDeadline,true,d.handover_local||localMedaDate(initial?.deadline_at,zone))}
 {fold('handover_fold',d.handover_fold)}
 <p className="meda-hint">{c.airportZone} {zone}</p>
 {input('airline',`${x.airline} (${c.optional})`,false,100,d.airline)}
 {input('flight',`${x.flight} (${c.optional})`,false,30,d.flight)}</>}
 {!sender&&!airport&&<>{datetime('departure_at',t.departure,true,localMedaDate(initial?.departure_at))}<p className="meda-hint">{t.timezone} ({Intl.DateTimeFormat().resolvedOptions().timeZone})</p></>}
 {containerOffer&&<>{input('collection_area',x.collectionArea,true,150,d.collection_area)}{field(c.collectionFrom,<input type="date" name="collection_from" required defaultValue={d.collection_from??''}/>)}{field(c.collectionTo,<input type="date" name="collection_to" required defaultValue={d.collection_to??''}/>)}{select('collection_mode',c.collectionMode,['pickup','dropoff','both'],d.collection_mode)}{datetime('arrival_from',x.arrivalFrom,true,localMedaDate(d.arrival_from))}{datetime('arrival_to',x.arrivalTo,false,localMedaDate(d.arrival_to))}</>}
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
   {datetime('departure_local',s.arrivalTime,true,d.departure_local||localMedaDate(initial?.category==='airport'?initial.departure_at:null,zone))}
   {fold('departure_fold',d.departure_fold)}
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
  <SenderPhotos locale={locale} binding={binding} photos={objects.photos} confirmed={objects.actual_contents_confirmed===true} call={call} photoCache={photoCache.current}
   onChange={photos=>{setObjects(current=>({...current,photos,actual_contents_confirmed:false}));setDirty(true);}}
   onConfirm={actual_contents_confirmed=>setObjects(current=>({...current,actual_contents_confirmed}))} onBusy={setUploading}/>
 </>:<>
 {!container&&<>{field(`${t.capacity} (kg)`,<input name="capacity" type="number" required min="0.001" max="1000000" step="0.001" defaultValue={initial?.capacity??''}/>)}{input('size_limits',c.sizeLimits,false,200,d.size_limits)}</>}
 {text('accepted_goods',c.accepted,true,d.accepted_goods??initial?.description)}{text('restrictions',c.restrictions,false,d.restrictions)}
 {containerOffer?<><fieldset className="meda-cartons meda-form-wide"><legend>{c.cartons}</legend>{cartons.map((row,index)=><fieldset key={index} className="meda-carton"><legend>{c.carton} {index+1}</legend>{(['length_cm','width_cm','height_cm','price','max_weight_kg'] as const).map(key=><label key={key}>{key==='length_cm'?c.length:key==='width_cm'?c.width:key==='height_cm'?c.height:key==='price'?c.cartonPrice:x.maxWeight}<input type="number" required={key!=='max_weight_kg'} min={key==='price'?'0':key==='max_weight_kg'?'0.001':'0.01'} max={key==='price'?'1000000000':key==='max_weight_kg'?'1000000':'10000'} step={key==='max_weight_kg'?'0.001':'0.01'} value={row[key]??''} onChange={e=>setCartons(current=>current.map((v,i)=>i===index?{...v,[key]:e.target.value||null}:v))}/></label>)}{field(t.currency,<select value={row.currency} onChange={e=>setCartons(current=>current.map((v,i)=>i===index?{...v,currency:e.target.value}:v))}>{medaCurrencies.map(k=><option key={k}>{k}</option>)}</select>)}<label className="meda-choice"><input type="checkbox" checked={row.supplied} onChange={e=>setCartons(current=>current.map((v,i)=>i===index?{...v,supplied:e.target.checked}:v))}/>{row.supplied?c.supplied:c.customerCarton}</label>{cartons.length>1&&<button type="button" onClick={()=>setCartons(current=>current.filter((_,i)=>i!==index))}>{x.remove}</button>}</fieldset>)}<button type="button" disabled={cartons.length>=20} onClick={()=>setCartons(v=>[...v,carton()])}>{c.addCarton}</button></fieldset>
 <label className="meda-choice"><input type="checkbox" checked={bulky} onChange={e=>setBulky(e.target.checked)}/>{c.bulky}</label>{bulky&&<>{field(c.bulky,<select value={bulkyBasis} onChange={e=>setBulkyBasis(e.target.value as typeof bulkyBasis)}>{(['object','m3','quote'] as const).map(k=><option value={k} key={k}>{c[k]}</option>)}</select>)}{bulkyBasis!=='quote'&&<>{field(t.price,<input name="bulky_price" required type="number" min="0" max="1000000000" step="0.01" defaultValue={d.bulky?.price??''}/>)}{currency('bulky_currency',d.bulky?.currency)}</>}</>}
 {select('destination_mode',c.destinationMode,['collection','delivery','both'],d.destination_mode)}{text('destination_charges',c.destinationCharges,true,d.destination_charges)}</>:<><label className="meda-choice"><input type="checkbox" checked={free} onChange={e=>setFree(e.target.checked)}/>{c.free}</label>{!free&&<>{field(t.basis,<select value={basis} onChange={e=>setBasis(e.target.value as typeof basis)}>{['kg','total'].map(k=><option key={k} value={k}>{x[k]??t[k as keyof typeof t]}</option>)}</select>)}{basis!=='discuss'&&field(t.price,<input name="price" type="number" required min="0.01" max="1000000000" step="0.01" defaultValue={initial?.price??''}/>)}</>}{currency('currency',initial?.currency)}</>}
 <fieldset className="meda-choice-group"><legend>{c.payments}</legend>{(['cash','bank_transfer','mobile_money','other'] as const).map(k=><label className="meda-choice" key={k}><input type="checkbox" name="payment_methods" value={k} defaultChecked={d.payment_methods?.includes(k)}/>{c[k]}</label>)}</fieldset>{text('payment_timing',c.timing,true,d.payment_timing)}{text('included_costs',c.included,containerOffer,d.included_costs)}{text('excluded_costs',c.excluded,containerOffer,d.excluded_costs)}<p className="meda-hint">{t.payment}</p>
 </>}
 <p className="meda-hint">{t.privacy}</p>
 </div>
 <div className="meda-form-review" data-step="2" hidden={step!==2}>
  {review&&category&&<div>
   <h3>{sender?r.yourListing:review.title}</h3>
   {sender&&<div className="meda-review-identity"><CurrentPhoto binding={binding}/><span><strong>{identity?.first_name?`${identity.first_name} ${identity.family_name?.[0]??''}.`:initial?.publisher_profile?.display_name??r.identity}</strong><small>{c[side]} · {s[category]}</small></span></div>}
   {sender?<h4>{review.title}</h4>:<p>{c[side]} · {c[category]}</p>}
   {sender&&objects.photos.length>0&&<div className="meda-review-photos">{objects.photos.map(ref=><MedaPhoto key={ref} locale={locale} reference={ref} binding={binding} shared={photoCache.current}/>)}</div>}
   <div className="meda-review-row"><p>{`${review.origin_city}, ${review.origin_country} → ${review.destination_city}, ${review.destination_country}`}</p>{sender&&<button type="button" onClick={()=>changeStep(0)}>{r.editRoute}</button>}</div>
   <p>{review.details.departure_local?`${review.details.departure_local.replace('T',' ')} · ${zone}`:review.departure_at?new Date(review.departure_at).toLocaleString(locale):review.details.desired_date??c.flexible}</p>
   {sender&&airport&&<p>{review.details.departure_airport}{review.details.arrival_airport&&` → ${review.details.arrival_airport}`}{review.details.airline&&` · ${review.details.airline}`}</p>}
   {review.details.already_at_airport&&<strong>{c.urgent}</strong>}
   <div className="meda-review-row"><p><strong>{r.content}</strong><br/>{review.description}</p>{sender&&<button type="button" onClick={()=>changeStep(1)}>{r.editParcel}</button>}</div>
   {sender&&<dl className="meda-sender-review-facts">
    {review.details.objects.weight_kg&&<><dt>{x.weight}</dt><dd>{review.details.objects.weight_kg} kg</dd></>}
    <dt>{s.quantity}</dt><dd>{review.details.objects.packages}</dd>
    {review.details.objects.dimensions_cm&&<><dt>{s.dimensions}</dt><dd>{review.details.objects.dimensions_cm}</dd></>}
    {review.details.objects.volume_m3&&<><dt>{s.volume}</dt><dd>{review.details.objects.volume_m3} m³</dd></>}
    <dt>{x.photos}</dt><dd>{objects.photos.length}</dd>
   </dl>}
   {review.price!==null?<p><strong>{review.price} {review.currency}</strong>{review.price_basis==='kg'?' / kg':''}</p>:sender&&<p>{r.priceDiscuss}</p>}
   {review.details.cartons?.map((row,i)=><p key={i}>{row.length_cm} × {row.width_cm} × {row.height_cm} cm · {row.price} {row.currency} / {x.package}</p>)}
  </div>}
  {sender&&<label className="meda-review-message">{r.message}<textarea value={carrierMessage} maxLength={500} rows={3} onChange={event=>setCarrierMessage(event.currentTarget.value)}/><small>{carrierMessage.length} / 500 · {r.messageHint}</small></label>}
  {sender&&category&&<aside className="meda-review-safety"><h3>{r.safety}</h3><p>{category==='container'?r.containerSafety:r.airSafety}</p><label className="meda-choice"><input name="declaration" type="checkbox" checked={declared} onChange={event=>setDeclared(event.currentTarget.checked)}/>{r.declaration}</label></aside>}
  {sender&&<p className="meda-hint">{r.publicPreview}</p>}
  {sender&&!photosReady&&<p className="meda-hint">{s.photosRequired}</p>}
  <p className="meda-hint">{t.draftNote}</p>
  <div className="meda-form-submit">
   <button className="button button-primary" type="submit" value="publish" disabled={uploading||(sender&&(!photosReady||!declared))}>{t.publish}</button>
   <button className="button button-secondary" type="submit" disabled={uploading||Boolean(sender&&initial?.status==='published'&&!declared)}>{sender?r.saveDraft:t.save}</button>
  </div>
 </div>
 <div role="alert">{validation}</div><div className="meda-actions">{step>0&&<button type="button" onClick={()=>changeStep(step-1)}>{t.previous}</button>}{step<2&&<button type="button" className="button button-primary" disabled={uploading} onClick={next}>{t.next}</button>}{sender&&step<2&&(!initial||initial.status==='draft')&&<button type="button" disabled={uploading||!category} onClick={()=>void saveDraft()}>{r.saveDraft}</button>}{!sender&&<button type="button" onClick={()=>void leaveWork().then(ok=>{if(ok)onCancel();})}>{t.cancel}</button>}</div>
 </fieldset></form></>;
}

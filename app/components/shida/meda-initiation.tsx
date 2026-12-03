'use client';

import {Fragment,useEffect,useRef,useState,type FormEvent} from 'react';
import {medaCopy,type MedaLocale} from '../../lib/meda-copy';
import {medaInitiationCopy} from '../../lib/meda-initiation-copy';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {medaOfferCopy} from '../../lib/meda-offer-copy';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {medaReviewCopy} from '../../lib/meda-review-copy';
import {medaSenderCopy} from '../../lib/meda-sender-copy';
import {emptyObjects,MedaPhoto,ObjectFields,type MedaCall,type MedaEnquiry,type Objects} from './meda-participation';
import type {MedaListing} from './meda-listing-form';

type Props = {
 locale:MedaLocale; listing:MedaListing; call:MedaCall; binding:string;
 onSaved:(data:MedaEnquiry)=>void; onRefresh:()=>Promise<void>;
};

export function useMedaInitiation(call:MedaCall,onSaved:Props['onSaved']) {
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const active=useRef(true),locked=useRef(false),keys=useRef(new Map<string,string>());
 useEffect(()=>{active.current=true;return()=>{active.current=false};},[]);
 async function submit(path:string,payload:object){
  if(locked.current)return;
  locked.current=true;
  setBusy(true);
  setError('');
  const signature=JSON.stringify(payload);
  const operationKey=keys.current.get(signature)??crypto.randomUUID();
  keys.current.set(signature,operationKey);
  try{
   const result=await call(path,{...payload,operation_key:operationKey});
   if(active.current){keys.current.clear();onSaved(result);}
  }catch(reason){
   if(active.current)setError(reason instanceof Error?reason.message:'error');
  }finally{
   locked.current=false;
   if(active.current)setBusy(false);
  }
 }
 return {busy,error,setError,submit};
}

export function MedaInitiationError({error,locale,onRefresh}:{error:string;locale:MedaLocale;onRefresh:Props['onRefresh']}){
 const t=medaCopy[locale],c=medaInitiationCopy[locale];
 if(!error)return null;
 const messages:Record<string,string>={meda_capacity:c.capacity,dimensions:c.dimensions,
  dates:medaOfferCopy[locale].dateOrder,meda_handover_before_departure:medaOfferCopy[locale].airportOrder,
  meda_airport_details_required:medaReviewCopy[locale].airportMissing,meda_route_required:medaReviewCopy[locale].routeMissing,
  meda_declaration_required:medaReviewCopy[locale].declarationRequired,meda_photos_required:medaSenderCopy[locale].photosRequired,
  meda_unavailable:c.unavailable};
 const message=messages[error]??(Object.hasOwn(t,error)?t[error as keyof typeof t]:t.error);
 return <div role="alert"><p>{message}</p>{error==='meda_stale'&&<button type="button" onClick={()=>void onRefresh()}>{t.retry}</button>}</div>;
}

export function MedaOwnedSource({locale,listing,binding,selected,onChange}:Pick<Props,'locale'|'listing'|'binding'>&{
 selected:MedaListing|null;onChange:(listing:MedaListing|null)=>void;
}){
 const c=medaInitiationCopy[locale],t=medaCopy[locale];
 const [page,setPage]=useState(1),[rows,setRows]=useState<MedaListing[]>([]),[more,setMore]=useState(false);
 const [status,setStatus]=useState<'idle'|'loading'|'ready'|'error'>('idle'),[attempt,setAttempt]=useState(0);
 const [open,setOpen]=useState(false);
 useEffect(()=>{
  if(!open)return;
  const controller=new AbortController();
  const params=new URLSearchParams({page:String(page),status:'published',side:listing.side==='offer'?'request':'offer'});
  const normalize=(value:string)=>value.normalize('NFKD').replace(/\p{M}/gu,'').trim().toLowerCase();
  const matches=(row:MedaListing)=>row.category===listing.category&&row.status==='published'&&!row.suspended
   &&(['origin_country','origin_city','destination_country','destination_city'] as const).every(field=>normalize(row[field])===normalize(listing[field]))
   &&(listing.category!=='airport'||(['departure_airport_code','arrival_airport_code'] as const).every(field=>{
    const sender=listing.side==='request'?listing:row,offer=listing.side==='offer'?listing:row;
    return !sender.details?.[field]||sender.details[field]===offer.details?.[field];
   }));
  void fetch(`/api/shida/personal/meda/listings/?${params}`,{headers:{'x-shida-session':binding},cache:'no-store',signal:controller.signal})
   .then(async response=>{
    if(!response.ok)throw Error();
    const data:{items:MedaListing[];has_more:boolean}=await response.json();
    if(controller.signal.aborted)return;
    setRows(current=>[...new Map([...(page===1?[]:current),...data.items.filter(matches)].map(row=>[row.reference,row])).values()]);
    setMore(data.has_more);
    setStatus('ready');
   }).catch(()=>{if(!controller.signal.aborted)setStatus('error');});
  return ()=>controller.abort();
 },[open,page,attempt,binding,listing]);
 return !open?<button type="button" onClick={()=>{setStatus('loading');setOpen(true)}}>{c.source}</button>:
  <div className="meda-source">
   <label>{c.source}<select value={selected?.reference??''} onChange={event=>onChange(rows.find(row=>row.reference===event.target.value)??null)}>
    <option value="">{c.private}</option>
    {rows.map(row=><option key={row.reference} value={row.reference}>{row.title}</option>)}
   </select></label>
   {status==='loading'&&<p role="status">{t.loading}</p>}
   {status==='error'&&<div role="alert">{c.sourceError} <button type="button" onClick={()=>{setStatus('loading');setAttempt(value=>value+1)}}>{t.retry}</button></div>}
   {status==='ready'&&more&&<button type="button" onClick={()=>{setStatus('loading');setPage(value=>value+1)}}>{t.next}</button>}
  </div>;
}

export const medaDeclaration={accepted:true,version:1} as const;
const axes=['length_cm','width_cm','height_cm'] as const;
type Dimensions=Record<typeof axes[number],string|number>;

export function medaShipmentDimensions(value:string):Dimensions|null {
 const pieces=value.trim().split(/\s*[x×]\s*/i).map(piece=>piece.replace(',','.'));
 if(pieces.length!==3||pieces.some(piece=>!/^\d{1,5}(?:\.\d{1,2})?$/.test(piece)||Number(piece)<=0||Number(piece)>10000))return null;
 return {length_cm:pieces[0],width_cm:pieces[1],height_cm:pieces[2]};
}

export function medaShipmentEstimate(listing:MedaListing,objects:Objects,dimensions:Dimensions|null,format:string){
 const d=listing.details;
 const carton=format!==''&&format!=='quote'?d?.cartons?.[Number(format)]:undefined;
 const packages=objects.packages,weight=objects.weight_kg===null?null:Number(objects.weight_kg);
 const size=carton??dimensions;
 const volume=size&&packages!==null?axes.reduce((total,axis)=>total*Number(size[axis]),packages)/1_000_000:null;
 const capacity=listing.unit==='kg'?weight:volume;
 const overrides=listing.category==='container'?(carton??d?.bulky):undefined;
 const price=overrides?overrides.price:listing.price,currency=overrides?overrides.currency:listing.currency;
 const basis=carton?'carton':format==='quote'?d?.bulky?.basis??listing.price_basis:listing.price_basis;
 const units=basis==='kg'?weight:basis==='m3'?volume:basis==='total'?1:
  basis==='carton'||basis==='object'||basis==='package'?packages:null;
 const free=listing.category!=='container'&&d?.pricing_mode==='free';
 const estimate=price!==null&&price!==undefined&&units!==null?Number(price)*units:null;
 const delivery=listing.category==='container'?d?.container_terms?.delivery_fee:null;
 const overCapacity=Boolean(
  (capacity!==null&&listing.capacity!==null&&capacity>Number(listing.capacity))
  || (weight!==null&&d?.max_weight_kg&&weight>Number(d.max_weight_kg))
  || (carton?.max_weight_kg!=null&&packages!==null&&weight!==null&&weight>Number(carton.max_weight_kg)*packages)
  || (dimensions&&axes.some(axis=>[d?.size_dimensions?.[axis],carton?.[axis]].some(limit=>limit!=null&&Number(dimensions[axis])>Number(limit))))
 );
 return {estimate,currency,free,overCapacity,carton,packaging:carton?.packaging_charge!=null&&packages!==null?Number(carton.packaging_charge)*packages:null,delivery};
}

type ShipmentEstimate={mode:'free'|'fixed'|'quote'|'negotiable';amount:string|null;currency:string|null;fees:{kind:'packaging'|'delivery';amount:string;currency:string}[]};
export type MedaShipmentSnapshot={
 values:{name:string;contents:string;photos:string[];packages:number;weight_kg:string|null;dimensions:Dimensions|null};
 estimate:ShipmentEstimate;
 carton?:import('./meda-participation').NegotiationCarton|null;
};

const money=(value:number|string,locale:MedaLocale)=>Number(value).toLocaleString(locale,{minimumFractionDigits:2,maximumFractionDigits:2});

export function MedaShipmentSummary({shipment,locale,binding}:{shipment:MedaShipmentSnapshot;locale:MedaLocale;binding:string}){
 const c=medaInitiationCopy[locale],t=medaParticipationCopy[locale],intent=medaIntentionCopy[locale];
 const {values,estimate}=shipment,dimensions=values.dimensions;
 return <section className="meda-shipment-summary">
  <h3>{c.shipment} · {values.name}</h3>
  <p>{values.contents}</p>
  <dl><dt>{t.packages}</dt><dd>{values.packages}</dd>
   {values.weight_kg!=null&&<><dt>{t.weight}</dt><dd>{values.weight_kg} kg</dd></>}
   {dimensions&&<><dt>{t.dimensions}</dt><dd>{axes.map(axis=>dimensions[axis]).join(' × ')} cm</dd></>}
   <dt>{c.estimate}</dt><dd>{estimate.mode==='free'?intent.free:estimate.amount!=null?`${money(estimate.amount,locale)} ${estimate.currency??''}`:estimate.mode==='quote'?intent.quote:medaCopy[locale].negotiable}</dd>
   {estimate.fees.map(fee=><Fragment key={fee.kind}><dt>{c[fee.kind]}</dt><dd>{money(fee.amount,locale)} {fee.currency}</dd></Fragment>)}
  </dl>
  <div className="meda-photos">{values.photos.map(reference=><MedaPhoto key={reference} reference={reference} locale={locale} binding={binding}/>)}</div>
 </section>;
}

export function MedaShipmentForm({locale,listing,call,binding,onSaved,onRefresh}:Props){
 const c=medaInitiationCopy[locale],t=medaCopy[locale],intent=medaIntentionCopy[locale];
 const [source,setSource]=useState<MedaListing|null>(null),[name,setName]=useState(''),[format,setFormat]=useState('');
 const [objects,setObjects]=useState<Objects>(emptyObjects),[uploading,setUploading]=useState(false);
 const command=useMedaInitiation(call,onSaved);
 const container=listing.category==='container',cartons=listing.details?.cartons??[],custom=format==='quote';
 const dimensions=medaShipmentDimensions(objects.dimensions_cm);
 const estimate=medaShipmentEstimate(listing,objects,dimensions,format);
 function selectSource(row:MedaListing|null){
  const oldPhotos=source?.details?.objects?.photos??[];
  const parcel=row?.details?.objects;
  setSource(row);
  if(row)setName(row.title.slice(0,120));
  setObjects(current=>({
   contents:parcel?.contents??current.contents,weight_kg:parcel?.weight_kg??current.weight_kg,
   packages:parcel?.packages??current.packages,
   dimensions_cm:parcel?.dimensions?axes.map(axis=>parcel.dimensions?.[axis]).join(' × '):parcel?.dimensions_cm??current.dimensions_cm,
   photos:[...new Set([...(parcel?.photos??[]),...current.photos.filter(photo=>!oldPhotos.includes(photo))])].slice(0,5),
  }));
 }
 function send(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(uploading||!objects.photos.length)return;
  if((objects.dimensions_cm.trim()||custom)&&!dimensions){command.setError('dimensions');return;}
  if(estimate.overCapacity){command.setError('meda_capacity');return;}
  const form=new FormData(event.currentTarget);
  void command.submit(`listings/${listing.reference}/shipment-requests/`,{
   revision:listing.revision,body:String(form.get('message')??'').trim(),
   values:{name:name.trim(),contents:objects.contents.trim(),packages:objects.packages,weight_kg:objects.weight_kg,
    dimensions,photos:objects.photos,...(container?(custom?{custom_quote:true}:{carton_format_index:Number(format)}):{})},
   declaration:medaDeclaration,...(source?{source_listing_ref:source.reference}:{}),
  });
 }
 return <form className="meda-initiation-form" onSubmit={send}>
  <fieldset disabled={command.busy}>
   <fieldset disabled={uploading}><MedaOwnedSource locale={locale} listing={listing} binding={binding} selected={source} onChange={selectSource}/></fieldset>
   <label>{c.name}<input required minLength={3} maxLength={120} value={name} onChange={event=>setName(event.target.value)}/></label>
   {container&&<label>{intent.cartons}<select value={format} required onChange={event=>setFormat(event.target.value)}>
    <option value="">{intent.unknown}</option>
    {cartons.map((carton,index)=><option key={index} value={index}>{carton.name||axes.map(axis=>carton[axis]).join(' × ')} · {carton.price} {carton.currency}</option>)}
    <option value="quote">{c.custom}</option>
   </select></label>}
   <ObjectFields locale={locale} value={objects} onChange={setObjects} call={call} binding={binding} required
    weightRequired={!container||custom||estimate.carton?.max_weight_kg!=null} packagesRequired dimensionsRequired={custom} onBusy={setUploading}/>
   <p className="meda-hint">{c.dimensions}</p>
   <dl aria-live="polite">
    <dt>{c.estimate}</dt><dd>{estimate.free?intent.free:estimate.estimate!==null?`${money(estimate.estimate,locale)} ${estimate.currency??''}`:container?intent.quote:t.negotiable}</dd>
    {estimate.packaging!==null&&<><dt>{c.packaging}</dt><dd>{money(estimate.packaging,locale)} {estimate.currency}</dd></>}
    {estimate.delivery?.mode==='extra'&&estimate.delivery.amount!=null&&<><dt>{c.delivery}</dt><dd>{money(estimate.delivery.amount,locale)} {estimate.delivery.currency}</dd></>}
   </dl>
   {estimate.overCapacity&&<p role="status">{c.capacity}</p>}
   <label>{c.message}<textarea name="message" rows={3} maxLength={2000}/></label>
   <label className="meda-choice"><input type="checkbox" required/>{c.declaration}</label>
   <p>{t.notBooking}</p>
   <MedaInitiationError error={command.error} locale={locale} onRefresh={onRefresh}/>
   <button className="button button-primary" disabled={uploading||!objects.photos.length||estimate.overCapacity}>{c.request}</button>
  </fieldset>
 </form>;
}

export function MedaQuestionForm({locale,listing,call,onSaved,onRefresh}:Omit<Props,'binding'>){
 const c=medaInitiationCopy[locale],t=medaCopy[locale],command=useMedaInitiation(call,onSaved);
 function send(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const body=String(new FormData(event.currentTarget).get('body')??'').trim();
  if(body)void command.submit(`listings/${listing.reference}/questions/`,{body});
 }
 return <form className="meda-initiation-form" onSubmit={send}><fieldset disabled={command.busy}>
  <label>{t.message}<textarea name="body" required rows={4} maxLength={2000}/></label>
  <p>{t.privacy}</p>
  <MedaInitiationError error={command.error} locale={locale} onRefresh={onRefresh}/>
  <button className="button button-primary">{c.question}</button>
 </fieldset></form>;
}

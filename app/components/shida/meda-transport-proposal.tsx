'use client';
import {useRef,useState,type FormEvent} from 'react';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {medaCopy,type MedaLocale} from '../../lib/meda-copy';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {medaInitiationCopy} from '../../lib/meda-initiation-copy';
import {ObjectFields,MedaPhoto,emptyObjects,type Objects,type MedaCall,type MedaEnquiry,type AgreementValues} from './meda-participation';
import {localMedaDate,medaCurrencies,medaWallTimeInstants,type MedaListing} from './meda-listing-form';
import {medaDeclaration,MedaInitiationError,MedaOwnedSource,useMedaInitiation} from './meda-initiation';

export type MedaProposalTransport = {
 departure_at?:string|null; deadline_at?:string|null; capacity_kg?:number|string|null; capacity_m3?:number|string|null;
 departure_airport_code?:string|null; arrival_airport_code?:string|null; airline?:string; flight?:string;
 collection_from?:string|null; collection_to?:string|null; fees?:string;
 delivery_fee?:{mode:string;amount?:string|number|null;currency?:string|null}|null;
};

export function medaProposalAirportInstant(local:string,zone?:string,fold?:string){
 const instants=medaWallTimeInstants(local,zone);
 return instants.length===1?instants[0]:instants.length===2&&fold!==undefined&&fold!==''?instants[Number(fold)]:undefined;
}

function ScheduleFacts({transport,locale}:{transport:MedaProposalTransport;locale:MedaLocale}){
 const t=medaCopy[locale],c=medaIntentionCopy[locale],p=medaInitiationCopy[locale],x=medaParticipationCopy[locale];
 const date=(value:string)=>new Date(value).toLocaleString(locale);
 return <dl>
  {transport.departure_at&&<><dt>{t.departure}</dt><dd>{date(transport.departure_at)}</dd></>}
  {transport.deadline_at&&<><dt>{c.handoverDeadline}</dt><dd>{date(transport.deadline_at)}</dd></>}
  {transport.capacity_kg!=null&&<><dt>{t.capacity}</dt><dd>{transport.capacity_kg} kg</dd></>}
  {transport.capacity_m3!=null&&<><dt>{t.capacity}</dt><dd>{transport.capacity_m3} m³</dd></>}
  {transport.departure_airport_code&&transport.arrival_airport_code&&<><dt>{x.flight}</dt><dd>{transport.departure_airport_code} → {transport.arrival_airport_code} · {transport.airline} {transport.flight}</dd></>}
  {transport.collection_from&&transport.collection_to&&<><dt>{c.collectionFrom} / {c.collectionTo}</dt><dd>{transport.collection_from} – {transport.collection_to}</dd></>}
  {transport.fees&&<><dt>{p.fees}</dt><dd>{transport.fees}</dd></>}
  {transport.delivery_fee?.mode==='extra'&&transport.delivery_fee.amount!=null&&<><dt>{p.delivery}</dt><dd>{transport.delivery_fee.amount} {transport.delivery_fee.currency}</dd></>}
 </dl>;
}

export function MedaTransportInitiation({locale,listing,call,binding,onSaved,onRefresh}:{
 locale:MedaLocale;listing:MedaListing;call:MedaCall;binding:string;
 onSaved:(data:MedaEnquiry)=>void;onRefresh:()=>Promise<void>;
}){
 const c=medaIntentionCopy[locale],t=medaParticipationCopy[locale],copy=medaCopy[locale],p=medaInitiationCopy[locale];
 const [source,setSource]=useState<MedaListing|null>(null),[free,setFree]=useState(false);
 const [flightLocal,setFlightLocal]=useState(''),[deadlineLocal,setDeadlineLocal]=useState(''),[arrivalLocal,setArrivalLocal]=useState('');
 const command=useMedaInitiation(call,onSaved);
 const d=listing.details,airport=listing.category==='airport',container=listing.category==='container';
 const zone=airport?d?.timezone:undefined;
 function send(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=new FormData(event.currentTarget),get=(name:string)=>String(form.get(name)??'').trim();
  const airportInstant=(field:string,fold:string)=>medaProposalAirportInstant(get(field),zone,get(fold));
  if(airport&&!source&&(!zone||airportInstant('departure_at','departure_fold')===undefined||airportInstant('deadline_at','deadline_fold')===undefined)){
   command.setError('dates');return;
  }
  const arrivalInstant=airport?airportInstant('estimated_arrival','arrival_fold'):undefined;
  if(airport&&arrivalInstant===undefined){command.setError('dates');return;}
  const arrival=airport?new Date(arrivalInstant!):new Date(get('estimated_arrival'));
  const departure=new Date(source?.departure_at??(airport?airportInstant('departure_at','departure_fold')??NaN:get('departure_at')));
  const deadlineValue=source?.deadline_at||(airport&&!source?get('deadline_at'):null);
  const deadline=deadlineValue?new Date(airport&&!source?airportInstant('deadline_at','deadline_fold')??NaN:deadlineValue):null;
  const collectionFrom=get('collection_from'),collectionTo=get('collection_to');
  if(!(departure.getTime()>Date.now())||(deadline&&deadline.getTime()<=Date.now())){command.setError('meda_expired');return;}
  if(!(arrival>=departure)||(deadline&&deadline>=departure)||(container&&!source&&collectionFrom>collectionTo)){
   command.setError(deadline&&deadline>=departure?'meda_handover_before_departure':'dates');return;
  }
  const capacity=get(container?'capacity_m3':'capacity_kg'),objects=d?.objects;
  const weight=source?.unit==='kg'?source.capacity:!source&&!container?capacity:null;
  const volume=source?.unit==='m3'?source.capacity:!source&&container?capacity:null;
  if((weight!=null&&objects?.weight_kg!=null&&Number(objects.weight_kg)>Number(weight))||
     (volume!=null&&objects?.volume_m3!=null&&Number(objects.volume_m3)>Number(volume))){
   command.setError('meda_capacity');return;
  }
  const transport:MedaProposalTransport={departure_at:departure.toISOString(),
   ...(container?{capacity_m3:capacity,collection_from:collectionFrom,collection_to:collectionTo,fees:get('fees')}:{capacity_kg:capacity}),
   ...(airport&&deadline?{deadline_at:deadline.toISOString(),departure_airport_code:get('departure_airport_code').toUpperCase(),
    arrival_airport_code:get('arrival_airport_code').toUpperCase(),airline:get('airline'),flight:get('flight')}:{})};
  void command.submit(`listings/${listing.reference}/proposals/`,{
   body:get('message'),revision:listing.revision,declaration:medaDeclaration,
   ...(source?{source_listing_ref:source.reference}:{transport}),
   values:{objects:objects??emptyObjects,price:free?'0':get('price'),currency:get('currency'),free_transport:free,
    collection:get('collection'),destination:get('destination'),conditions:get('conditions'),inclusions:get('inclusions'),
    estimated_arrival:arrival.toISOString()},
  });
 }
 return <form className="meda-initiation-form meda-proposal-form" onSubmit={send}>
  <fieldset disabled={command.busy}>
   <MedaOwnedSource locale={locale} listing={listing} binding={binding} selected={source} onChange={setSource}/>
   <fieldset hidden={Boolean(source)} disabled={Boolean(source)}>
    <label>{airport?c.flightDate:copy.departure}<input type="datetime-local" name="departure_at" onChange={event=>setFlightLocal(event.target.value)} required/></label>
    <label>{copy.capacity} ({container?'m³':'kg'})<input type="number" name={container?'capacity_m3':'capacity_kg'} required min="0.001" max="1000000" step="0.001"/></label>
    {airport&&<>
     <label>{c.handoverDeadline}<input type="datetime-local" name="deadline_at" onChange={event=>setDeadlineLocal(event.target.value)} required/></label>
     {medaWallTimeInstants(flightLocal,d?.timezone).length===2&&<label>{c.fold} · {c.flightDate}<select name="departure_fold" required defaultValue=""><option value=""></option><option value="0">{c.firstClock}</option><option value="1">{c.secondClock}</option></select></label>}
     {medaWallTimeInstants(deadlineLocal,d?.timezone).length===2&&<label>{c.fold} · {c.handoverDeadline}<select name="deadline_fold" required defaultValue=""><option value=""></option><option value="0">{c.firstClock}</option><option value="1">{c.secondClock}</option></select></label>}
     <label>{t.departureAirport}<input name="departure_airport_code" required minLength={3} maxLength={3} pattern="[A-Za-z]{3}" defaultValue={d?.departure_airport_code}/></label>
     <label>{t.arrivalAirport}<input name="arrival_airport_code" required minLength={3} maxLength={3} pattern="[A-Za-z]{3}" defaultValue={d?.arrival_airport_code}/></label>
     <label>{p.airline}<input name="airline" maxLength={100}/></label>
     <label>{t.flight}<input name="flight" maxLength={30}/></label>
    </>}
    {container&&<>
     <label>{c.collectionFrom}<input type="date" name="collection_from" required/></label>
     <label>{c.collectionTo}<input type="date" name="collection_to" required/></label>
     <label>{p.fees}<textarea name="fees" maxLength={1000} rows={2}/></label>
    </>}
   </fieldset>
   {source&&<ScheduleFacts locale={locale} transport={{departure_at:source.departure_at,deadline_at:source.deadline_at,
    capacity_kg:source.unit==='kg'?source.capacity:null,capacity_m3:source.unit==='m3'?source.capacity:null,
    ...source.details}}/>}
   <label>{c.arrival}<input type="datetime-local" name="estimated_arrival" onChange={event=>setArrivalLocal(event.target.value)} required/></label>
   {airport&&medaWallTimeInstants(arrivalLocal,zone).length===2&&<label>{c.fold} · {c.arrival}<select name="arrival_fold" required defaultValue=""><option value=""></option><option value="0">{c.firstClock}</option><option value="1">{c.secondClock}</option></select></label>}
   <p className="meda-hint">{airport?c.airportZone:copy.timezone} ({airport?zone:Intl.DateTimeFormat().resolvedOptions().timeZone})</p>
   <label className="meda-choice"><input type="checkbox" checked={free} onChange={event=>setFree(event.target.checked)}/>{c.free}</label>
   {!free&&<label>{copy.price}<input type="number" name="price" min="0.01" max="1000000000" step="0.01" required/></label>}
   <label>{copy.currency}<select name="currency" defaultValue={listing.currency??'USD'}>{medaCurrencies.map(value=><option key={value}>{value}</option>)}</select></label>
   {(['collection','destination','conditions','inclusions'] as const).map(key=><label key={key}>{key==='collection'?t.collectionTerms:key==='destination'?t.destinationTerms:key==='inclusions'?c.inclusions:t.conditions}
    <textarea name={key} required minLength={3} maxLength={key==='conditions'||key==='inclusions'?1500:1000} rows={2}/>
   </label>)}
   <label>{copy.message}<textarea name="message" required maxLength={2000} rows={3}/></label>
   <label className="meda-choice"><input type="checkbox" required/>{p.providerDeclaration}</label>
   <p>{copy.privacy}</p><p>{copy.notBooking}</p>
   <MedaInitiationError error={command.error} locale={locale} onRefresh={onRefresh}/>
   <button className="button button-primary">{c.propose}</button>
  </fieldset>
 </form>;
}

export function MedaProposalForm({locale,listing,conversation,call,binding,onSaved}:{locale:MedaLocale;listing:MedaListing;conversation?:MedaEnquiry;call:MedaCall;binding:string;onSaved:(data:MedaEnquiry)=>void}){
 const c=medaIntentionCopy[locale],t=medaParticipationCopy[locale],base=conversation?.proposal?.values;
 const [objects,setObjects]=useState<Objects>(base?.objects??listing.details?.objects??emptyObjects),[free,setFree]=useState(base?.free_transport??false),[busy,setBusy]=useState(false),[uploading,setUploading]=useState(false),[error,setError]=useState(false);
 const pending=useRef<{signature:string;key:string}|null>(null),locked=useRef(false);
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(locked.current)return;locked.current=true;setBusy(true);setError(false);const data=new FormData(event.currentTarget),get=(name:string)=>String(data.get(name)??'');
  const values:AgreementValues={objects,price:free?'0':get('price'),currency:get('currency'),free_transport:free,collection:get('collection'),destination:get('destination'),conditions:get('conditions'),estimated_arrival:new Date(get('estimated_arrival')).toISOString(),inclusions:get('inclusions')};
  const proposal=conversation?.proposal,body=proposal?{action:'revise',revision:conversation!.revision,proposal_ref:proposal.reference,version:proposal.version,values}:{body:objects.contents,values};
  const signature=JSON.stringify(body);if(pending.current?.signature!==signature)pending.current={signature,key:crypto.randomUUID()};
  try{const result=await call(proposal?`enquiries/${conversation!.reference}/proposal/`:`listings/${listing.reference}/proposals/`,{...body,operation_key:pending.current.key});pending.current=null;onSaved(result);}catch{setError(true);}finally{locked.current=false;setBusy(false);}
 }
 return <form className="meda-proposal-form" onSubmit={e=>void submit(e)}><h3>{conversation?c.revise:c.propose}</h3><p>{c.proposalHelp}</p><fieldset disabled={busy}>{conversation?.proposal?.transport&&<p className="meda-hint">{medaInitiationCopy[locale].fixedCargo}</p>}<fieldset disabled={Boolean(conversation?.proposal?.transport)}><ObjectFields locale={locale} value={objects} onChange={setObjects} call={call} binding={binding} required={listing.category==='airport'} goodsRequired weightRequired={listing.category==='airport'} onBusy={setUploading}/></fieldset><label className="meda-choice"><input type="checkbox" checked={free} onChange={e=>setFree(e.target.checked)}/>{c.free}</label>{!free&&<label>{t.total}<input type="number" name="price" min="0.01" max="1000000000" step="0.01" required defaultValue={base?.price}/></label>}<label>{medaCopy[locale].currency}<select name="currency" defaultValue={base?.currency??'USD'}>{medaCurrencies.map(value=><option key={value}>{value}</option>)}</select></label>{(['collection','destination','conditions','inclusions'] as const).map(key=><label key={key}>{key==='collection'?t.collectionTerms:key==='destination'?t.destinationTerms:key==='inclusions'?c.inclusions:t.conditions}<textarea name={key} required minLength={3} maxLength={1000} rows={3} defaultValue={base?.[key]}/></label>)}<label>{c.arrival}<input type="datetime-local" name="estimated_arrival" required defaultValue={localMedaDate(base?.estimated_arrival)}/></label><p className="meda-hint">{medaCopy[locale].timezone} ({Intl.DateTimeFormat().resolvedOptions().timeZone})</p><p>{medaCopy[locale].privacy}</p><p>{medaCopy[locale].payment}</p>{error&&<p role="alert">{medaCopy[locale].error}</p>}<button className="button button-primary" disabled={uploading||(listing.category==='airport'&&!objects.photos.length)}>{conversation?c.revise:c.propose}</button></fieldset></form>;
}

export function MedaProposalReview({locale,conversation,call,binding}:{locale:MedaLocale;conversation:MedaEnquiry;call:MedaCall;binding:string}){
 const c=medaIntentionCopy[locale],t=medaParticipationCopy[locale],p=conversation.proposal;
 const [edit,setEdit]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false),pending=useRef<{signature:string;key:string}|null>(null),locked=useRef(false);
 if(!p)return null;
 async function decide(action:'accept'|'decline'){if(!p||locked.current)return;locked.current=true;setBusy(true);setError(false);const body={action,revision:conversation.revision,proposal_ref:p.reference,version:p.version},signature=JSON.stringify(body);if(pending.current?.signature!==signature)pending.current={signature,key:crypto.randomUUID()};try{await call(`enquiries/${conversation.reference}/proposal/`,{...body,operation_key:pending.current.key});pending.current=null;}catch{setError(true);}finally{locked.current=false;setBusy(false);}}
 const v=p.values;
 return <section className="meda-proposal"><h3>{c.proposal} · {t.version} {p.version}</h3><p><strong>{p.status==='accepted'?c.acceptedStatus:c[p.status]}</strong></p><p>{v.objects.contents}</p>{v.objects.weight_kg!==null&&<p>{t.weight}: {v.objects.weight_kg} kg</p>}{v.objects.packages!==null&&<p>{t.packages}: {v.objects.packages}</p>}{v.objects.dimensions_cm&&<p>{t.dimensions}: {v.objects.dimensions_cm}</p>}<div className="meda-photos">{v.objects.photos.map(reference=><MedaPhoto key={reference} locale={locale} binding={binding} reference={reference}/>)}</div><dl><dt>{t.total}</dt><dd>{v.price} {v.currency}{v.free_transport?` · ${c.free}`:''}</dd><dt>{t.collectionTerms}</dt><dd>{v.collection}</dd><dt>{t.destinationTerms}</dt><dd>{v.destination}</dd><dt>{c.arrival}</dt><dd>{v.estimated_arrival?new Date(v.estimated_arrival).toLocaleString(locale):'—'}</dd><dt>{c.inclusions}</dt><dd>{v.inclusions}</dd><dt>{t.conditions}</dt><dd>{v.conditions}</dd></dl>{p.transport&&<ScheduleFacts transport={p.transport} locale={locale}/>}<p>{c.proposalHelp}</p>{error&&<p role="alert">{medaCopy[locale].error}</p>}{p.can_decide&&conversation.can_reply&&p.status==='proposed'&&<div className="meda-actions"><button className="button button-primary" disabled={busy} onClick={()=>void decide('accept')}>{c.accept}</button><button disabled={busy} onClick={()=>void decide('decline')}>{c.decline}</button></div>}{conversation.can_reply&&<button onClick={()=>document.querySelector<HTMLTextAreaElement>('.meda-conversation textarea[name="message"]')?.focus()}>{c.discuss}</button>}{p.can_revise&&conversation.can_reply&&<button disabled={busy} onClick={()=>setEdit(!edit)}>{c.revise}</button>}{edit&&<MedaProposalForm locale={locale} listing={conversation.listing_snapshot??conversation.listing} conversation={conversation} call={call} binding={binding} onSaved={()=>setEdit(false)}/>}</section>;
}

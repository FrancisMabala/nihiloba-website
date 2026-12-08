'use client';
import type {SharedPublicProfile} from "../../lib/shared-public-profile";
import {useEffect,useId,useRef,useState,type FormEvent,type Dispatch,type SetStateAction} from 'react';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {medaCopy,type MedaLocale} from '../../lib/meda-copy';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {medaSenderCopy} from '../../lib/meda-sender-copy';

import type {MedaListing} from './meda-listing-form';
import type {MedaShipmentSnapshot} from './meda-initiation';
import type {MedaProposalTransport} from './meda-transport-proposal';
export type NegotiationAction='offer'|'counter'|'accept'|'decline'|'withdraw';
export type NegotiationFee='packaging'|'collection'|'customs_charges'|'delivery';
export type NegotiationBasis='kg'|'package'|'total'|'free'|'carton'|'quote';
export type NegotiationPricing={basis:NegotiationBasis;quantity:string;unit_amount:string|null;currency:string|null;subtotal:string;total:string;fees:{kind:NegotiationFee;amount:string}[]};
export type NegotiationCarton={name?:string;length_cm:string;width_cm:string;height_cm:string;max_weight_kg?:string|null};
export type NegotiationRoute={category:MedaListing['category'];origin_city:string;destination_city:string;departure_at?:string|null;deadline_at?:string|null;departure_airport_code?:string;arrival_airport_code?:string;collection_from?:string;collection_to?:string;arrival_from?:string;arrival_to?:string;carton?:NegotiationCarton|null};
export type NegotiationStatus='proposed'|'accepted'|'declined'|'withdrawn'|'expired';
export type MedaMessage={reference:string;body:string;mine:boolean;created_at:string;delivery_status?:'saved'|'queued'|'web_only'|'provider_accepted'|'delivered'|'read'|'failed'|'unknown'|null;event?:{kind?:string;values?:AgreementValues;handover?:{contact:string;address:string};version?:number;replaces_version?:number;status?:NegotiationStatus;pricing?:NegotiationPricing;route?:NegotiationRoute}};
export type AgreementValues={objects:Objects;price:string;currency:string;free_transport:boolean;collection:string;destination:string;conditions:string;estimated_arrival?:string;inclusions?:string;payment_method?:'cash'|'mobile_money'|'bank_transfer'|'other'|null;payment_timing?:'handover'|'delivery'|'split'|'discuss'|null};
type ProposalBase={reference:string;version:number;values:AgreementValues;transport?:MedaProposalTransport;can_decide:boolean;can_revise:boolean};
export type MedaProposal=ProposalBase&({protocol?:undefined;status:'proposed'|'accepted'|'declined'}|{protocol:2;status:NegotiationStatus;pricing:NegotiationPricing;route:NegotiationRoute;actions:NegotiationAction[]});
export type MedaEnquiry={counterparty_profile?:SharedPublicProfile|{display_name:string}|null;reference:string;revision:number;status:'open'|'closed';thread_kind?:'legacy'|'question'|'shipment_request'|'proposal';shipment_request?:MedaShipmentSnapshot;listing:MedaListing;listing_snapshot?:MedaListing|null;listing_changed?:boolean;proposal?:MedaProposal|null;role:string;can_reply:boolean;reply_block_reason?:'meda_identity_required'|null;unread:number;messages?:MedaMessage[];older?:string|null;participant_label?:string;agreement?:{version:number;protocol?:2;confirmation_available?:boolean;payment_terms_required?:boolean;accommodation_required?:boolean;values?:AgreementValues;acknowledged?:boolean;confirmed?:boolean;mutual?:boolean;completed_at?:string|null;completion_confirmed?:boolean};transaction?:MedaTransaction|null;objects?:Objects;handover?:{contact:string;address:string}[]};
export type MedaTransactionAction='confirm_handover'|'confirm_custody'|'report_mismatch'|'propose_amendment'|'confirm_amendment'|'decline_amendment'|'depart'|'declare_delivery'|'confirm_receipt'|'cancel'|'request_cancellation'|'confirm_cancellation'|'dispute_cancellation'|'report_safety'|'share_instructions';
export type MedaTransaction={reference:string;status:string;role:'sender'|'provider';agreement_version:number;actions:MedaTransactionAction[];recovery?:'support_required'|'support_resolved'|null;custody_outcome?:'returned_to_sender'|'alternative_custody'|null;
 cancellation?:{requested_by:'sender'|'provider';requested_at:string;reason:string}|null;
 capacity:{unit:'kg'|'m3'|null;mode:'measured'|'accommodation';offered:string|null;originally_offered:string|null;allocated:string|null;reserved:string|null;remaining:string|null};
 snapshot?:{values:AgreementValues;pricing:NegotiationPricing;route:NegotiationRoute;proposal_version:number;agreement_version:number;accommodation_confirmed:boolean};
 timeline?:{kind:string;at:string;role:string;version:number;receipt_by?:string;reason?:string;mismatch_type?:string;evidence_photos?:string[]}[];
 amendment?:{version:number;status:'pending'|'accepted'|'declined';proposed_by:'sender'|'provider';changes:{weight_kg?:string;packages?:number}}|null;
 instructions?:{sender?:string;provider?:string};};
export type MedaCall=(path:string,body?:object)=>Promise<MedaEnquiry>;
export type Objects={photos:string[];contents:string;weight_kg:string|number|null;packages:number|null;dimensions_cm:string};
export const emptyObjects:Objects={photos:[],contents:'',weight_kg:null,packages:null,dimensions_cm:''};

export type MedaPhotoCache={urls:Map<string,string>;pending:Map<string,Promise<string>>;controllers:Set<AbortController>};
export function MedaPhoto({reference,binding,locale="en",shared}:{reference:string;binding:string;locale?:MedaLocale;shared?:MedaPhotoCache}){
 const [url,setUrl]=useState('');
 useEffect(()=>{const controller=new AbortController();let objectUrl='',active=true;
  if(shared?.urls.has(reference)){queueMicrotask(()=>{if(active)setUrl(shared.urls.get(reference)??'')});return()=>{active=false};}
  const load=()=>fetch(`/api/shida/personal/meda/photos/${encodeURIComponent(reference)}/`,{headers:{'x-shida-session':binding},cache:'no-store',signal:controller.signal}).then(async response=>{if(!response.ok)throw Error();const blob=await response.blob();if(controller.signal.aborted)throw Error('aborted');objectUrl=URL.createObjectURL(blob);shared?.urls.set(reference,objectUrl);return objectUrl});
  if(shared){
   let pending=shared.pending.get(reference);
   if(!pending){shared.controllers.add(controller);pending=load().finally(()=>{shared.pending.delete(reference);shared.controllers.delete(controller)});shared.pending.set(reference,pending);}
   void pending.then(value=>{if(active)setUrl(value)}).catch(()=>{});
   return()=>{active=false};
  }
  void load().then(value=>{if(active)setUrl(value)}).catch(()=>{});
  return()=>{active=false;controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl)};
 },[reference,binding,shared]);
 // Private bytes never pass through the image optimizer or browser storage.
 // eslint-disable-next-line @next/next/no-img-element
 return url?<img src={url} alt={medaParticipationCopy[locale].photos} width={180} height={150}/>:<span aria-hidden="true">▧</span>;
}

export function ObjectFields({locale,value,onChange,call,binding,required=false,goodsRequired=required,weightRequired=false,packagesRequired=false,dimensionsRequired=false,memberAudience=false,onBusy}:{locale:MedaLocale;value:Objects;onChange:Dispatch<SetStateAction<Objects>>;call:MedaCall;binding:string;required?:boolean;goodsRequired?:boolean;weightRequired?:boolean;packagesRequired?:boolean;dimensionsRequired?:boolean;memberAudience?:boolean;onBusy?:(busy:boolean)=>void}){
 const t=medaParticipationCopy[locale],[busy,setBusy]=useState(false),[error,setError]=useState(''),fileRef=useRef<HTMLInputElement>(null),pending=useRef<{file:File;key:string}|null>(null);
 const photoHeading=useId();
 async function upload(file:File){setBusy(true);onBusy?.(true);setError('');try{
   if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)||value.photos.length>=5)throw Error();
   if(pending.current?.file!==file)pending.current={file,key:crypto.randomUUID()};
   const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file)});
   const result=await call('photos/',{operation_key:pending.current.key,mime:file.type,data});onChange(current=>({...current,photos:[...current.photos,result.reference]}));pending.current=null;if(fileRef.current)fileRef.current.value='';
  }catch{setError(t.error)}finally{setBusy(false);onBusy?.(false)}}
 const dimensions=value.dimensions_cm.match(/^\s*(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*$/i);
 const volume=dimensions?dimensions.slice(1).reduce((a,b)=>a*Number(b.replace(',','.')),1)*(value.packages||1)/1000000:null;
 return <section className="meda-objects"><h3 id={photoHeading}>{t.photos}{required?' *':''}</h3><p id={`${photoHeading}-help`}>{t.photoHelp}</p><p id={`${photoHeading}-audience`}>{memberAudience?t.memberPhotos:t.privatePhotos}</p>
  <div className="meda-photos">{value.photos.map(ref=><div key={ref}><MedaPhoto locale={locale} reference={ref} binding={binding}/><button type="button" onClick={()=>onChange(current=>({...current,photos:current.photos.filter(p=>p!==ref)}))}>{t.remove}</button></div>)}</div>
  <div className="meda-photo-upload"><input ref={fileRef} type="file" aria-labelledby={photoHeading} aria-describedby={`${photoHeading}-help ${photoHeading}-audience`} accept="image/jpeg,image/png,image/webp" disabled={busy||value.photos.length>=5} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file)}}/></div>
  {busy&&<p role="status">{t.uploading}</p>}{error&&<p role="alert">{error}<button type="button" onClick={()=>{if(pending.current)void upload(pending.current.file)}}>{t.next}</button></p>}
  {goodsRequired&&<><label>{t.contents}<textarea required minLength={3} maxLength={2000} value={value.contents} onChange={e=>{const contents=e.currentTarget.value;onChange(current=>({...current,contents}))}}/></label>
  <label>{t.weight}<input required={weightRequired} placeholder={weightRequired?undefined:medaIntentionCopy[locale].unknown} type="number" min="0.001" max="1000000" step="0.001" value={value.weight_kg??''} onChange={e=>{const weight_kg=e.currentTarget.value||null;onChange(current=>({...current,weight_kg}))}}/></label>
  <label>{t.packages}<input required={packagesRequired} placeholder={packagesRequired?undefined:medaIntentionCopy[locale].unknown} type="number" min="1" max="10000" value={value.packages??''} onChange={e=>{const packages=e.currentTarget.value?Number(e.currentTarget.value):null;onChange(current=>({...current,packages}))}}/></label>
  <label>{t.dimensions}<input required={dimensionsRequired} placeholder={dimensionsRequired?undefined:medaIntentionCopy[locale].unknown} maxLength={200} value={value.dimensions_cm} onChange={e=>{const dimensions_cm=e.currentTarget.value;onChange(current=>({...current,dimensions_cm}))}}/></label>
  {volume!==null&&<p>{volume.toLocaleString(locale,{maximumFractionDigits:4})} m³ · {t.volumeHint}</p>}</>}
 </section>;
}

export function ApplicationForm({locale,call,binding,reference,category='luggage',onSaved}:{locale:MedaLocale;call:MedaCall;binding:string;reference:string;category?:MedaListing['category'];onSaved:(data:MedaEnquiry)=>void}){
 const t=medaParticipationCopy[locale],[uploading,setUploading]=useState(false),[objects,setObjects]=useState<Objects>(emptyObjects),[busy,setBusy]=useState(false),[error,setError]=useState(''),key=useRef(crypto.randomUUID());
 const active=useRef(true);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{if(category==='airport'&&!objects.photos.length)throw Error();const data=await call(`listings/${reference}/enquiries/`,{body:objects.contents,objects,operation_key:key.current});if(active.current)onSaved(data);}catch{if(active.current)setError(t.error)}finally{if(active.current)setBusy(false)}}
 return <form onSubmit={e=>void submit(e)}><ObjectFields locale={locale} value={objects} onChange={setObjects} call={call} binding={binding} required={category==='airport'} goodsRequired weightRequired={category==='airport'} onBusy={setUploading}/>{error&&<p role="alert">{error}</p>}<button className="button button-primary" disabled={busy||uploading||(category==='airport'&&!objects.photos.length)}>{t.send}</button></form>;
}

export function MedaAgreement({locale,conversation,call,binding,onSaved=()=>{}}:{locale:MedaLocale;conversation:MedaEnquiry;call:MedaCall;binding:string;onSaved?:(data:MedaEnquiry)=>void}){
 const t=medaParticipationCopy[locale],a=conversation.agreement??{version:0},[uploading,setUploading]=useState(false),[edit,setEdit]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const shipment=conversation.shipment_request?.values;
 const initial=a.values?.objects??(shipment?{
  contents:shipment.contents,photos:shipment.photos,packages:shipment.packages,weight_kg:shipment.weight_kg,
  dimensions_cm:shipment.dimensions?Object.values(shipment.dimensions).join(' × '):'',
 }:{...emptyObjects,...(conversation.objects?.photos?.length?conversation.objects:conversation.listing.details?.objects)});
 const [objects,setObjects]=useState<Objects>(initial),[ack,setAck]=useState(false),[share,setShare]=useState(false),[free,setFree]=useState(Boolean(a.values?.free_transport));
 const pending=useRef<{signature:string;operation_key:string}|null>(null);
 const completionText={fr:{confirm:'Confirmer que le transport est terminé',waiting:'Votre confirmation est enregistrée. En attente de l’autre participant.',done:'Transport terminé et confirmé par les deux participants.'},en:{confirm:'Confirm transport completion',waiting:'Your confirmation was recorded. Waiting for the other participant.',done:'Both participants confirmed transport completion.'},ln:{confirm:'Ndima ete mobembo esili',waiting:'Bondimami na yo ebombami. Tozali kozela moto mosusu.',done:'Bato mibale bandimi ete mobembo esili.'},sw:{confirm:'Thibitisha safari imekamilika',waiting:'Uthibitisho wako umehifadhiwa. Tunasubiri mshiriki mwingine.',done:'Washiriki wote wawili wamethibitisha safari imekamilika.'}}[locale];
 async function complete(){setBusy(true);setError('');try{const response=await fetch(`/api/shida/personal/trust/activities/meda/${encodeURIComponent(conversation.reference)}/completion`,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'x-shida-session':binding,'Content-Type':'application/json'},body:JSON.stringify({expected_revision:conversation.revision})});if(!response.ok)throw Error();onSaved(await call(`enquiries/${conversation.reference}/`));}catch{setError(t.error);}finally{setBusy(false);}}
 async function action(action:string,values?:object){setBusy(true);setError('');const payload={action,revision:conversation.revision,version:a.version,...(values?{values}:{})};const signature=JSON.stringify(payload);if(pending.current?.signature!==signature)pending.current={signature,operation_key:crypto.randomUUID()};try{onSaved(await call(`enquiries/${conversation.reference}/agreement/`,{...payload,operation_key:pending.current.operation_key}));pending.current=null;setEdit(false)}catch{setError(t.error)}finally{setBusy(false)}}
 function propose(e:FormEvent<HTMLFormElement>){e.preventDefault();const data=new FormData(e.currentTarget);void action('propose',{objects,price:free?'0':data.get('price'),currency:data.get('currency'),free_transport:free,collection:data.get('collection'),destination:data.get('destination'),conditions:data.get('conditions')})}
 return <section className="meda-agreement"><h3>{t.agreement}{a.values?` · ${t.version} ${a.version}`:''}</h3>{error&&<p role="alert">{error}</p>}
 {a.values&&<><p>{a.values.objects.contents}</p>{a.values.objects.weight_kg!==null&&<p>{a.values.objects.weight_kg} kg</p>}{a.values.objects.packages!==null&&<p>{a.values.objects.packages} {t.packages}</p>}{a.values.objects.dimensions_cm&&<p>{t.dimensions}: {a.values.objects.dimensions_cm}</p>}<div className="meda-photos">{a.values.objects.photos.map((ref:string)=><MedaPhoto locale={locale} key={ref} reference={ref} binding={binding}/>)}</div><p><strong>{t.total}: {a.values.price} {a.values.currency}</strong>{a.values.free_transport?' · '+t.free:''}</p><p>{a.values.collection}</p><p>{a.values.destination}</p><p>{a.values.conditions}</p>{a.values.estimated_arrival&&<p>{medaIntentionCopy[locale].arrival}: {new Date(a.values.estimated_arrival).toLocaleString(locale)}</p>}{a.values.inclusions&&<p>{medaIntentionCopy[locale].inclusions}: {a.values.inclusions}</p>}<strong>{a.mutual?t.mutual:t.waiting}</strong></>}
 {conversation.can_reply&&<>{!conversation.proposal&&<button type="button" disabled={busy} onClick={()=>setEdit(!edit)}>{t.propose}</button>}{edit&&!conversation.proposal&&<form onSubmit={propose}>
 <ObjectFields locale={locale} value={objects} onChange={setObjects} call={call} binding={binding} required={conversation.listing.category==='airport'} goodsRequired weightRequired={conversation.listing.category==='airport'} onBusy={setUploading}/>
 <label><input type="checkbox" checked={free} onChange={e=>setFree(e.target.checked)}/>{t.free}</label>
 {!free&&<label>{t.total}<input name="price" type="number" required min="0.01" max="1000000000" step="0.01" defaultValue={a.values?.price}/></label>}
 <label>{medaCopy[locale].currency}<select name="currency" defaultValue={a.values?.currency??'USD'}>{['CDF','USD','EUR','GBP','CAD','CHF','SEK','ZAR'].map(c=><option key={c}>{c}</option>)}</select></label>
 {(['collection','destination','conditions'] as const).map(k=><label key={k}>{t[k==='collection'?'collectionTerms':k==='destination'?'destinationTerms':k]}<textarea name={k} required minLength={3} maxLength={1000} defaultValue={a.values?.[k]}/></label>)}
 <button disabled={busy||uploading||(conversation.listing.category==='airport'&&!objects.photos.length)}>{t.propose}</button></form>}
 {a.values&&!a.confirmed&&(!conversation.proposal||conversation.proposal.status==='accepted')&&<div className="meda-warning" role="region" aria-label={t.agreement}><p>{t.warning}</p><p><strong>{t.version} {a.version} · {t.total}: {a.values.price} {a.values.currency}{a.values.free_transport?` · ${t.free}`:''}</strong></p>{!a.acknowledged?<><label><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/>{t.acknowledge}</label><button disabled={!ack||busy} onClick={()=>void action('acknowledge')}>{t.acknowledge}</button></>:<button disabled={busy} onClick={()=>void action('confirm')}>{t.confirm}</button>}</div>}
 {a.mutual&&(a.completed_at?<p role="status">{completionText.done}</p>:a.completion_confirmed?<p role="status">{completionText.waiting}</p>:<button type="button" disabled={busy||!binding} onClick={()=>void complete()}>{completionText.confirm}</button>)}
 <details><summary>{t.share}</summary><p>{t.shareHelp}</p><form onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);setBusy(true);void call(`enquiries/${conversation.reference}/handover/`,{revision:conversation.revision,shared_with_participant:true,contact:data.get('contact'),address:data.get('address')}).then(onSaved).catch(()=>setError(t.error)).finally(()=>setBusy(false))}}><label>{t.contact}<input name="contact" required minLength={3} maxLength={300}/></label><label>{t.address}<textarea name="address" required minLength={3} maxLength={1000}/></label><label><input type="checkbox" checked={share} onChange={e=>setShare(e.target.checked)}/>{t.share}</label><button disabled={!share||busy}>{t.share}</button></form></details></>}
 {(conversation.handover??[]).map((item,i)=><div key={i} className="meda-private"><p>{item.contact}</p><p>{item.address}</p></div>)}
 </section>;
}

export function MedaReport({locale,reference,call,binding,kind='publication',allowContentSubstitution=false}:{locale:MedaLocale;reference:string;call:MedaCall;binding?:string|null;kind?:'publication'|'transaction'|'conversation';allowContentSubstitution?:boolean}){
 const t=medaParticipationCopy[locale],[state,setState]=useState(''),[reason,setReason]=useState('other');
 const reportPhotoHelp={fr:'Ces photos sont visibles uniquement par vous et l’assistance chargée du signalement.',en:'Only you and the support team assigned to this report can see these photos.',ln:'Yo mpe lisungi oyo etalaka likambo oyo nde bokoki komona bafoto oyo.',sw:'Wewe na timu ya usaidizi iliyopewa ripoti hii pekee mnaweza kuona picha hizi.'}[locale];
 const [photoRefs,setPhotoRefs]=useState<string[]>([]),[uploading,setUploading]=useState(false),[retryPhoto,setRetryPhoto]=useState<File|null>(null);
 const photoFile=useRef<HTMLInputElement>(null),pendingPhoto=useRef<{file:File;key:string}|null>(null);
 async function uploadEvidence(file:File){
  if(!binding||uploading||state==='…'||photoRefs.length>=5||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){setState(t.error);return;}
  if(pendingPhoto.current?.file!==file)pendingPhoto.current={file,key:crypto.randomUUID()};
  setUploading(true);setState('');
  try{
   const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file)});
   const saved=await call('photos/',{operation_key:pendingPhoto.current.key,mime:file.type,data});
   if(!/^MPH_[A-Za-z0-9]{1,60}$/.test(saved.reference))throw Error();
   setPhotoRefs(current=>current.includes(saved.reference)?current:[...current,saved.reference]);
   pendingPhoto.current=null;setRetryPhoto(null);if(photoFile.current)photoFile.current.value='';
  }catch{setRetryPhoto(file);setState(t.error);}finally{setUploading(false);}
 }
 const contentSubstitution=Boolean(binding)&&kind==='conversation'&&allowContentSubstitution;
 const labels={fr:{harassment:'Harcèlement',fraud:'Tentative de fraude',off_platform_pressure:'Pression pour échanger hors de SHIDA',misleading:'Informations trompeuses',prohibited:'Contenu interdit',other:'Autre problème'},en:{harassment:'Harassment',fraud:'Attempted fraud',off_platform_pressure:'Pressure to move outside SHIDA',misleading:'Misleading information',prohibited:'Prohibited content',other:'Other problem'},ln:{harassment:'Kotungisa',fraud:'Momekano ya kobuba',off_platform_pressure:'Kotinda bosolola libanda ya SHIDA',misleading:'Makambo ya lokuta',prohibited:'Makambo epekisami',other:'Mokakatano mosusu'},sw:{harassment:'Unyanyasaji',fraud:'Jaribio la udanganyifu',off_platform_pressure:'Shinikizo la kuendelea nje ya SHIDA',misleading:'Taarifa za kupotosha',prohibited:'Maudhui yaliyopigwa marufuku',other:'Tatizo jingine'}};
 const transactionLabels={fr:{parcel_mismatch:'Contenu différent',prohibited_items:'Objet interdit',undeclared_items:'Objet non déclaré',no_show:'Absence au rendez-vous',missing_parcel:'Colis manquant',damaged_parcel:'Colis endommagé',transport_delay:'Retard',payment_dispute:'Litige de paiement',impersonation:'Usurpation d’identité',danger:'En cas de danger immédiat, éloignez-vous et contactez les autorités locales. SHIDA n’est pas un service d’urgence.'},en:{parcel_mismatch:'Contents differ',prohibited_items:'Prohibited item',undeclared_items:'Undeclared item',no_show:'No show',missing_parcel:'Missing parcel',damaged_parcel:'Damaged parcel',transport_delay:'Delay',payment_dispute:'Payment dispute',impersonation:'Impersonation',danger:'If you are in immediate danger, move away and contact local authorities. SHIDA is not an emergency service.'},ln:{parcel_mismatch:'Biloko ekeseni',prohibited_items:'Eloko epekisami',undeclared_items:'Eloko eyebisami te',no_show:'Moto ayaki te',missing_parcel:'Colis ezangi',damaged_parcel:'Colis ebebi',transport_delay:'Retard',payment_dispute:'Matata ya mbongo',impersonation:'Komikomisa moto mosusu',danger:'Soki likama ezali sikoyo, longwa wana mpe benga bakonzi ya mboka. SHIDA ezali mosala ya urgence te.'},sw:{parcel_mismatch:'Yaliyomo yanatofautiana',prohibited_items:'Kitu kilichopigwa marufuku',undeclared_items:'Kitu kisichotangazwa',no_show:'Mtu hakufika',missing_parcel:'Kifurushi kimepotea',damaged_parcel:'Kifurushi kimeharibika',transport_delay:'Kuchelewa',payment_dispute:'Mgogoro wa malipo',impersonation:'Kujifanya mtu mwingine',danger:'Ukiwa katika hatari ya haraka, ondoka na uwasiliane na mamlaka za eneo. SHIDA si huduma ya dharura.'}};
 const transactionReasons=['parcel_mismatch','prohibited_items','undeclared_items','no_show','missing_parcel','damaged_parcel','transport_delay','payment_dispute','fraud','harassment','impersonation','other'] as const;
 async function send(event:FormEvent<HTMLFormElement>){event.preventDefault();if(state==='…'||(reason==='content_substitution'&&!contentSubstitution))return;const message=String(new FormData(event.currentTarget).get('message')??'');setState('…');try{
  if(binding){const response=await fetch('/api/shida/personal/trust/reports',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'x-shida-session':binding,'Content-Type':'application/json'},body:JSON.stringify({marketplace:'meda',target_type:kind,target_ref:reference,reason,message,language:locale,channel:'web',...(photoRefs.length?{photo_refs:photoRefs}:{})})});if(!response.ok)throw Error();const value=await response.json();if(!/^SCT_[A-Za-z0-9_-]{1,36}$/.test(String(value.reference)))throw Error();setState(`${t.saved} · ${value.reference}`);}
  else{await call(`reports/${reference}/`,{reason:'other',message,language:locale});setState(t.saved);}
 }catch{setState(t.error);}}
 return <details className="meda-report"><summary>{t.report}</summary><form onSubmit={event=>void send(event)}>{kind==='transaction'&&<p>{transactionLabels[locale].danger}</p>}
  <label>{t.reason}<select value={reason} onChange={event=>setReason(event.target.value)}>
   {(kind==='transaction'?transactionReasons:kind==='conversation'?['harassment','fraud','off_platform_pressure','other'] as const:['misleading','prohibited','fraud','other'] as const).map(code=><option key={code} value={code}>{code in transactionLabels[locale]?transactionLabels[locale][code as keyof typeof transactionLabels.fr]:labels[locale][code as keyof typeof labels.fr]}</option>)}
   {contentSubstitution&&<option value="content_substitution">{medaSenderCopy[locale].contentSubstitution}</option>}
  </select></label>
  <label>{t.reason}<textarea required name="message" minLength={3} maxLength={1000}/></label>
  {binding&&<><label>{t.photos}<input ref={photoFile} type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading||state==='…'||photoRefs.length>=5} onChange={event=>{const file=event.target.files?.[0];if(file)void uploadEvidence(file);}}/></label><p>{reportPhotoHelp}</p><div className="meda-photos">{photoRefs.map(ref=><div key={ref}><MedaPhoto reference={ref} binding={binding} locale={locale}/><button type="button" disabled={state==='…'} onClick={()=>setPhotoRefs(current=>current.filter(item=>item!==ref))}>{t.remove}</button></div>)}</div>{uploading&&<p role="status">{t.uploading}</p>}{retryPhoto&&!uploading&&state===t.error&&<button type="button" onClick={()=>void uploadEvidence(retryPhoto)}>{t.next}</button>}</>}
  <button disabled={state==='…'||uploading}>{t.report}</button><p role="status">{state}</p>
 </form></details>;
}

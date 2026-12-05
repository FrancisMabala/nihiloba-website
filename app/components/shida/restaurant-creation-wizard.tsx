'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import type {RestaurantLocale} from '@/app/services/shida/restaurants-client';
import {request,DashboardApiError} from '@/app/lib/restaurant-seller-browser';
import {restaurantText} from '@/app/lib/restaurant-seller-copy';
import {restaurantOnboardingCopy} from '@/app/lib/restaurant-onboarding-copy';
import {useWorkDraft,leaveWork} from '@/app/lib/restaurant-work';
import './restaurant-creation-wizard.css';
import {ShopIcon} from './wenze-shop-icons';
import {PHOTO_MAX_BYTES,PHOTO_TYPES} from '@/app/lib/restaurant-photo-contract';
import {RestaurantPhotoEditor} from './restaurant-photo-editor';

type Values=Record<string,string|boolean|null>;
type Progress={draft_ref:string;revision:string;status:string;fields:Values;establishment_ref:string|null};
const identity=['name','food_business_type','description'];
const location=['city','commune','quartier','timezone_name','address_visibility','public_address','landmark','confirm_location'];
const kinds=['restaurant','malewa'];
const legacyKinds=['cafe','fast_food','catering'];

export function RestaurantCreationWizard({binding,locale,operationKey,onClose,onCreated}:{binding:string;locale:RestaurantLocale;operationKey:string;onClose:()=>void;onCreated:(ref:string)=>Promise<void>}) {
  const c=restaurantOnboardingCopy[locale], t=(key:string)=>restaurantText(locale,key);
  const [progress,setProgress]=useState<Progress|null>(null),[values,setValues]=useState<Values>({});
  const [step,setStep]=useState(0),[busy,setBusy]=useState(true),[error,setError]=useState(''),[blocked,setBlocked]=useState(false),[confirmed,setConfirmed]=useState(false),[saved,setSaved]=useState(false),[nameError,setNameError]=useState(false);
  const [photoFile,setPhotoFile]=useState<File|null>(null),[photoUrl,setPhotoUrl]=useState(''),[photoError,setPhotoError]=useState(false),[createdRef,setCreatedRef]=useState<string|null>(null),[photoCompleted,setPhotoCompleted]=useState(false);
  const lock=useRef(false),alive=useRef(true),heading=useRef<HTMLHeadingElement>(null),handoffHeading=useRef<HTMLHeadingElement>(null);
  const dirty=!!progress && JSON.stringify(values)!==JSON.stringify(progress.fields);
  const legacyKind=legacyKinds.includes(String(progress?.fields.food_business_type??''))?String(progress?.fields.food_business_type):null;
  useWorkDraft(!createdRef&&(dirty||!!photoFile),t('discard'),locale);
  useEffect(()=>()=>{if(photoUrl)URL.revokeObjectURL(photoUrl)},[photoUrl]);
  const base='personal/restaurants/onboarding';
  const storageKey=`restaurant-onboarding:${binding}`;
  function accept(next:Progress){setProgress(next);setValues(next.fields);setBlocked(false);setConfirmed(false);try{sessionStorage.setItem(storageKey,next.draft_ref);}catch{/* Progress remains recoverable from the authenticated backend. */}}
  async function complete(ref:string){await onCreated(ref);try{sessionStorage.removeItem(storageKey);}catch{/* Storage may be disabled. */}}
  async function finish(ref:string){if(photoFile){setCreatedRef(ref);return;}await complete(ref);}
  function choosePhoto(file?:File){setPhotoError(false);if(!file)return;if(!PHOTO_TYPES.includes(file.type)||!file.size||file.size>PHOTO_MAX_BYTES){setPhotoError(true);return;}setPhotoFile(file);setPhotoUrl(URL.createObjectURL(file));}
  async function perform(work:()=>Promise<void>){
    if(lock.current)return;lock.current=true;setBusy(true);setError('');
    try{await work();}catch(e){if(alive.current){setBlocked(true);setError(e instanceof DashboardApiError&&[401,403,404].includes(e.status)?t('denied'):e instanceof DashboardApiError&&e.status===409?t('conflict'):t('unavailable'));}}
    finally{lock.current=false;if(alive.current)setBusy(false);}
  }
  async function recover(){await perform(async()=>{
    let ref=progress?.draft_ref;
    if(!ref)try{const stored=sessionStorage.getItem(storageKey);if(stored&&/^RON_[a-f0-9]+$/.test(stored))ref=stored;}catch{/* Storage may be disabled. */}
    const next=await request(ref?`${base}/${ref}`:base,ref?{}:{method:'POST',body:JSON.stringify({operation_key:operationKey})},binding) as Progress;
    if(!alive.current)return;
    accept(next);
    if(next.status==='completed'&&next.establishment_ref)await finish(next.establishment_ref);
  });}
  useEffect(()=>{alive.current=true;void recover();return()=>{alive.current=false;};},[]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{heading.current?.focus();},[step]);
  useEffect(()=>{if(createdRef)handoffHeading.current?.focus();},[createdRef]);
  function change(key:string,value:string|boolean){setValues(old=>({...old,[key]:value,...(['city','commune','quartier','address_visibility','public_address','landmark'].includes(key)?{confirm_location:false}:{})}));if(key==='name')setNameError(false);setSaved(false);setConfirmed(false);}
  async function leavePhoto(){if(!createdRef)return;await perform(async()=>complete(createdRef));}
  async function advance(event:FormEvent){event.preventDefault();if(!progress||blocked)return;if(step===0&&!String(values.name??'').trim()){setNameError(true);return;}await perform(async()=>{
    if(step===2){
      if(!confirmed)return;
      const done=await request(`${base}/${progress.draft_ref}/confirm`,{method:'POST',body:JSON.stringify({revision:progress.revision,confirmed:true})},binding) as Progress;
      if(alive.current&&done.establishment_ref){accept(done);await finish(done.establishment_ref);}return;
    }
    const next=await request(`${base}/${progress.draft_ref}`,{method:'PATCH',body:JSON.stringify({revision:progress.revision,fields:values})},binding) as Progress;
    if(alive.current){accept(next);setSaved(true);setStep(step+1);}
  });}
  function label(key:string){return t(key);}
  function field(key:string,required=false){const value=String(values[key]??'');return <label className={key==='description'||key==='public_address'?'rc-wide':''} key={key}><span>{label(key)} {required?'*':`(${c.optional})`}</span>{key==='description'?<textarea maxLength={4000} value={value} onChange={e=>change(key,e.target.value)}/>:key==='timezone_name'?<select value={value} onChange={e=>change(key,e.target.value)}><option value="">—</option>{[...new Set([value,...Intl.supportedValuesOf('timeZone')])].filter(Boolean).map(zone=><option key={zone} value={zone}>{zone.replaceAll('_',' ')}</option>)}</select>:<input required={required} name={key} maxLength={['public_address','landmark'].includes(key)?2000:200} value={value} onChange={e=>change(key,e.target.value)}/>}</label>;}
  if(createdRef)return <section className="rc-wizard rc-photo-handoff container"><div className="rc-content"><h1 ref={handoffHeading} tabIndex={-1}>{c.photoAfterCreate}</h1><p>{c.photoLater}</p><p>{c.photoInvalid} {c.photoPrivacy}</p>{error&&<p role="alert">{error}</p>}<RestaurantPhotoEditor path={`personal/restaurants/${createdRef}`} binding={binding} locale={locale} establishmentName={String(values.name||'')} target="establishment" initialFile={photoFile??undefined} embedded backLabel={photoCompleted?c.photoOpen:c.photoSkip} onAttached={()=>{setPhotoCompleted(true);void leavePhoto();}} onFailure={()=>setError(t('unavailable'))} onBack={()=>void (async()=>{if(await leaveWork())await leavePhoto();})()}/></div></section>;
  return <section className="rc-wizard container" aria-label={c.title}>
    <aside className="rc-aside"><h2>{c.aside}</h2><p>{c.pitch}</p><img src="/images/shida/restaurant-meal.svg" alt="" width="360" height="270"/><ul>{c.benefits.map((benefit,i)=><li key={benefit}><span aria-hidden="true"><ShopIcon name={(['shop','cash','eye'] as const)[i]}/></span><strong>{benefit}</strong></li>)}</ul></aside>
    <div className="rc-content"><header><span className="rc-store-icon" aria-hidden="true"><ShopIcon name="shop"/></span><div><h1>{c.title}</h1><p>{c.intro}</p></div></header>
      <ol className="rc-steps">{c.steps.map((title,i)=><li key={title} aria-current={i===step?'step':undefined}><span>{i+1}</span>{title}</li>)}</ol>
      <h2 ref={heading} tabIndex={-1}>{step+1}. {c.headings[step]}</h2>
      {error&&<div role="alert" className="rc-notice"><p>{error}</p><p>{c.recovery}</p><button type="button" disabled={busy} onClick={()=>void recover()}>{t('reload')}</button></div>}
      {!progress&&!error&&<p role="status">{t('loading')}</p>}
      {progress&&<form onSubmit={advance}>
        <fieldset disabled={busy||blocked}>
          {step===0&&<><div className="rc-fields">{field('name',true)}</div>{nameError&&<p role="alert">{c.nameRequired}</p>}<fieldset className="rc-types"><legend>{t('food_business_type')} *</legend>{kinds.map((kind,index)=><label key={kind}><input type="radio" name="food_business_type" value={kind} required={index===0} checked={values.food_business_type===kind} onChange={()=>change('food_business_type',kind)}/><img src={kind==='restaurant'?'/images/shida/restaurant-cloche.svg':'/images/shida/malewa-takeaway.svg'} alt="" width="64" height="56"/><span><strong>{t(kind)}</strong><small>{kind==='restaurant'?c.restaurant:c.malewa}</small></span></label>)}{legacyKind&&<label className="rc-legacy-type"><input type="radio" name="food_business_type" value={legacyKind} checked={values.food_business_type===legacyKind} onChange={()=>change('food_business_type',legacyKind)}/><span><strong>{t(legacyKind)}</strong><small>{c.existingType}</small></span></label>}</fieldset>{values.food_business_type&&!kinds.includes(String(values.food_business_type))&&values.food_business_type!==legacyKind&&<p className="rc-notice">{c.typeRequired}</p>}<div className="rc-photo-picker"><label><span>{c.photo}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{choosePhoto(event.currentTarget.files?.[0]);event.currentTarget.value='';}}/></label>{photoUrl&&<div className="rc-photo-preview"><img src={photoUrl} alt={c.photo} width="96" height="96"/><button type="button" onClick={()=>{setPhotoFile(null);setPhotoUrl('');setPhotoError(false)}}>{c.photoRemove}</button></div>}{photoError&&<p role="alert">{c.photoInvalid}</p>}</div><div className="rc-fields">{field('description')}</div></>}
          {step===1&&<><p>{c.location}</p><div className="rc-fields">{['city','commune','quartier'].map(key=>field(key))}{field('timezone_name')}<label><span>{t('address_visibility')}</span><select value={String(values.address_visibility??'broad')} onChange={e=>change('address_visibility',e.target.value)}><option value="broad">{t('broad')}</option><option value="public">{t('public')}</option></select></label>{field('public_address')}{field('landmark')}</div><label className="rc-check"><input type="checkbox" checked={values.confirm_location===true} required={values.address_visibility==='public'} onChange={e=>change('confirm_location',e.target.checked)}/><span>{c.consent}</span></label><p className="rc-notice">{c.later}</p></>}
          {step===2&&<><div className="rc-review">{[identity,location].map((keys,i)=><section key={i}><h3>{c.steps[i]} <button type="button" onClick={()=>setStep(i)}>{c.edit}</button></h3><dl>{keys.map(key=><div key={key}><dt>{label(key)}</dt><dd>{key==='confirm_location'?(values[key]===true?'✓':'—'):['food_business_type','address_visibility'].includes(key)?t(String(values[key]??'')):String(values[key]||'—')}</dd></div>)}</dl></section>)}</div><p className="rc-notice">{c.private}</p><label className="rc-check"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>{c.confirm}</span></label></>}
        </fieldset>
        <footer><button type="button" disabled={busy} onClick={async ()=>{if(step>0&&!blocked)setStep(step-1);else if((await leaveWork()))onClose();}}>{step>0&&!blocked?c.back:c.cancel}</button><button className="button button-primary" disabled={busy||blocked||step===2&&!confirmed}>{busy?t('saving'):step===2?c.create:c.next} <span aria-hidden="true">→</span></button></footer>
        <p role="status" className="rc-progress">{saved?c.saved:c.resume}{photoFile&&` ${c.photoSelected}`}</p>
      </form>}
    </div>
  </section>;
}

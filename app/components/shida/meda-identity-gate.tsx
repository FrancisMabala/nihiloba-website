'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import Image from 'next/image';
import {publicProfileRequest,PUBLIC_PROFILE_CONSENT,PUBLIC_PROFILE_IMAGE_LIMIT,PUBLIC_PROFILE_IMAGE_TYPES,type PublicProfileOwner} from '../../lib/public-profile-browser';
import {announcePersonalProfileChange} from '../../lib/personal-profile-browser';
import {medaIdentityCopy} from '../../lib/meda-identity-copy';
import type {MedaLocale} from '../../lib/meda-copy';

export type MedaIdentity={eligible:boolean;first_name:string|null;family_name:string|null;phone_verified:boolean;photo:{url:string}|null;missing:string[];revision:string|null};
type Props={locale:MedaLocale;binding:string;identity:MedaIdentity;onRefresh:()=>Promise<MedaIdentity>;onContinue:()=>void;onCancel:()=>void};

export function CurrentPhoto({binding}:{binding:string}){
 const image=useRef<HTMLImageElement>(null);
 useEffect(()=>{const element=image.current;if(!element)return;const controller=new AbortController();let objectUrl:string|undefined;
  void publicProfileRequest(binding,'',{signal:controller.signal}).then(response=>response.json() as Promise<PublicProfileOwner>)
   .then(owner=>owner.avatar?.asset_ref?publicProfileRequest(binding,`/avatar/${owner.avatar.asset_ref}`,{signal:controller.signal}):null)
   .then(response=>response?.blob()).then(blob=>{if(!controller.signal.aborted&&blob?.type==='image/jpeg'&&blob.size>0&&blob.size<=PUBLIC_PROFILE_IMAGE_LIMIT){objectUrl=URL.createObjectURL(blob);element.src=objectUrl;element.hidden=false;}}).catch(()=>{});
  return()=>{controller.abort();element.removeAttribute('src');element.hidden=true;if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[binding]);
 // The authenticated photo is displayed only from a session-bound object URL.
 // eslint-disable-next-line @next/next/no-img-element
 return <img ref={image} alt="" width={72} height={72} hidden/>;
}

export function MedaIdentityGate({locale,binding,identity,onRefresh,onContinue,onCancel}:Props){
 const t=medaIdentityCopy[locale];
 const [first,setFirst]=useState(identity.first_name??''),[family,setFamily]=useState(identity.family_name??'');
 const [file,setFile]=useState<File|null>(null);
 const preview=useMemo(()=>file?URL.createObjectURL(file):null,[file]);
 const [photoConsent,setPhotoConsent]=useState(false),[accepted,setAccepted]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[saved,setSaved]=useState(false);
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview);},[preview]);
 async function run(action:()=>Promise<void>){if(busy)return;setBusy(true);setError(false);setSaved(false);try{await action();setSaved(true);}catch{setError(true);}finally{setBusy(false);}}
 async function saveName(){await run(async()=>{
  const response=await fetch('/api/shida/personal/security/profile/',{headers:{'x-shida-session':binding},cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error();const profile=await response.json();
  const update=await fetch('/api/shida/personal/security/profile/',{method:'POST',cache:'no-store',signal:AbortSignal.timeout(12000),headers:{'Content-Type':'application/json','x-shida-session':binding},body:JSON.stringify({revision:profile.revision,values:{first_name:first.trim(),family_name:family.trim()}})});
  if(!update.ok)throw Error();announcePersonalProfileChange();await onRefresh();
 });}
 async function savePhoto(){if(!file||!photoConsent||!PUBLIC_PROFILE_IMAGE_TYPES.includes(file.type)||file.size>PUBLIC_PROFILE_IMAGE_LIMIT||file.size===0){setError(true);return;}await run(async()=>{
  const owner:PublicProfileOwner=await (await publicProfileRequest(binding,'')).json();
  const query=new URLSearchParams({expected_revision:String(owner.revision)});
  if(owner.profile_ref)query.set('expected_profile_ref',owner.profile_ref);
  const staged=await publicProfileRequest(binding,`/avatar?${query}`,{method:'POST',headers:{'Content-Type':file.type},body:file});
  const asset=(await staged.json()).asset_ref;
  const displayName=owner.display_name??`${first.trim()} ${family.trim().charAt(0)}.`;
  await publicProfileRequest(binding,'',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({expected_profile_ref:owner.profile_ref,expected_revision:owner.revision,display_name:displayName,introduction:owner.introduction,public_city:owner.public_city,consent_version:PUBLIC_PROFILE_CONSENT,consent_accepted:true,avatar_asset_ref:asset})});
  setFile(null);setPhotoConsent(false);await onRefresh();
 });}
 async function declare(){if(!accepted||!identity.revision)return;await run(async()=>{
  const response=await fetch('/api/shida/personal/meda/identity/',{method:'POST',cache:'no-store',signal:AbortSignal.timeout(12000),headers:{'Content-Type':'application/json','x-shida-session':binding},body:JSON.stringify({accepted:true,revision:identity.revision})});
  if(!response.ok)throw Error();const updated:MedaIdentity=await response.json();if(!updated.eligible)throw Error();onContinue();
 });}
 const missing=new Set(identity.missing),nameMissing=missing.has('first_name')||missing.has('family_name');
 const display=first.trim()&&family.trim()?`${first.trim()} ${family.trim().charAt(0)}.`:'';
 return <section className="meda-panel meda-identity-gate" aria-labelledby="meda-identity-title">
  <h2 id="meda-identity-title">{t.title}</h2><p>{t.help}</p>
  {error&&<p role="alert">{t.error}</p>}{saved&&<p role="status">{t.saved}</p>}
   <div className="meda-identity-preview"><strong>{t.preview}</strong><span>{display}</span>{preview?<Image src={preview} alt="" width={72} height={72} unoptimized/>:identity.photo?<CurrentPhoto key={identity.photo.url} binding={binding}/>:null}</div>
   <div className="meda-identity-name"><label>{t.first}<input autoComplete="given-name" value={first} maxLength={100} onChange={event=>{setFirst(event.target.value);setAccepted(false);}}/></label><label>{t.family}<input autoComplete="family-name" value={family} maxLength={100} onChange={event=>{setFamily(event.target.value);setAccepted(false);}}/></label></div>
  {(nameMissing||first!==identity.first_name||family!==identity.family_name)&&<button disabled={busy||!first.trim()||!family.trim()} onClick={()=>void saveName()}>{t.saveName}</button>}
   <div className="meda-identity-photo"><label>{t.photo}<input type="file" accept={PUBLIC_PROFILE_IMAGE_TYPES.join(',')} onChange={event=>{setFile(event.target.files?.[0]??null);setPhotoConsent(false);setAccepted(false);}}/></label><small>{t.choose}</small><label className="meda-identity-consent"><input type="checkbox" checked={photoConsent} onChange={event=>setPhotoConsent(event.target.checked)}/>{t.photoConsent}</label><button disabled={busy||!file||!photoConsent} onClick={()=>void savePhoto()}>{t.savePhoto}</button></div>
  {!identity.phone_verified&&<div className="meda-identity-phone"><p>{t.phone}</p><a className="button button-primary" href={`${locale==='en'?'':'/'+locale}/shida/space/?view=settings#account-verification`}>{t.account} →</a></div>}
   {identity.missing.length===0&&<><label className="meda-identity-consent"><input type="checkbox" checked={accepted} disabled={first.trim()!==identity.first_name||family.trim()!==identity.family_name||Boolean(file)} onChange={event=>setAccepted(event.target.checked)}/>{t.declaration}</label><button className="button button-primary" disabled={busy||!accepted||first.trim()!==identity.first_name||family.trim()!==identity.family_name||Boolean(file)} onClick={()=>void declare()}>{t.continue}</button></>}
  <button type="button" disabled={busy} onClick={onCancel}>{t.cancel}</button>
 </section>;
}

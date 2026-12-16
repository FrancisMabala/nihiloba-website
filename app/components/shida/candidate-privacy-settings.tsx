'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {jobSearchRequest,JobSearchError} from '../../lib/job-search-api';
import {CandidateRecruiterPreview,type RecruiterProjection} from './candidate-recruiter-preview';
import type {MarketplaceLocale} from './marketplace-account-copy';

type Profile={reference:string;type:string;version:string;visibility:string;discovery_enabled:boolean;show_availability:boolean;allow_invitations:boolean;recruiter_preview:null|RecruiterProjection};
type Data={profiles:Profile[];blocked_organizations:{reference:string;name:string}[]};
const copy={
 fr:{title:'Confidentialité et recruteurs',discovery:'Découverte par les recruteurs',discoveryHelp:'Activez ou désactivez la visibilité dans les paramètres de votre profil. Elle expire après 30 jours.',enabled:'Visible avec votre consentement',disabled:'Profil privé',availability:'Afficher ma disponibilité',invitations:'Autoriser les invitations des recruteurs',preview:'Aperçu visible par les recruteurs',previewEmpty:'Votre profil est privé. Aucun aperçu n’est partagé.',cv:'CV et lettre de motivation',cvHelp:'Chaque document est partagé uniquement quand vous le choisissez pour une candidature. Ces réglages ne donnent pas accès à vos documents.',blocked:'Organisations bloquées',blockedEmpty:'Aucune organisation bloquée.',unblock:'Débloquer',saved:'Préférences enregistrées.',failed:'Impossible d’enregistrer. Réessayez.',loading:'Chargement des préférences…',reopen:'Rouvrir les préférences'},
 en:{title:'Privacy and recruiters',discovery:'Recruiter discovery',discoveryHelp:'Turn visibility on or off in your profile settings. It expires after 30 days.',enabled:'Visible with your consent',disabled:'Private profile',availability:'Show my availability',invitations:'Allow recruiter invitations',preview:'Preview recruiters can see',previewEmpty:'Your profile is private. No preview is shared.',cv:'CV and cover letter',cvHelp:'Each document is shared only when you choose it for an application. These settings do not grant document access.',blocked:'Blocked organisations',blockedEmpty:'No blocked organisations.',unblock:'Unblock',saved:'Preferences saved.',failed:'Could not save. Try again.',loading:'Loading preferences…',reopen:'Reload preferences'},
 ln:{title:'Sekele mpe bapesi mosala',discovery:'Komonana epai ya bapesi mosala',discoveryHelp:'Fungola to kanga komonana na bobongisi ya profil. Esilaka nsima ya mikolo 30.',enabled:'Emonani na ndingisa na yo',disabled:'Profil ya sekele',availability:'Lakisa ntango nazali libre',invitations:'Ndima mabengisi ya bapesi mosala',preview:'Oyo bapesi mosala bakoki komona',previewEmpty:'Profil na yo ezali ya sekele. Eloko te ekabolami.',cv:'CV mpe mokanda ya bosengi',cvHelp:'Mokanda ekabolamaka kaka soki oponi yango mpo na bosengi ya mosala. Bobongisi oyo epesi nzela ya mikanda te.',blocked:'Baorganisation epekisami',blockedEmpty:'Organisation moko te epekisami.',unblock:'Longola epekiseli',saved:'Bobongisi ebombami.',failed:'Tokoki kobomba te. Meka lisusu.',loading:'Kozwa bobongisi…',reopen:'Zongisa bobongisi'},
 sw:{title:'Faragha na waajiri',discovery:'Kuonekana kwa waajiri',discoveryHelp:'Washa au zima kuonekana katika mipangilio ya wasifu. Huisha baada ya siku 30.',enabled:'Unaonekana kwa idhini yako',disabled:'Wasifu wa faragha',availability:'Onyesha upatikanaji wangu',invitations:'Ruhusu mialiko ya waajiri',preview:'Mwonekano kwa waajiri',previewEmpty:'Wasifu wako ni wa faragha. Hakuna mwonekano unaoshirikiwa.',cv:'Wasifu wa kazi na barua',cvHelp:'Kila hati inashirikiwa tu unapoiichagua kwa ombi. Mipangilio hii hairuhusu ufikiaji wa hati.',blocked:'Mashirika yaliyozuiwa',blockedEmpty:'Hakuna shirika lililozuiwa.',unblock:'Ondoa kizuizi',saved:'Mapendeleo yamehifadhiwa.',failed:'Imeshindikana kuhifadhi. Jaribu tena.',loading:'Inapakia mapendeleo…',reopen:'Pakia tena mapendeleo'},
} as const;

const invitationHelp={
 fr:['Rendez votre profil visible pour recevoir des invitations. Si vous le masquez, vous devrez les réactiver.', 'Les recruteurs peuvent vous proposer une offre via SHIDA. Votre numéro et votre e-mail restent privés.'],
 en:['Make your profile visible to receive invitations. If you hide it, you’ll need to enable invitations again.', 'Recruiters can invite you to a job through SHIDA. Your number and email stay private.'],
 ln:['Lakisa profil na yo mpo na kozwa mabengisi. Soki obombi yango, osengeli lisusu kondima mabengisi.', 'Bato oyo bazali koluka basali bakoki kobengisa yo na mosala na SHIDA. Nimero mpe e-mail na yo ekotikala ya kobombama.'],
 sw:['Onyesha wasifu wako ili upokee mialiko. Ukiuficha, utahitaji kuruhusu mialiko tena.', 'Waajiri wanaweza kukualika kwa kazi kupitia SHIDA. Nambari na barua pepe yako zinabaki za faragha.'],
};
function discoverable(profile:Profile){
 return profile.visibility==='open_to_work'&&profile.discovery_enabled===true;
}

export function CandidatePrivacySettings({locale,binding,onUnauthorized,onSaved}:{onSaved?:()=>void;locale:MarketplaceLocale;binding:string;onUnauthorized:()=>void}){
 const t=copy[locale],[data,setData]=useState<Data|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const generation=useRef(0),lock=useRef(false),auth=useRef(onUnauthorized);
 useEffect(()=>{auth.current=onUnauthorized},[onUnauthorized]);
 const lifetime=useRef<AbortController|null>(null);
 const invalidate=useCallback(()=>{generation.current+=1;lock.current=false;},[]);
 const load=useCallback(async(signal?:AbortSignal)=>{
  const epoch=++generation.current;setError('');setData(null);setNotice('');
  try{const value=await jobSearchRequest<Data>(binding,locale,'privacy','GET',undefined,signal);if(!signal?.aborted&&epoch===generation.current){setData(value);setError('');return true}}
  catch(e){if(!signal?.aborted&&epoch===generation.current){if(e instanceof JobSearchError&&e.status===401)auth.current();else setError(t.failed)}}
 },[binding,locale,t.failed]);
 useEffect(()=>{const ctrl=new AbortController();lifetime.current=ctrl;queueMicrotask(()=>{if(!ctrl.signal.aborted){setBusy(false);void load(ctrl.signal)}});const refresh=()=>{if(!document.hidden&&!lock.current)void load(ctrl.signal)};
 document.addEventListener('visibilitychange',refresh);
 return()=>{ctrl.abort();invalidate();document.removeEventListener('visibilitychange',refresh)}},[load,invalidate]);
 const blocksHeading=useRef<HTMLHeadingElement>(null);
 const followedBlockLink=useRef(false);
 useEffect(()=>{
  if(!data||followedBlockLink.current||window.location.hash!=='#candidate-blocked-organizations')return;
  const heading=blocksHeading.current;
  if(!heading)return;
  followedBlockLink.current=true;
  // The fragment can arrive before the signed-in workspace has mounted.
  // Leave focus alone if the user started editing while the request was pending.
  if(document.activeElement!==document.body&&document.activeElement!==heading)return;
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'start'});
 },[data]);
 async function change(profile:Profile,key:'show_availability'|'allow_invitations'){
  if(lock.current||(key==='allow_invitations'&&!discoverable(profile)))return;
  const epoch=++generation.current,signal=lifetime.current?.signal;
  lock.current=true;setBusy(true);setError('');setNotice('');
  const updated={...profile,show_availability:key==='show_availability'?!profile.show_availability:profile.show_availability,allow_invitations:discoverable(profile)&&(key==='allow_invitations'?!profile.allow_invitations:profile.allow_invitations===true)};
  try{
   const {profile:saved}=await jobSearchRequest<{profile:Profile}>(binding,locale,`privacy/profiles/${encodeURIComponent(profile.reference)}`,'PUT',{expected_version:profile.version,show_availability:updated.show_availability,allow_invitations:updated.allow_invitations},signal);
   if(epoch!==generation.current)return;
   if(saved.reference!==profile.reference||saved.type!==profile.type||!saved.version||saved.allow_invitations!==updated.allow_invitations||saved.show_availability!==updated.show_availability||(saved.allow_invitations&&!discoverable(saved)))throw new JobSearchError(409);
   setData(current=>current?{...current,profiles:current.profiles.map(item=>item.reference===profile.reference?saved:item)}:current);
   setNotice(t.saved);onSaved?.();
  }catch(e){
   if(epoch!==generation.current)return;
   setData(null);
   if(e instanceof JobSearchError&&e.status===401)auth.current();
   else if(e instanceof JobSearchError&&e.status===409){await load(signal);if(!signal?.aborted)setError(t.failed)}
   else setError(t.failed);
  }
  finally{if(!signal?.aborted){lock.current=false;setBusy(false)}}
 }
 async function unblock(reference:string){
  const signal=lifetime.current?.signal;
  if(lock.current||!signal||signal.aborted)return;
  const epoch=++generation.current;
  lock.current=true;setBusy(true);setError('');setNotice('');
  try{
   await jobSearchRequest(binding,locale,`privacy/organizations/${encodeURIComponent(reference)}`,'DELETE',undefined,signal);
   if(signal.aborted||epoch!==generation.current)return;
   const refreshed=await load(signal);
   if(refreshed&&!signal.aborted&&generation.current===epoch+1)setNotice(t.saved);
  }catch(e){
   if(signal.aborted||epoch!==generation.current)return;
   if(e instanceof JobSearchError&&e.status===401)auth.current();else setError(t.failed);
  }finally{if(!signal.aborted){lock.current=false;setBusy(false)}}
 }
 const profiles=data?.profiles.filter(profile=>profile.type==='professional')??[];
 return <section className="candidate-privacy-settings" aria-busy={busy}><h2>{t.title}</h2>
  {error&&<p role="alert">{error} <button type="button" onClick={()=>void load()}>{t.reopen}</button></p>}{notice&&<p role="status">{notice}</p>}{!data&&!error&&<p role="status">{t.loading}</p>}
  {profiles.map(profile=><div className="candidate-privacy-profile" key={profile.reference}><h3>{t.discovery}</h3><p>{discoverable(profile)?t.enabled:t.disabled}</p><small>{t.discoveryHelp}</small>
   <label className="candidate-privacy-toggle"><span>{t.availability}</span><input type="checkbox" role="switch" checked={profile.show_availability} disabled={busy} onChange={()=>void change(profile,'show_availability')}/></label>
   <label className="candidate-privacy-toggle"><span>{t.invitations}<small id={`invitation-help-${profile.reference}`}>{invitationHelp[locale][discoverable(profile)?1:0]}</small></span><input type="checkbox" role="switch" aria-label={t.invitations} aria-describedby={`invitation-help-${profile.reference}`} checked={discoverable(profile)&&profile.allow_invitations===true} disabled={busy||!discoverable(profile)} onChange={()=>void change(profile,'allow_invitations')}/></label>
   {discoverable(profile)&&profile.recruiter_preview?<CandidateRecruiterPreview locale={locale} profile={profile.recruiter_preview}/>:<p>{t.previewEmpty}</p>}
  </div>)}
  <div><h3>{t.cv}</h3><p>{t.cvHelp}</p></div><div><h3 ref={blocksHeading} id="candidate-blocked-organizations" tabIndex={-1}>{t.blocked}</h3>{data&&!data.blocked_organizations.length&&<p>{t.blockedEmpty}</p>}{data?.blocked_organizations.map(item=><div className="candidate-privacy-block" key={item.reference}><span>{item.name}</span><button type="button" disabled={busy} onClick={()=>void unblock(item.reference)}>{t.unblock}</button></div>)}</div>
 </section>;
}

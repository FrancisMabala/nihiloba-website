'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {jobSearchRequest,JobSearchError} from '../../lib/job-search-api';
import type {MarketplaceLocale} from './marketplace-account-copy';

type Profile={reference:string;type:string;version:string;visibility:string;discovery_enabled:boolean;show_availability:boolean;allow_invitations:boolean;recruiter_preview:null|{name?:string;desired_titles?:string[];city?:string;availability?:string|null}};
type Data={profiles:Profile[];blocked_organizations:{reference:string;name:string}[]};
const copy={
 fr:{title:'Confidentialité et recruteurs',discovery:'Découverte par les recruteurs',discoveryHelp:'Activez ou désactivez la visibilité dans les paramètres de votre profil. Elle expire après 30 jours.',enabled:'Visible avec votre consentement',disabled:'Profil privé',availability:'Afficher ma disponibilité',invitations:'Autoriser les invitations des recruteurs',preview:'Aperçu visible par les recruteurs',previewEmpty:'Votre profil est privé. Aucun aperçu n’est partagé.',cv:'CV et lettre de motivation',cvHelp:'Chaque document est partagé uniquement quand vous le choisissez pour une candidature. Ces réglages ne donnent pas accès à vos documents.',blocked:'Organisations bloquées',blockedEmpty:'Aucune organisation bloquée.',unblock:'Débloquer',saved:'Préférences enregistrées.',failed:'Impossible d’enregistrer. Réessayez.',loading:'Chargement des préférences…',reopen:'Rouvrir les préférences'},
 en:{title:'Privacy and recruiters',discovery:'Recruiter discovery',discoveryHelp:'Turn visibility on or off in your profile settings. It expires after 30 days.',enabled:'Visible with your consent',disabled:'Private profile',availability:'Show my availability',invitations:'Allow recruiter invitations',preview:'Preview recruiters can see',previewEmpty:'Your profile is private. No preview is shared.',cv:'CV and cover letter',cvHelp:'Each document is shared only when you choose it for an application. These settings do not grant document access.',blocked:'Blocked organisations',blockedEmpty:'No blocked organisations.',unblock:'Unblock',saved:'Preferences saved.',failed:'Could not save. Try again.',loading:'Loading preferences…',reopen:'Reload preferences'},
 ln:{title:'Sekele mpe bapesi mosala',discovery:'Komonana epai ya bapesi mosala',discoveryHelp:'Fungola to kanga komonana na bobongisi ya profil. Esilaka nsima ya mikolo 30.',enabled:'Emonani na ndingisa na yo',disabled:'Profil ya sekele',availability:'Lakisa ntango nazali libre',invitations:'Ndima mabengisi ya bapesi mosala',preview:'Oyo bapesi mosala bakoki komona',previewEmpty:'Profil na yo ezali ya sekele. Eloko te ekabolami.',cv:'CV mpe mokanda ya bosengi',cvHelp:'Mokanda ekabolamaka kaka soki oponi yango mpo na bosengi ya mosala. Bobongisi oyo epesi nzela ya mikanda te.',blocked:'Baorganisation epekisami',blockedEmpty:'Organisation moko te epekisami.',unblock:'Longola epekiseli',saved:'Bobongisi ebombami.',failed:'Tokoki kobomba te. Meka lisusu.',loading:'Kozwa bobongisi…',reopen:'Zongisa bobongisi'},
 sw:{title:'Faragha na waajiri',discovery:'Kuonekana kwa waajiri',discoveryHelp:'Washa au zima kuonekana katika mipangilio ya wasifu. Huisha baada ya siku 30.',enabled:'Unaonekana kwa idhini yako',disabled:'Wasifu wa faragha',availability:'Onyesha upatikanaji wangu',invitations:'Ruhusu mialiko ya waajiri',preview:'Mwonekano kwa waajiri',previewEmpty:'Wasifu wako ni wa faragha. Hakuna mwonekano unaoshirikiwa.',cv:'Wasifu wa kazi na barua',cvHelp:'Kila hati inashirikiwa tu unapoiichagua kwa ombi. Mipangilio hii hairuhusu ufikiaji wa hati.',blocked:'Mashirika yaliyozuiwa',blockedEmpty:'Hakuna shirika lililozuiwa.',unblock:'Ondoa kizuizi',saved:'Mapendeleo yamehifadhiwa.',failed:'Imeshindikana kuhifadhi. Jaribu tena.',loading:'Inapakia mapendeleo…',reopen:'Pakia tena mapendeleo'},
} as const;

export function CandidatePrivacySettings({locale,binding,onUnauthorized}:{locale:MarketplaceLocale;binding:string;onUnauthorized:()=>void}){
 const t=copy[locale],[data,setData]=useState<Data|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const generation=useRef(0),lock=useRef(false),auth=useRef(onUnauthorized);
 useEffect(()=>{auth.current=onUnauthorized},[onUnauthorized]);
 const load=useCallback(async(signal?:AbortSignal)=>{
  const epoch=++generation.current;
  try{const value=await jobSearchRequest<Data>(binding,locale,'privacy','GET',undefined,signal);if(!signal?.aborted&&epoch===generation.current){setData(value);setError('')}}
  catch(e){if(!signal?.aborted&&epoch===generation.current){if(e instanceof JobSearchError&&e.status===401)auth.current();else setError(t.failed)}}
 },[binding,locale,t.failed]);
 useEffect(()=>{const ctrl=new AbortController();queueMicrotask(()=>{if(!ctrl.signal.aborted)void load(ctrl.signal)});return()=>ctrl.abort()},[load]);
 async function change(profile:Profile,key:'show_availability'|'allow_invitations'){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');
  const updated={...profile,show_availability:key==='show_availability'?!profile.show_availability:profile.show_availability,allow_invitations:key==='allow_invitations'?!profile.allow_invitations:profile.allow_invitations};
  setData(current=>current?{...current,profiles:current.profiles.map(item=>item.reference===profile.reference?updated:item)}:current);
  try{const result=await jobSearchRequest<{profile:Profile}>(binding,locale,`privacy/profiles/${encodeURIComponent(profile.reference)}`,'PUT',{expected_version:profile.version,show_availability:updated.show_availability,allow_invitations:updated.allow_invitations});setData(current=>current?{...current,profiles:current.profiles.map(item=>item.reference===profile.reference?result.profile:item)}:current);setNotice(t.saved)}
  catch(e){setData(current=>current?{...current,profiles:current.profiles.map(item=>item.reference===profile.reference?profile:item)}:current);if(e instanceof JobSearchError&&e.status===401)auth.current();else{setError(t.failed);if(e instanceof JobSearchError&&e.status===409)void load()}}
  finally{lock.current=false;setBusy(false)}
 }
 async function unblock(reference:string){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');
  try{await jobSearchRequest(binding,locale,`privacy/organizations/${encodeURIComponent(reference)}`,'DELETE');await load();setNotice(t.saved)}
  catch(e){if(e instanceof JobSearchError&&e.status===401)auth.current();else setError(t.failed)}finally{lock.current=false;setBusy(false)}
 }
 const profiles=data?.profiles.filter(profile=>profile.type==='professional')??[];
 return <section className="candidate-privacy-settings" aria-busy={busy}><h2>{t.title}</h2>
  {error&&<p role="alert">{error} <button type="button" onClick={()=>void load()}>{t.reopen}</button></p>}{notice&&<p role="status">{notice}</p>}{!data&&!error&&<p role="status">{t.loading}</p>}
  {profiles.map(profile=><div className="candidate-privacy-profile" key={profile.reference}><h3>{t.discovery}</h3><p>{profile.discovery_enabled?t.enabled:t.disabled}</p><small>{t.discoveryHelp}</small>
   <label className="candidate-privacy-toggle"><span>{t.availability}</span><input type="checkbox" role="switch" checked={profile.show_availability} disabled={busy} onChange={()=>void change(profile,'show_availability')}/></label>
   <label className="candidate-privacy-toggle"><span>{t.invitations}</span><input type="checkbox" role="switch" checked={profile.allow_invitations} disabled={busy} onChange={()=>void change(profile,'allow_invitations')}/></label>
   <div className="candidate-privacy-preview"><h3>{t.preview}</h3>{profile.recruiter_preview?<p><strong>{profile.recruiter_preview.name}</strong><br/>{[profile.recruiter_preview.desired_titles?.join(', '),profile.recruiter_preview.city,profile.recruiter_preview.availability].filter(Boolean).join(' · ')}</p>:<p>{t.previewEmpty}</p>}</div>
  </div>)}
  <div><h3>{t.cv}</h3><p>{t.cvHelp}</p></div><div><h3>{t.blocked}</h3>{data&&!data.blocked_organizations.length&&<p>{t.blockedEmpty}</p>}{data?.blocked_organizations.map(item=><div className="candidate-privacy-block" key={item.reference}><span>{item.name}</span><button type="button" disabled={busy} onClick={()=>void unblock(item.reference)}>{t.unblock}</button></div>)}</div>
 </section>;
}

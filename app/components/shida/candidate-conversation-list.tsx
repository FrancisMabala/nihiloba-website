'use client';

import {useEffect,useRef,useState} from 'react';
import {jobSearchCopy,jobSearchPath} from '../../lib/job-search-copy';
import {candidateApplicationPath,candidateStatusLabel} from './candidate-employment';
import {EmploymentBrowserError,loadCandidateConversations} from '../../services/shida/employment-browser-client';
import type {CandidateConversation} from '../../services/shida/employment-client';
import {SpaceIcon} from './account-space-icon';

type Locale='fr'|'en'|'ln'|'sw';
const copy={
 fr:{title:'Conversations de candidature',empty:'Aucun message de candidature',more:'Afficher plus',open:'Ouvrir la conversation'},
 en:{title:'Application conversations',empty:'No application messages yet',more:'Show more',open:'Open conversation'},
 ln:{title:'Masolo ya bacandidature',empty:'Nsango ya candidature ezali naino te',more:'Lakisa mosusu',open:'Fungola lisolo'},
 sw:{title:'Mazungumzo ya maombi',empty:'Bado hakuna ujumbe wa maombi',more:'Onyesha zaidi',open:'Fungua mazungumzo'},
} as const;

export function CandidateConversationList({binding,locale,onUnauthorized}:{binding:string;locale:Locale;onUnauthorized:()=>void}){
 const [rows,setRows]=useState<CandidateConversation[]>([]),[before,setBefore]=useState<string|null>(null);
 const [nextCursor,setNextCursor]=useState<string|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(false),[revision,setRevision]=useState(0);
 const unauthorized=useRef(onUnauthorized);
 useEffect(()=>{unauthorized.current=onUnauthorized;},[onUnauthorized]);
 const t=copy[locale],j=jobSearchCopy[locale];
 useEffect(()=>{
  const controller=new AbortController();
  loadCandidateConversations(controller.signal,before).then(result=>{
   if(controller.signal.aborted)return;
   setRows(previous=>before===null?result.conversations:[...previous,...result.conversations]);
   setNextCursor(result.next_cursor);setBusy(false);setError(false);
  }).catch(cause=>{if(controller.signal.aborted)return;setBusy(false);if(cause instanceof EmploymentBrowserError&&[401,403,409].includes(cause.status)){setRows([]);setNextCursor(null);unauthorized.current();}else{if(cause instanceof EmploymentBrowserError&&cause.status===404){setRows([]);setNextCursor(null);}setError(true);}});
  return()=>controller.abort();
 },[binding,before,revision]);
 const dates=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'});
 return <section className="candidate-conversations" aria-label={t.title}>
  <div className="candidate-conversations-heading"><h2>{t.title}</h2><button type="button" onClick={()=>{setRows([]);setBusy(true);setError(false);setNextCursor(null);if(before===null)setRevision(value=>value+1);else setBefore(null);}}>{j.refresh}</button></div>
  {error&&<p role="alert">{j.error} <button type="button" onClick={()=>{setBusy(true);setRevision(value=>value+1);}}>{j.retry}</button></p>}
  {busy&&<p role="status">{j.loading}</p>}
  {!busy&&!error&&!rows.length&&<p className="candidate-conversations-empty">{t.empty} <a href={jobSearchPath(locale,'applications')}>{j.applications}</a></p>}
  {!!rows.length&&<div className="candidate-conversation-rows">{rows.map(item=><a className="candidate-conversation-row" key={item.application_ref} href={candidateApplicationPath(locale,item.application_ref)} aria-label={`${t.open}: ${item.job_title}`}>
   <span className="candidate-conversation-icon" aria-hidden="true"><SpaceIcon name="requests"/></span>
   <span className="candidate-conversation-main"><strong>{item.job_title}</strong><small>{item.employer_name} · {candidateStatusLabel(locale,item.status)}</small><span className="candidate-conversation-preview">{item.preview}</span></span>
   <time dateTime={item.last_message_at}>{dates.format(new Date(item.last_message_at))}</time>
  </a>)}</div>}
  {!busy&&!error&&nextCursor&&<div className="candidate-conversations-more"><button type="button" onClick={()=>{setBusy(true);setBefore(nextCursor);}}>{t.more}</button></div>}
 </section>;
}

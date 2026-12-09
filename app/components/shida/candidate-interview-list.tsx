'use client';

import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import type {MarketplaceLocale as Locale} from './marketplace-account-copy';
import type {CandidateInterview} from '../../services/shida/employment-client';
import {loadCandidateInterviewPage} from '../../services/shida/employment-browser-client';
import {ManagementSecondaryTabs} from './management-secondary-tabs';
import './candidate-application-actions.css';

const copy={
 fr:{title:'Entretiens',upcoming:'À venir',history:'Historique',empty:'Aucun entretien dans cette liste.',more:'Afficher plus',error:'Impossible de charger les entretiens.',retry:'Réessayer'},
 en:{title:'Interviews',upcoming:'Upcoming',history:'History',empty:'No interviews in this list.',more:'Show more',error:'Could not load interviews.',retry:'Try again'},
 ln:{title:'Ba entretien',upcoming:'Ekoya',history:'Lisolo',empty:'Entretien ezali te na liste oyo.',more:'Lakisa mosusu',error:'Tokoki kofungola ba entretien te.',retry:'Meka lisusu'},
 sw:{title:'Mahojiano',upcoming:'Yanayokuja',history:'Historia',empty:'Hakuna mahojiano katika orodha hii.',more:'Onyesha zaidi',error:'Imeshindikana kupakia mahojiano.',retry:'Jaribu tena'},
} as const;

function path(locale:Locale,reference:string){return `${locale==='fr'?'/fr/shida/mes-candidatures':`${locale==='en'?'':`/${locale}`}/shida/my-applications`}/${encodeURIComponent(reference)}`}

export function CandidateInterviewList({locale}:{locale:Locale}){
 const t=copy[locale];
 const [view,setView]=useState<'upcoming'|'history'>('upcoming');
 const [rows,setRows]=useState<CandidateInterview[]>([]),[more,setMore]=useState(false),[busy,setBusy]=useState(true),[error,setError]=useState(false),[revision,setRevision]=useState(0);
 const generation=useRef(0);
 useEffect(()=>{let active=true;const guard=generation,epoch=++guard.current;loadCandidateInterviewPage(view).then(result=>{if(active&&guard.current===epoch){setRows(result.interviews);setMore(result.has_more)}}).catch(()=>{if(active&&guard.current===epoch)setError(true)}).finally(()=>{if(active&&guard.current===epoch)setBusy(false)});return()=>{active=false;if(guard.current===epoch)guard.current++}},[view,revision]);
 function choose(next:'upcoming'|'history'){if(next===view)return;generation.current++;setBusy(true);setError(false);setRows([]);setMore(false);setView(next)}
 function retry(){generation.current++;setBusy(true);setError(false);setMore(false);setRevision(value=>value+1)}
 async function next(){if(busy||!more)return;const epoch=generation.current;setBusy(true);try{const result=await loadCandidateInterviewPage(view,rows.length);if(generation.current===epoch){setRows(current=>[...current,...result.interviews]);setMore(result.has_more)}}catch{if(generation.current===epoch)setError(true)}finally{if(generation.current===epoch)setBusy(false)}}
 return <section className="candidate-interview-list"><h2>{t.title}</h2><ManagementSecondaryTabs label={t.title} tabs={[{key:'upcoming',label:t.upcoming},{key:'history',label:t.history}]} active={view} onNavigate={choose}/>
  {error?<p role="alert">{t.error} <button type="button" onClick={retry}>{t.retry}</button></p>:busy&&!rows.length?<p role="status">…</p>:!rows.length?<p>{t.empty}</p>:<div className="candidate-interview-rows">{rows.map(row=><Link key={row.reference} href={path(locale,row.application_ref!)}><span><strong>{row.job_title}</strong><small>{row.title}</small></span><time dateTime={row.starts_at}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:row.timezone_name}).format(new Date(row.starts_at))} · {row.timezone_name}</time></Link>)}</div>}
  {more&&!error&&<button type="button" disabled={busy} onClick={()=>void next()}>{t.more}</button>}
 </section>;
}

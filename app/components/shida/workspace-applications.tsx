'use client';
import {useEffect,useState} from 'react';
import {jobSearchCopy,jobSearchPath} from '../../lib/job-search-copy';
import {jobSearchRequest,type JobSearchList} from '../../lib/job-search-api';
import type {CandidateApplication} from '../../types/shida-employment';
import {listingText} from '../../lib/personal-missions-copy';
import {candidateApplicationPath,candidateStatusLabel} from './candidate-employment';
import {initials} from '../../lib/employer-initials';
import {SpaceIcon} from './account-space-icon';
import {marketplacePath} from './marketplace';
import {CompactEmptyState} from './compact-empty-state';
import {CandidateInterviewList} from './candidate-interview-list';

export const applicationsCopy={
 fr:{empty:'Vous n’avez pas encore envoyé de candidature.',detailsEmpty:'Retrouvez ici toutes vos candidatures envoyées depuis SHIDA ou WhatsApp et suivez leur évolution.',scope:'Les candidatures externes ne sont pas ajoutées automatiquement.',many:'Voir mes offres enregistrées',open:'Voir ma candidature',sent:'Envoyée le',interview:'Entretien prévu',details:'Voir l’entretien',countOne:'candidature',countMany:'candidatures'},
 en:{empty:'You haven’t submitted any applications yet.',detailsEmpty:'Track the progress of applications you send through SHIDA or WhatsApp here.',scope:'External applications are not added automatically.',many:'View my saved jobs',open:'View my application',sent:'Submitted on',interview:'Interview scheduled',details:'View interview',countOne:'application',countMany:'applications'},
 ln:{empty:'Otindi naino candidature moko te.',detailsEmpty:'Talá awa ndenge ba candidatures oyo otindi na SHIDA to WhatsApp ezali kokende.',scope:'Bacandidature ya libándá ebakisamaka yango moko te.',many:'Talá misala nabombi',open:'Talá candidature na ngai',sent:'Etindami na',interview:'Entretien ebongisami',details:'Talá entretien',countOne:'candidature',countMany:'bacandidature'},
 sw:{empty:'Bado hujatuma ombi la kazi.',detailsEmpty:'Fuatilia hapa maombi yote uliyotuma kupitia SHIDA au WhatsApp.',scope:'Maombi ya nje hayaongezwi moja kwa moja.',many:'Angalia kazi nilizohifadhi',open:'Angalia ombi langu',sent:'Limetumwa tarehe',interview:'Mahojiano yamepangwa',details:'Angalia mahojiano',countOne:'ombi',countMany:'maombi'}
};
type Locale=keyof typeof applicationsCopy;
function SavedNextStep({locale,binding,refresh,unauthorized}:{refresh:number;locale:Locale;binding:string;unauthorized:()=>void}){
 const [list,setList]=useState<JobSearchList|null>(null),[failed,setFailed]=useState(false),[revision,setRevision]=useState(0);
 useEffect(()=>{const controller=new AbortController();
 jobSearchRequest<JobSearchList>(binding,locale,'saved?preview=1','GET',undefined,controller.signal).then(v=>{if(!controller.signal.aborted){setList(v);setFailed(false);}},e=>{if(controller.signal.aborted)return;if(e.status===401)unauthorized();else setFailed(true);});
 return()=>controller.abort();},[binding,locale,revision,refresh,unauthorized]);
 const t=jobSearchCopy[locale],c=applicationsCopy[locale];
 if(failed)return <div role="alert">{t.error} <button onClick={()=>{setFailed(false);setRevision(v=>v+1);}}>{t.retry}</button></div>;
 if(!list)return <p role="status">{t.loading}</p>;
 if(!list.total)return null;
 return <a className="workspace-inline-link" href={jobSearchPath(locale,'saved')}>{c.many}</a>;
}
// Recruitment stores a calendar date and wall-clock time; do not shift them by inventing a timezone.
function upcoming(item:CandidateApplication){
 if(item.status!=='interview_confirmed')return null;
 const d=item.interview.date,t=item.interview.time;
 if(!d||!t||!/^\d{4}-\d{2}-\d{2}$/.test(d)||!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(t))return null;
 const date=new Date(d+'T'+t);
 return date.getDate()===Number(d.slice(-2))&&date.getTime()>Date.now()?date:null;
}
export function EmptyApplications({locale,binding,refresh,unauthorized}:{refresh:number;locale:Locale;binding:string;unauthorized:()=>void}){
 const c=applicationsCopy[locale];
 return <CompactEmptyState className="applications-empty" icon={<SpaceIcon name="send"/>} title={c.empty} description={c.detailsEmpty}
  action={<><a className="button button-primary" href={marketplacePath(locale,'/shida/emplois')}>{jobSearchCopy[locale].browse}</a>
   <SavedNextStep refresh={refresh} locale={locale} binding={binding} unauthorized={unauthorized}/></>}/>;
}
export function WorkspaceApplications({locale,applications,showInterviews=true}:{locale:Locale;applications:CandidateApplication[];showInterviews?:boolean}){
 const c=applicationsCopy[locale],dates=new Intl.DateTimeFormat(locale,{dateStyle:'medium'});
 return <><div className="workspace-app-list">{[...applications].sort((a,b)=>(b.created_at??'').localeCompare(a.created_at??'')).map(item=>{
  const interview=upcoming(item),created=item.created_at?new Date(item.created_at):null;
  return <article className="workspace-record" key={item.reference}><span className="workspace-record-icon app-tile" aria-hidden="true">{item.employer_name?.trim()?initials(item.employer_name):<SpaceIcon name="requests"/>}</span>
   <div className="workspace-record-body"><h3>{item.job_title}</h3>{item.offer_removed&&<strong>{listingText(locale,'gone')}</strong>}<p>{[item.employer_name,item.job_location].filter(Boolean).join(' · ')}</p>
    {created&&Number.isFinite(created.getTime())&&<small>{c.sent} <time dateTime={item.created_at!}>{dates.format(created)}</time></small>}
    {item.submission_source==='web'&&<small>SHIDA Web</small>}
    {item.submission_source==='whatsapp'&&<small>WhatsApp</small>}</div>
   <div className="workspace-app-status"><span data-status={interview?'interview':item.status}>{interview?c.interview:candidateStatusLabel(locale,item.status)}</span>{interview&&<small>{new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(interview)}</small>}</div>
   <div className="workspace-record-actions"><a href={candidateApplicationPath(locale,item.reference)+(interview?'#interview':'')}>{interview?c.details:c.open}</a></div>
  </article>;})}</div>
  {showInterviews&&<CandidateInterviewList locale={locale}/>}<p className="workspace-scope">{c.scope}</p></>;
}

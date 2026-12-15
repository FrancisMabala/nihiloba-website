'use client';

import {useEffect,useRef,useState} from 'react';
import {jobSearchRequest,type JobRecommendations} from '../../lib/job-search-api';
import {jobSearchPath} from '../../lib/job-search-copy';
import {candidateRecommendationsCopy as copy} from '../../lib/candidate-recommendations-copy';
import type {MarketplaceLocale as Locale} from './marketplace-account-copy';

export function CandidateRecommendations({locale,binding,revision,onUnauthorized}:{locale:Locale;binding:string;revision:number;onUnauthorized:()=>void}){
 const t=copy[locale],prefix=locale==='en'?'':`/${locale}`;
 const [data,setData]=useState<JobRecommendations|null>(null),[error,setError]=useState(false),[reload,setReload]=useState(0);
 const auth=useRef(onUnauthorized);useEffect(()=>{auth.current=onUnauthorized},[onUnauthorized]);
 useEffect(()=>{const ctrl=new AbortController();jobSearchRequest<JobRecommendations>(binding,locale,'recommendations','GET',undefined,ctrl.signal).then(result=>{if(!ctrl.signal.aborted){setData(result);setError(false)}}).catch(err=>{if(!ctrl.signal.aborted){if(err.status===401)auth.current();else setError(true)}});return()=>ctrl.abort()},[binding,locale,revision,reload]);
 if(!error&&data?.has_profile&&!data.recommendations.length)return null;
 return <section className="candidate-recommendations" aria-label={t.title}><div className="candidate-recommendations-heading"><h2>{t.title}</h2></div>
  {error?<p role="alert">{t.error} <button type="button" onClick={()=>setReload(value=>value+1)}>{t.retry}</button></p>:!data?<p role="status">…</p>:!data.has_profile?<p className="recommendation-invite">{t.profile} <a href={jobSearchPath(locale,'profiles')}>{{fr:'Compléter mon profil',en:'Complete my profile',ln:'Silisá profil na ngai',sw:'Kamilisha wasifu wangu'}[locale]}</a></p>:!data.recommendations.length?<p>{t.empty}</p>:<div className="candidate-recommendation-rows">{data.recommendations.map(job=><a key={job.reference} href={`${prefix}/shida/emplois/${encodeURIComponent(job.reference)}`}><span><strong>{job.title}</strong>{job.location&&<small>{job.location}</small>}{job.reason_codes.length>0&&<small>{job.reason_codes.map(reason=>t.reasons[reason]).join(' · ')}</small>}</span></a>)}</div>}
 </section>
}

'use client';

import {useEffect,useRef,useState} from 'react';
import {jobSearchRequest,type JobRecommendations} from '../../lib/job-search-api';
import {jobSearchPath} from '../../lib/job-search-copy';
import type {MarketplaceLocale as Locale} from './marketplace-account-copy';

const copy={
 fr:{title:'Offres pour moi',intro:'Offres actives liées à votre profil professionnel.',empty:'Aucune offre correspondante pour le moment.',profile:'Créez ou complétez votre profil pour voir des offres adaptées.',profiles:'Mes profils',error:'Impossible de charger ces offres.',retry:'Réessayer',reasons:{desired_title:'Métier recherché',skills:'Compétences',experience:'Expérience',category:'Catégorie',city:'Ville',preferred_area:'Zone souhaitée'}},
 en:{title:'Jobs for me',intro:'Active jobs related to your professional profile.',empty:'No matching jobs right now.',profile:'Create or complete your profile to see relevant jobs.',profiles:'My profiles',error:'Could not load these jobs.',retry:'Try again',reasons:{desired_title:'Desired role',skills:'Skills',experience:'Experience',category:'Category',city:'City',preferred_area:'Preferred area'}},
 ln:{title:'Misala mpo na ngai',intro:'Misala ya sikawa oyo etali profil na yo ya mosala.',empty:'Mosala oyo ekokani ezali naino te.',profile:'Salá to bongisá profil na yo mpo na komona misala oyo etali yo.',profiles:'Baprofils na ngai',error:'Tokoki kozwa misala oyo te.',retry:'Meka lisusu',reasons:{desired_title:'Mosala olingi',skills:'Makoki',experience:'Mayele ya mosala',category:'Etape',city:'Engumba',preferred_area:'Esika olingi'}},
 sw:{title:'Kazi kwa ajili yangu',intro:'Kazi zilizo wazi zinazohusiana na wasifu wako wa kitaaluma.',empty:'Hakuna kazi zinazolingana kwa sasa.',profile:'Unda au kamilisha wasifu wako ili kuona kazi zinazofaa.',profiles:'Wasifu wangu',error:'Imeshindikana kupakia kazi hizi.',retry:'Jaribu tena',reasons:{desired_title:'Kazi unayotafuta',skills:'Ujuzi',experience:'Uzoefu',category:'Aina',city:'Jiji',preferred_area:'Eneo unalopendelea'}},
} as const;

export function CandidateRecommendations({locale,binding,revision,onUnauthorized}:{locale:Locale;binding:string;revision:number;onUnauthorized:()=>void}){
 const t=copy[locale],prefix=locale==='en'?'':`/${locale}`;
 const [data,setData]=useState<JobRecommendations|null>(null),[error,setError]=useState(false),[reload,setReload]=useState(0);
 const auth=useRef(onUnauthorized);useEffect(()=>{auth.current=onUnauthorized},[onUnauthorized]);
 useEffect(()=>{const ctrl=new AbortController();jobSearchRequest<JobRecommendations>(binding,locale,'recommendations','GET',undefined,ctrl.signal).then(result=>{if(!ctrl.signal.aborted){setData(result);setError(false)}}).catch(err=>{if(!ctrl.signal.aborted){if(err.status===401)auth.current();else setError(true)}});return()=>ctrl.abort()},[binding,locale,revision,reload]);
 return <section className="candidate-recommendations" aria-label={t.title}><div className="candidate-recommendations-heading"><h2>{t.title}</h2><p>{t.intro}</p></div>
  {error?<p role="alert">{t.error} <button type="button" onClick={()=>setReload(value=>value+1)}>{t.retry}</button></p>:!data?<p role="status">…</p>:!data.has_profile?<p>{t.profile} <a href={jobSearchPath(locale,'profiles')}>{t.profiles}</a></p>:!data.recommendations.length?<p>{t.empty}</p>:<div className="candidate-recommendation-rows">{data.recommendations.map(job=><a key={job.reference} href={`${prefix}/shida/emplois/${encodeURIComponent(job.reference)}`}><span><strong>{job.title}</strong>{job.location&&<small>{job.location}</small>}{job.reason_codes.length>0&&<small>{job.reason_codes.map(reason=>t.reasons[reason]).join(' · ')}</small>}</span></a>)}</div>}
 </section>
}

'use client';
import {useEffect,useRef,useState} from 'react';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import {jobSearchRequest,JobSearchError} from '../../lib/job-search-api';
import {professionalApplicationCopy} from '../../lib/professional-application-copy';
import './professional-job-apply.css';

type Application={reference:string;status:string};
type Preflight={job:{reference:string;title:string;revision:string;status:'open'|'closed'};profiles:{reference:string;name:string}[];application:Application|null};
const detail=(locale:Locale,offer:string)=>`${locale==='en'?'':`/${locale}`}/shida/emplois/${encodeURIComponent(offer)}`;
const applicationPath=(locale:Locale,reference:string)=>`${locale==='fr'?'/fr/shida/mes-candidatures':`${locale==='en'?'':`/${locale}`}/shida/my-applications`}/${encodeURIComponent(reference)}`;

export function ProfessionalJobApply({locale,binding,offer,onUnauthorized}:{locale:Locale;binding:string;offer:string;onUnauthorized:()=>void}){
 const t=professionalApplicationCopy[locale];
 const [data,setData]=useState<Preflight|null>(null),[selection,setSelection]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false),[submitted,setSubmitted]=useState(false),[revision,setRevision]=useState(0);
 const sending=useRef(false),alive=useRef(false),key=useRef(crypto.randomUUID()),unauthorized=useRef(onUnauthorized);
 useEffect(()=>{unauthorized.current=onUnauthorized},[onUnauthorized]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 useEffect(()=>{let active=true;const controller=new AbortController();jobSearchRequest<Preflight>(binding,locale,`jobs/${encodeURIComponent(offer)}/application`,'GET',undefined,controller.signal).then(value=>{if(active){setData(value);setSelection(previous=>value.profiles.some(p=>p.reference===previous)?previous:value.profiles[0]?.reference??'');setError('')}}).catch(value=>{if(active){if(value instanceof JobSearchError&&value.status===401)unauthorized.current();else setError(t.error)}});return()=>{active=false;controller.abort()}},[binding,locale,offer,revision,t.error]);
 async function refresh(){return jobSearchRequest<Preflight>(binding,locale,`jobs/${encodeURIComponent(offer)}/application`)}
 async function submit(){if(!data||!selection||sending.current||data.application||data.job.status!=='open')return;sending.current=true;setBusy(true);setError('');setUncertain(false);
  try{
   const latest=await refresh();if(!alive.current)return;setData(latest);
   if(latest.application)return;
   if(latest.job.status!=='open'||latest.job.revision!==data.job.revision||!latest.profiles.some(p=>p.reference===selection)){setError(t.changed);return;}
   setUncertain(true);
   try{const response=await jobSearchRequest<{application:Application;replayed:boolean}>(binding,locale,`jobs/${encodeURIComponent(offer)}/application`,'POST',{profile_ref:selection,expected_job_revision:latest.job.revision,idempotency_key:key.current,confirmed:true});if(alive.current){setData({...latest,application:response.application});setSubmitted(!response.replayed);setUncertain(false)}}
   catch(value){if(value instanceof JobSearchError&&value.status===401){unauthorized.current();return}if(value instanceof JobSearchError&&[409,404,422,429].includes(value.status)){setUncertain(false);setError(value.status===409?t.changed:t.error);setRevision(n=>n+1);return}try{const resolved=await refresh();if(alive.current){setData(resolved);setUncertain(false);if(!resolved.application)setError(t.error)}}catch{if(alive.current)setError(t.error)}}
  }catch(value){if(alive.current){if(value instanceof JobSearchError&&value.status===401)unauthorized.current();else setError(t.error)}}
  finally{sending.current=false;if(alive.current)setBusy(false)}
 }
 const profiles=`${locale==='en'?'':`/${locale}`}/shida/space?view=job-search&section=profiles&job=${encodeURIComponent(offer)}`;
 return <section className="professional-apply"><a href={detail(locale,offer)}>{t.back}</a><h2>{t.title}</h2>
  {!data?<p role={error?'alert':'status'}>{error||t.loading} {error&&<button type="button" onClick={()=>setRevision(n=>n+1)}>{t.retry}</button>}</p>:<>
   <h3>{data.job.title}</h3>
   {data.application?<div role="status"><p>{submitted?t.sent:t.existing}</p><a className="button button-primary" href={applicationPath(locale,data.application.reference)}>{t.view}</a></div>:data.job.status!=='open'?<p role="status">{t.closed}</p>:data.profiles.length===0?<><p>{t.profileNeeded}</p><a className="button button-primary" href={profiles}>{t.createProfile}</a></>:<form onSubmit={event=>{event.preventDefault();void submit()}}><label>{t.profile}<select value={selection} disabled={busy} onChange={event=>setSelection(event.target.value)}>{data.profiles.map(profile=><option key={profile.reference} value={profile.reference}>{profile.name}</option>)}</select></label><p>{t.review}</p><p className="professional-apply-privacy">{t.privacy}</p>{error&&<p role="alert">{error}</p>}{uncertain&&<p role="status">{t.checking}</p>}<button type="submit" className="button button-primary" disabled={busy||!selection}>{busy?t.sending:t.submit}</button> <a href={profiles}>{t.createProfile}</a></form>}
  </>}
 </section>;
}

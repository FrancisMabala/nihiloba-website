'use client';

import {useJobOverviewSection,OverviewPlaceholder,overviewHeading} from './job-overview-section';
import {jobSearchRequest,type JobRecommendations} from '../../lib/job-search-api';
import {jobSearchCopy,jobSearchPath} from '../../lib/job-search-copy';
import {candidateRecommendationsCopy as copy} from '../../lib/candidate-recommendations-copy';
import type {MarketplaceLocale as Locale} from './marketplace-account-copy';

export function CandidateRecommendations({locale,binding,revision,onUnauthorized}:{locale:Locale;binding:string;revision:number;onUnauthorized:()=>void}){
 const t=copy[locale],prefix=locale==='en'?'':`/${locale}`;
 const {data,failed:error,retry}=useJobOverviewSection(
  signal=>jobSearchRequest<JobRecommendations>(binding,locale,'recommendations','GET',undefined,signal),
  onUnauthorized,revision
 );
 if(!error&&data?.has_profile&&!data.recommendations.length)return null;
 return <section className="candidate-recommendations" aria-label={t.title}><div className="candidate-recommendations-heading"><h2 ref={overviewHeading} data-overview-heading tabIndex={-1}>{t.title}</h2></div>
  {error?<p role="alert">{t.error} <button type="button" onClick={retry}>{t.retry}</button></p>:!data?<OverviewPlaceholder label={jobSearchCopy[locale].loading}/>:!data.has_profile?<p className="recommendation-invite">{t.profile} <a href={jobSearchPath(locale,'profiles')}>{{fr:'Compléter mon profil',en:'Complete my profile',ln:'Silisá profil na ngai',sw:'Kamilisha wasifu wangu'}[locale]}</a></p>:<div className="candidate-recommendation-rows">{data.recommendations.map(job=><a key={job.reference} href={`${prefix}/shida/emplois/${encodeURIComponent(job.reference)}`}><span><strong>{job.title}</strong>{job.location&&<small>{job.location}</small>}{job.reason_codes.length>0&&<small>{job.reason_codes.map(reason=>t.reasons[reason]).join(' · ')}</small>}</span></a>)}</div>}
 </section>
}

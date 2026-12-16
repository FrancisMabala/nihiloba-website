'use client';
import {useState,type ReactNode} from 'react';
import {jobSearchCopy,jobSearchPath,type JobSearchSection} from '../../lib/job-search-copy';
import {personalSpaceMobileCopy} from '../../lib/personal-space-mobile-copy';
import {candidateWorkspaceCopy} from '../../lib/candidate-workspace-copy';
import {jobOverviewCopy,jobOverviewExtraCopy} from '../../lib/job-overview-copy';
import {JobSearchError,jobSearchRequest,JOB_PREVIEW_LIMIT,type JobSearchItem,type JobSearchList} from '../../lib/job-search-api';
import {loadApplicationPage,loadCandidateInterviewPage} from '../../services/shida/employment-browser-client';
import {candidateApplicationPath,candidateStatusLabel} from './candidate-employment';
import {SpaceIcon} from './account-space-icon';
import {useJobOverviewSection as useSection,OverviewPlaceholder,overviewHeading} from './job-overview-section';
import {CandidateRecommendations} from './candidate-recommendations';
import {MarketplaceImage} from './marketplace-image';
import {candidateResumeStep} from '../../lib/candidate-ux';
import {candidateCopy} from '../../lib/candidate-profile-copy';

type Locale=keyof typeof jobOverviewCopy;
type ProfileKind='professional'|'occasional_work';
type Profiles={
 profiles:{type:string;archived:boolean;reference:string;visibility:string;values:Parameters<typeof candidateResumeStep>[0]}[];
 progress:{profile_type:string;state:string;public_ref:string}[];
 metadata:{required:Record<ProfileKind,string[]>};
};

function profileOverview(data:Profiles):Profiles{
 if(!Array.isArray(data?.profiles)||!Array.isArray(data.progress))throw new JobSearchError(502);
 for(const profile of data.profiles){
  if(!profile?.type||!profile.reference||typeof profile.archived!=='boolean')throw new JobSearchError(502);
  if(profile.archived||(profile.type!=='professional'&&profile.type!=='occasional_work'))continue;
  const required=data.metadata?.required?.[profile.type];
  const values=profile.values;
  // Missing response fields are not evidence that the candidate left them blank.
  if(!values||typeof values!=='object'||Array.isArray(values)||!Array.isArray(required)||
     !required.every(key=>typeof key==='string'&&Object.hasOwn(values,key)))throw new JobSearchError(502);
 }
 if(data.progress.some(d=>!d?.profile_type||!d.public_ref||!d.state))throw new JobSearchError(502);
 return data;
}

type Summary={saved_offers:number;applications:number;followed_employers:number;interviews:number;unread_messages:number;drafts:number;to_do:{interview_confirmations:number;incomplete_applications:number}};

export function JobOverview({locale,binding,destination,unauthorized,revision}:{locale:Locale;binding:string;destination:(item:JobSearchItem)=>string;unauthorized:()=>void;revision:number}){
 const t=jobSearchCopy[locale],u=jobOverviewCopy[locale],x=jobOverviewExtraCopy[locale];
 const summary=useSection(s=>jobSearchRequest<Summary>(binding,locale,'summary','GET',undefined,s),unauthorized,revision);
 const saved=useSection(s=>jobSearchRequest<JobSearchList>(binding,locale,'saved?preview=1','GET',undefined,s),unauthorized,revision);
 const follows=useSection(s=>jobSearchRequest<JobSearchList>(binding,locale,'following?preview=1','GET',undefined,s),unauthorized,revision);
 const apps=useSection(loadApplicationPage,unauthorized,revision);
 const profiles=useSection(async signal=>{
  const r=await fetch('/api/shida/personal/candidate/?language='+locale,{headers:{'X-Shida-Session':binding},credentials:'same-origin',cache:'no-store',signal});
  if(!r.ok)throw new JobSearchError(r.status);return profileOverview(await r.json());
 },unauthorized,revision);
 const copy=candidateWorkspaceCopy[locale];
 const labels=personalSpaceMobileCopy[locale].tabs;
 const conversations=`${locale==='en'?'':'/'+locale}/shida/space?view=messages&employment=1`;
 const actions=summary.data?.to_do;
 const unread=summary.data?.unread_messages;
 const [showDrafts,setShowDrafts]=useState(false);
 const path=(section:JobSearchSection)=>jobSearchPath(locale,section);
 function panel<T>(title:string,state:ReturnType<typeof useSection<T>>,render:(d:T)=>ReactNode,more?:JobSearchSection){
  if(!state.failed && state.data && typeof state.data==="object" && "total" in state.data && state.data.total===0)return null;
  return <section className="search-panel"><header><h2 ref={overviewHeading} data-overview-heading tabIndex={-1}>{title}</h2>{more&&<a href={path(more)} aria-label={title+' — '+u.all}>{u.all}</a>}</header>
   {state.failed?<div role="alert">{t.error} <button onClick={state.retry}>{t.retry}</button></div>:state.data===null?<OverviewPlaceholder label={t.loading}/>:render(state.data)}</section>;
 }
 const plural=new Intl.PluralRules(locale),fmt=new Intl.NumberFormat(locale);
 return <>
  <div className="activities-summary search-counts">{([
   {key:'saved',value:summary.data?.saved_offers??saved.data?.total,icon:'bookmark',label:(n:number)=>u.counts[0][plural.select(n)==='one'?0:1]},
   {key:'applications',value:summary.data?.applications??apps.data?.total,icon:'requests',label:(n:number)=>u.counts[1][plural.select(n)==='one'?0:1]},
   {key:'interviews',value:summary.data?.interviews,icon:'management',label:()=>x.interviews},
   {key:'following',value:summary.data?.followed_employers??follows.data?.total,icon:'business',label:(n:number)=>u.counts[2][plural.select(n)==='one'?0:1]},
   {key:'messages',value:summary.data?.unread_messages,icon:'messages',label:()=>x.unread},
   {key:'drafts',value:summary.data?.drafts,icon:'edit',label:()=>x.drafts},
  ] as const).map(item=><a key={item.key} data-counter={item.key} href={item.key==='messages'?conversations:item.key==='drafts'?'#candidate-draft-destinations':path(item.key)}
    aria-expanded={item.key==='drafts'?showDrafts:undefined} aria-controls={item.key==='drafts'?'candidate-draft-destinations':undefined}
    onClick={item.key==='drafts'?event=>{event.preventDefault();setShowDrafts(value=>!value);}:undefined}><SpaceIcon name={item.icon}/><strong>{item.value===undefined?'—':fmt.format(item.value)}</strong><span>{item.label(item.value??0).toLocaleLowerCase(locale)}</span></a>)}</div>
  <nav id="candidate-draft-destinations" hidden={!showDrafts} aria-label={x.drafts}>
   {(['applications','profiles','cvs','documents'] as const).map(key=><a key={key} href={key==='applications'?path(key)+'#application-drafts':path(key)}>{labels[key]}</a>)}
  </nav>
  {summary.failed&&<p role="alert">{t.error} <button type="button" onClick={summary.retry}>{t.retry}</button></p>}
  {actions&&(actions.interview_confirmations>0||actions.incomplete_applications>0||!!unread)&&
   <section className="job-search-todo"><h2>{x.todo}</h2>
    {actions.interview_confirmations>0&&<a href={path('interviews')}><strong>{fmt.format(actions.interview_confirmations)}</strong> {x.confirmations}</a>}
    {!!unread&&<a href={conversations}><strong>{fmt.format(unread)}</strong> {x.unread}</a>}
    {actions.incomplete_applications>0&&<a href={path('applications')+'#application-drafts'}><strong>{fmt.format(actions.incomplete_applications)}</strong> {x.incomplete}</a>}
   </section>}
  {summary.data&&summary.data.interviews>0&&actions?.interview_confirmations===0&&
   <UpcomingInterview key={revision} binding={binding} locale={locale} unauthorized={unauthorized}/>}
  <CandidateRecommendations revision={revision} locale={locale} binding={binding} onUnauthorized={unauthorized}/>
  <div className="search-panels">
   {panel(t.profiles,profiles,d=>(['professional','occasional_work'] as const).map(kind=>{
    const profile=d.profiles.find(v=>v.type===kind&&!v.archived);
    const drafts=d.progress.filter(v=>v.profile_type===kind);
    const draft=drafts.find(v=>v.state==='active')??drafts.find(v=>v.state==='expired');
    const text=candidateCopy[locale];
    const incomplete=profile&&candidateResumeStep(profile.values,d.metadata.required[kind],kind)<2;
    const visibility=profile?.visibility;
    const status=visibility==='private'||visibility==='open_to_work'||visibility==='paused'||visibility==='unavailable'||visibility==='expired'?text[visibility]:null;
    const availability=profile?.values.availability;
    const query=new URLSearchParams({profile:kind});
    const ref=profile?.reference||draft?.public_ref;
    if(ref)query.set('record',ref);
    const [label,action]=profile?(incomplete?[copy.complete,copy.completeAction]:[copy.edit,u.edit])
     :draft?.state==='expired'?[text.recover,text.recover]:draft?[copy.complete,copy.completeAction]:[copy.start,u.create];
    return <a className="search-profile-row" key={kind} href={path('profiles')+'&'+query}>
     <SpaceIcon name={kind==='professional'?'management':'people'}/>
     <span className="profile-purpose"><strong>{kind==='professional'?copy.company:copy.individual}</strong>
      {!profile&&draft&&<small>{draft.state==='active'?copy.draft:copy.expiredDraft}</small>}
      {status&&<small>{text.visibility} · {status}</small>}
      {typeof availability==='string'&&availability.trim()&&<small>{text.fields.availability} · {availability}</small>}
     </span>
     <b aria-label={label}>{action}</b>
    </a>;
   }))}
   {panel(follows.data?.total!=null? t.following+" ("+fmt.format(follows.data.total)+")":t.following,follows,list=>list.items.length?list.items.slice(0,JOB_PREVIEW_LIMIT).map(item=>!item.available||!item.reference?<p key={item.relation_ref}>{t.unavailable}</p>:
    <a className="search-row search-row-link followed-preview" href={destination(item)} key={item.relation_ref}><span className="search-avatar" aria-hidden="true"><MarketplaceImage src={item.logo??null} alt="" fallback={(item.name?.trim()||'').split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join('').toLocaleUpperCase(locale)||'–'} sizes="40px"/></span><strong>{item.name}</strong>
     <span className="search-row-action">{u.view}</span></a>):<p>{t.emptyFollowing}</p>,(follows.data?.total??0)>JOB_PREVIEW_LIMIT?'following':undefined)}
  </div>
  <div className="search-panels">
   {panel(u.recent,apps,page=>page.applications.length?[...page.applications].sort((a,b)=>(b.created_at??'').localeCompare(a.created_at??'')).slice(0,JOB_PREVIEW_LIMIT).map(a=>
    <article className="search-row" key={a.reference}><div><strong>{a.job_title}</strong><small>{[a.employer_name,candidateStatusLabel(locale,a.status)].filter(Boolean).join(' · ')}</small></div>
     <a className="search-end" href={candidateApplicationPath(locale,a.reference)}>{u.track}</a></article>):<p>{copy.empty}</p>,(apps.data?.total??0)>JOB_PREVIEW_LIMIT?'applications':undefined)}
   {panel(t.saved,saved,list=>list.items.length?list.items.slice(0,JOB_PREVIEW_LIMIT).map(item=>{
    if(!item.available||!item.reference)return <p key={item.relation_ref}>{t.unavailable}</p>;
    const status=item.status==='open'?u.open:item.status==='expired'?t.expired:item.status==='closed'||item.status==='archived'?u.closed:t.unavailable;
    return <a className="search-row saved-preview search-row-link" href={destination(item)} key={item.relation_ref}>
     <span className="search-avatar saved-preview-icon" aria-hidden="true"><MarketplaceImage src={item.logo??null} alt="" fallback={item.employer_name?.trim().slice(0,2).toLocaleUpperCase(locale)||'•'} sizes="44px"/></span>
     <div className="search-row-content"><strong>{item.name}</strong><small>{[item.employer_name,item.location].filter(Boolean).join(' · ')}</small>
      {item.external_redirect&&<small>{copy.external}</small>}
      <span className="search-row-action">{u.view}</span></div>
     <div className="search-badges"><span data-open={item.status==='open'}>{status}</span></div></a>;
   }):<p>{t.emptySaved}</p>,(saved.data?.total??0)>JOB_PREVIEW_LIMIT?'saved':undefined)}
  </div>
 </>;
}

// Historical interviews count toward the total. Only the upcoming list can
// identify a future appointment, and the summary already links proposals.
function UpcomingInterview({binding,locale,unauthorized}:{binding:string;locale:Locale;unauthorized:()=>void}){
 const t=jobSearchCopy[locale];
 const label=jobOverviewExtraCopy[locale].interviews;
 const {data,failed,retry}=useSection(async signal=>{
  const page=await loadCandidateInterviewPage('upcoming',0,{binding,signal});
  const now=Date.now();
  const next=page.interviews.filter(row=>row.state==='confirmed'&&Date.parse(row.starts_at)>now)
   .sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at))[0];
  if(!next?.application_ref)return {appointment:null};
  const time=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:next.timezone_name});
  return {appointment:{href:candidateApplicationPath(locale,next.application_ref),title:next.job_title,
   start:next.starts_at,date:time.format(new Date(next.starts_at)),zone:next.timezone_name}};
 },unauthorized,0);
 const event=data?.appointment;
 if(data&&!event)return null;
 return <section className="job-search-todo upcoming-interview">
  <h2 tabIndex={-1} ref={overviewHeading} data-overview-heading>{label}</h2>
  {failed?<div role="alert">{t.error} <button type="button" onClick={retry}>{t.retry}</button></div>
   :!event?<OverviewPlaceholder label={t.loading}/>
   :<a href={event.href}><strong>{event.title}</strong>{' '}
     <time dateTime={event.start}>{event.date} · {event.zone}</time>
    </a>}
 </section>;
}

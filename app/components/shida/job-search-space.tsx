'use client';
import {organizationHref} from '../../lib/organization-profile-path';
import {useEffect,useRef,useState} from 'react';
import {jobSearchCopy,jobSearchPath,jobSearchSections,type JobSearchSection} from '../../lib/job-search-copy';
import {jobSearchRequest,JobSearchError,type JobSearchList,type JobSearchItem} from '../../lib/job-search-api';
import {loadApplicationPage,EmploymentBrowserError} from '../../services/shida/employment-browser-client';
import {EmployerAlerts} from './employer-alerts';
import {CandidateRecommendations} from './candidate-recommendations';
import {WorkspaceApplications,applicationsCopy} from './workspace-applications';
import {CandidateProfileSpace} from './candidate-profile-space';
import {CandidatePrivacySettings} from './candidate-privacy-settings';
import {CandidateDocumentWorkspace} from './candidate-document-workspace';
import {CandidateInterviewList} from './candidate-interview-list';
import {leaveWork} from '../../lib/wenze-work';
import {useConfirmation} from './confirmation-dialog';
import {JobOverview} from './job-search-overview';
import './candidate-profile-space.css';
import './job-search-overview.css';
import './job-search-records.css';
import './personal-space-mobile.css';
import './job-search-redesign.css';
import {personalSpaceMobileCopy} from '../../lib/personal-space-mobile-copy';
import {FollowedEmployers,followListCopy} from './followed-employers';
import {SavedOffers,savedCopy} from './saved-offers';
import {ManagementSecondaryTabs} from './management-secondary-tabs';
import {SpaceIcon} from './account-space-icon';

type JobSearchSpaceProps={locale:keyof typeof jobSearchCopy;binding:string;initialSection?:string;onUnauthorized:()=>void};
export function JobSearchSpace(props:JobSearchSpaceProps){
 return <JobSearchContents key={`${props.binding}:${props.locale}:${props.initialSection}`} {...props}/>;
}
function JobSearchNavigation({locale,section}:{locale:JobSearchSpaceProps['locale'];section:JobSearchSection}){
 const labels=personalSpaceMobileCopy[locale].tabs;
 const more={fr:'Plus',en:'More',ln:'Mosusu',sw:'Zaidi'}[locale];
 const [open,setOpen]=useState(false);
 const [compact,setCompact]=useState(false);
 const trigger=useRef<HTMLButtonElement>(null),group=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const media=window.matchMedia('(max-width: 700px)');
  const resize=()=>{
   if(media.matches&&group.current?.querySelector('[data-key=saved]')===document.activeElement)trigger.current?.focus();
   setCompact(media.matches);
  };
  resize();media.addEventListener('change',resize);
  return ()=>media.removeEventListener('change',resize);
 },[]);
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(!group.current?.contains(event.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);
  return ()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 const primary=jobSearchSections.slice(0,4).filter(key=>!compact||key!=='saved');
 const secondary=jobSearchSections.filter(key=>!primary.includes(key));
 const navigate=async(key:JobSearchSection)=>{
  if(open){setOpen(false);trigger.current?.focus();}
  if(key!==section&&await leaveWork())window.location.assign(jobSearchPath(locale,key));
 };
 return <div ref={group} className="search-tab-groups"
   onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}}
   onKeyDown={event=>{if(event.key==='Escape'&&open){event.preventDefault();setOpen(false);trigger.current?.focus();}}}>
  <ManagementSecondaryTabs className="search-tabs" label={jobSearchCopy[locale].title}
    tabs={primary.map(key=>({key,label:labels[key]}))} active={section} onNavigate={navigate}/>
  <button type="button" className="job-search-more" ref={trigger} aria-expanded={open}
    aria-controls="job-search-tools" data-active={secondary.includes(section)||undefined}
    aria-label={secondary.includes(section)?more+' · '+labels[section]:more}
    onClick={()=>setOpen(!open)}>{more}<span aria-hidden>•••</span></button>
  <nav className="job-search-tools" id="job-search-tools" aria-label={more} hidden={!open}>
    {secondary.map(key=><button type="button" key={key} data-key={key} aria-current={section===key?'page':undefined}
      onClick={()=>void navigate(key)}>{labels[key]}</button>)}
  </nav>
 </div>;
}

function JobSearchContents({locale,binding,initialSection='overview',onUnauthorized}:JobSearchSpaceProps){
 const t=jobSearchCopy[locale],prefix=locale==='en'?'':`/${locale}`;
 const section:JobSearchSection=jobSearchSections.includes(initialSection as JobSearchSection)?initialSection as JobSearchSection:'overview';
 const [list,setList]=useState<JobSearchList|null>(null),[applications,setApplications]=useState<Awaited<ReturnType<typeof loadApplicationPage>>|null>(null);
 const [page,setPage]=useState(1),[revision,setRevision]=useState(0),[error,setError]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [undoItem,setUndoItem]=useState<JobSearchItem|null>(null);
 const lock=useRef(false),alive=useRef(false),unauthorized=useRef(onUnauthorized);
 const {request:confirm,confirmation}=useConfirmation(locale);
 useEffect(()=>{unauthorized.current=onUnauthorized;},[onUnauthorized]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{
  const controller=new AbortController();let active=true;
  async function load(){
   try{
    if(section==='saved'||section==='following'){
     const items=await jobSearchRequest<JobSearchList>(binding,locale,`${section}?page=${page}${section==='following'?'&cards=1':''}`,'GET',undefined,controller.signal);
     if(active){if(page>1&&!items.items.length){setPage(page-1);return;}setError(false);setList(items);}
    }else if(section==='applications'){
     const items=await loadApplicationPage(controller.signal,page);if(active){setApplications(items);setError(false);}
    }
   }catch(e){if(active){if((e instanceof JobSearchError||e instanceof EmploymentBrowserError)&&e.status===401)unauthorized.current();else {setList(null);setApplications(null);setError(true);}}}
  }
  void load();
  return()=>{active=false;controller.abort();};
 },[binding,locale,section,page,revision]);
 useEffect(()=>{
  const refresh=()=>{if(!lock.current)setRevision(v=>v+1);};
  window.addEventListener('focus',refresh);window.addEventListener('pageshow',refresh);
  return()=>{window.removeEventListener('focus',refresh);window.removeEventListener('pageshow',refresh);};
 },[]);
 function reload(){setList(null);setApplications(null);setError(false);setRevision(v=>v+1);}
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>{setNotice('');setUndoItem(null);},8000);return()=>clearTimeout(timer);},[notice]);
 async function mutate(path:string,method:string,body?:unknown,success:string=t.updated){
  if(lock.current)return;lock.current=true;setBusy(true);setError(false);setNotice('');
  try{await jobSearchRequest(binding,locale,path,method,body);if(alive.current){setNotice(success);reload();}}
  catch(e){if(alive.current){if(e instanceof JobSearchError&&e.status===401)unauthorized.current();else if(method!=='DELETE')setError(true);}throw e;}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 function remove(item:JobSearchItem){confirm({title:section==='saved'?t.remove:t.unfollow,description:item.name||t.unavailable,confirmLabel:section==='saved'?t.remove:t.unfollow,cancelLabel:t.cancel,retryLabel:t.retry,onConfirm:async()=>{await mutate(`relations/${item.relation_ref}`,'DELETE',undefined,section==='saved'?savedCopy[locale].removed:item.name?followListCopy[locale].removed.replace('{name}',item.name):t.unfollowedAction);if(section==='saved'&&item.available&&item.reference&&alive.current)setUndoItem(item);}});}
 async function undoRemoval(){const reference=undoItem?.reference;if(!reference||busy)return;try{await mutate(`jobs/${encodeURIComponent(reference)}`,'PUT',{action:'save',enabled:true},savedCopy[locale].restored);if(alive.current)setUndoItem(null);}catch(e){if(alive.current&&!(e instanceof JobSearchError&&e.status===401))setNotice(savedCopy[locale].removed);}}
 const count=section==='applications'?applications?.total:list?.total;
 const countLabel=count===undefined?'':section==='saved'?`${new Intl.NumberFormat(locale).format(count)} ${count<=1?savedCopy[locale].one:savedCopy[locale].many}`:section==='following'?`${new Intl.NumberFormat(locale).format(count)} ${count<=1?followListCopy[locale].countOne:followListCopy[locale].countMany}`:section==='applications'?`${new Intl.NumberFormat(locale).format(count)} ${count<=1?applicationsCopy[locale].countOne:applicationsCopy[locale].countMany}`:'';
 const destination=(item:JobSearchItem)=>item.kind==='job'
  ? prefix+'/shida/emplois/'+encodeURIComponent(item.reference!)
  : organizationHref(locale,(item.employer_ref||item.reference)!,{},true);
 const loading=['saved','following'].includes(section)?!list:section==='applications'?!applications:false;
 return <section className="candidate-workspace job-search-workspace" aria-busy={busy}>
  {confirmation}
  <JobSearchNavigation locale={locale} section={section}/>
  {section!=='documents'&&<div className="search-intro"><a className="search-browse-action" href={`${prefix}/shida/emplois`}><SpaceIcon name="search"/>{t.browse}</a></div>}
  {(section==='saved'||section==='applications'||section==='following')&&<h2 className="workspace-heading">{countLabel||(section==='saved'?t.saved:section==='applications'?t.applications:t.following)}</h2>}
  {notice&&<div className="workspace-toast" role="status"><span>{notice}</span>{undoItem&&<button type="button" disabled={busy} onClick={undoRemoval}>{savedCopy[locale].undo}</button>}</div>}
  {error&&<div role="alert"><p>{t.error}</p><button onClick={reload} disabled={busy}>{t.retry}</button></div>}
  {loading&&!error&&<p role="status">{t.loading}</p>}
  {section==='overview'&&<><JobOverview revision={revision} locale={locale} binding={binding} destination={destination} unauthorized={onUnauthorized}/><CandidateRecommendations revision={revision} locale={locale} binding={binding} onUnauthorized={onUnauthorized}/></>}
  {section==='profiles'&&<><CandidateProfileSpace locale={locale} binding={binding} onUnauthorized={onUnauthorized}/><CandidatePrivacySettings locale={locale} binding={binding} onUnauthorized={onUnauthorized}/></>}
  {section==='cvs'&&<CandidateDocumentWorkspace locale={locale} binding={binding} onUnauthorized={onUnauthorized} surface="builder"/>}
  {section==='documents'&&<CandidateDocumentWorkspace locale={locale} binding={binding} onUnauthorized={onUnauthorized} surface="library"/>}
  {section==='interviews'&&<CandidateInterviewList locale={locale}/>}
  {section==='applications'&&applications&&<WorkspaceApplications refresh={revision} locale={locale} binding={binding} applications={applications.applications} unauthorized={onUnauthorized} showInterviews={false}/>}
  {section==='applications'&&applications&&(page>1||applications.has_more)&&<nav className="candidate-actions" aria-label={t.applications}>
    {page>1&&<button onClick={()=>{setApplications(null);setPage(page-1);}}>{t.previous}</button>}{applications.has_more&&<button onClick={()=>{setApplications(null);setPage(page+1);}}>{t.next}</button>}
   </nav>}
  {section==='alerts'&&<EmployerAlerts locale={locale} binding={binding} unauthorized={onUnauthorized} revision={revision}/>}
  {list&&<>
   {section==='saved'?<SavedOffers locale={locale} list={list} remove={remove} busy={busy} destination={destination}/>:<FollowedEmployers locale={locale} list={list} remove={remove} busy={busy} destination={destination} retry={reload}/>}
   <nav className="candidate-actions" aria-label={section==='saved'?t.saved:t.following}>{page>1&&<button disabled={busy} onClick={()=>{setList(null);setPage(p=>p-1);}}>{t.previous}</button>}{list.has_more&&<button disabled={busy} onClick={()=>{setList(null);setPage(p=>p+1);}}>{t.next}</button>}</nav>
  </>}
 </section>;
}

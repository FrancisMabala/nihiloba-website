'use client';
import {Fragment,useEffect,useRef,useState,type ReactNode} from 'react';
import {overviewCopy} from '../../lib/activity-overview-copy';
import {overviewEntries,type ActivityKind} from '../../lib/overview-records';
import type {ActivityData} from '../../lib/use-personal-activity-data';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {accountSpaceCopy} from '../../lib/account-space-copy';
import {accountNavigationCopy} from '../../lib/account-navigation-copy';
import {activitiesDesignCopy} from '../../lib/activities-design-copy';
import {mySpaceCopy} from '../../lib/my-space-refinement-copy';
import {workspaceText} from '../../lib/personal-workspace-copy';
import {jobSearchCopy} from '../../lib/job-search-copy';
import {spaceSettingsCopy} from '../../lib/space-settings-copy';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
import './activity-overview.css';

const icons:Record<ActivityKind,SpaceIconName>={shop:'shop',restaurant:'restaurant',malewa:'restaurant',profile:'tool',job:'management',apartment:'home',hotel:'business',driver:'people',item:'orders'};
export function ActivityOverview({locale,current,creation,onRetry}:{locale:MarketplaceLocale;current:ActivityData|null;creation:ReactNode;onRetry:()=>void}){
 const [expanded,setExpanded]=useState<ActivityKind|null>(null),[creating,setCreating]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null);
 const retryFocus=useRef<{button:HTMLButtonElement;binding:string;stop:()=>void}|null>(null);
 useEffect(()=>()=>{retryFocus.current?.stop();retryFocus.current=null;},[]);
 useEffect(()=>{
  const retry=retryFocus.current;
  if(!retry)return;
  if(current&&current.binding!==retry.binding){retry.stop();retryFocus.current=null;return;}
  if(!current?.overview||current.pending)return;
  retry.stop();retryFocus.current=null;
  if(!current.failed&&!retry.button.isConnected&&(document.activeElement===document.body||document.activeElement===document.documentElement))heading.current?.focus({preventScroll:true});
 },[current]);
 const d=activitiesDesignCopy[locale],c=mySpaceCopy[locale],labels=overviewCopy[locale],prefix=locale==='en'?'':'/'+locale;
 if(!current?.overview)return <p role="status">{accountSpaceCopy[locale].loading}</p>;
 const entries=overviewEntries(locale,current.items,current.overview);
 const kinds=(Object.keys(labels) as ActivityKind[]).filter(kind=>entries.some(row=>row.kind===kind)||kind==='item'&&!!current.counts?.listings);
 const empty=!kinds.length&&!current.failed&&!current.pending;
 return <section className="activity-overview">
   <header><h2 ref={heading} tabIndex={-1}>{accountNavigationCopy[locale].activities}</h2><button type="button" aria-expanded={creating} aria-controls="overview-create" onClick={()=>setCreating(!creating)}>{creating?d.close:d.newActivity}</button></header>
   {creating&&<div id="overview-create">{creation}</div>}
   {current.failed&&<div role="alert">{workspaceText(locale,'partial')} <button onClick={event=>{
    retryFocus.current?.stop();retryFocus.current=null;
    const button=event.currentTarget;
    if(document.activeElement===button){
     const moved=(event:FocusEvent)=>{if(event.target!==button&&event.target!==document.body&&event.target!==document.documentElement){retryFocus.current?.stop();retryFocus.current=null;}};
     const stop=()=>document.removeEventListener('focusin',moved);
     retryFocus.current={button,binding:current.binding,stop};document.addEventListener('focusin',moved);
    }
    onRetry();
   }}>{c.retry}</button></div>}
   {current.pending&&<p role="status">{accountSpaceCopy[locale].loading}</p>}
   {empty&&<div className="overview-welcome"><h3>{d.start}</h3><p>{d.empty}</p><nav aria-label={d.start} className="overview-welcome-links">
    <a href={`${prefix}/shida`}>{d.explore}</a>
    <a href={`${prefix}/shida/wenze/sell/?item=new`}>{spaceSettingsCopy[locale].sell}</a>
    <a href={`${prefix}/shida/seller/services`}>{c.service}</a>
    <a href={`${prefix}/shida/space?view=job-search`}>{c.jobSeeker}</a>
    <a href={`${prefix}/shida/meda`}>Meda</a>
   </nav></div>}
   <div className="overview-grid">{kinds.map(kind=>{
     const rows=entries.filter(row=>row.kind===kind),single=rows.length===1,open=expanded===kind;
     const [one,many,,,list]=labels[kind],id='overview-'+kind;
    if(kind==='item'){
     const count=current.counts?.listings??rows.length;
     return <a key={kind} className="overview-card" data-kind={kind} href={`${prefix}/shida/space?view=listings&tab=article`}><span className="overview-icon"><SpaceIcon name={icons[kind]}/></span><span className="overview-identity"><strong>{count===1&&rows[0]?.name?rows[0].name:count===1?one:many.replace('{n}',String(count))}</strong><small>{one}</small></span><span className="overview-action">{d.manage}</span></a>;
    }
     const content=<><span className="overview-icon"><SpaceIcon name={icons[kind]}/></span><span className="overview-identity"><strong>{single?rows[0].name||c.unnamed:many.replace('{n}',String(rows.length))}</strong>{single&&<small>{rows[0].location?`${one} · ${rows[0].location}`:one}</small>}</span><span className={single?'overview-action':'space-expansion-mark'} aria-hidden={!single}>{single?d.manage:open?'−':'+'}</span></>;
     const card={className:'overview-card','data-kind':kind};
     return <Fragment key={kind}>{single?<a {...card} href={rows[0].url}>{content}</a>:<button {...card} aria-expanded={open} aria-controls={id} onClick={()=>setExpanded(open?null:kind)}>{content}</button>}
     {open&&!single&&<section id={id} className="overview-options" aria-label={list}><ul>{rows.map(row=><li key={row.ref}><a href={row.url}><span className="overview-icon"><SpaceIcon name={icons[kind]}/></span><span className="overview-identity"><strong>{row.name||c.unnamed}</strong>{row.location&&<small>{row.location}</small>}</span><span className="overview-row-action">{d.manage}</span></a></li>)}</ul></section>}</Fragment>;
   })}</div>
   <footer><h3>{d.discover}</h3>{current.more&&<a href={`${prefix}/shida/space?view=management`}><SpaceIcon name="management"/><span>{accountNavigationCopy[locale].activities}</span></a>}{current.overview.seeker!==undefined&&<a href={prefix+'/shida/space?view='+(current.overview.seeker?'job-search':'candidate')}><SpaceIcon name="people"/><span>{current.overview.seeker?jobSearchCopy[locale].title:d.seeker}</span></a>}
   <a href={prefix+'/shida'}><SpaceIcon name="grid"/><span>{d.explore}</span></a>
   <details className="space-legacy-help"><summary className="space-plus-minus"><SpaceIcon name="management"/><span>{c.legacy}</span></summary><p>{c.legacyHelp}</p><a href={prefix+'/shida/space?view=support'}>{c.support}</a></details></footer>
 </section>;
}

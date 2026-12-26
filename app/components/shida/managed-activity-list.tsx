'use client';
import {ManagementTitle} from "./management-ui";
import {useState,useEffect,type ReactNode} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {SpaceIcon} from './account-space-icon';
import {overviewEntries,type OverviewEntry} from '../../lib/overview-records';
import type {ActivityData} from '../../lib/use-personal-activity-data';
import {mySpaceCopy} from '../../lib/my-space-refinement-copy';
import {activitiesDesignCopy} from '../../lib/activities-design-copy';
import {accountNavigationCopy} from '../../lib/account-navigation-copy';
import {accountSpaceCopy} from '../../lib/account-space-copy';
import {workspaceText} from '../../lib/personal-workspace-copy';
import {personalWenzePath} from '../../lib/wenze-seller-api';
import {PrivateMenuPreview} from './restaurant-projection';
import {SharedActivityRow} from './shared-activity-row';
import './managed-activity-list.css';

import {managedActivityCopy} from '../../lib/managed-activity-copy';
const groups={shop:'shop',food:'restaurant',profile:'people',service:'tool',apartment:'home',hotel:'business',driver:'people',job:'management',item:'orders'} as const;
function groupOf(row:OverviewEntry):keyof typeof groups{
 if(row.kind==='restaurant'||row.kind==='malewa')return 'food';
 return row.standaloneService?'service':row.kind;
}
function ShopPreview({row,binding,locale}:{row:OverviewEntry;binding:string;locale:MarketplaceLocale}){
 const [card,setCard]=useState<{name:string;description?:string;city?:string}|null>(null);
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
   const controller=new AbortController();
   async function load(){
     const res=await fetch(personalWenzePath('stores/'+encodeURIComponent(row.ref)+'/preview'),{signal:controller.signal,cache:'no-store',headers:{'X-Shida-Session':binding}});
     if(!res.ok)throw Error();
     const data=await res.json();
     if(data.public_ref!==row.ref||typeof data.name!=='string')throw Error();
     if(!controller.signal.aborted)setCard(data);
   }
   load().catch(()=>{if(!controller.signal.aborted)setFailed(true);});
   return ()=>controller.abort();
 },[row.ref,binding]);
 if(!card)return <p role="status">{failed?mySpaceCopy[locale].loadError:accountSpaceCopy[locale].loading}</p>;
 return <div className="managed-preview"><strong>{card.name}</strong><p>{[card.city,card.description].filter(Boolean).join(' · ')}</p></div>;
}
function ActivityCard({row,binding,locale,icon}:{row:OverviewEntry;binding:string;locale:MarketplaceLocale;icon:(typeof groups)[keyof typeof groups]}){
 const [previewing,setPreviewing]=useState(false);
 return <SharedActivityRow row={row} locale={locale} icon={icon} previewing={previewing}
  onPreview={row.preview?()=>setPreviewing(!previewing):undefined}
  preview={row.preview?(row.kind==='shop'?<ShopPreview row={row} binding={binding} locale={locale}/>:<PrivateMenuPreview path={'personal/restaurants/'+encodeURIComponent(row.ref)} binding={binding} locale={locale}/>):undefined}/>;
}
export function ManagedActivityList({locale,current,creation,onRetry}:{locale:MarketplaceLocale;current:ActivityData|null;creation:ReactNode;onRetry:()=>void}){
 const [creating,setCreating]=useState(false),t=managedActivityCopy[locale],c=mySpaceCopy[locale],d=activitiesDesignCopy[locale];
 const entries=current?.overview?overviewEntries(locale,current.items,current.overview):[];
 return <section className="managed-activities activities-dashboard">
  <header className="managed-heading"><ManagementTitle data-navigation-title="true" className="space-page-title">{accountNavigationCopy[locale].activities}</ManagementTitle>
   {current?.overview&&<button className="button button-primary" type="button" aria-expanded={creating} aria-controls="new-activity-options" onClick={()=>setCreating(!creating)}>{creating?d.close:'+ '+d.newActivity}</button>}</header>
  {creating&&<div id="new-activity-options">{creation}</div>}
  {!current?.overview?<p role="status">{accountSpaceCopy[locale].loading}</p>:<>
   {current.failed&&<div role="alert" className="activities-error">{workspaceText(locale,'partial')} <button type="button" onClick={onRetry}>{c.retry}</button></div>}
   {!entries.length&&!current.failed&&<p className="managed-empty">{t.empty}</p>}
   {(Object.keys(groups) as (keyof typeof groups)[]).map(group=>{
    const rows=entries.filter(row=>groupOf(row)===group);
    if(!rows.length)return null;
    return <section key={group} className="managed-group"><h2>{t[group][rows.length===1?0:1]}{group==='profile'?'':` (${rows.length})`}</h2>
     <div className="managed-rows">{rows.map(row=><ActivityCard key={row.kind+row.ref} row={row} binding={current.binding} locale={locale} icon={groups[group]}/>)}</div></section>;
   })}
  </>}
  <details className="space-legacy-help"><summary className="space-plus-minus"><SpaceIcon name="management"/><span>{c.legacy}</span></summary><p>{c.legacyHelp}</p><a href={(locale==='en'?'':'/'+locale)+'/shida/space?view=support'}>{c.support}</a></details>
 </section>;
}

'use client';
import {useState,type ReactNode} from 'react';
import type {OverviewEntry} from '../../lib/overview-records';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
import {activitiesDesignCopy} from '../../lib/activities-design-copy';
import {managedActivityCopy} from '../../lib/managed-activity-copy';
import {mySpaceCopy} from '../../lib/my-space-refinement-copy';
import {apartmentOwnerCopy} from '../../lib/apartment-owner-copy';
import {listingText} from '../../lib/personal-missions-copy';
import {storefrontCopy} from '../../lib/professional-storefront';
import './shared-activity-row.css';

const counts={fr:'sur',en:'of',sw:'kati ya',ln:'na kati ya'};
export function activityStatus(locale:MarketplaceLocale,row:OverviewEntry){
 const c=mySpaceCopy[locale],t=managedActivityCopy[locale];
 if(row.kind==='apartment'&&row.status){
  const a=apartmentOwnerCopy[locale];
  if(row.status==='RENTED')return t.rented;
  return row.status==='DRAFT'?a.draft:row.status==='AVAILABLE'&&row.publicUrl?a.available:a.hidden;
 }
 switch(row.status){
  case 'active':return row.kind==='shop'?t.activeShop:t.active;
  case 'inactive':case 'needsUpdate':case 'hidden':case 'draft':return c[row.status];
  case 'pending':return activitiesDesignCopy[locale].pending;
  case 'mixed':return t.mixed;
  case 'open':return t.published;
  case 'paused':case 'closed':case 'online':case 'archived':case 'sold':return listingText(locale,row.status);
 }
}
export function SharedActivityRow({row,locale,icon,typeLabel,preview,previewing,onPreview}:{row:OverviewEntry;locale:MarketplaceLocale;icon:SpaceIconName;typeLabel?:string;preview?:ReactNode;previewing?:boolean;onPreview?:()=>void}){
 const [failedImage,setFailedImage]=useState('');
 const t=managedActivityCopy[locale],d=activitiesDesignCopy[locale],name=row.name||mySpaceCopy[locale].unnamed;
 const view=row.kind==='shop'?d.viewShop:row.kind==='job'?t.viewJob:row.kind==='apartment'?t.viewHome:row.kind==='profile'&&!row.standaloneService?t.viewProfile:d.view;
 const status=activityStatus(locale,row),suffix=<span className="sr-only"> · {name}</span>;
 return <article className="shared-activity-row" data-ref={row.ref} data-kind={row.kind}>
  <span className="shared-activity-photo" aria-hidden="true">{row.image&&failedImage!==row.image?
   // eslint-disable-next-line @next/next/no-img-element
   <img src={row.image} alt="" loading="lazy" onError={()=>setFailedImage(row.image!)}/>:<SpaceIcon name={icon}/>}</span>
  <div className="shared-activity-info"><h3>{name}</h3><div className="shared-activity-meta">{typeLabel&&<span>{typeLabel}</span>}{row.location&&<span>{row.location}</span>}{status&&<span className="shared-activity-status" data-status={row.status}><i aria-hidden="true"/>{status}</span>}</div>
   {row.offeringCount!==undefined&&<small>{storefrontCopy[locale].services} · {row.offeringCount} {counts[locale]} 5</small>}
  </div>
  <div className="shared-activity-actions"><a className="shared-activity-manage" href={row.url}>{d.manage}{suffix}</a>
   {row.publicUrl&&<a className="shared-activity-public" href={row.publicUrl}>{view}{suffix}</a>}
   {onPreview&&<button className="shared-activity-public" type="button" aria-expanded={previewing} onClick={onPreview}>{t.preview}{suffix}</button>}
  </div>
  {previewing&&preview&&<div className="shared-activity-preview">{preview}</div>}
 </article>;
}

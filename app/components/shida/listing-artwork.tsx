'use client';
import Image from 'next/image';
import {useState} from 'react';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
import {ProfessionalCategoryArt} from './professional-illustration';
import {JobCategoryIcon} from './job-discovery-ui';
import {WenzeCategoryArt} from './wenze-category-art';

type Marketplace='article'|'job'|'service'|'meda';
const medaArt={luggage:'/images/meda/categories/luggage.svg',airport:'/images/meda/categories/airport.svg',container:'/images/meda/categories/container.svg'} as const;
const fallbackIcon={article:'orders',job:'management',service:'tool',meda:'meda'} as const;

/** Use the listing's real image first. Static illustrations are decorative fallbacks. */
export function ListingArtwork({marketplace,category,photo}:{marketplace:Marketplace;category?:string|null;photo?:string|null}){
 const [failed,setFailed]=useState(false);
 const actual=photo&&/^(https:\/\/|\/)/i.test(photo)&&!failed?photo:null;
 const illustration=marketplace==='meda'&&category&&category in medaArt?medaArt[category as keyof typeof medaArt]:null;
 return <div className="listing-thumbnail" data-illustration={!actual}>
  {actual?<Image src={actual} unoptimized width={112} height={112} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>
   :illustration?<Image src={illustration} width={112} height={112} alt=""/>
   :marketplace==='service'&&category?<ProfessionalCategoryArt category={category}/>
   :marketplace==='job'&&category?<JobCategoryIcon category={category}/>
   :marketplace==='article'&&category?<WenzeCategoryArt category={category}/>
   :<SpaceIcon name={fallbackIcon[marketplace]}/>}
 </div>;
}

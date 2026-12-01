"use client";
import {useEffect,useState} from "react";
import {managedActivities,dashboardActivities,activityCounts,type ActivityCountKey,type ManagedActivity} from "./personal-activities";
import type {OverviewExtras} from "./overview-records";
import {readPersonalNavigation,type PersonalNavigation} from './personal-navigation-browser';
export type ActivityData={pending?:boolean;overview?:OverviewExtras;travel?:OverviewExtras['travel'];employerProfiles?:{offer_ref:string;title:string|null}[];employerProfilesMore?:boolean;counts?:Partial<Record<ActivityCountKey,number>>;binding:string;items:ManagedActivity[];options:ManagedActivity['market'][];failed:boolean;loaded:ManagedActivity['market'][];more:boolean;markets:string[];business:boolean};
export function usePersonalActivityData(binding:string|null,restaurantPages=1,revision=0,fullOverview=false,managementOnly=false,progressive=false){
 const requestKey=[restaurantPages,revision,fullOverview,managementOnly,progressive].join(':');
 const [data,setData]=useState<(ActivityData&{requestKey:string})|null>(null);
 // Dropping an activity view invalidates its snapshot before a rapid return can
 // render old management links with the same session and request key.
 if(!binding&&data!==null)setData(null);
 useEffect(()=>{
  if(!binding)return;
  let active=true;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  // The overview mounts alongside navigation, notifications and order summaries.
  // Limit this hook's detailed reads while allowing another section through
  // when an earlier request is slow. The separate navigation read remains live.
  const waiting:Array<()=>void>=[];
  let inFlight=0;
  const startQueued=()=>{while(inFlight<2&&waiting.length)waiting.shift()!();};
  const read=(path:string):Promise<Awaited<ReturnType<Response['json']>>>=>(new Promise((resolve,reject)=>{
   const start=()=>{
    if(controller.signal.aborted){reject(controller.signal.reason);return;}
    inFlight++;
    const request=new AbortController();
    const abort=()=>request.abort();
    controller.signal.addEventListener('abort',abort,{once:true});
    const timeout=setTimeout(abort,8000);
    void (async()=>{
     try{
      controller.signal.throwIfAborted();
      const response=await fetch(`/api/shida/personal/${path}`,{signal:request.signal,cache:'no-store',credentials:'same-origin',headers:{'X-Shida-Session':binding}});
      if(!response.ok)throw Error('Unavailable activities');
      resolve(await response.json());
     }catch(error){reject(error);}
     finally{clearTimeout(timeout);controller.signal.removeEventListener('abort',abort);inFlight--;startQueued();}
    })();
   };
   waiting.push(start);startQueued();
  }));
  async function restaurants(){
  const pages=await Promise.all(Array.from({length:restaurantPages},(_,i)=>read(`restaurants/?page=${i+1}&page_size=20`)));
  if(managementOnly){
      const total=Number(pages[0].total);
      for(let page=pages.length+1;page<=Math.ceil(total/20);page++){
        pages.push(await read(`restaurants/?page=${page}&page_size=20`));
      }
    }
    return managedActivities('restaurants',{...pages[0],items:pages.flatMap(page=>page.items)});
  }
  async function properties(){
    const batch=await read('apartments/manage/?page=1');
    if(!Array.isArray(batch.items))throw Error('Unavailable properties');
    propertyMore=batch.has_more===true;
    return batch.items;
  }
  const markets=['wenze','restaurants','services'] as const;
  const values:Partial<Record<ManagedActivity['market'],ReturnType<typeof managedActivities>>>={};
  let hints:PersonalNavigation|null=null,failed=false,pending=fullOverview?5:4,propertyMore=false;
  const listings:OverviewExtras['listings']=[];let homes:OverviewExtras['properties']=[];
  const publish=()=>{
   if(!active||(!progressive&&pending>0))return;
   const loaded=markets.filter(market=>values[market]);
   const travel=Array.isArray(hints?.travel_profiles)?hints.travel_profiles:[];
   setData({binding,requestKey,pending:pending>0,
    overview:fullOverview?{listings,properties:homes,travel,seeker:hints?.has_candidate_profile}:undefined,
    employerProfiles:Array.isArray(hints?.employer_profiles)?hints.employer_profiles.filter(row=>typeof row?.offer_ref==='string'&&/^JOB_[A-Za-z0-9_-]+$/.test(row.offer_ref)&&(row.title==null||typeof row.title==='string')):[],
    employerProfilesMore:hints?.employer_profiles_more===true,travel,counts:activityCounts(hints?.activity_counts),
    items:dashboardActivities(loaded.flatMap(market=>values[market]!.items)),loaded,
    options:loaded.filter(market=>values[market]!.setup||market==='wenze'),
    failed:failed||(!!hints&&fullOverview&&!Array.isArray(hints.travel_profiles)&&hints.markets.some(market=>market==='hotels'||market==='wewa')),
    more:propertyMore||loaded.some(market=>values[market]!.more),markets:hints?.markets??[],business:hints?.organization_management===true});
  };
  const settle=<T,>(work:Promise<T>,accept:(value:T)=>void)=>void work.then(value=>{
   if(active)accept(value);
  }).catch(()=>{failed=true;}).finally(()=>{
   pending--;publish();if(!pending){clearTimeout(timer);controller.abort();}
  });
  // Each complete group is useful independently, but never expose half a
  // current/archived shop list or service list without its capability result.
  settle(Promise.all([read('wenze/stores/?archived=false'),read('wenze/stores/?archived=true')]).then(([current,archived])=>managedActivities('wenze',{stores:[...current.stores,...archived.stores]})),value=>{values.wenze=value;});
  settle(restaurants(),value=>{values.restaurants=value;});
  settle(Promise.all([read('services/'),read('services/capabilities/')]).then(([value,policy])=>managedActivities('services',value,policy)),value=>{values.services=value;});
  settle(readPersonalNavigation(binding,controller.signal),value=>{hints=value;});
  if(fullOverview){
   settle(properties(),value=>{homes=value;});
  }
  return()=>{active=false;controller.abort();clearTimeout(timer);};
 },[binding,revision,restaurantPages,fullOverview,managementOnly,progressive,requestKey]);
 return data?.binding===binding&&data.requestKey===requestKey?data:null;
}

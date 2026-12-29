"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
import {activityPage} from "../../lib/family-activities";
import {record} from "../../lib/children-access";
import {familyCall} from "../../lib/children-browser";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import {useConfirmation} from "./confirmation-dialog";
import styles from "./children-space.module.css";

type Page=ReturnType<typeof activityPage>;
type Props={locale:MarketplaceLocale;binding:string;link:string;revision:number;child:string;
  onDenied:(error:unknown)=>void;onActivity:(event:"select"|"submit")=>void};

export function FamilyActivities({locale,binding,link,revision,child,onDenied,onActivity}:Props){
  const t=familyText(locale);
  const {request,confirmation}=useConfirmation(locale);
  const [query,setQuery]=useState({page:1});
  const [state,setState]=useState<Page|null>(null);
  const life=useRef<AbortController|null>(null);
  const failed=useEffectEvent((error:unknown)=>onDenied(error));
  const format=new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"});
  const day=(date:string)=>format.format(new Date(date+"T00:00:00Z"));
  useEffect(()=>{
    const controller=life.current=new AbortController();
    const {signal}=controller;
    void familyCall(binding,{action:"activities",link_ref:link,page:query.page},signal).then(value=>{
      const result=activityPage(value);
      if(result.link_revision!==revision||result.page!==query.page)throw Error("changed");
      if(!signal.aborted)setState(result);
    }).catch(error=>{if(!signal.aborted)failed(error);});
    return ()=>controller.abort();
  },[binding,link,revision,query]);

  function changePage(page:number){
    setState(null);
    setQuery({page});
  }
  function decide(item:Page["activities"][number]){
    const withdraw=item.decision==="consent";
    const title=t(withdraw?"withdrawActivity":"allowActivity");
    const signal=life.current!.signal;
    request({title,confirmLabel:title,severity:withdraw?"warning":"normal",
      description:child+" · "+item.title+" · "+day(item.start_date),supportingText:t("activityNotice"),
      onConfirm:async()=>{
        try{
          signal.throwIfAborted();
          const {event_ref,enrollment_ref,event_revision,enrollment_revision,response_revision}=item;
          const result=await familyCall(binding,{action:"participate",link_ref:link,link_revision:revision,notice:true,
            event_ref,enrollment_ref,event_revision,enrollment_revision,response_revision,
            decision:withdraw?"withdrawn":"consent"},signal);
          signal.throwIfAborted();
          if(!record(result)||result.saved!==true)throw Error();
          changePage(query.page);
        }catch(error){if(!signal.aborted)onDenied(error);throw error;}
      }});
  }
  if(!state)return <><p role="status">{t("busy")}</p>{confirmation}</>;
  return <section aria-label={t("activities")} className={styles.application}>
    {state.activities.length===0?<p>{t("noActivities")}</p>:<p>{t("activityNotice")}</p>}
    {state.activities.map(item=><div key={item.event_ref}>
      <h3>{item.title}</h3>
      <p>{day(item.start_date)}{item.end_date!==item.start_date&&" – "+day(item.end_date)}{item.start_time&&" · "+item.start_time}</p>
      <p role="status">{t(item.decision==="consent"?"allowedActivity":item.decision==="withdrawn"?"withdrawnActivity":"unansweredActivity")}</p>
      <button type="button" className="button button-secondary" onClick={event=>{
        if(event.isTrusted)onActivity("select");decide(item);
      }}>{t(item.decision==="consent"?"withdrawActivity":"allowActivity")}</button>
    </div>)}
    <div className={styles.actions}>
      {state.page>1&&<button type="button" className={styles.link} onClick={event=>{
        if(event.isTrusted)onActivity("select");changePage(state.page-1);
      }}>{t("previous")}</button>}
      {state.has_next&&<button type="button" className={styles.link} onClick={event=>{
        if(event.isTrusted)onActivity("select");changePage(state.page+1);
      }}>{t("next")}</button>}
    </div>
    {confirmation}
  </section>;
}

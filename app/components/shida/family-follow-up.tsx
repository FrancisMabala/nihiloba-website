"use client";

import {useEffect,useEffectEvent,useState} from "react";
import {familyFollowUp} from "../../lib/family-follow-up";
import {familyCall} from "../../lib/children-browser";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import styles from "./children-space.module.css";

type Props={locale:MarketplaceLocale;binding:string;link:string;revision:number;child:string;
  onContact:()=>void;onDenied:(error:unknown)=>void;onActivity:(event:"select"|"submit")=>void};

export function FamilyFollowUp({locale,binding,link,revision,child,onContact,onDenied,onActivity}:Props){
  const t=familyText(locale);
  const [page,setPage]=useState(1);
  const [state,setState]=useState<ReturnType<typeof familyFollowUp>|null>(null);
  const failed=useEffectEvent((error:unknown)=>onDenied(error));
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    void familyCall(binding,{action:"followUp",link_ref:link,page},signal).then(value=>{
      const result=familyFollowUp(value);
      if(result.link_revision!==revision||result.page!==page)throw Error("changed");
      if(!signal.aborted)setState(result);
    }).catch(error=>{if(!signal.aborted)failed(error);});
    return ()=>controller.abort();
  },[binding,link,revision,page]);
  if(!state||state.page!==page||state.link_revision!==revision)return <p role="status">{t("busy")}</p>;
  const format=new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"});
  return <section aria-label={t("followUp")} className={styles.application}>
    <h3>{child}</h3>
    {!state.summaries.length&&<p>{t("noFollowUp")}</p>}
    {state.summaries.map(({date,message},i)=><div key={date+message+i}>
      <strong>{format.format(new Date(date+"T00:00:00Z"))}</strong>
      <p>{t(({contact:"followContact",meeting:"followMeeting",support:"followSupport",resolved:"followResolved"} as const)[message])}</p>
    </div>)}
    <div className={styles.actions}>
      {page>1&&<button type="button" className={styles.link} onClick={event=>{
        if(event.isTrusted)onActivity("select");setPage(page-1);
      }}>{t("previous")}</button>}
      {state.has_next&&<button type="button" className={styles.link} onClick={event=>{
        if(event.isTrusted)onActivity("select");setPage(page+1);
      }}>{t("next")}</button>}
    </div>
    <button type="button" className="button button-secondary" onClick={event=>{
      if(event.isTrusted)onActivity("select");onContact();
    }}>{t("followContactSchool")}</button>
  </section>;
}

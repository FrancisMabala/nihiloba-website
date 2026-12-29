"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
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
  const [revealed,reveal]=useState<number|null>(null);
  const [checking,check]=useState(false);
  const pending=useRef<AbortController|null>(null);
  useEffect(()=>{
    if(revealed===null)return;
    const timeout=setTimeout(()=>reveal(null),15000);
    return ()=>clearTimeout(timeout);
  },[revealed]);
  async function verifyContact(index:number){
    const previous=state?.summaries[index];
    if(!previous?.official_phone||pending.current)return;
    const controller=pending.current=new AbortController();
    const {signal}=controller;
    const dial=revealed===index;
    reveal(null);
    check(true);
    try{
      const latest=familyFollowUp(await familyCall(binding,{action:"followUp",link_ref:link,page},signal));
      if(signal.aborted||document.hidden)return;
      if(latest.link_revision!==revision||latest.page!==page)throw Error("changed");
      setState(latest);
      const item=latest.summaries[index];
      if(!item||item.date!==previous.date||item.message!==previous.message||
        item.official_phone!==previous.official_phone)return;
      if(dial)window.location.assign("tel:"+item.official_phone);
      else reveal(index);
    }catch(error){if(!signal.aborted)onDenied(error);}
    finally{
      if(pending.current===controller){pending.current=null;check(false);}
    }
  }
  const failed=useEffectEvent((error:unknown)=>onDenied(error));
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    void familyCall(binding,{action:"followUp",link_ref:link,page},signal).then(value=>{
      const result=familyFollowUp(value);
      if(result.link_revision!==revision||result.page!==page)throw Error("changed");
      if(!signal.aborted)setState(result);
    }).catch(error=>{if(!signal.aborted)failed(error);});
    return ()=>{controller.abort();pending.current?.abort();pending.current=null;};
  },[binding,link,revision,page]);
  if(!state||state.page!==page||state.link_revision!==revision)return <p role="status">{t("busy")}</p>;
  const format=new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"});
  return <section aria-label={t("followUp")} className={styles.application}>
    <h3>{child}</h3>
    {!state.summaries.length&&<p>{t("noFollowUp")}</p>}
    {state.summaries.map(({date,message,official_phone},i)=><div key={date+message+i}>
      <strong>{format.format(new Date(date+"T00:00:00Z"))}</strong>
      <p>{t(({contact:"followContact",meeting:"followMeeting",support:"followSupport",resolved:"followResolved"} as const)[message])}</p>
      {official_phone&&<button type="button" className="button button-secondary" disabled={checking}
        onClick={event=>{
          if(!event.isTrusted)return;
          onActivity("select");
          void verifyContact(i);
        }}>
        {revealed===i?t("urgentSchoolCall")+" · "+official_phone:t("showSchoolPhone")}
      </button>}
    </div>)}
    <div className={styles.actions}>
      {page>1&&<button type="button" className={styles.link} disabled={checking} onClick={event=>{
        if(event.isTrusted)onActivity("select");reveal(null);setPage(page-1);
      }}>{t("previous")}</button>}
      {state.has_next&&<button type="button" className={styles.link} disabled={checking} onClick={event=>{
        if(event.isTrusted)onActivity("select");reveal(null);setPage(page+1);
      }}>{t("next")}</button>}
    </div>
    <button type="button" className="button button-secondary" onClick={event=>{
      if(event.isTrusted)onActivity("select");onContact();
    }}>{t("followContactSchool")}</button>
  </section>;
}

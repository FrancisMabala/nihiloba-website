"use client";

import {useEffect,useEffectEvent,useState} from "react";
import {publishedObservations} from "../../lib/family-observations";
import {familyTeacherNotices} from "../../lib/family-teacher-notices";
import {publishedResults,showMark} from "../../lib/family-results";
import {familyLinks} from "../../lib/children-access";
import {familyCall} from "../../lib/children-browser";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import styles from "./children-space.module.css";

type Props={notices?:boolean;observations?:boolean;locale:MarketplaceLocale;binding:string;link:string;revision:number;child:string;
  onDenied:(error:unknown)=>void;onActivity:(event:"select"|"submit")=>void};

export function FamilyResults(props:Props){
  const [open,setOpen]=useState(true);
  const [after,move]=useState<string|null>(null);
  if(!open)return <button type="button" className="button button-secondary"
    onClick={event=>{if(event.isTrusted)props.onActivity("select");setOpen(true);}}>
    {familyText(props.locale)(props.notices?"readTeacherNotices":props.observations?"readObservations":"refreshGrades")}</button>;
  return <Snapshot {...props} key={after} after={after} move={move} expire={()=>{move(null);setOpen(false);}}/>;
}

function Snapshot({notices,after,move,onActivity,observations,binding,link,revision,child,locale,onDenied,expire}:Props&{
  after:string|null;move:(after:string)=>void;expire:()=>void}){
  const [state,setState]=useState<ReturnType<typeof publishedResults>|ReturnType<typeof publishedObservations>|ReturnType<typeof familyTeacherNotices>|null>(null);
  const t=familyText(locale);
  const failed=useEffectEvent((error:unknown)=>onDenied(error));
  const mask=useEffectEvent(()=>expire());
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    const close=()=>{controller.abort();mask();};
    const hide=()=>{if(document.hidden)close();};
    const timer=setTimeout(close,30000);
    document.addEventListener("visibilitychange",hide);
    window.addEventListener("pagehide",close);
    async function read(){
      if(document.hidden)return close();
      const data=notices?familyTeacherNotices(await familyCall(binding,{action:"teacherNotices",link_ref:link,after},signal),after):
        observations?publishedObservations(await familyCall(binding,{action:"observations",link_ref:link},signal)):
        publishedResults(await familyCall(binding,{action:"assessments",link_ref:link},signal));
      const links=familyLinks(await familyCall(binding,{action:"links"},signal));
      if(!links.some(row=>row.link_ref===link&&row.revision===revision&&row.status==="verified"&&row.child_name===child))
        throw Error("changed");
      if(!signal.aborted&&!document.hidden)setState(data);
    }
    void read().catch(error=>{if(!signal.aborted)failed(error);});
    return ()=>{
      controller.abort();clearTimeout(timer);
      document.removeEventListener("visibilitychange",hide);
      window.removeEventListener("pagehide",close);
    };
  },[binding,link,revision,child,observations,notices,after]);

  if(!state)return <p role="status">{t("busy")}</p>;
  if("notices" in state)return <section className={styles.results}>
    <h3>{t("teacherNotices")}<br/>{child}</h3>
    {!state.notices.length&&<p role="status">{t("noTeacherNotices")}</p>}
    {state.notices.map(entry=><article key={entry.notice_ref}>
      <h4>{t(entry.purpose)}</h4>
      <time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleString(locale)}</time>
      <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{entry.content}</p>
    </article>)}
    {state.next&&<button type="button" className="button button-secondary" onClick={event=>{
      if(event.isTrusted)onActivity("select");
      if(state.next)move(state.next);
    }}>{t("next")}</button>}
  </section>;
  if("observations" in state)return <section className={styles.results}>
    <h3>{t("observations")}<br/>{child}</h3>
    {!state.observations.length&&<p role="status">{t("noObservations")}</p>}
    {state.observations.map((entry,i)=><article key={i}>
      <h4>{t(entry.area)} · <time dateTime={entry.observed}>{entry.observed}</time></h4>
      <p dir="auto" style={{overflowWrap:"anywhere"}}>{entry.summary}</p>
    </article>)}
  </section>;
  return <section className={styles.results}>
    <h3>{t("grades")}<br/>{child}</h3>
    {!state.results.length&&<p role="status">{t("noGrades")}</p>}
    {state.results.map((entry,i)=><article key={i}>
      <h4>{entry.subject} · {entry.period}</h4>
      <dl>{entry.policy==="qualitative"?entry.preview.skills.map(skill=>
        <div key={skill.name}><dt>{skill.name}</dt><dd>{t(skill.status)}</dd></div>):
        entry.values.map(({index,points})=><div key={index}>
          <dt>{entry.items[index].name}</dt>
          <dd>{points===null?t("exempt"):points+" / "+entry.items[index].maximum}</dd>
        </div>)}</dl>
      {entry.policy==="weighted_normalized"&&entry.preview.total&&<strong>
        {t("weightedResult")} · {showMark(entry.preview.total,locale)} / {entry.preview.scale}
      </strong>}
    </article>)}
  </section>;
}

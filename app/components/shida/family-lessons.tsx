"use client";

import {useEffect,useEffectEvent,useState} from "react";
import {familyLessons} from "../../lib/family-lessons";
import {lessonSnapshot} from "../../lib/lesson-browser";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import styles from "./children-space.module.css";

type Props={locale:MarketplaceLocale;binding:string;link:string;revision:number;child:string;
  onDenied:(error:unknown)=>void;onActivity:(event:"select"|"submit")=>void};

export function FamilyLessons(props:Props){
  const [retry,setRetry]=useState(false);
  const [page,show]=useState<{after:string|null}|null>(null);
  const t=familyText(props.locale);
  if(!page)return <section className={styles.results}>
    <h3>{t("lessons")} · {props.child}</h3>
    <p>{t("lessonNotice")}</p>
    {retry&&<p role="alert">{t("error")}</p>}
    <button className="button button-secondary" type="button" onClick={event=>{
      if(event.isTrusted)props.onActivity("select");
      setRetry(false);show({after:null});
    }}>{t("readLessons")}</button>
  </section>;
  return <LessonPage {...props} key={JSON.stringify([props.binding,props.link,props.revision,props.child,page.after])}
    after={page.after} expire={unavailable=>{setRetry(!!unavailable);show(null);}} next={after=>show({after})}/>;
}

function LessonPage({binding,link,revision,child,locale,onDenied,onActivity,after,expire,next}:Props&{
  after:string|null;expire:(unavailable?:boolean)=>void;next:(value:string)=>void}){
  const [data,setData]=useState<ReturnType<typeof familyLessons>|null>(null);
  const t=familyText(locale);
  const failed=useEffectEvent((error:unknown)=>onDenied(error));
  const mask=useEffectEvent((unavailable=false)=>expire(unavailable));
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    function close(){controller.abort();mask();}
    function hide(){if(document.hidden)close();}
    const timer=setTimeout(close,30000);
    window.addEventListener("pagehide",close);
    document.addEventListener("visibilitychange",hide);
    async function read(){
      if(document.hidden)return close();
      const lessons=await lessonSnapshot(binding,link,revision,child,after,signal);
      if(!signal.aborted&&!document.hidden){
        if(lessons)setData(lessons);
        else mask(true);
      }
    }
    void read().catch(error=>{if(!signal.aborted){failed(error);close();}});
    return ()=>{
      controller.abort();clearTimeout(timer);
      document.removeEventListener("visibilitychange",hide);
      window.removeEventListener("pagehide",close);
    };
  },[binding,link,revision,child,after]);
  if(!data)return <p role="status">{t("busy")}</p>;
  const date=new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"});
  return <section className={styles.results}>
    <h3>{t("lessons")} · {child}</h3>
    {!data.entries.length&&<p role="status">{t("noLessons")}</p>}
    {data.entries.map((entry,i)=><article key={i}>
      <h4 style={{overflowWrap:"anywhere"}}>{entry.subject} · {t(entry.kind==="summary"?"lessonSummary":"homework")}</h4>
      <time dateTime={entry.lesson_on}>{date.format(new Date(entry.lesson_on))}</time>
      <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{entry.body}</p>
      {entry.due_on&&<strong>{t("homeworkDue")} · <time dateTime={entry.due_on}>{date.format(new Date(entry.due_on))}</time></strong>}
    </article>)}
    {data.next_ref&&<button type="button" className="button button-secondary" onClick={event=>{
      if(event.isTrusted)onActivity("select");
      if(data.next_ref)next(data.next_ref);
    }}>{t("next")}</button>}
  </section>;
}

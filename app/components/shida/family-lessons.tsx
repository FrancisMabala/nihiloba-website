"use client";

import {useEffect,useEffectEvent,useState} from "react";
import {familyLessons,familyWeek} from "../../lib/family-lessons";
import {lessonSnapshot,weekSnapshot} from "../../lib/lesson-browser";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import styles from "./children-space.module.css";

type Props={locale:MarketplaceLocale;binding:string;link:string;revision:number;child:string;
  onDenied:(error:unknown)=>void;onActivity:(event:"select"|"submit")=>void};

export function FamilyLessons(props:Props){
  const [retry,setRetry]=useState(false);
  const [page,show]=useState<{after:string|null;week?:boolean}|null>(null);
  const t=familyText(props.locale);
  return <section className={styles.results}>
    <h3>{t("lessons")} · {props.child}</h3>
    <p>{t("lessonNotice")}</p>
    {retry&&<p role="alert">{t("error")}</p>}
    <button aria-expanded={!!page&&!page.week} className="button button-secondary" type="button" onClick={event=>{
      if(event.isTrusted)props.onActivity("select");
      setRetry(false);show(page&&!page.week?null:{after:null});
    }}>{t(page&&!page.week?"hideLessons":"readLessons")}</button>
    <p>{t("weekNotice")}</p>
    <button aria-expanded={!!page?.week} className="button button-secondary" type="button" onClick={event=>{
      if(event.isTrusted)props.onActivity("select");
      setRetry(false);show(page?.week?null:{after:null,week:true});
    }}>{t(page?.week?"hideWeek":"weekOpen")}</button>
    {page&&<LessonPage week={!!page.week} {...props} key={JSON.stringify([props.binding,props.link,props.revision,props.child,page.after,page.week])}
    after={page.after} expire={unavailable=>{setRetry(!!unavailable);show(null);}} next={after=>show({after})}/>}
  </section>;
}

function LessonPage({binding,link,revision,child,locale,onDenied,onActivity,after,expire,next,week}:Props&{
  week:boolean;
  after:string|null;expire:(unavailable?:boolean)=>void;next:(value:string)=>void}){
  const [data,setData]=useState<ReturnType<typeof familyLessons>|ReturnType<typeof familyWeek>|null>(null);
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
      const lessons=week?await weekSnapshot(binding,link,revision,child,signal):await lessonSnapshot(binding,link,revision,child,after,signal);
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
  },[binding,link,revision,child,after,week]);
  if(!data)return <p role="status">{t("busy")}</p>;
  const date=new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"});
  if("lessons" in data){
    const clock=(minute:number)=>[Math.floor(minute/60),minute%60].map(n=>String(n).padStart(2,"0")).join(":");
    const day=new Intl.DateTimeFormat(locale,{weekday:"long",month:"short",day:"numeric",timeZone:"UTC"});
    return <section className={styles.results}>
      <h3>{t("schedule")} · {child}</h3>
      <p>{t("weekNotice")}</p>
      {!data.lessons.length&&<p role="status">{t("weekEmpty")}</p>}
      {Array.from(new Set(data.lessons.map(row=>row.day))).map(on=><article key={on}>
        <h4><time dateTime={on}>{day.format(new Date(on))}</time></h4>
        <dl>{data.lessons.filter(row=>row.day===on).map(row=><div key={row.starts}>
          <dt>{clock(row.starts)} – {clock(row.ends)}</dt><dd>{row.subject}</dd>
        </div>)}</dl>
      </article>)}
    </section>;
  }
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

"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
import {attendanceOverview,familyAttendance,reports} from "../../lib/family-attendance";
import {familyLinks} from "../../lib/children-access";
import {familyCall} from "../../lib/children-browser";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import {useConfirmation} from "./confirmation-dialog";
import styles from "./children-space.module.css";

type Props={unlocked?:boolean;locale:MarketplaceLocale;binding:string;link:string;revision:number;child:string;
  onDenied:(error:unknown)=>void;onActivity:(event:"select"|"submit")=>void};
const clock=(value:number)=>[Math.floor(value/60),value%60].map(n=>String(n).padStart(2,"0")).join(":");
const labels={day:"attendanceDay",morning:"attendanceMorning",afternoon:"attendanceAfternoon",
  present:"attendancePresent",unknown:"attendanceUnknown",absent:"attendanceAbsent",
  late:"attendanceLate",sick:"attendanceSick"} as const;

export function FamilyAttendance(props:Props){
  const [view,setView]=useState<"open"|"checking"|"expired"|"unavailable">("open");
  const [pending,setPending]=useState(false);
  const t=familyText(props.locale);
  const {binding,link,revision}=props;
  const failed=useEffectEvent((error:unknown)=>props.onDenied(error));
  useEffect(()=>{
    if(view==="checking"){
      // A child may have no active notice. Confirm the current proof and
      // relationship before treating a denial as local to attendance.
      const controller=new AbortController();
      const {signal}=controller;
      void familyCall(binding,{action:"links"},signal).then(value=>{
        if(!familyLinks(value).some(row=>row.link_ref===link&&row.revision===revision&&row.status==="verified"))
          throw Error("changed");
        if(!signal.aborted)setView("unavailable");
      }).catch(error=>{if(!signal.aborted)failed(error);});
      return ()=>controller.abort();
    }
    if(view!=="open")return;
    const timeout=setTimeout(()=>setView("expired"),30000);
    const hide=()=>{if(document.hidden)setView("expired");};
    document.addEventListener("visibilitychange",hide);
    return ()=>{clearTimeout(timeout);document.removeEventListener("visibilitychange",hide);};
  },[view,binding,link,revision]);
  if(view==="checking")return <p role="status">{t("busy")}</p>;
  if(view!=="open")return <>
    {view==="unavailable"&&<p role="status">{t("attendanceUnavailable")}</p>}
    {pending&&<p role="alert">{t("attendanceVerify")}</p>}
    <button type="button" className="button button-secondary"
      onClick={event=>{if(event.isTrusted)props.onActivity("select");setView("open");}}>
      {t("attendanceRefresh")}</button>
  </>;
  return <AttendanceSnapshot {...props} onPending={setPending} onDenied={error=>{
    if(error instanceof Error&&["403","409"].includes(error.message))setView("checking");
    else props.onDenied(error);
  }}/>;
}

function AttendanceSnapshot({unlocked,locale,binding,link,revision,child,onDenied,onActivity,onPending}:Props&{onPending:(value:boolean)=>void}){
  const read=useEffectEvent(()=>onPending(false));
  const t=familyText(locale);
  const {request,confirmation}=useConfirmation(locale);
  const [attempt,reload]=useState(0);
  const [state,setState]=useState<ReturnType<typeof attendanceOverview>|null>(null);
  const life=useRef<AbortController|null>(null);
  const failed=useEffectEvent((error:unknown)=>onDenied(error));
  useEffect(()=>{
    const controller=life.current=new AbortController();
    const {signal}=controller;
    async function load(){
      const value=await familyCall(binding,{action:unlocked?"attendanceOverview":"attendance",link_ref:link},signal);
      const result=unlocked?attendanceOverview(value):{...familyAttendance(value),lessons:[],notices:[]};
      if(result.link_revision!==revision)throw Error("changed");
      if(!signal.aborted&&!document.hidden){read();setState(result);}
    }
    void load().catch(error=>{if(!signal.aborted)failed(error);});
    return ()=>controller.abort();
  },[binding,link,revision,attempt,unlocked]);
  if(!state||state.link_revision!==revision)return <><p role="status">{t("busy")}</p>{confirmation}</>;
  const {on,enrollment_ref,enrollment_revision,notice_ref,report_revision,reported,marks}=state;
  const date=new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(on+"T00:00:00Z"));
  function decide(kind:typeof reports[number]|null){
    const signal=life.current!.signal;
    const title=kind?t("attendanceReport")+" · "+t(labels[kind]):t("attendanceCancel");
    request({title,confirmLabel:title,severity:kind?"normal":"warning",
      description:child+" · "+date,supportingText:t("attendanceNotice"),
      onConfirm:async()=>{
        try{
          signal.throwIfAborted();
          if(document.hidden)throw Error("hidden");
          onPending(true);
          await familyCall(binding,{action:"declareAttendance",link_ref:link,link_revision:revision,
            on,enrollment_ref,enrollment_revision,notice_ref,report_revision,kind},signal);
          signal.throwIfAborted();
          setState(null);reload(n=>n+1);
        }catch(error){if(!signal.aborted)onDenied(error);throw error;}
      }});
  }
  return <section aria-label={t("attendance")} className={styles.application}>
    <h3>{child} · {date}</h3>
    {!marks.length&&!state.lessons.length&&<p>{t("attendanceEmpty")}</p>}
    {state.lessons.map(({starts,ends,mark,status})=><p key={starts} role={status?"status":undefined}>
      {clock(starts)} – {clock(ends)} · <strong>{status==="absent"?t("absenceNotice"):t(labels[mark])}</strong>
      {status==="corrected"&&<> · {t("absenceCorrected")}</>}</p>)}
    {marks.map(({slot,mark})=>{
      const notice=state.notices.find(n=>n.slot===slot);
      return <p key={slot} role={notice?"status":undefined}>{t(labels[slot])} · <strong>
        {notice?.status==="absent"?t("absenceNotice"):t(labels[mark])}</strong>
        {notice?.status==="corrected"&&<> · {t("absenceCorrected")}</>}</p>;
    })}
    {reported&&<p role="status">{t("attendanceCurrent")} · {t(labels[reported])}</p>}
    <h4>{t("attendanceReport")}</h4>
    <p>{t("attendanceNotice")}</p>
    <div className={styles.actions}>
      {reports.map(kind=><button type="button" className="button button-secondary" key={kind} disabled={reported===kind}
        onClick={event=>{if(event.isTrusted)onActivity("select");decide(kind);}}>{t(labels[kind])}</button>)}
      {reported&&<button type="button" className="button button-secondary"
        onClick={event=>{if(event.isTrusted)onActivity("select");decide(null);}}>{t("attendanceCancel")}</button>}
    </div>
    {confirmation}
  </section>;
}

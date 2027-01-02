"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
import {familyLinks,familyRequests,guardianWarning,record,type Relationship,familyFeeView} from "../../lib/children-access";
import {familyCall,familySnapshot} from "../../lib/children-browser";
import {FamilyReports} from "./family-reports";
import {FamilyLessons} from "./family-lessons";
import {FamilyResults} from "./family-results";
import {FamilyAttendance} from "./family-attendance";
import {FamilyFollowUp} from "./family-follow-up";
import {FamilyStatement} from "./family-statement";
import {FamilyActivities} from "./family-activities";
import {FamilyAdmissions} from "./family-admissions";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import {useConfirmation} from "./confirmation-dialog";
import styles from "./children-space.module.css";

type Links=ReturnType<typeof familyLinks>;
type Threads=ReturnType<typeof familyRequests>;
type Summary=ReturnType<typeof familyFeeView>;
type Props={locale:MarketplaceLocale;binding:string;onChanged:()=>void;onDenied:(error:unknown)=>void;
  onActivity:(event:"select"|"edit"|"submit")=>void;disable?():Promise<void>};
// Split the decimal string so even the highest safe USD cent survives formatting.
function value({minor,currency}:{minor:number;currency:string}){
  const digits=String(minor).padStart(3,"0");
  return (currency==="USD"?digits.slice(0,-2)+"."+digits.slice(-2):String(minor))+" "+currency;
}

export function FamilyRecords({locale,binding,onChanged,onDenied,onActivity,disable}:Props){
  const t=familyText(locale);
  const {request,confirmation}=useConfirmation(locale);
  const [links,setLinks]=useState<Links|null>(null);
  const [threads,setThreads]=useState<Threads>([]);
  const [selection,setSelection]=useState<{ref:string;mode:"ask"|"fees"|"activities"|"statement"|"followUp"|"attendance"|"observations"|"assessments"|"lessons"|"reports"|"teacherNotices"}|null>(null);
  const [summary,setSummary]=useState<Summary|null>(null);
  const [body,setBody]=useState("");
  const [notice,setNotice]=useState<"sent"|"error"|null>(null);
  const [busy,setBusy]=useState(false);
  const life=useRef<AbortController|null>(null);
  const attempt=useRef<{payload:string;key:string}|null>(null);
  const reading=useRef(false);
  const fail=useEffectEvent((error:unknown)=>onDenied(error));
  const refresh=useEffectEvent((fresh:Links)=>{
    // A changed scope invalidates all visible data, even when protection is off.
    if(links&&JSON.stringify(fresh)!==JSON.stringify(links))onDenied(Error("changed"));
  });
  useEffect(()=>{
    const controller=life.current=new AbortController();
    const {signal}=controller;
    async function read(first:boolean){
      try{
        if(!first){refresh(familyLinks(await familyCall(binding,{action:"links"},signal)));return;}
        const snapshot=await familySnapshot(binding,signal);
        signal.throwIfAborted();
        setThreads(snapshot.threads);
        setLinks(snapshot.links);
      }catch(error){if(!signal.aborted)fail(error);}
    }
    void read(true);
    const interval=setInterval(()=>{if(!document.hidden)void read(false);},30000);
    return ()=>{clearInterval(interval);controller.abort();};
  },[binding]);

  async function submit(payload:object){
    const signal=life.current!.signal;
    const stable=JSON.stringify(payload);
    if(attempt.current?.payload!==stable)attempt.current={payload:stable,key:crypto.randomUUID()};
    const result=await familyCall(binding,{...payload,operation_key:attempt.current.key},signal);
    if(!record(result)||result.saved!==true)throw Error();
    signal.throwIfAborted();
    attempt.current=null;
  }
  function decide(row:Links[number],decision:Relationship){
    const hint=row.status==="verified"?row.child_name:row.link_ref.slice(4);
    request({title:t(decision),confirmLabel:t(decision),severity:decision==="confirm"?"normal":"warning",
      description:row.school_name+" · "+hint,supportingText:decision==="confirm"?t("check"):decision==="revoke"?t("removed"):undefined,
      onConfirm:async()=>{
        try{
          await submit({action:"respond",decision,link_ref:row.link_ref,expected_revision:row.revision});
          onChanged();
        }catch(error){if(!life.current?.signal.aborted)onDenied(error);throw error;}
      }});
  }
  async function ask(ref:string){
    if(reading.current||!body.trim())return;
    const signal=life.current!.signal;
    reading.current=true;
    setBusy(true);
    setNotice(null);
    try{
      await submit({action:"ask",link_ref:ref,body:body.trim()});
      setBody("");
      setSelection(null);
      setNotice("sent");
      setThreads(familyRequests(await familyCall(binding,{action:"requests"},signal)));
    }catch(error){
      if(signal.aborted)return;
      if(error instanceof Error&&["401","403","409"].includes(error.message))onDenied(error);
      else setNotice("error");
    }finally{reading.current=false;if(!signal.aborted)setBusy(false);}
  }
  async function fees(ref:string,page:number){
    if(reading.current)return;
    const signal=life.current!.signal;
    reading.current=true;
    setBusy(true);
    setSummary(null);
    setNotice(null);
    setBody("");
    setSelection({ref,mode:"fees"});
    try{
      const data=await familyCall(binding,{action:"summary",link_ref:ref,page},signal);
      signal.throwIfAborted();
      setSummary(familyFeeView(data,page));
    }catch(error){if(!signal.aborted)onDenied(error);}
    finally{reading.current=false;if(!signal.aborted)setBusy(false);}
  }
  if(!links)return <p role="status">{t("busy")}</p>;
  return <>
    <FamilyAdmissions locale={locale} binding={binding}
      onDenied={onDenied} onActivity={onActivity}/>
    {notice&&<p role={notice==="sent"?"status":"alert"}>{t(notice)}</p>}
    {!links.length&&<p>{t("empty")}</p>}
    {links.map(row=>{
      const ref=row.link_ref;
      const active=selection?.ref===ref?selection.mode:null;
      const verified=row.status==="verified";
      return <article className={styles.row} key={ref}>
        <h2>{verified?row.child_name:row.school_name}</h2>
        <p>{verified?row.school_name:t(row.status==="invited"?"invited":"disputed")}</p>
        {row.status==="invited"&&<>
          <p>{t("check")} <bdi className={styles.code}>{ref.slice(4)}</bdi></p>
          <div className={styles.actions}>{(["confirm","decline","dispute"] as const).map(item=>
            <button type="button" className={item==="confirm"?"button button-primary":"button button-secondary"}
              disabled={busy} key={item} onClick={()=>decide(row,item)}>{t(item)}</button>)}</div>
        </>}
        {verified&&<>
          <div className={styles.actions}>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="fees"}
              onClick={event=>{if(event.isTrusted)onActivity("select");if(active==="fees")setSelection(null);else void fees(ref,1);}}>{t("fees")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="ask"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="ask"?null:{ref,mode:"ask"});}}>{t("ask")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="activities"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="activities"?null:{ref,mode:"activities"});}}>{t("activities")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="statement"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="statement"?null:{ref,mode:"statement"});}}>{t("statement")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="attendance"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="attendance"?null:{ref,mode:"attendance"});}}>{t("attendance")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="assessments"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="assessments"?null:{ref,mode:"assessments"});}}>{t("grades")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="teacherNotices"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="teacherNotices"?null:{ref,mode:"teacherNotices"});}}>{t("teacherNotices")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="observations"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="observations"?null:{ref,mode:"observations"});}}>{t("observations")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="reports"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="reports"?null:{ref,mode:"reports"});}}>{t("reports")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="lessons"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="lessons"?null:{ref,mode:"lessons"});}}>{t("lessons")}</button>
            <button type="button" className="button button-secondary" disabled={busy} aria-expanded={active==="followUp"}
              onClick={event=>{if(event.isTrusted)onActivity("select");setNotice(null);setBody("");setSelection(active==="followUp"?null:{ref,mode:"followUp"});}}>{t("followUp")}</button>
          </div>
          {active==="activities"&&<FamilyActivities key={ref} locale={locale} binding={binding} link={ref}
            revision={row.revision} child={row.child_name??""} onDenied={onDenied} onActivity={onActivity}/>}
          {active==="attendance"&&<FamilyAttendance unlocked={!!disable} key={JSON.stringify([ref,row.revision,binding,!!disable])} locale={locale} binding={binding} link={ref}
            revision={row.revision} child={row.child_name??""} onDenied={onDenied} onActivity={onActivity}/>}
          {(active==="assessments"||active==="observations"||active==="teacherNotices")&&<FamilyResults observations={active==="observations"} notices={active==="teacherNotices"}
            key={JSON.stringify([active,binding,ref,row.revision,row.child_name])} locale={locale} binding={binding} link={ref}
            revision={row.revision} child={row.child_name??""} onDenied={onDenied} onActivity={onActivity}/>}
          {active==="reports"&&<FamilyReports key={JSON.stringify([binding,ref,row.revision,row.child_name])} locale={locale} binding={binding} link={ref}
            revision={row.revision} child={row.child_name??""} onDenied={onDenied} onActivity={onActivity}/>}
          {active==="lessons"&&<FamilyLessons key={JSON.stringify([binding,ref,row.revision,row.child_name])} locale={locale} binding={binding} link={ref}
            revision={row.revision} child={row.child_name??""} onDenied={onDenied} onActivity={onActivity}/>}
          {active==="statement"&&<FamilyStatement key={ref} locale={locale} binding={binding} link={ref}
            revision={row.revision} child={row.child_name??""} onDenied={onDenied} onActivity={onActivity}/>}
          {active==="followUp"&&<FamilyFollowUp onContact={()=>{setBody("");setSelection({ref,mode:"ask"});}} key={ref} locale={locale} binding={binding} link={ref}
            revision={row.revision} child={row.child_name??""} onDenied={onDenied} onActivity={onActivity}/>}
          {active==="ask"&&<form onSubmit={event=>{event.preventDefault();void ask(ref);}}>
            <label>{t("message")}<textarea value={body} required disabled={busy} maxLength={1000} rows={3}
              onChange={event=>{if(event.isTrusted)onActivity("edit");setBody(event.target.value);}}/></label>
            <button onClick={event=>{if(event.isTrusted)onActivity("submit");}} disabled={busy||!body.trim()} className="button button-primary">{t("send")}</button>
          </form>}
          {active==="fees"&&(!summary?<p role="status">{t("busy")}</p>:<>
            <p>{t("note")}</p>
            {!summary.balances.length&&!summary.payments.length&&<p>{t("none")}</p>}
            {summary.balances.map((item,index)=>{
              const money=(minor:number)=>value({minor,currency:item.currency});
              return <section className={styles.results} key={index}>
                <h4>{item.year} · {item.currency}</h4>
                <dl>
                  <div><dt>{t("feeOriginal")}</dt><dd>{money(item.original)}</dd></div>
                  <div><dt>{t("feeReduction")}</dt><dd>{money(item.reduction)}</dd></div>
                  <div><dt>{t("feeNet")}</dt><dd>{money(item.original-item.reduction)}</dd></div>
                  <div><dt>{t("feeRecorded")}</dt><dd>{money(item.recorded)}</dd></div>
                  <div><dt>{t("due")}</dt><dd><strong>{value(item)}</strong></dd></div>
                </dl>
              </section>;
            })}
            {summary.payments.length>0&&<h4>{t("feeHistory")}</h4>}
            {summary.payments.map((item,index)=><p key={index}>{item.receipt} {t(item.status)} · {value(item)}</p>)}
            <div className={styles.actions}>
              {summary.page>1&&<button type="button" className={styles.link} onClick={event=>{if(event.isTrusted)onActivity("select");void fees(ref,summary.page-1);}}>{t("previous")}</button>}
              {summary.has_next&&<button type="button" className={styles.link} onClick={event=>{if(event.isTrusted)onActivity("select");void fees(ref,summary.page+1);}}>{t("next")}</button>}
            </div>
          </>)}
          <button type="button" className={styles.link} disabled={busy} onClick={()=>decide(row,"revoke")}>{t("revoke")}</button>
        </>}
      </article>;
    })}
    {!!threads.length&&<section><h2>{t("requests")}</h2>
      {threads.map(thread=><article key={thread.request_ref} className={styles.row}>
        <h3>{thread.child_name} · {thread.school_name}</h3>
        <p>{t(thread.status==="answered"?"answered":thread.status==="closed"?"closed":"open")}</p>
        {thread.messages.map((item,index)=><p key={index}><strong>{t(item.from==="school"?"school":"guardian")}</strong> · {item.body}</p>)}
      </article>)}
    </section>}
    {disable&&<button type="button" disabled={busy} className={styles.link}
      onClick={()=>request({title:t("disable"),description:t("warning"),supportingText:locale==="fr"?undefined:guardianWarning,
        confirmLabel:t("disable"),severity:"warning",onConfirm:disable})}>{t("disable")}</button>}
    {confirmation}
  </>;
}

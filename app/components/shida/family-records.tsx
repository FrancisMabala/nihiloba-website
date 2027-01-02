"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
import {familyLinks,familyRequests,guardianWarning,record,type Relationship,familyFeeView} from "../../lib/children-access";
import {familyCall,familySnapshot} from "../../lib/children-browser";
import {SpaceIcon,type SpaceIconName} from "./account-space-icon";
import {FamilyReports} from "./family-reports";
import {FamilyLessons} from "./family-lessons";
import {FamilyResults} from "./family-results";
import {FamilyAttendance} from "./family-attendance";
import {FamilyFollowUp} from "./family-follow-up";
import {FamilyStatement} from "./family-statement";
import {FamilyActivities,FamilyCalendar} from "./family-activities";
import {FamilyAdmissions} from "./family-admissions";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import {useConfirmation} from "./confirmation-dialog";
import styles from "./children-space.module.css";

const sections=[
  ["attendance","attendance","check"],["reports","reports","receipts"],
  ["fees","fees","wallet"],["ask","ask","messages"],
  ["assessments","grades","grid"],["lessons","lessons","bookmark"],
  ["teacherNotices","teacherNotices","bell"],["statement","statement","requests"],
  ["activities","activities","people"],["observations","observations","leaf"],
  ["followUp","followUp","shield"],["calendar","calendar","grid"],
] as const satisfies readonly (readonly [string,Parameters<ReturnType<typeof familyText>>[0],SpaceIconName])[];
type Mode=typeof sections[number][0];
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
  const [child,chooseChild]=useState<string|null>(null);
  const [selection,setSelection]=useState<{ref:string;mode:Mode}|null>(null);
  const menus=useRef<HTMLDivElement>(null);
  const focusAfterChange=useRef<Mode|null>(null);
  const [summary,setSummary]=useState<Summary|null>(null);
  const messageBox=useRef<HTMLTextAreaElement>(null);
  const [body,setBody]=useState("");
  const [notice,setNotice]=useState<"sent"|"error"|null>(null);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const target=focusAfterChange.current;
    if(!target||busy)return;
    const button=menus.current?.querySelector<HTMLButtonElement>(`button[data-section="${target}"]`);
    if(!button)return;
    focusAfterChange.current=null;
    if(document.activeElement&&document.activeElement!==document.body&&document.activeElement!==button)return;
    button.focus({preventScroll:true});
    button.scrollIntoView({block:"nearest"});
  },[selection,busy]);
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
  const verifiedLinks=links.filter(row=>row.status==="verified");
  const selected=child??verifiedLinks[0]?.link_ref;
  function resetPanel(){
    setSummary(null);setNotice(null);setBody("");setSelection(null);
  }
  return <>
    {verifiedLinks.length>1&&<div className={styles.children} role="group" aria-label={t("title")}>
      {verifiedLinks.map(row=><button type="button" key={row.link_ref} aria-pressed={selected===row.link_ref}
        disabled={busy} onClick={event=>{
          if(event.isTrusted)onActivity("select");
          if(reading.current||row.link_ref===selected)return;
          focusAfterChange.current=null;resetPanel();chooseChild(row.link_ref);
          event.currentTarget.scrollIntoView({block:"nearest",inline:"nearest"});
        }}>
        <span aria-hidden="true">{row.child_name!.trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join("")}</span>
        <span><b>{row.child_name}</b><small>{row.school_name}</small></span>
      </button>)}
    </div>}
    {notice&&<p role={notice==="sent"?"status":"alert"}>{t(notice)}</p>}
    {!links.length&&<p>{t("empty")}</p>}
    <div ref={menus}>{links.map(row=>{
      const ref=row.link_ref;
      const active=selection?.ref===ref?selection.mode:null;
      const verified=row.status==="verified";
      if(verified&&ref!==selected)return null;
      function choose(mode:Mode,trusted:boolean){
        if(trusted)onActivity("select");
        if(reading.current)return;
        focusAfterChange.current=mode;
        resetPanel();
        if(active===mode)return;
        if(mode==="fees")void fees(ref,1);
        else setSelection({ref,mode});
      }
      return <article className={styles.row} key={ref}>
        <h2>{verified?row.child_name:row.school_name}</h2>
        {(!verified||verifiedLinks.length===1)&&<p>{verified?row.school_name:t(row.status==="invited"?"invited":"disputed")}</p>}
        {row.status==="invited"&&<>
          <p>{t("check")} <bdi className={styles.code}>{ref.slice(4)}</bdi></p>
          <div className={styles.actions}>{(["confirm","decline","dispute"] as const).map(item=>
            <button type="button" className={item==="confirm"?"button button-primary":"button button-secondary"}
              disabled={busy} key={item} onClick={()=>decide(row,item)}>{t(item)}</button>)}</div>
        </>}
        {verified&&<>
          {active&&<FamilyMenu open active={active} busy={busy} choose={choose} t={t}/>}
          {active==="calendar"&&<FamilyCalendar key={JSON.stringify([ref,row.revision,binding])} locale={locale} binding={binding} link={ref}
            revision={row.revision} child={row.child_name??""} onDenied={onDenied} onActivity={onActivity}/>}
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
          {active==="followUp"&&<FamilyFollowUp onContact={()=>{focusAfterChange.current="ask";setBody("");setSelection({ref,mode:"ask"});}} key={ref} locale={locale} binding={binding} link={ref}
            revision={row.revision} child={row.child_name??""} onDenied={onDenied} onActivity={onActivity}/>}
          {active==="ask"&&<form onSubmit={event=>{event.preventDefault();void ask(ref);}}>
            <details><summary>{t("meetingRequest")}</summary>
            <p>{t("meetingHint")}</p>
            <div className={styles.actions} role="group" aria-label={t("meetingRequest")}>
              {([["askTimes","timesDraft"],["askChange","changeDraft"],["askCancel","cancelDraft"]] as const)
                .map(([label,draft])=><button key={draft} type="button" className="button button-secondary"
                  disabled={busy||body.length>0} onClick={event=>{
                    if(!event.isTrusted||busy||body.length||reading.current)return;
                    setBody(t(draft));
                    messageBox.current?.focus();
                  }}>{t(label)}</button>)}
            </div></details>
            <label>{t("message")}<textarea ref={messageBox} value={body} required disabled={busy} maxLength={1000} rows={3}
              onChange={event=>{if(event.isTrusted)onActivity("edit");setBody(event.target.value);}}/></label>
            <button onClick={event=>{if(event.isTrusted)onActivity("submit");}} disabled={busy||!body.trim()} className="button button-primary">{t("send")}</button>
          </form>}
          {active==="fees"&&(!summary?<p role="status">{t("busy")}</p>:<>
            <p>{t("note")}</p>
            {!summary.balances.length&&!summary.payments.length&&!summary.charges?.length&&<p>{t("none")}</p>}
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
            {!!summary.charges?.length&&<h4>{t("feeDates")}</h4>}
            {summary.charges?.map((item,index)=>{
              const day=new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(item.due_date+"T00:00:00Z"));
              const money=(minor:number)=>value({minor,currency:item.currency});
              return <section className={styles.results} key={index}>
                <h5>{t(item.category)} · <time dateTime={item.due_date}>{day}</time> · {item.year}</h5>
                <dl>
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
              {(summary.has_next||summary.more_charges)&&<button type="button" className={styles.link} onClick={event=>{if(event.isTrusted)onActivity("select");void fees(ref,summary.page+1);}}>{t("next")}</button>}
            </div>
          </>)}
          <FamilyMenu open={false} active={active} busy={busy} choose={choose} t={t}/>
          <button type="button" className={styles.link} disabled={busy} onClick={()=>decide(row,"revoke")}>{t("revoke")}</button>
        </>}
      </article>;
    })}</div>
    {!!threads.length&&<section><h2>{t("requests")}</h2>
      {threads.map(thread=><article key={thread.request_ref} className={styles.row}>
        <h3>{thread.child_name} · {thread.school_name}</h3>
        <p>{t(thread.status==="answered"?"answered":thread.status==="closed"?"closed":"open")}</p>
        {thread.messages.map((item,index)=><p key={index}><strong>{t(item.from==="school"?"school":"guardian")}</strong> · {item.body}</p>)}
      </article>)}
    </section>}
    <FamilyAdmissions locale={locale} binding={binding}
      onDenied={onDenied} onActivity={onActivity}/>
    {disable&&<button type="button" disabled={busy} className={styles.link}
      onClick={()=>request({title:t("disable"),description:t("warning"),supportingText:locale==="fr"?undefined:guardianWarning,
        confirmLabel:t("disable"),severity:"warning",onConfirm:disable})}>{t("disable")}</button>}
    {confirmation}
  </>;
}

function FamilyMenu({open,active,busy,choose,t}:{
  open:boolean;active:Mode|null;busy:boolean;choose:(mode:Mode,trusted:boolean)=>void;t:ReturnType<typeof familyText>;
}){
  return <div className={open?styles.openPanel:styles.shortcuts}>
    {sections.filter(([mode])=>(active===mode)===open).map(([mode,label,icon])=>
      <button type="button" key={mode} data-section={mode} disabled={busy} aria-expanded={open}
        onClick={event=>choose(mode,event.isTrusted)}>
        <SpaceIcon name={icon}/><span>{t(label)}</span>
        {open&&<span aria-hidden="true">×</span>}
      </button>)}
  </div>;
}

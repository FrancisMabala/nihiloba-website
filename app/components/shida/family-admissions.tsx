"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
import {record} from "../../lib/children-access";
import {familyCall} from "../../lib/children-browser";
import {familyText} from "../../lib/children-copy";
import {applicantName,applicationList,intakeOptions} from "../../lib/family-admissions";
import {admissionsText} from "../../lib/family-admissions-copy";
import {useWorkDraft,WenzeLeaveDialog} from "../../lib/wenze-work";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import {useConfirmation} from "./confirmation-dialog";
import styles from "./children-space.module.css";

type Props={locale:MarketplaceLocale;binding:string;school?:string;
  onDenied:(error:unknown)=>void;onActivity:(event:"select"|"edit"|"submit")=>void};
type Intake=ReturnType<typeof intakeOptions>;
type Applications=ReturnType<typeof applicationList>;
type Application=Applications["applications"][number];

export function FamilyAdmissions({school,locale,binding,onDenied,onActivity}:Props){
  const t=admissionsText(locale),general=familyText(locale);
  const [choices,setChoices]=useState<Intake|null>(null);
  const [cases,setCases]=useState<Applications|null>(null);
  const [offset,setOffset]=useState(0);
  const [reading,setReading]=useState<"school"|"cases"|null>(school?"school":null);
  const [notice,setNotice]=useState<"sent"|"removed"|"error"|"conflict"|null>(null);
  const {request,confirmation,close}=useConfirmation(locale);
  const life=useRef<AbortController|null>(null);
  const actor=useRef<string|null>(null);
  const saving=useRef(false);
  const fail=useEffectEvent((error:unknown)=>onDenied(error));

  function bind(ref:string){
    if(actor.current&&actor.current!==ref)throw Error("changed");
    actor.current=ref;
  }
  useEffect(()=>{
    const controller=life.current=new AbortController();
    const {signal}=controller;
    if(school)void (async()=>{
      try{
        const data=intakeOptions(await familyCall(binding,{action:"intake",school_ref:school},signal),school);
        signal.throwIfAborted();
        bind(data.actor_ref);
        setChoices(data);
      }catch(error){if(!signal.aborted)fail(error);}
      finally{if(!signal.aborted)setReading(null);}
    })();
    return ()=>controller.abort();
  },[binding,school]);

  useEffect(()=>{
    if(!choices?.renewal_links.length)return;
    const controller=new AbortController();
    const {signal}=controller;
    const timer=setInterval(async()=>{
      if(document.hidden)return;
      try{
        const school_ref=choices.school_ref;
        const current=intakeOptions(await familyCall(binding,{action:"intake",school_ref},signal),school_ref);
        if(signal.aborted)return;
        if(current.actor_ref!==choices.actor_ref)fail(Error("changed"));
        else if(!current.classes.length){setChoices(current);setNotice(null);}
        else if(JSON.stringify(current.renewal_links)!==JSON.stringify(choices.renewal_links))fail(Error("changed"));
      }catch(error){if(!signal.aborted)fail(error);}
    },30000);
    return ()=>{clearInterval(timer);controller.abort();};
  },[binding,choices]);

  // History can include renewals at other schools. Recheck the displayed
  // page independently of the selected school's application form.
  useEffect(()=>{
    if(!cases?.applications.length)return;
    const controller=new AbortController();
    const {signal}=controller;
    const timer=setInterval(async()=>{
      if(document.hidden||saving.current)return;
      try{
        const fresh=applicationList(await familyCall(binding,{action:"applications",offset},signal),offset);
        if(signal.aborted||saving.current)return;
        if(fresh.actor_ref!==cases.actor_ref||cases.applications.some(old=>
          !fresh.applications.some(row=>row.application_ref===old.application_ref))){
          fail(Error("changed"));
          return;
        }
        if(JSON.stringify(fresh)!==JSON.stringify(cases)){
          close();
          setCases(fresh);
        }
      }catch(error){if(!signal.aborted)fail(error);}
    },30000);
    return ()=>{clearInterval(timer);controller.abort();};
  },[binding,cases,offset,close]);

  async function refreshSchool(){
    if(!school||reading||!choices)return;
    const signal=life.current!.signal;
    setReading("school");
    try{
      const current=intakeOptions(await familyCall(binding,{action:"intake",school_ref:school},signal),school);
      signal.throwIfAborted();bind(current.actor_ref);
      if(current.classes.length&&JSON.stringify(current.renewal_links)!==JSON.stringify(choices.renewal_links))throw Error("changed");
      setChoices(current);setNotice(null);
    }catch(error){if(!signal.aborted)onDenied(error);}
    finally{if(!signal.aborted)setReading(null);}
  }

  async function load(page:number,message:"sent"|"removed"|null=null){
    const signal=life.current!.signal;
    setCases(null);setReading("cases");setNotice(message);setOffset(page);
    try{
      const data=applicationList(await familyCall(binding,{action:"applications",offset:page},signal),page);
      signal.throwIfAborted();
      bind(data.actor_ref);
      setCases(data);
    }catch(error){if(!signal.aborted)onDenied(error);}
    finally{if(!signal.aborted)setReading(null);}
  }
  async function save(command:object,action:"sent"|"removed"){
    if(saving.current)throw Error();
    saving.current=true;
    const signal=life.current!.signal;
    try{
      const saved=await familyCall(binding,command,signal);
      signal.throwIfAborted();
      if(!record(saved)||saved.saved!==true)throw Error();
      if(action==="sent"){
        setChoices(null);setCases(null);setNotice("sent");
      }else await load(0,action);
    }catch(error){
      if(!signal.aborted){
        if(error instanceof Error&&["401","403","changed"].includes(error.message))onDenied(error);
        else if(error instanceof Error&&error.message==="409")setNotice("conflict");
        else setNotice("error");
      }
      throw error;
    }finally{saving.current=false;}
  }
  function withdraw(row:Application){
    const command={action:"withdraw",application_ref:row.application_ref,expected_actor_ref:cases!.actor_ref,
      expected_application_revision:row.revision};
    request({title:t("withdraw"),description:[row.pupil_name,row.school_name,row.year_name,row.class_name].join(" · "),
      severity:"danger",confirmLabel:t("withdraw"),supportingText:t("retention"),onConfirm:()=>save(command,"removed")});
  }
  return <section className={styles.row} aria-label={t("title")}>
    {reading==="school"&&<p role="status">{t("loading")}</p>}
    {choices&&<ApplicationForm key={choices.classes.length?"open":"closed"} choices={choices} locale={locale} onActivity={onActivity}
      disabled={!!reading} save={command=>save(command,"sent")}/>}
    {notice&&<p role={notice==="error"||notice==="conflict"?"alert":"status"}>{t(notice)}</p>}
    {notice==="conflict"&&choices&&<button type="button" className={styles.link}
      disabled={!!reading} onClick={()=>void refreshSchool()}>{t("refreshClasses")}</button>}
    <div className={styles.actions}>
      <button className="button button-secondary" disabled={!!reading} aria-expanded={!!cases}
        onClick={event=>{
          if(event.isTrusted)onActivity("select");
          if(cases)setCases(null);else void load(0);
        }}>{t("title")}</button>
      {cases&&<button className={styles.link} onClick={()=>void load(offset)}>{t("again")}</button>}
    </div>
    {reading==="cases"&&<p role="status">{t("loading")}</p>}
    {cases&&<>
      {!cases.applications.length&&<p>{t("empty")}</p>}
      {cases.applications.map(row=><article key={row.application_ref} className={styles.row}>
        <h3>{row.pupil_name}</h3>
        <p>{row.school_name} · {row.year_name} · {row.class_name}</p>
        <p>{row.renewal?t("renew"):t("new")} · <strong>{t(row.status)}</strong></p>
        <dl className={styles.checklist}>
          <dt>{t("birth_record")}</dt><dd>{t(row.birth_record)}</dd>
          <dt>{t("report_card")}</dt><dd>{t(row.report_card)}</dd>
        </dl>
        {["submitted","incomplete","accepted"].includes(row.status)&&
          <button type="button" className={styles.link} onClick={event=>{
            if(event.isTrusted)onActivity("select");
            withdraw(row);
          }}>{t("withdraw")}</button>}
      </article>)}
      <div className={styles.actions}>
        {offset>0&&<button className={styles.link} onClick={()=>void load(offset-20)}>{general("previous")}</button>}
        {cases.next_offset!==null&&<button className={styles.link} onClick={()=>void load(cases.next_offset!)}>{general("next")}</button>}
      </div>
    </>}
    {confirmation}
  </section>;
}

type FormProps=Pick<Props,"locale"|"onActivity">&{choices:Intake;disabled:boolean;save:(command:object)=>Promise<void>};
function ApplicationForm({choices,locale,onActivity,disabled,save}:FormProps){
  const t=admissionsText(locale);
  const {request,confirmation}=useConfirmation(locale);
  const [guardian,setGuardian]=useState(""),[pupil,setPupil]=useState("");
  const [child,setChild]=useState(""),[group,setGroup]=useState("");
  const [agreed,setAgreed]=useState<Intake|null>(null);
  const consent=agreed===choices;
  const setConsent=(agreed:boolean)=>setAgreed(agreed?choices:null);
  const attempt=useRef<{payload:string;key:string}|null>(null);
  const renewals=choices.renewal_links;
  const selected=choices.classes.find(row=>row.class_ref===group);
  const renewal=renewals.find(row=>row.link_ref===child);
  const valid=applicantName(guardian.trim(),120)&&(!!renewal||(!child&&applicantName(pupil.trim(),160)));
  useWorkDraft(!!(guardian||pupil||group||child||consent),t("apply"));
  function review(){
    if(!valid||!selected||!consent||disabled)return;
    const values={action:"apply",expected_actor_ref:choices.actor_ref,school_ref:choices.school_ref,
      class_ref:selected.class_ref,year_ref:selected.year_ref,expected_intake_revision:selected.intake_revision,
      guardian_name:guardian.trim(),consent,...(renewal?{link_ref:renewal.link_ref}:{pupil_name:pupil.trim()})};
    const payload=JSON.stringify(values);
    if(attempt.current?.payload!==payload)attempt.current={payload,key:crypto.randomUUID()};
    const command={...values,operation_key:attempt.current.key};
    request({title:t("review"),description:[choices.school_name,selected.year_name,selected.class_name,
      renewal?t("renew"):t("new"),renewal?.child_name??pupil.trim(),guardian.trim()].join(" · "),
      supportingText:t("private"),confirmLabel:t("send"),onConfirm:()=>save(command)});
  }
  return <>
    <h2>{choices.school_name}</h2>
    {!choices.classes.length?<p>{t("closed")}</p>:<>
      <details className={styles.conditions}><summary>{t("rules")}</summary><p>{choices.conditions}</p></details>
      <form className={styles.application} autoComplete="off" onSubmit={event=>{
        event.preventDefault();if(event.isTrusted)onActivity("submit");review();
      }} onChange={event=>{if(event.isTrusted)onActivity("edit");}}>
        {renewals.length>0&&<label>{t("pupil")}<select disabled={disabled} value={child} onChange={event=>{
          setChild(event.target.value);setPupil("");setConsent(false);
        }}>
          <option value="">{t("new")}</option>
          {renewals.map(row=><option value={row.link_ref} key={row.link_ref}>{t("renew")} · {row.child_name}</option>)}
        </select></label>}
        {!child&&<label>{t("pupil")}<input disabled={disabled} required maxLength={160} value={pupil}
          onChange={event=>{setPupil(event.target.value);setConsent(false);}}/></label>}
        <label>{t("guardian")}<input required maxLength={120} disabled={disabled} value={guardian}
          onChange={event=>{setGuardian(event.target.value);setConsent(false);}}/></label>
        {(guardian&&!applicantName(guardian.trim(),120)||pupil&&!applicantName(pupil.trim(),160))&&<p role="alert">{t("nameHelp")}</p>}
        <label>{t("class")}<select required disabled={disabled} value={selected?group:""} onChange={event=>{setGroup(event.target.value);setConsent(false);}}>
          <option value="">{t("choose")}</option>
          {choices.classes.map(row=><option value={row.class_ref} key={row.class_ref}>{row.year_name} · {row.class_name}</option>)}
        </select></label>
        <p>{t("private")}</p><p>{t("retention")}</p>
        <label className={styles.consent}><input type="checkbox" required disabled={disabled} checked={consent}
          onChange={event=>setConsent(event.target.checked)}/>{t("consent")}</label>
        <button className="button button-primary" disabled={disabled||!selected||!consent||!valid}>{t("review")}</button>
      </form>
    </>}
    {confirmation}
    <WenzeLeaveDialog locale={locale}/>
  </>;
}

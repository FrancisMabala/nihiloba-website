"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
import {passkeyCeremony} from "../../lib/account-passkeys";
import {accessStatus,assertionOptions,guardianWarning,idleOptions,type Access} from "../../lib/children-access";
import {closeFamily,familyCall,familyKey,lockOutstanding,mayResumeFamily} from "../../lib/children-browser";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import {ManagementTitle} from "./management-ui";
import {FamilyRecords} from "./family-records";
import {FamilyAdmissions} from "./family-admissions";
import styles from "./children-space.module.css";

type View=Access|{state:"busy"|"error"|"unsafe"|"failed"|"closing"};
type Action="unlock"|"disable"|"status"|"close"|"activity";

export function ChildrenSpace({locale,binding,onUnauthorized,school}:{
  locale:MarketplaceLocale;binding:string;onUnauthorized:()=>void;school?:string;
}){
  const t=familyText(locale);
  const [view,setView]=useState<View>({state:"busy"});
  const [minutes,setMinutes]=useState(60);
  const [saved,setSaved]=useState(false);
  const key=useRef(""),lastActivity=useRef(0);
  const pending=useRef<AbortController|null>(null);
  const curtain=useRef<HTMLDivElement>(null);
  const open=view.state==="unlocked"||view.state==="protection_off";
  const prefix=locale==="en"?"":"/"+locale;

  async function send(action:Action,event?:"select"|"edit"|"submit"){
    if((action==="activity"||action==="status")&&pending.current)return;
    pending.current?.abort();
    const controller=pending.current=new AbortController();
    const signal=controller.signal;
    const call=(value:object)=>familyCall(binding,value,signal);
    try{
      const k=key.current||await familyKey(binding);
      signal.throwIfAborted();
      key.current=k;
      if(action==="close"){
        setSaved(false);
        setView({state:"closing"});
        const closed=await closeFamily(k,binding);
        signal.throwIfAborted();
        setView({state:closed?"locked":"unsafe"});
        return;
      }
      if(lockOutstanding(k)){setView({state:"unsafe"});return;}
      let data:unknown;
      if(action==="unlock"||action==="disable"){
        const disable=action==="disable";
        if(!disable)setView({state:"busy"});
        const consent={confirmed:true,warning:guardianWarning};
        const challenge=assertionOptions(await call(disable?{action:"disable_options",...consent}:{action:"options",minutes}));
        const credential=await passkeyCeremony(challenge.options,false,signal);
        signal.throwIfAborted();
        if(document.hidden||lockOutstanding(k))throw Error();
        const proof={reference:challenge.reference,credential};
        data=await call(disable?{action:"disable_verify",...consent,...proof}:{action:"verify",...proof});
      }else data=await call({action,event});
      signal.throwIfAborted();
      if(document.hidden)return;
      const next=accessStatus(data);
      if(lockOutstanding(k)){setView({state:"unsafe"});return;}
      if((next.state==="unlocked"||next.state==="protection_off")&&
         !mayResumeFamily(k,next.state==="protection_off",action==="unlock"||action==="disable")){
        setView({state:next.state==="protection_off"?"unsafe":"locked"});
        return;
      }
      if(next.state==="unlocked"){
        if(Date.parse(next.expires_at)<=Date.now()){setView({state:"expired"});return;}
      }
      if(action==="disable"&&next.state!=="protection_off")throw Error();
      setView(next);
    }catch(error){
      if(signal.aborted)return;
      if(error instanceof Error&&error.message==="401")onUnauthorized();
      setView({state:action==="close"?"unsafe":action==="unlock"||action==="disable"?"failed":"error"});
      if(action==="disable")throw error;
    }finally{
      if(pending.current===controller)pending.current=null;
    }
  }

  const check=useEffectEvent(()=>{if(!document.hidden)void send("status");});
  useEffect(()=>{
    let live=true;
    function hide(){
      if(curtain.current)curtain.current.hidden=true;
      pending.current?.abort();
      pending.current=null;
      setView({state:"busy"});
      setSaved(false);
    }
    function visible(){
      if(document.hidden){hide();return;}
      check();
    }
    function storage(event:StorageEvent){
      const k=key.current;
      if(event.key===null||k&&(event.key===k||event.key===k+".resume"&&event.newValue===null)){
        hide();
        setView({state:event.newValue===null?"locked":"unsafe"});
      }
    }
    function restore(event:PageTransitionEvent){if(event.persisted)visible();}
    queueMicrotask(()=>{if(live)visible();});
    window.addEventListener("pagehide",hide);
    window.addEventListener("pageshow",restore);
    window.addEventListener("storage",storage);
    document.addEventListener("visibilitychange",visible);
    return ()=>{
      live=false;
      pending.current?.abort();
      window.removeEventListener("pagehide",hide);
      window.removeEventListener("pageshow",restore);
      window.removeEventListener("storage",storage);
      document.removeEventListener("visibilitychange",visible);
    };
  },[]);

  const expires=view.state==="unlocked"?Date.parse(view.expires_at):null;
  useEffect(()=>{
    if(!open)return;
    const tick=setInterval(check,30000);
    const timer=expires===null?undefined:setTimeout(()=>{
      pending.current?.abort();
      setView({state:"expired"});
    },Math.max(0,expires-Date.now()));
    return ()=>{clearInterval(tick);clearTimeout(timer);};
  },[open,expires]);

  function changed(){
    pending.current?.abort();
    pending.current=null;
    setView({state:"busy"});
    setSaved(true);
    void send("status");
  }
  function denied(error:unknown){
    pending.current?.abort();
    pending.current=null;
    if(error instanceof Error&&error.message==="401")onUnauthorized();
    setView({state:"error"});
  }
  function activity(event:"select"|"edit"|"submit"){
    if(document.hidden||view.state!=="unlocked"||Date.now()-lastActivity.current<10000)return;
    lastActivity.current=Date.now();
    void send("activity",event);
  }

  if(open)return <div className={styles.family} ref={curtain}>
    <header className={styles.top}><ManagementTitle>{t("title")}</ManagementTitle>
      <button type="button" className="button button-primary" onClick={()=>void send("close")}>
        {t(view.state==="protection_off"?"enable":"lock")}</button></header>
    {view.state==="protection_off"&&<p role="status">{t("off")}</p>}
    {saved&&<p role="status">{t("saved")}</p>}
    {school?<FamilyAdmissions key={school} locale={locale} binding={binding} school={school} onDenied={denied} onActivity={activity}/>:
      <FamilyRecords locale={locale} binding={binding} onChanged={changed} onDenied={denied} onActivity={activity}
        disable={view.state==="unlocked"?()=>send("disable"):undefined}/>}
  </div>;

  const waiting=view.state==="busy"||view.state==="closing";
  const blocked=view.state==="unsafe";
  return <section className={styles.gate}>
    <svg aria-hidden="true" className={styles.shield} viewBox="0 0 120 132">
      <path d="M56 3Q60 1 64 3L113 23Q118 25 118 32C118 83 99 118 60 130C21 118 2 83 2 32Q2 25 7 23Z" fill="#dfffd3"/>
      <g fill="none" stroke="currentColor" strokeWidth="5.5"><rect x="38" y="59" width="44" height="36" rx="8"/>
        <path d="M45 59V51a15 15 0 0 1 30 0v8M60 75v8" strokeLinecap="round"/></g>
      <circle cx="60" cy="74" r="5.5" fill="currentColor"/>
    </svg>
    <ManagementTitle>{t("title")}</ManagementTitle>
    {saved&&<p role="status">{t("saved")}</p>}
    <p role={blocked||view.state==="error"||view.state==="failed"?"alert":"status"}>
      {t(view.state==="locked"?"prompt":view.state==="closing"?"busy":view.state)}</p>
    {!waiting&&view.state!=="enroll"&&<button type="button" className={"button button-primary "+styles.primary}
      onClick={()=>void send(blocked?"close":view.state==="error"?"status":"unlock")}>
      {!blocked&&view.state!=="error"&&<svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M2 12a10 10 0 0 1 20 0v3M5 18c1-2 1-4 1-6a6 6 0 0 1 12 0c0 3 0 6-2 9M8 21c2-3 2-6 2-9a2 2 0 0 1 4 0c0 4 0 7-2 10M21 18l-1 2"/>
      </svg>}
      {t(blocked?"enable":view.state==="error"?"retry":"unlock")}
    </button>}
    {!waiting&&<a className={styles.link} href={prefix+"/shida/space?view=settings#job-alert-passkey"}>{t("options")}</a>}
    {!waiting&&!blocked&&view.state!=="enroll"&&view.state!=="error"&&
      <label className={styles.idle}>{t("idle")} <select value={minutes} onChange={event=>setMinutes(Number(event.target.value))}>
        {idleOptions.map(value=><option key={value} value={value}>{value} min</option>)}
      </select></label>}
    {!blocked&&view.state!=="error"&&<p className={styles.foot}>{t("protected")}</p>}
  </section>;
}

"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
import {statementLabel,statementState} from "../../lib/family-statements";
import {familyCall,familyDocument} from "../../lib/children-browser";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import {useConfirmation} from "./confirmation-dialog";
import styles from "./children-space.module.css";

type Props={locale:MarketplaceLocale;binding:string;link:string;revision:number;child:string;
  onDenied:(error:unknown)=>void;onActivity:(event:"select"|"submit")=>void};

export function FamilyStatement({locale,binding,link,revision,child,onDenied,onActivity}:Props){
  const t=familyText(locale);
  const {request,confirmation}=useConfirmation(locale);
  const [version,refresh]=useState(0);
  const [state,setState]=useState<ReturnType<typeof statementState>|null>(null);
  const life=useRef<AbortController|null>(null);
  const failed=useEffectEvent((error:unknown)=>onDenied(error));
  useEffect(()=>{
    const controller=life.current=new AbortController();
    const {signal}=controller;
    void familyCall(binding,{action:"statement",link_ref:link},signal).then(value=>{
      const result=statementState(value);
      if(result.link_revision!==revision||result.enrollment&&result.enrollment.name!==statementLabel(child))throw Error("changed");
      if(!signal.aborted)setState(result);
    }).catch(error=>{if(!signal.aborted)failed(error);});
    return ()=>controller.abort();
  },[binding,link,revision,child,version]);
  if(!state)return <p role="status">{t("busy")}</p>;
  const {enrollment,statement}=state;
  if(!enrollment)return <p role="status">{t("noStatement")}</p>;
  const issued=statement?.status==="issued";
  const title=t(issued?"downloadStatement":"askStatement");
  const description=[enrollment.name,enrollment.class_name,enrollment.year_name].join(" · ");
  function confirm(){
    if(!enrollment||!life.current)return;
    const {signal}=life.current;
    const operation_key=crypto.randomUUID();
    request({title,confirmLabel:title,severity:"normal",description,supportingText:t("statementNotice"),
      onConfirm:async()=>{
        try{
          signal.throwIfAborted();
          if(issued&&statement){
            const file=await familyDocument(binding,{action:"printStatement",link_ref:link,
              statement_ref:statement.statement_ref,expected_revision:statement.revision,operation_key,language:locale},signal);
            signal.throwIfAborted();
            const anchor=document.createElement("a");
            const url=URL.createObjectURL(file);
            const release=()=>URL.revokeObjectURL(url);
            signal.addEventListener("abort",release,{once:true});
            window.setTimeout(()=>{release();signal.removeEventListener("abort",release);},1000);
            anchor.href=url;
            anchor.download="enrollment-statement.pdf";
            anchor.click();
          }else{
            const {enrollment_ref,enrollment_revision,student_revision,class_revision,year_revision}=enrollment;
            await familyCall(binding,{action:"requestStatement",link_ref:link,link_revision:revision,operation_key,
              enrollment_ref,enrollment_revision,student_revision,class_revision,year_revision},signal);
            signal.throwIfAborted();
            setState(null);
            refresh(n=>n+1);
          }
        }catch(error){if(!signal.aborted)onDenied(error);throw error;}
      }});
  }
  return <section aria-label={t("statement")} className={styles.application}>
    <h3>{t("statement")}</h3>
    <p>{description}</p>
    {statement&&!issued&&<p role="status">{t(statement.status==="pending"?"pendingStatement":
      statement.status==="refused"?"refusedStatement":"revokedStatement")}</p>}
    {statement?.status!=="pending"&&<button type="button" className="button button-secondary" onClick={event=>{
      if(event.isTrusted)onActivity("select");confirm();
    }}>{title}</button>}
    {confirmation}
  </section>;
}

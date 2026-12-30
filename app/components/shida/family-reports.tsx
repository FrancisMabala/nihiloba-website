"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
import {publishedReports} from "../../lib/family-reports";
import {familyLinks} from "../../lib/children-access";
import {familyCall,familyDocument} from "../../lib/children-browser";
import {familyText} from "../../lib/children-copy";
import type {MarketplaceLocale} from "./marketplace-account-copy";
import {useConfirmation} from "./confirmation-dialog";
import styles from "./children-space.module.css";

type Props={locale:MarketplaceLocale;binding:string;link:string;revision:number;child:string;
  onDenied:(error:unknown)=>void;onActivity:(event:"select"|"submit")=>void};
type Entry=ReturnType<typeof publishedReports>["reports"][number];

async function verify({binding,link,revision,child}:Props,signal:AbortSignal){
  const links=familyLinks(await familyCall(binding,{action:"links"},signal));
  if(!links.some(row=>row.link_ref===link&&row.revision===revision&&row.status==="verified"&&row.child_name===child))
    throw Error("changed");
  signal.throwIfAborted();
}

export function FamilyReports(props:Props){
  const [open,setOpen]=useState(true);
  const [annual,select]=useState(false);
  const t=familyText(props.locale);
  if(!open)return <button type="button" className="button button-secondary"
    onClick={event=>{if(event.isTrusted)props.onActivity("select");setOpen(true);}}>
    {familyText(props.locale)("refreshGrades")}</button>;
  return <>
    <button className="button button-secondary" type="button" onClick={event=>{
      if(event.isTrusted)props.onActivity("select");select(!annual);
    }}>{t(annual?"reports":"annualReports")}</button>
    <Snapshot key={String(annual)} {...props} annual={annual} expire={()=>setOpen(false)}/>
  </>;
}

function Snapshot(props:Props&{annual:boolean;expire:()=>void}){
  const {annual}=props;
  const {binding,link,revision,child,locale,onDenied,onActivity}=props;
  const [state,setState]=useState<Entry[]|null>(null);
  const t=familyText(locale);
  const {request,confirmation}=useConfirmation(locale);
  const life=useRef<AbortController|null>(null);
  const failed=useEffectEvent((error:unknown)=>onDenied(error));
  const mask=useEffectEvent(()=>props.expire());
  const check=useEffectEvent((signal:AbortSignal)=>verify(props,signal));
  useEffect(()=>{
    const controller=life.current=new AbortController();
    const {signal}=controller;
    const close=()=>{controller.abort();mask();};
    const hide=()=>{if(document.hidden)close();};
    const timer=setTimeout(close,30000);
    document.addEventListener("visibilitychange",hide);
    window.addEventListener("pagehide",close);
    async function read(){
      if(document.hidden)return close();
      const data=publishedReports(await familyCall(binding,{action:annual?"annualReports":"reports",link_ref:link},signal),annual);
      await check(signal);
      if(!signal.aborted&&!document.hidden)setState(data.reports);
    }
    void read().catch(error=>{if(!signal.aborted)failed(error);});
    return ()=>{
      controller.abort();clearTimeout(timer);
      document.removeEventListener("visibilitychange",hide);
      window.removeEventListener("pagehide",close);
    };
  },[annual,binding,link,revision,child]);

  function download(row:Entry){
    if(row.purpose!=="report"||!life.current)return;
    const {signal}=life.current;
    const title=t("printReport");
    request({title,confirmLabel:title,severity:"normal",description:[child,row.year,row.period??t("annualReports")].join(" · "),
      supportingText:t("privateReport"),onConfirm:async()=>{
        try{
          signal.throwIfAborted();
          const file=await familyDocument(binding,{action:"printReport",link_ref:link,language:locale,
            report_ref:row.report_ref,revision:row.revision},signal);
          await verify(props,signal);
          if(signal.aborted||document.hidden)return;
          const anchor=document.createElement("a");
          const url=URL.createObjectURL(file);
          const release=()=>URL.revokeObjectURL(url);
          signal.addEventListener("abort",release,{once:true});
          window.setTimeout(()=>{release();signal.removeEventListener("abort",release);},1000);
          anchor.href=url;
          anchor.download="school-report.pdf";
          anchor.click();
        }catch(error){if(!signal.aborted)onDenied(error);throw error;}
      }});
  }
  if(!state)return <p role="status">{t("busy")}</p>;
  return <section className={styles.results}>
    <h3>{t(annual?"annualReports":"reports")}<br/>{child}</h3>
    {!state.length&&<p role="status">{t("noReports")}</p>}
    {state.map(row=><article key={row.report_ref}>
      <h4>{row.period??t("annualReports")} · {row.year}</h4>
      {row.purpose==="report"?<>
        <p>{row.content.appreciation}</p>
        {row.content.progress&&<p>{row.content.progress}</p>}
        {row.content.strengths&&<p><strong>{t("reportStrengths")}</strong> · {row.content.strengths}</p>}
        {row.content.support&&<p><strong>{t("needs_support")}</strong> · {row.content.support}</p>}
        <button type="button" className="button button-secondary"
          onClick={event=>{if(event.isTrusted)onActivity("select");download(row);}}>{t("printReport")}</button>
      </>:<>
        <strong>{t("classCouncil")}</strong>
        {row.content.decision!=="review"&&<p>{t(row.content.decision)}</p>}
        <p>{row.content.recommendation}</p>
        {row.content.support&&<p>{row.content.support}</p>}
      </>}
    </article>)}
    {confirmation}
  </section>;
}

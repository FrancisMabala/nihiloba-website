"use client";
import {jobResultsReturn,markJobResultsReturn} from '../../lib/job-results-return';

import {websiteStatistics} from '../../lib/website-statistics-consent';
import {jobReportUrl} from "../../lib/job-report-url";
import {candidateWorkspaceCopy} from '../../lib/candidate-workspace-copy';
import { useEffect, useState, useId, useRef } from "react";
import {OfferText} from './offer-text';
import {JobRelationshipActions} from "./job-relationship-actions";
import type { ServiceLocale as Locale } from "../../lib/services-i18n";
import type { PublicJobExternalAction } from "../../types/shida-public";
import {ShareIcon} from './services-mobile-controls';
import {restorePersonalSession} from '../../lib/personal-session-browser';

const copy = {
  en: { save:"Save in SHIDA", follow:"Follow on SHIDA", share:"Share", shared:"Link copied", report:"Report offer", hint:"Opens in a new tab.", blocked:"Allow a new tab for SHIDA, then try again.", redirect:"Apply on employer website", instructions:"See how to apply", opening:"Opening employer website…", unavailable:"This offer is no longer open for applications.", failed:"The application link is temporarily unavailable." },
  fr: { save:"Enregistrer dans SHIDA", follow:"Suivre sur SHIDA", share:"Partager", shared:"Lien copié", report:"Signaler l’offre", hint:"S’ouvre dans un nouvel onglet.", blocked:"Autorisez l’ouverture d’un nouvel onglet pour SHIDA, puis réessayez.", redirect:"Postuler sur le site officiel", instructions:"Voir comment postuler", opening:"Ouverture du site de l’employeur…", unavailable:"Cette offre n’est plus ouverte aux candidatures.", failed:"Le lien de candidature n’est pas disponible pour le moment." },
  ln: {save:"Bomba na SHIDA",follow:"Landa na SHIDA",share:"Kabola",shared:"Lien ekopiami",report:"Yebisa mokakatano na mosala",hint:"Ekofungwama na onglet ya sika.",blocked:"Pesa SHIDA nzela ya kofungola onglet ya sika, mpe meká lisusu.",redirect:"Senga na site ya mopesi mosala",instructions:"Tala ndenge ya kosenga",opening:"Site ezali kofungwama…",unavailable:"Bosengi ekangami mpo na mosala oyo.",failed:"Lien ya bosengi ezali kosala te."},
  sw: {save:"Hifadhi kwenye SHIDA",follow:"Fuata kwenye SHIDA",share:"Shiriki",shared:"Kiungo kimenakiliwa",report:"Ripoti tangazo",hint:"Itafunguka kwenye kichupo kipya.",blocked:"Ruhusu SHIDA kufungua kichupo kipya, kisha ujaribu tena.",redirect:"Omba kwenye tovuti ya mwajiri",instructions:"Ona jinsi ya kuomba",opening:"Inafungua tovuti ya mwajiri…",unavailable:"Kazi hii haipokei maombi tena.",failed:"Kiungo cha ombi hakipatikani kwa sasa."},
} as const;

export function JobViewTracker({ jobReference }: { jobReference:string }) {
  useEffect(()=>{
    const stats=websiteStatistics();
    if(!stats)return;
    let recorded=false;
    const track=()=>{
      if(stats.consent()!=='accepted'){
        recorded=false;
      }else if(!recorded){
        recorded=true;
        stats.job(jobReference,'view');
      }
    };
    track();
    return stats.subscribe(track);
  },[jobReference]);
  return null;
}


export function ExternalJobAction({ locale, jobReference, action, label }: { locale:Locale; jobReference:string; action:PublicJobExternalAction; label?:string }) {
  const statusId = useId(), hintId = useId(), t = copy[locale];
  const redirect = action.mode === "redirect";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [instructions, setInstructions] = useState("");

  async function activate() {
    if (busy) return;
    // Reserve the tab during the click. The validated destination arrives asynchronously.
    const tab = redirect ? window.open("about:blank", "_blank") : null;
    if (redirect && !tab) {
      setMessage(t.blocked);
      return;
    }
    setBusy(true);
    setInstructions("");
    setMessage(redirect ? t.opening : "");
    let navigated = false;
    try {
      if (tab) {
        tab.opener = null;
        tab.document.documentElement.lang = locale;
        tab.document.title = t.opening;
        tab.document.body.textContent = t.opening;
      }
      const response = await fetch(`/api/shida/public-jobs/${encodeURIComponent(jobReference)}/external-action/`, {
        method: "POST", credentials: "same-origin", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({action: action.action, idempotency_key: crypto.randomUUID()}),
      });
      if (!response.ok) {
        setMessage(response.status === 409 ? t.unavailable : t.failed);
        return;
      }
      const value = await response.json();
      if (tab && value?.mode === "redirect" && typeof value.redirect_url === "string") {
        if (!tab.closed) {
          tab.location.replace(value.redirect_url);
          navigated = true;
        }
        setMessage("");
      } else if (value?.mode === "instructions" && typeof value.instructions === "string") {
        setInstructions(value.instructions);
        setMessage("");
      } else {
        setMessage(t.failed);
      }
    } catch {
      setMessage(t.failed);
    } finally {
      if (tab && !navigated && !tab.closed) tab.close();
      setBusy(false);
    }
  }
  const describedBy = [redirect && hintId, (message || instructions) && statusId].filter(Boolean).join(" ");
  return <div className="job-external-action">
    <button type="button" className="button button-primary" onClick={activate} disabled={busy} aria-describedby={describedBy || undefined}>
      {redirect ? candidateWorkspaceCopy[locale].official : label || t.instructions}{redirect && <span aria-hidden="true"> ↗</span>}
    </button>
    {redirect && <small className="job-new-tab-hint" id={hintId}>{t.hint}</small>}
    {(message || instructions) && <div id={statusId} className={instructions ? "job-application-instructions" : "job-action-status"} role="status">
      {instructions ? <OfferText value={instructions}/> : message}
    </div>}
  </div>;
}

export function JobPublicActions({ locale, jobReference, title, path, origin, canShare=true, canSave=false, canFollow=false, compact=false, showFollow=true }: { locale:Locale; jobReference:string; title:string; path:string; origin:"direct"|"external"; canShare?:boolean; canSave?:boolean; canFollow?:boolean; compact?:boolean; showFollow?:boolean }) {
  const t=copy[locale], [shared,setShared]=useState(false);
  async function share(){
    const url=new URL(path,window.location.origin).toString();
    const measure=origin==="external"?websiteStatistics()?.prepareJobShare(jobReference):undefined;
    try{
      if(navigator.share)await navigator.share({title,url});
      else await navigator.clipboard.writeText(url);
      measure?.();
      setShared(true);
    }catch{/* Cancellation leaves the page unchanged. */}
  }
  // Report links live alongside the applicant safety information.
  return <div className={compact?"job-public-actions job-public-actions-compact":"job-public-actions"}>
    <JobRelationshipActions key={`${locale}:${jobReference}`} locale={locale} jobReference={jobReference} canSave={canSave} canFollow={canFollow} detail={!compact} showFollow={showFollow}/>
    {canShare&&<button type="button" className="job-action-button" onClick={()=>void share()}><ShareIcon/>{shared?t.shared:t.share}</button>}

    <span className="sr-only" role="status" aria-live="polite">{shared?t.shared:""}</span>
  </div>;
}

export function JobReportLink({locale,jobReference,reportUrl}:{locale:Locale;jobReference:string;reportUrl?:string|null}){
 const href=jobReportUrl(reportUrl,jobReference);
 return <JobSafetyReport locale={locale} reference={jobReference} fallback={href}/>;
}
const reportCopy={
 fr:{reason:'Motif',message:'Précisions (facultatif)',send:'Envoyer à SHIDA',saved:'Signalement reçu',failed:'Le signalement n’a pas été confirmé. Vérifiez avant de réessayer.',fraud:'Fraude',payment_request:'Demande de paiement',misleading:'Information trompeuse',discrimination:'Discrimination',abusive_conduct:'Comportement abusif',other:'Autre'},
 en:{reason:'Reason',message:'Details (optional)',send:'Send to SHIDA',saved:'Report received',failed:'Report was not confirmed. Check before retrying.',fraud:'Fraud',payment_request:'Payment request',misleading:'Misleading information',discrimination:'Discrimination',abusive_conduct:'Abusive conduct',other:'Other'},
 ln:{reason:'Mokakatano',message:'Makambo mosusu (soki olingi)',send:'Tinda na SHIDA',saved:'Signalement ezwami',failed:'Signalement endimami te. Tala liboso ya komeka lisusu.',fraud:'Kokosa',payment_request:'Kosenga mbongo',misleading:'Liyebisi ya lokuta',discrimination:'Bokeseni',abusive_conduct:'Etamboli ya mabe',other:'Mosusu'},
 sw:{reason:'Sababu',message:'Maelezo (si lazima)',send:'Tuma kwa SHIDA',saved:'Ripoti imepokelewa',failed:'Ripoti haijathibitishwa. Hakiki kabla ya kujaribu tena.',fraud:'Udanganyifu',payment_request:'Ombi la malipo',misleading:'Taarifa ya kupotosha',discrimination:'Ubaguzi',abusive_conduct:'Tabia mbaya',other:'Nyingine'},
} as const;
const reportReasons=['fraud','payment_request','misleading','discrimination','abusive_conduct','other'] as const;
export function JobSafetyReport({locale,reference,fallback,label,targetType='publication'}:{locale:Locale;reference:string;fallback:string|null;label?:string;targetType?:'publication'|'provider'}){
 const t=reportCopy[locale],[binding,setBinding]=useState<string|null>(null),[reason,setReason]=useState<typeof reportReasons[number]>('fraud'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState(false);
 useEffect(()=>{const ctrl=new AbortController();void restorePersonalSession(ctrl.signal).then(session=>{if(!ctrl.signal.aborted)setBinding(session.binding)}).catch(()=>{});return()=>ctrl.abort()},[]);
 async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();if(!binding||busy||status)return;setBusy(true);setError(false);try{const response=await fetch('/api/shida/personal/trust/reports',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'X-Shida-Session':binding,'Content-Type':'application/json'},body:JSON.stringify({marketplace:'employment',target_type:targetType,target_ref:reference,reason,message,channel:'web',language:locale})});const value=await response.json();if(!response.ok||!/^SCT_[A-Za-z0-9_-]{1,36}$/.test(String(value.reference)))throw Error();setStatus(`${t.saved} · ${value.reference}`)}catch{setError(true)}finally{setBusy(false)}}
 if(!binding&&!fallback)return null;
 return <div className="job-safety-report">{binding?<details><summary>{label??copy[locale].report}</summary><form onSubmit={event=>void submit(event)}><label>{t.reason}<select value={reason} onChange={event=>setReason(event.target.value as typeof reason)}>{reportReasons.map(key=><option key={key} value={key}>{t[key]}</option>)}</select></label><label>{t.message}<textarea value={message} maxLength={1000} onChange={event=>setMessage(event.target.value)}/></label><button type="submit" disabled={busy||!!status}>{t.send}</button>{status&&<p role="status">{status}</p>}{error&&<p role="alert">{t.failed}</p>}</form></details>:fallback?<a href={fallback} target="_blank" rel="noopener noreferrer">{copy[locale].report}</a>:null}</div>;
}
export function JobResultsLink({locale,href}:{locale:Locale;href:string}){
 const anchor = useRef<HTMLAnchorElement>(null);
 useEffect(()=>{if(!anchor.current)return;const saved=jobResultsReturn(href);if(saved){anchor.current.href=saved;return;}if(!document.referrer)return;const previous=new URL(document.referrer);
 if(previous.origin===location.origin&&previous.pathname.replace(/\/$/,'')===href.replace(/\/$/,''))anchor.current.href=previous.pathname+previous.search;},[href]);
 return <a ref={anchor} href={href} onClick={()=>markJobResultsReturn()}>← {{fr:'Retour aux offres',en:'Back to jobs',ln:'Zonga na misala',sw:'Rudi kwenye nafasi za kazi'}[locale]}</a>;
}

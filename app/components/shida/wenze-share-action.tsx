"use client";

import {useRef,useState,useSyncExternalStore} from "react";
import type {ServiceLocale as Locale} from "../../lib/services-i18n";

const words={
  en:{share:"Share",native:"Share with an app",whatsapp:"WhatsApp",copy:"Copy link",copied:"Link copied",failed:"Could not share this link"},
  fr:{share:"Partager",native:"Partager avec une application",whatsapp:"WhatsApp",copy:"Copier le lien",copied:"Lien copié",failed:"Impossible de partager ce lien"},
  ln:{share:"Kabola",native:"Kabola na appli",whatsapp:"WhatsApp",copy:"Kopi lien",copied:"Lien ekopiami",failed:"Tokoki kokabola lien te"},
  sw:{share:"Shiriki",native:"Shiriki kwa programu",whatsapp:"WhatsApp",copy:"Nakili kiungo",copied:"Kiungo kimenakiliwa",failed:"Imeshindikana kushiriki kiungo"},
} as const;

export function WenzeShareAction({locale,title,url,iconOnly=false}:{locale:Locale;title:string;url:string|(()=>string);iconOnly?:boolean}){
  const menu=useRef<HTMLDetailsElement>(null);
  const [status,setStatus]=useState("");
  const canShare=useSyncExternalStore(()=>()=>{},()=>typeof navigator.share==="function",()=>false);
  const t=words[locale];
  const targetUrl=()=>typeof url==='string'?new URL(url,location.origin).href:url();
  async function nativeShare(){
    setStatus("");
    if(menu.current)menu.current.open=false;
    try {await navigator.share({title,url:targetUrl()});}
    catch(error){if(!(error instanceof Error&&error.name==="AbortError"))setStatus(t.failed);}
  }
  async function copy(){
    setStatus("");
    if(menu.current)menu.current.open=false;
    try {await navigator.clipboard.writeText(targetUrl());setStatus(t.copied);}
    catch {setStatus(t.failed);}
  }
  function whatsapp(){if(menu.current)menu.current.open=false;window.open(`https://wa.me/?text=${encodeURIComponent(`${title} ${targetUrl()}`)}`,'_blank','noopener,noreferrer');}
  return <details className="wzp-share-action" ref={menu}>
    <summary className="button button-secondary" aria-label={t.share} title={t.share}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 16V3m0 0L7 8m5-5 5 5M4 13v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/></svg>
      {!iconOnly&&<span>{t.share}</span>}
    </summary>
    <div className="wzp-share-options">
      {canShare&&<button type="button" onClick={()=>void nativeShare()}>{t.native}</button>}
      <button type="button" onClick={whatsapp}>{t.whatsapp}</button>
      <button type="button" onClick={()=>void copy()}>{t.copy}</button>
      {status&&<small role="status">{status}</small>}
    </div>
  </details>;
}

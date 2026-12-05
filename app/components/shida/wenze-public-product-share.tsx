"use client";

import {useState} from "react";
import type {ServiceLocale as Locale} from "../../lib/services-i18n";

const copy={
  en:{share:"Share product",whatsapp:"Share on WhatsApp",copied:"Product link copied",failed:"Could not share this product"},
  fr:{share:"Partager le produit",whatsapp:"Partager sur WhatsApp",copied:"Lien du produit copié",failed:"Impossible de partager ce produit"},
  ln:{share:"Kabola eloko",whatsapp:"Kabola na WhatsApp",copied:"Lien ya eloko ekopiami",failed:"Tokoki kokabola eloko oyo te"},
  sw:{share:"Shiriki bidhaa",whatsapp:"Shiriki kwa WhatsApp",copied:"Kiungo cha bidhaa kimenakiliwa",failed:"Imeshindikana kushiriki bidhaa hii"},
} as const;

export function WenzePublicProductShare({locale,title}:{locale:Locale;title:string}){
  const [status,setStatus]=useState("");
  const t=copy[locale];
  async function share(){
    setStatus("");
    const url=window.location.href;
    try{
      if(navigator.share)await navigator.share({title,url});
      else {await navigator.clipboard.writeText(url);setStatus(t.copied);}
    }catch(error){if(!(error instanceof Error&&error.name==="AbortError"))setStatus(t.failed);}
  }
  function whatsapp(){
    const url=`https://wa.me/?text=${encodeURIComponent(`${title} ${window.location.href}`)}`;
    window.open(url,"_blank","noopener,noreferrer");
  }
  return <div className="wzp-product-share">
    <button type="button" onClick={()=>void share()} aria-label={t.share} title={t.share}><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 16V3m0 0L7 8m5-5 5 5M4 13v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/></svg></button>
    <button type="button" onClick={whatsapp} aria-label={t.whatsapp} title={t.whatsapp}>W</button>
    {status&&<small role="status">{status}</small>}
  </div>;
}

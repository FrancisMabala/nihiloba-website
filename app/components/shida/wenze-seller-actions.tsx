"use client";

import {useState} from "react";
import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import type {SharedPublicProfile} from "../../lib/shared-public-profile";
import {wenzeSellerPath} from "../../lib/shared-public-profile";
import {PublicWenzeProfileReport} from "./public-profile-report";

const words = {
  en: {share:"Share profile", whatsapp:"Share on WhatsApp", more:"More actions", copied:"Profile link copied", failed:"Could not share this profile"},
  fr: {share:"Partager le profil", whatsapp:"Partager sur WhatsApp", more:"Plus d’actions", copied:"Lien du profil copié", failed:"Impossible de partager ce profil"},
  ln: {share:"Kabola profil", whatsapp:"Kabola na WhatsApp", more:"Misala mosusu", copied:"Lien ya profil ekopiami", failed:"Tokoki kokabola profil oyo te"},
  sw: {share:"Shiriki wasifu", whatsapp:"Shiriki kwa WhatsApp", more:"Vitendo zaidi", copied:"Kiungo cha wasifu kimenakiliwa", failed:"Imeshindikana kushiriki wasifu huu"},
} as const;

export function WenzeSellerActions({locale,profile}:{locale:Locale;profile:SharedPublicProfile}) {
  const [status,setStatus]=useState("");
  const t=words[locale];
  const publicUrl=()=>new URL(wenzeSellerPath(locale,profile.profile_ref),location.origin).href;
  async function share() {
    setStatus("");
    try {
      if (navigator.share) await navigator.share({title:profile.display_name,url:publicUrl()});
      else {await navigator.clipboard.writeText(publicUrl());setStatus(t.copied);}
    } catch (error) {if (!(error instanceof Error && error.name==="AbortError")) setStatus(t.failed);}
  }
  function whatsapp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${profile.display_name} ${publicUrl()}`)}`,'_blank','noopener,noreferrer');
  }
  return <div className="wzp-seller-actions">
    <button type="button" className="button button-secondary" onClick={()=>void share()}>{t.share}</button>
    <button type="button" className="button button-secondary" onClick={whatsapp}>{t.whatsapp}</button>
    <details className="wzp-seller-more"><summary className="button button-secondary" aria-label={t.more}>⋯</summary>
      <div className="wzp-seller-more-panel"><PublicWenzeProfileReport locale={locale} value={profile} source={{kind:"wenze_seller",reference:profile.profile_ref}}/></div>
    </details>
    {status&&<small role="status">{status}</small>}
  </div>;
}

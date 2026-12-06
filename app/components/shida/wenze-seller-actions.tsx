"use client";

import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import type {SharedPublicProfile} from "../../lib/shared-public-profile";
import {wenzeSellerPath} from "../../lib/shared-public-profile";
import {PublicWenzeProfileReport} from "./public-profile-report";
import {WenzeShareAction} from "./wenze-share-action";

const words = {
  en: {more:"More actions"},
  fr: {more:"Plus d’actions"},
  ln: {more:"Misala mosusu"},
  sw: {more:"Vitendo zaidi"},
} as const;

export function WenzeSellerActions({locale,profile}:{locale:Locale;profile:SharedPublicProfile}) {
  const t=words[locale];
  const publicUrl=()=>new URL(wenzeSellerPath(locale,profile.profile_ref),location.origin).href;
  return <div className="wzp-seller-actions">
    <WenzeShareAction locale={locale} title={profile.display_name} url={publicUrl}/>
    <details className="wzp-seller-more"><summary className="button button-secondary" aria-label={t.more}>⋯</summary>
      <div className="wzp-seller-more-panel"><PublicWenzeProfileReport locale={locale} value={profile} source={{kind:"wenze_seller",reference:profile.profile_ref}}/></div>
    </details>
  </div>;
}

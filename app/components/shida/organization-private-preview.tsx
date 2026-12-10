"use client";

import { useEffect, useState } from "react";
import { projectPrivateOrganizationPreview } from "../../lib/organization-private-preview";
import type { ServiceLocale } from "../../lib/services-i18n";
import { OrganizationProfile } from "./organization-profile";
import "./organization-private-preview.css";

const businessOrigin = "https://business.nihiloba.com";
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
type PreviewMessage = { type: "shida:organization-preview"; id: string; profile: Record<string, unknown>; logo?: Blob | null; cover?: Blob | null };

function safeBlob(value: unknown): value is Blob {
  return value instanceof Blob && value.size > 0 && value.size <= 5 * 1024 * 1024 && imageTypes.has(value.type);
}

export function OrganizationPrivatePreview({ locale }: { locale: ServiceLocale }) {
  const [profile, setProfile] = useState<NonNullable<ReturnType<typeof projectPrivateOrganizationPreview>> | null>(null);
  const [renderId,setRenderId]=useState("");
  useEffect(() => {
    if (window.parent === window) return;
    let activeUrls: string[] = [];
    const receive = (event: MessageEvent<PreviewMessage>) => {
      if (event.origin !== businessOrigin || event.source !== window.parent || event.data?.type !== "shida:organization-preview") return;
      if(typeof event.data.id!=="string"||!/^[0-9a-f-]{36}$/.test(event.data.id))return;
      const next = projectPrivateOrganizationPreview(event.data.profile);
      if (!next) return;
      const urls: string[] = [];
      if (safeBlob(event.data.logo)) { const url = URL.createObjectURL(event.data.logo); urls.push(url); next.profile_image = { url, alt: "" }; }
      if (safeBlob(event.data.cover)) { const url = URL.createObjectURL(event.data.cover); urls.push(url); next.cover_image = { url, alt: "" }; }
      activeUrls.forEach(URL.revokeObjectURL); activeUrls = urls;
      setProfile(next);
      setRenderId(event.data.id);
    };
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "shida:organization-preview-ready" }, businessOrigin);
    return () => { window.removeEventListener("message", receive); activeUrls.forEach(URL.revokeObjectURL); };
  }, []);
  useEffect(()=>{
    if(profile&&renderId&&window.parent!==window)window.parent.postMessage({type:"shida:organization-preview-rendered",id:renderId},businessOrigin);
  },[profile,renderId]);
  return <main className="organization-private-preview" lang={locale}>
    {profile ? <OrganizationProfile locale={locale} profile={profile}/> : <p role="status">{locale === "fr" ? "Chargement de l’aperçu…" : locale === "ln" ? "Aperçu ezali kokɔta…" : locale === "sw" ? "Inapakia hakikisho…" : "Loading preview…"}</p>}
  </main>;
}

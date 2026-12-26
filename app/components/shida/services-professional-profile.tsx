"use client";
import {useState} from "react";
import {plusCopy} from "./services-plus";
import type {ReactNode} from "react";
import {useWorkDraft,leaveWork} from "@/app/lib/restaurant-work";
import {servicesOnboardingCopy} from "@/app/lib/services-onboarding-copy";
import {professionalCopy} from "@/app/lib/services-professional-copy";
import {ProfessionalAvatar} from "./professional-avatar";
export type ProfessionalProfile={name:string;bio:string;photo:string|null;social_link:string|null;primary_category?:string|null};
export function ServicesProfessionalProfile({profile,locale,children,onShare,shareLabel,previewLabel,publicAvailable,area,busy,onSave,linkLabel,categories,onServices}:{profile:ProfessionalProfile;locale:keyof typeof professionalCopy;children?:ReactNode;onShare?:()=>void;shareLabel?:string;previewLabel?:string;publicAvailable:boolean;area:string;busy:boolean;linkLabel:string;categories?:Record<string,string>;onServices?:()=>void;onSave:(value:{name:string;bio:string;social_link:string;primary_category?:string|null})=>Promise<boolean>}){
 const t=professionalCopy[locale],c=plusCopy[locale];
 const current={name:profile.name,bio:profile.bio||"",social_link:profile.social_link||"",primary_category:profile.primary_category??null};
 // A revision conflict refreshes the server values. Keep only the operator's intentional edits.
 const [edits,setEdits]=useState<Partial<typeof current>>({});
 const draft={...current,...edits};
 function change<K extends keyof typeof current>(field:K,value:typeof current[K]){
  const next={...edits,[field]:value};
  if(value===current[field])delete next[field];
  setEdits(next);
 }
 const dirty=(draft.name!==profile.name||draft.bio!==(profile.bio||"")||draft.social_link!==(profile.social_link||"")||draft.primary_category!==(profile.primary_category??null));
 useWorkDraft(dirty,t.shared,locale);
 function reset(){setEdits({});}
 return <div className="svc-page-manager">
 <form className="svc-profile-form" onSubmit={async event=>{event.preventDefault();if(!busy&&dirty&&await onSave(draft))reset();}}><p>{t.shared}</p><label>{t.name}<input disabled={busy} required maxLength={200} value={draft.name} onChange={e=>change("name",e.target.value)}/></label><label>{servicesOnboardingCopy[locale].primary}<select disabled={busy} value={draft.primary_category??""} onChange={e=>change("primary_category",e.target.value||null)}><option value="">—</option>{Object.entries(categories??{}).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>{t.bio}<textarea disabled={busy} rows={3} maxLength={2000} value={draft.bio} onChange={e=>change("bio",e.target.value)}/></label><label>{linkLabel}<input disabled={busy} type="url" maxLength={2000} value={draft.social_link} onChange={e=>change("social_link",e.target.value)}/></label>
 <div className="svc-profile-actions"><button className="svc-primary" disabled={busy||!dirty}>{t.save}</button>
 <button type="button" disabled={busy||!dirty} onClick={async()=>{if(await leaveWork())reset();}}>{t.cancel}</button></div></form>
 <section><h2>{previewLabel}</h2>
 <div className="svc-professional-summary"><div className="svc-professional-photo"><ProfessionalAvatar name={draft.name} photo={profile.photo}/></div>
 <div><strong>{draft.name}</strong><p>{categories?.[draft.primary_category??""]}</p><small>{publicAvailable?c.public:c.private}</small></div></div>
 <p>{draft.bio||t.emptyBio}</p>
 {!publicAvailable&&<p>{c.publish}</p>}
 {area&&<p>{{fr:"Zones de service",en:"Service areas",ln:"Bisika ya mosala",sw:"Maeneo ya huduma"}[locale]} · {area}</p>}{onServices&&<button type="button" className="svc-area-link" onClick={onServices}>{{fr:"Définies dans Mes services",en:"Defined in My services",ln:"Eponami na Misala na ngai",sw:"Yamewekwa katika Huduma zangu"}[locale]}</button>}
 {children}
 {publicAvailable&&onShare&&<button type="button" className="svc-primary" onClick={onShare}>{shareLabel}</button>}
 <p className="svc-professional-notice">{t.notice}</p></section></div>;
}

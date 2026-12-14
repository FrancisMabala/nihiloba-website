'use client';

import type {ReactNode} from 'react';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import {professionalApplicationCopy} from '../../lib/professional-application-copy';
import {documentKinds,documentRuleCopy,profileDocumentKind,type DocumentKind,type DocumentRequirements} from '../../lib/professional-application-documents';
import './professional-job-apply.css';

export type ApplicationProfile={reference:string;name:string;revision?:string|null;documents?:{cv:boolean;cover_letter:boolean}};
export type ApplicationFile={reference:string;name:string;category:DocumentKind;revision:number};

export function ApplicantProfilePicker({locale,profiles,selection,disabled,onChange}:{
 locale:Locale;profiles:ApplicationProfile[];selection:string;disabled:boolean;onChange?:(value:string)=>void;
}){
 return <label>{professionalApplicationCopy[locale].profile}<select value={selection} disabled={disabled}
  onChange={event=>onChange?.(event.target.value)}>
  {profiles.map(row=><option key={row.reference} value={row.reference}>{row.name}</option>)}
 </select></label>;
}

export function ApplicationDocumentFields({locale,profile,requirements,choices,files,disabled,onChange,children}:{
 locale:Locale;profile:ApplicationProfile;requirements:DocumentRequirements;choices:Record<DocumentKind,string>;
 files:ApplicationFile[]|null;disabled:boolean;onChange?:(kind:DocumentKind,value:string)=>void;children?:ReactNode;
}){
 const t=professionalApplicationCopy[locale],rules=documentRuleCopy[locale];
 const labels={cv:t.cv,cover_letter:t.letter,diploma:t.diploma,certificate:rules.certificate,other:rules.other};
 const kinds=documentKinds.filter(kind=>requirements[kind]);
 if(!kinds.length)return null;
 return <fieldset className="professional-apply-documents">
  <legend>{t.documents}</legend>
  {kinds.map(kind=><label key={kind}>
   {labels[kind]}{requirements[kind]==='required'?' · '+rules.required:''}
   <select value={choices[kind]} disabled={disabled} aria-required={requirements[kind]==='required'}
    onChange={event=>onChange?.(kind,event.target.value)}>
    <option value="none">{t.none}</option>
    {profileDocumentKind(kind)&&profile.documents?.[kind]&&<option value="profile">{t.profileDocument}</option>}
    {files?.filter(row=>row.category===kind).map(row=><option key={row.reference} value={row.reference}>{row.name}</option>)}
    {choices[kind].startsWith('CLD_')&&!files?.some(row=>row.reference===choices[kind])&&<option value={choices[kind]}>{t.library}</option>}
   </select>
  </label>)}
  {children}
  <p>{t.documentReview}</p>
 </fieldset>;
}

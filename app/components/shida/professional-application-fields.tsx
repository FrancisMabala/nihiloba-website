'use client';

import type {ReactNode} from 'react';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import {applicationSteps,professionalApplicationCopy} from '../../lib/professional-application-copy';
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

export function ApplicationDocumentFields({locale,profile,requirements,choices,files,disabled,onChange,upload,children}:{
 locale:Locale;profile?:ApplicationProfile;requirements:DocumentRequirements;choices:Record<DocumentKind,string>;
 files:ApplicationFile[]|null;disabled:boolean;onChange?:(kind:DocumentKind,value:string)=>void;upload?:(kind:DocumentKind,label:string)=>ReactNode;children?:ReactNode;
}){
 const t=professionalApplicationCopy[locale],rules=documentRuleCopy[locale];
 const labels={cv:t.cv,cover_letter:t.letter,diploma:t.diploma,certificate:rules.certificate,other:rules.other};
 const kinds=documentKinds.filter(kind=>requirements[kind]);
 if(!kinds.length)return null;
 return <fieldset className="professional-apply-documents">
  <legend>{t.documents}</legend>
  {kinds.map(kind=><div className="application-document-choice" key={kind}><label>
   {labels[kind]}{requirements[kind]==='required'?' · '+rules.required:''}
   <select value={choices[kind]} disabled={disabled} aria-required={requirements[kind]==='required'}
    onChange={event=>onChange?.(kind,event.target.value)}>
    <option value="none">{t.none}</option>
    {profileDocumentKind(kind)&&profile?.documents?.[kind]&&<option value="profile">{t.profileDocument}</option>}
    {files?.filter(row=>row.category===kind).map(row=><option key={row.reference} value={row.reference}>{row.name}</option>)}
    {choices[kind].startsWith('CLD_')&&!files?.some(row=>row.reference===choices[kind])&&<option value={choices[kind]}>{t.library}</option>}
   </select>
  </label>{upload?.(kind,labels[kind])}</div>)}
  {children}
  <p>{t.documentReview}</p>
 </fieldset>;
}

export function applicationStages(documents:boolean,questions:boolean){
 return [0,...(documents?[1]:[]),...(questions?[2]:[]),3];
}
export function ApplicationProgress({steps,step,locale}:{steps:number[];step:number;locale:Locale}){
 const position=steps.indexOf(step);
 return <>
  <div className="apply-progress" aria-hidden="true">{steps.map((id,i)=><span key={id} data-complete={i<=position}/>)}</div>
  <strong>{position+1} {applicationSteps[locale][8]} {steps.length}</strong>
 </>;
}

'use client';

import {useEffect,useState} from 'react';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import type {PublicJob} from '../../types/shida-public';
import {professionalApplicationCopy} from '../../lib/professional-application-copy';
import {documentKinds,validDocumentRequirements,type DocumentKind,type DocumentRequirements} from '../../lib/professional-application-documents';
import {ApplicantProfilePicker,ApplicationDocumentFields} from './professional-application-fields';
import {JobDetailContent} from './job-presentation';
import {ProfessionalScreening,type ScreeningQuestion} from './professional-screening';

const businessOrigin='https://business.nihiloba.com';
const copy={
 fr:{loading:'Chargement de l’aperçu…',demo:'Profil candidat fictif',note:'Les actions sont désactivées dans l’aperçu.',unavailable:'Le formulaire Web SHIDA est désactivé pour cette offre.'},
 en:{loading:'Loading preview…',demo:'Sample candidate profile',note:'Actions are disabled in the preview.',unavailable:'The SHIDA Web form is disabled for this offer.'},
 ln:{loading:'Botali ezali kofungwama…',demo:'Profil ya komeka',note:'Ba boutons esalaka te na botali.',unavailable:'Formulaire ya Web SHIDA efungwami te mpo na offre oyo.'},
 sw:{loading:'Inapakia onyesho…',demo:'Wasifu wa mfano',note:'Vitendo vimezimwa katika onyesho.',unavailable:'Fomu ya wavuti ya SHIDA imezimwa kwa nafasi hii.'},
};
type Preview={job:PublicJob;screening_questions:ScreeningQuestion[];document_requirements:DocumentRequirements};
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
function validPreview(value:unknown):value is Preview{
 if(!object(value)||!object(value.job)||!validDocumentRequirements(value.document_requirements)
  ||!Array.isArray(value.screening_questions)||value.screening_questions.length>8)return false;
 const job=value.job;
 return job.origin==='direct'&&job.offer_type==='enterprise'&&typeof job.public_ref==='string'
  &&/^JOB_[A-Za-z0-9_-]{1,96}$/.test(job.public_ref)&&typeof job.title==='string'
  &&object(job.employer)&&typeof job.employer.name==='string'&&object(job.location)&&object(job.experience)
  &&object(job.application)&&job.application.apply_url===null&&job.application.external_action===null
  &&job.apply_url===null&&job.external_application_action===null&&object(job.relationship_capabilities)
  &&object(job.requirements_document)&&value.screening_questions.every(question=>object(question)
   &&typeof question.key==='string'&&typeof question.prompt==='string'&&typeof question.required==='boolean'
   &&['yes_no','single_choice','multiple_choice','number','date','short_text','long_text'].some(type=>type===question.type)
   &&(question.options===undefined||Array.isArray(question.options)&&question.options.length<=6
    &&question.options.every(option=>object(option)&&typeof option.key==='string'&&typeof option.label==='string')));
}

function ApplicationPreview({locale,preview}:{locale:Locale;preview:Preview}){
 const t=professionalApplicationCopy[locale],profile={reference:'sample',name:copy[locale].demo,documents:{cv:true,cover_letter:true}};
 const choices=Object.fromEntries(documentKinds.map(kind=>[kind,'none'])) as Record<DocumentKind,string>;
 return <section className="professional-apply">
  <h2>{t.title}</h2><h3>{preview.job.title}</h3>
  {preview.job.application.methods?.includes('web')?<form onSubmit={event=>event.preventDefault()}>
   <ApplicantProfilePicker locale={locale} profiles={[profile]} selection={profile.reference} disabled/>
   <ApplicationDocumentFields locale={locale} profile={profile} requirements={preview.document_requirements}
    choices={choices} files={null} disabled/>
   <ProfessionalScreening locale={locale} questions={preview.screening_questions} answers={{}} onChange={()=>{}} disabled/>
   <p>{t.review}</p><p className="professional-apply-privacy">{t.privacy}</p>
   <button type="button" disabled>{t.saveDraft}</button>
   <button type="button" className="button button-primary" disabled>{t.submit}</button>
  </form>:<p>{copy[locale].unavailable}</p>}
 </section>;
}

export function EmploymentPrivatePreview({locale}:{locale:Locale}){
 const [active,setActive]=useState<{id:string;view:'web'|'application';preview:Preview}|null>(null);
 useEffect(()=>{
  if(window.parent===window)return;
  const receive=(event:MessageEvent)=>{
   if(event.origin!==businessOrigin||event.source!==window.parent||!object(event.data))return;
   const {type,id,view,preview}=event.data;
   if(type!=='shida:employment-preview'||typeof id!=='string'||!/^[0-9a-f-]{36}$/.test(id)
    ||(view!=='web'&&view!=='application')||!validPreview(preview))return;
   setActive({id,view,preview});
  };
  window.addEventListener('message',receive);
  window.parent.postMessage({type:'shida:employment-preview-ready'},businessOrigin);
  return()=>window.removeEventListener('message',receive);
 },[]);
 useEffect(()=>{
  if(active)window.parent.postMessage({type:'shida:employment-preview-rendered',id:active.id},businessOrigin);
 },[active]);
 return <div lang={locale}>
  {!active?<p role="status">{copy[locale].loading}</p>:<>
   <p className="container" role="note">{copy[locale].note}</p>
   {active.view==='application'?<ApplicationPreview locale={locale} preview={active.preview}/>:
    <JobDetailContent locale={locale} item={active.preview.job} similar={[]} embedded preview/>}
  </>}
 </div>;
}

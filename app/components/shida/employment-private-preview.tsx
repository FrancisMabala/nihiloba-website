'use client';

import {useEffect,useState} from 'react';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import type {PublicJob} from '../../types/shida-public';
import {validDocumentRequirements,type DocumentRequirements} from '../../lib/professional-application-documents';
import {ApplicationPreviewForm} from './professional-job-apply';
import {JobDetailContent} from './job-presentation';
import {type ScreeningQuestion} from './professional-screening';

const businessOrigin='https://business.nihiloba.com';
const copy={
 fr:{loading:'Chargement de l’aperçu…',note:'Exemple fictif. Aucun envoi ni enregistrement.',unavailable:'Le formulaire Web SHIDA est désactivé pour cette offre.'},
 en:{loading:'Loading preview…',note:'Sample data. Nothing is sent or saved.',unavailable:'The SHIDA Web form is disabled for this offer.'},
 ln:{loading:'Botali ezali kofungwama…',note:'Ndakisa kaka. Eloko moko te ekotindama to ekobombama.',unavailable:'Formulaire ya Web SHIDA efungwami te mpo na offre oyo.'},
 sw:{loading:'Inapakia onyesho…',note:'Mfano tu. Hakuna kitakachotumwa au kuhifadhiwa.',unavailable:'Fomu ya wavuti ya SHIDA imezimwa kwa nafasi hii.'},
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
 if(!preview.job.application.methods?.includes('web'))return <p>{copy[locale].unavailable}</p>;
 return <ApplicationPreviewForm locale={locale} job={{
  reference:preview.job.public_ref,title:preview.job.title,employer:preview.job.employer?.name,
  status:'open',revision:'preview',document_requirements:preview.document_requirements,
  screening_questions:preview.screening_questions
 }}/>;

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
   {active.view==='application'?<ApplicationPreview key={active.id} locale={locale} preview={active.preview}/>:
    <JobDetailContent locale={locale} item={active.preview.job} similar={[]} embedded preview/>}
  </>}
 </div>;
}

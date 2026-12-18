'use client';
import {useEffect,useRef,useState} from 'react';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import {jobSearchRequest,JobSearchError} from '../../lib/job-search-api';
import {reviewCopy,applicationSteps,professionalApplicationCopy} from '../../lib/professional-application-copy';
import {JobRelationshipActions} from './job-relationship-actions';
import {CandidatePdfUpload} from './candidate-document-library';
import {candidateLibraryCopy} from '../../lib/candidate-library-copy';
import {documentKinds,documentRuleCopy,legacyDocumentRequirements,profileDocumentKind,
 type DocumentChoice,type DocumentKind,type DocumentRequirements,type DocumentSelection} from '../../lib/professional-application-documents';
import {ProfessionalScreening,type ScreeningAnswers,type ScreeningAnswer,type ScreeningQuestion} from './professional-screening';
import {ApplicationProgress,applicationStages,ApplicantProfilePicker,ApplicationDocumentFields,type ApplicationProfile,type ApplicationFile} from './professional-application-fields';
import {contactText,validContact,type ContactOptions,type ContactChannel} from '../../lib/application-contact';
import './professional-job-apply.css';

type Application={reference:string;status:string};
type Profile=ApplicationProfile;
type LibraryEntry=ApplicationFile;
type Draft={reference:string;revision:number;job_revision:string;applicant?:{name:string;city:string};profile_ref:string|null;expected_profile_revision:string|null;document_selection:DocumentSelection;screening_answers?:ScreeningAnswers;updated_at:string};
type Preflight={contact_options?:ContactOptions;job:{reference:string;title:string;revision:string;status:'open'|'closed';employer?:string|null;screening_questions?:ScreeningQuestion[];document_requirements?:DocumentRequirements};profiles:Profile[];application:Application|null};
const emptyChoices:Record<DocumentKind,string>={cv:'none',cover_letter:'none',diploma:'none',certificate:'none',other:'none'};
const untouched:Record<DocumentKind,boolean>={cv:false,cover_letter:false,diploma:false,certificate:false,other:false};
function restoreChoices(selection:DocumentSelection){
 const choices={...emptyChoices};
 for(const kind of documentKinds){
  const choice=selection[kind];
  if(choice)choices[kind]=choice.reference??choice.kind;
 }
 return choices;
}
const discover={fr:'Découvrir d’autres offres',en:'Explore more jobs',ln:'Talá misala mosusu',sw:'Tafuta kazi nyingine'};
const jobs=(locale:Locale)=>`${locale==='en'?'':`/${locale}`}/shida/emplois`;
const detail=(locale:Locale,offer:string)=>`${jobs(locale)}/${encodeURIComponent(offer)}`;
const applicationPath=(locale:Locale,reference:string)=>`${locale==='fr'?'/fr/shida/mes-candidatures':`${locale==='en'?'':`/${locale}`}/shida/my-applications`}/${encodeURIComponent(reference)}`;

type ApplicationProps={locale:Locale;binding:string;offer:string;onUnauthorized:()=>void};
export function ProfessionalJobApply(props:ApplicationProps){
 return <ApplicationForm {...props}/>;
}
export function ApplicationPreviewForm({locale,job}:{locale:Locale;job:Preflight['job']}){
 const [existing,setExisting]=useState(false);
 const [without,withProfile]={
  fr:['Sans profil candidat','Avec un profil candidat'],en:['Without a candidate profile','With a candidate profile'],
  ln:['Na profil te','Na profil ya mosɛngi'],sw:['Bila wasifu wa mwombaji','Na wasifu wa mwombaji'],
 }[locale];
 return <>
  <div className="application-preview-persona" role="group" aria-label={professionalApplicationCopy[locale].profile}>
   {[without,withProfile].map((label,index)=><button type="button" key={label} aria-pressed={existing===Boolean(index)}
    onClick={()=>setExisting(Boolean(index))}>{label}</button>)}
  </div>
  <ApplicationForm key={String(existing)} locale={locale} offer={job.reference} binding="" onUnauthorized={()=>{}}
   preview={job} sampleProfile={existing?{reference:'sample',name:'Alex Test',revision:'preview',documents:{cv:true,cover_letter:false}}:undefined}/>
 </>;
}
function ApplicationForm({locale,binding,offer,onUnauthorized,preview,sampleProfile}:ApplicationProps&{preview?:Preflight['job'];sampleProfile?:Profile}){
 const labels=applicationSteps[locale];
 const [applicant,setApplicant]=useState(preview?{name:'Alex Test',city:'Kinshasa'}:{name:'',city:''});
 const [uploadAttempts]=useState(()=>new Map<string,string>());
 const [step,setStep]=useState(0);
 const heading=useRef<HTMLHeadingElement>(null);
 function go(next:number){setStep(next);setError('');setDraftNotice('');requestAnimationFrame(()=>heading.current?.focus());}
 const t=professionalApplicationCopy[locale],documentCopy=documentRuleCopy[locale];
 const [data,setData]=useState<Preflight|null>(preview?{job:preview,profiles:sampleProfile?[sampleProfile]:[],application:null}:null),[selection,setSelection]=useState(sampleProfile?.reference??''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false),[submitted,setSubmitted]=useState(false),[revision,setRevision]=useState(0);
 const [library,setLibrary]=useState<LibraryEntry[]|null>(()=>preview?documentKinds.map(category=>({category,name:category+'.pdf',reference:'CLD_demo_'+category,revision:1})):null),[libraryError,setLibraryError]=useState(false),[choices,setChoices]=useState(()=>preview?Object.fromEntries(documentKinds.map(kind=>[kind,(preview.document_requirements??legacyDocumentRequirements)[kind]?(sampleProfile&&kind==='cv'?'profile':"CLD_demo_"+kind):"none"])) as typeof emptyChoices:emptyChoices);
 const [touched,setTouched]=useState(untouched);
 const [libraryOffset,setLibraryOffset]=useState(0),[libraryHasMore,setLibraryHasMore]=useState(false),[libraryBusy,setLibraryBusy]=useState(false);
 const [draft,setDraft]=useState<Draft|null>(null),[draftLoaded,setDraftLoaded]=useState(Boolean(preview)),[draftError,setDraftError]=useState(false),[draftNotice,setDraftNotice]=useState('');
 const [answers,setAnswers]=useState<ScreeningAnswers>(()=>Object.fromEntries((preview?.screening_questions??[]).map(q=>[q.key,
  q.type==='yes_no'?true:q.type==='number'?3:q.type==='date'?'2027-01-01':q.type==='multiple_choice'?[q.options?.[0]?.key??'']:q.options?.[0]?.key??'ABC'])));
 const sending=useRef(false),alive=useRef(false),key=useRef(crypto.randomUUID()),unauthorized=useRef(onUnauthorized);
 const [permission,setPermission]=useState<{scope:string;channels:ContactChannel[]}>();
 const standalone=Boolean(draft?.applicant||data?.profiles.length===0);
 const options=!standalone&&validContact(data?.contact_options)&&data?.job.employer?.trim()?data.contact_options:undefined;
 const scope=JSON.stringify([binding,offer,data?.job.revision,data?.job.employer,selection,options?.revision]);
 const granted=permission?.scope===scope?permission.channels:[];
 const contact=contactText[locale];
 const [edited,setEdited]=useState(false);
 const [conflict,setConflict]=useState(false);
 const supportsDraft=standalone||Boolean(data?.profiles.some(row=>row.revision));
 useEffect(()=>{unauthorized.current=onUnauthorized},[onUnauthorized]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 useEffect(()=>{if(preview)return;let active=true;const controller=new AbortController();jobSearchRequest<Preflight>(binding,locale,`jobs/${encodeURIComponent(offer)}/application`,'GET',undefined,controller.signal).then(value=>{if(active){setData(value);setSelection(previous=>value.profiles.some(p=>p.reference===previous)?previous:value.profiles[0]?.reference??'');setError('')}}).catch(value=>{if(active){if(value instanceof JobSearchError&&value.status===401)unauthorized.current();else setError(t.error)}});return()=>{active=false;controller.abort()}},[preview,binding,locale,offer,revision,t.error]);
 useEffect(()=>{if(preview)return;let active=true;const controller=new AbortController();fetch(`/api/shida/personal/candidate-document-library?language=${locale}&offset=0`,{credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'X-Shida-Session':binding}}).then(async response=>{if(response.status===401){unauthorized.current();throw Error();}if(!response.ok)throw Error();return response.json() as Promise<{entries:LibraryEntry[];has_more:boolean}>;}).then(result=>{if(!Array.isArray(result.entries))throw Error();if(active){setLibrary(result.entries.filter(row=>documentKinds.includes(row.category)));setLibraryOffset(result.entries.length);setLibraryHasMore(result.has_more);setLibraryError(false)}}).catch(()=>{if(active)setLibraryError(true)});return()=>{active=false;controller.abort()}},[preview,binding,locale,revision]);
 async function moreFiles(){if(libraryBusy||!libraryHasMore)return;setLibraryBusy(true);try{const response=await fetch(`/api/shida/personal/candidate-document-library?language=${locale}&offset=${libraryOffset}`,{credentials:'same-origin',cache:'no-store',headers:{'X-Shida-Session':binding}});if(response.status===401){onUnauthorized();throw Error();}if(!response.ok)throw Error();const result=await response.json() as {entries:LibraryEntry[];has_more:boolean};if(!Array.isArray(result.entries))throw Error();setLibrary(previous=>[...(previous??[]),...result.entries.filter(row=>documentKinds.includes(row.category))]);setLibraryOffset(value=>value+result.entries.length);setLibraryHasMore(result.has_more);}catch{setLibraryError(true)}finally{setLibraryBusy(false)}}
 useEffect(()=>{if(preview||!supportsDraft||data?.application)return;let active=true;const controller=new AbortController();jobSearchRequest<{draft:Draft|null}>(binding,locale,`jobs/${encodeURIComponent(offer)}/application/draft`,'GET',undefined,controller.signal).then(result=>{if(!active)return;setEdited(false);setDraft(result.draft);setTouched(untouched);setDraftLoaded(true);setDraftError(false);if(result.draft){setSelection(result.draft.profile_ref??'');if(result.draft.applicant)setApplicant(result.draft.applicant);setAnswers(result.draft.screening_answers??{});setChoices(restoreChoices(result.draft.document_selection));}}).catch(value=>{if(!active)return;if(value instanceof JobSearchError&&value.status===401)unauthorized.current();setDraftError(true);setDraftLoaded(true)});return()=>{active=false;controller.abort()}},[preview,binding,locale,offer,revision,supportsDraft,data?.application]);
 async function refresh(){return jobSearchRequest<Preflight>(binding,locale,`jobs/${encodeURIComponent(offer)}/application`)}
 const profile=standalone?undefined:data?.profiles.find(row=>row.reference===selection);
 const requirements=data?.job.document_requirements??legacyDocumentRequirements;
 const requestedKinds=documentKinds.filter(kind=>requirements[kind]);
 const questions=data?.job.screening_questions??[];
 const steps=applicationStages(Boolean(requestedKinds.length&&supportsDraft),Boolean(questions.length));
 const position=steps.indexOf(step);
 const next=steps[position+1];
 const validIdentity=standalone?(/^[\p{L} .’'-]{1,100}$/u.test(applicant.name)&&/\p{L}/u.test(applicant.name)&&/^[\p{L}\p{Nd} .’'-]{1,80}$/u.test(applicant.city)&&/\p{L}/u.test(applicant.city)):Boolean(profile);
 const pending=supportsDraft&&(!draftLoaded||draftError);
 const missingAnswer=questions.some(q=>{const a=answers[q.key];return q.required&&(a===undefined||typeof a==='string'&&!a.trim()||Array.isArray(a)&&!a.length)});
 function identity(current?:Profile){
  return standalone?{applicant:{name:applicant.name.trim(),city:applicant.city.trim()}}:{profile_ref:selection,...(current?.revision?{expected_profile_revision:current.revision}:{})};
 }
 const missingDocument=requestedKinds.some(kind=>requirements[kind]==='required'&&(!supportsDraft||choices[kind]==='none'));
 function documentChoice(kind:DocumentKind,rules:DocumentRequirements):DocumentChoice{
  if(!rules[kind])return {kind:'none'};
  const choice=choices[kind];if(choice==='none'||choice==='profile'&&profileDocumentKind(kind))return {kind:choice};
  const row=library?.find(item=>item.reference===choice&&item.category===kind);
  const saved=draft?.document_selection[kind];if(saved?.kind==='library'&&saved.reference===choice&&!touched[kind]){if(!row?.name.trim()||row.revision!==saved.revision)throw Error('document_changed');return saved;}
  if(!row?.name.trim())throw Error('document_changed');return {kind:'library',reference:row.reference,revision:row.revision};
 }
 function documentSelection(latest:Preflight):DocumentSelection{
  const rules=latest.job.document_requirements??legacyDocumentRequirements;
  return {cv:documentChoice('cv',rules),cover_letter:documentChoice('cover_letter',rules),
   diploma:documentChoice('diploma',rules),...(latest.job.document_requirements===undefined?{}:{
    certificate:documentChoice('certificate',rules),other:documentChoice('other',rules),
   })};
 }
 function markEdited(){setEdited(true);key.current=crypto.randomUUID();setDraftNotice('')}
 async function continueApplication(latest:Preflight){
  if(preview||!supportsDraft||!edited){go(next);return}
  if(sending.current)return;
  sending.current=true;
  setBusy(true);setError('');
  try{
   await saveDraft(latest,profile);
   if(alive.current){go(next);setDraftNotice(t.savedDraft)}
  }catch(value){
   if(!alive.current)return;
   if(value instanceof JobSearchError&&value.status===401){unauthorized.current();return}
   if(value instanceof JobSearchError&&value.status===409){setConflict(true);return}
   const changed=value instanceof Error&&value.message==='document_changed';
   if(changed&&step===0&&steps.includes(1))go(1);
   setError(changed?t.changed:t.draftError);
  }finally{sending.current=false;if(alive.current)setBusy(false)}
 }
 function changeProfile(value:string){setPermission(undefined);setSelection(value);const next=data?.profiles.find(row=>row.reference===value);setChoices(data?.job.document_requirements===undefined?
  {...emptyChoices,cv:next?.documents?.cv?'profile':'none',cover_letter:next?.documents?.cover_letter?'profile':'none'}:emptyChoices);
  setTouched(untouched);markEdited();}
 function answerQuestion(question:string,value:ScreeningAnswer|undefined){setAnswers(previous=>{const next={...previous};if(value===undefined)delete next[question];else next[question]=value;return next;});setError('');markEdited();}
 async function saveDraft(latest:Preflight,current?:Profile){
  if(!standalone&&!current?.revision)throw Error('draft_unavailable');
  const result=await jobSearchRequest<{draft:Draft}>(binding,locale,`jobs/${encodeURIComponent(offer)}/application/draft`,'PUT',{expected_revision:draft?.revision??null,expected_job_revision:latest.job.revision,...identity(current),document_selection:documentSelection(latest),...(latest.job.screening_questions?.length?{screening_answers:answers}:{})});
  setEdited(false);setDraft(result.draft);setDraftError(false);return result.draft;
 }
 function reviewAgain(latest:Preflight){
  setData(latest);
  setPermission(undefined);
  setAnswers({});
  setChoices(emptyChoices);
  setTouched(untouched);
  setSelection(latest.profiles.find(row=>row.reference===selection)?.reference??latest.profiles[0]?.reference??'');
  key.current=crypto.randomUUID();
  go(0);
  setError(t.changed);
 }
 async function manualSave(){if(preview||!data||busy||!validIdentity||!supportsDraft||!draftLoaded)return;setBusy(true);setDraftNotice('');setDraftError(false);try{const latest=await refresh();const current=latest.profiles.find(row=>row.reference===selection);if(latest.job.status!=='open'||latest.job.revision!==data.job.revision||!standalone&&(!current||current.revision!==profile?.revision)){reviewAgain(latest);return;}await saveDraft(latest,current);if(alive.current)setDraftNotice(t.savedDraft);}catch(value){if(alive.current){if(value instanceof Error&&value.message==='document_changed')setError(t.changed);else setDraftError(true);}}finally{if(alive.current)setBusy(false);}}
 async function checkReceipt(){
  setBusy(true);setError('');
  try{
   const resolved=await refresh();
   if(alive.current){setData(resolved);setUncertain(false);if(!resolved.application)setError(t.error)}
  }catch(value){
   if(alive.current){if(value instanceof JobSearchError&&value.status===401)unauthorized.current();else setError(t.error)}
  }finally{if(alive.current)setBusy(false)}
 }
 async function submit(){if(preview||!data||step!==3||!validIdentity||uncertain||sending.current||data.application||data.job.status!=='open'||pending)return;if(missingDocument){setError(documentCopy.missing);return;}if(missingAnswer){setError(t.missingAnswer);return;}sending.current=true;setBusy(true);setError('');setUncertain(false);
  try{
   const latest=await refresh();if(!alive.current)return;if(latest.application){setData(latest);return;}
   const current=latest.profiles.find(p=>p.reference===selection);
   if(latest.job.status!=='open'||latest.job.revision!==data.job.revision||!standalone&&(!current||profile?.revision&&current.revision!==profile.revision)){reviewAgain(latest);return;}
   if(granted.length&&(!options||latest.job.employer!==data.job.employer||!validContact(latest.contact_options)||
    latest.contact_options.revision!==options.revision||granted.some(channel=>!latest.contact_options!.channels.includes(channel)))){
    reviewAgain(latest);return;
   }
   const saved=supportsDraft?await saveDraft(latest,current):null;
   if(!alive.current)return;
   setUncertain(true);
   try{const response=await jobSearchRequest<{application:Application;replayed:boolean}>(binding,locale,`jobs/${encodeURIComponent(offer)}/application`,'POST',{...identity(current),expected_job_revision:latest.job.revision,idempotency_key:key.current,confirmed:true,...(granted.length&&options?{direct_contact:{channels:granted,revision:options.revision}}:{}),...(latest.job.screening_questions?.length?{screening_answers:answers}:{}),...(supportsDraft?{document_selection:documentSelection(latest),draft_reference:saved!.reference,expected_draft_revision:saved!.revision}:{})});if(alive.current){setData({...latest,application:response.application});setSubmitted(!response.replayed);setUncertain(false)}}
   catch(value){if(value instanceof JobSearchError&&value.status===401){unauthorized.current();return}if(value instanceof JobSearchError&&[409,404,422,429].includes(value.status)){setUncertain(false);setPermission(undefined);go(0);setError(value.status===409?t.changed:t.error);setDraftLoaded(false);setRevision(n=>n+1);return}await checkReceipt()}
  }catch(value){if(alive.current){if(value instanceof JobSearchError&&value.status===401)unauthorized.current();else setError(value instanceof Error&&value.message==='document_changed'?t.changed:t.error)}}
  finally{sending.current=false;if(alive.current)setBusy(false)}
 }
 const [deferred,setDeferred]=useState(false);
 const blocked=conflict||busy||uncertain||pending||!validIdentity||(step===1||step===3)&&missingDocument||step===3&&missingAnswer;
 const review=reviewCopy[locale];
 const profiles=`${locale==='en'?'':`/${locale}`}/shida/space?view=job-search&section=profiles&job=${encodeURIComponent(offer)}`;
 return <section className="professional-apply" data-review={step===3&&!data?.application}>{!preview&&<a href={detail(locale,offer)}>{t.back}</a>}
  {!data?<p role={error?'alert':'status'}>{error||t.loading} {error&&<button type="button" onClick={()=>setRevision(n=>n+1)}>{t.retry}</button>}</p>:<>
   <h3>{data.job.title}{data.job.employer?' · '+data.job.employer:''}</h3>
   {data.application?<div className="apply-receipt" role="status">
     {submitted&&<span aria-hidden="true">✓</span>}
     <h2>{submitted?t.sent:t.existing}</h2>
     <p>{[data.job.employer,data.application.reference].filter(Boolean).join(' · ')}</p>
     {standalone&&!data.profiles.length&&submitted&&!deferred&&<div className="apply-confirmation">
      <strong>{review.faster}</strong>
      <a className="button button-primary" href={profiles+"&profile=professional"}>{labels[7]}</a>
      <button type="button" onClick={()=>setDeferred(true)}>{review.later}</button>
     </div>}
     <a className="button" href={applicationPath(locale,data.application.reference)}>{t.view}</a>
     {!preview&&<>
      <a href={jobs(locale)}>{discover[locale]}</a>
      {data.job.employer&&<JobRelationshipActions locale={locale} jobReference={offer} receiptBinding={binding} canSave={false} canFollow={false}/>}
     </>}
    </div>
    :data.job.status!=='open'?<p role="status">{t.closed}</p>
    :draft?.profile_ref&&!data.profiles.length?<><p role="alert">{t.changed}</p><a className="button button-primary" href={profiles}>{t.createProfile}</a></>
    :<form onSubmit={event=>{
      event.preventDefault();
      if(conflict||busy||pending||uncertain||!validIdentity)return;
      if(step===3){void submit();return;}
      if(step===1&&missingDocument){setError(documentCopy.missing);return;}
      if(step===1){try{documentSelection(data)}catch{setError(t.changed);return;}}
      if(step===2&&missingAnswer){setError(t.missingAnswer);return;}
      void continueApplication(data);
    }}>
      <ApplicationProgress steps={steps} step={step} locale={locale}/>
      <h2 tabIndex={-1} ref={heading}>{[labels[0],t.documents,t.questions,labels[4]][step]}</h2>
      {step===0&&(standalone?(['name','city'] as const).map(field=><label key={field}>{labels[field==='name'?1:2]}
       <input required autoComplete={field==='name'?'name':'address-level2'} disabled={Boolean(preview)||busy||pending} maxLength={field==='name'?100:80}
        value={applicant[field]} onChange={event=>{setApplicant({...applicant,[field]:event.target.value});markEdited()}}/>
      </label>):<ApplicantProfilePicker locale={locale} profiles={data.profiles} selection={selection} disabled={Boolean(preview)||busy||pending} onChange={changeProfile}/>)}
      {draft&&<p role="status">{t.resumedDraft}</p>}
      {draftNotice&&<p role="status">{draftNotice}</p>}
      {draftError&&<p role="alert">{t.draftError} <button type="button" onClick={()=>setRevision(n=>n+1)}>{t.retry}</button></p>}
      {step===1&&<ApplicationDocumentFields locale={locale} profile={profile} requirements={requirements}
       choices={choices} files={library} disabled={Boolean(preview)||busy}
       upload={preview?undefined:(kind,label)=><CandidatePdfUpload attempts={uploadAttempts} locale={locale} binding={binding} label={label}
        category={kind} disabled={busy||pending||libraryBusy||(!library&&!libraryError)} onBusy={setBusy}
        onUnauthorized={onUnauthorized} onError={message=>{setError(message);setDraftNotice('')}}
        onSaved={entry=>{
         setLibrary(rows=>[entry,...(rows??[]).filter(row=>row.reference!==entry.reference)]);
         setChoices(previous=>({...previous,[kind]:entry.reference}));setTouched(previous=>({...previous,[kind]:true}));
         markEdited();setDraftNotice(candidateLibraryCopy[locale].saved+' · '+entry.name);
        }}/>}
       onChange={(kind,value)=>{setChoices(previous=>({...previous,[kind]:value}));setTouched(previous=>({...previous,[kind]:true}));setError('');markEdited()}}>
       {libraryHasMore&&<button type="button" disabled={busy||libraryBusy||libraryOffset>=3000} onClick={()=>void moreFiles()}>{candidateLibraryCopy[locale].more}</button>}
       {libraryError&&<p role="alert">{t.libraryUnavailable}</p>}
       {!preview&&<p>{candidateLibraryCopy[locale].title} · {candidateLibraryCopy[locale].pdf}</p>}
       {!preview&&<a href={`${locale==='en'?'':`/${locale}`}/shida/space?view=job-search&section=documents`}>{t.manageDocuments}</a>}
      </ApplicationDocumentFields>}
      {step===1&&missingDocument&&<p role="status">{documentCopy.missing}</p>}
      {step===2&&<ProfessionalScreening locale={locale} questions={data.job.screening_questions??[]} answers={answers} onChange={answerQuestion} disabled={Boolean(preview)||busy}/>}
      {step===3&&<div className="apply-summary">
       {steps.slice(0,-1).map(id=><div key={id} className="apply-review">
        <div><strong>{[labels[0],t.documents,t.questions][id]}</strong>
         {id===0&&<p>{standalone?applicant.name.trim()+' · '+applicant.city.trim():profile?.name}</p>}
         {id===1&&requestedKinds.map(kind=><p key={kind}>{({cv:t.cv,cover_letter:t.letter,diploma:t.diploma,certificate:documentCopy.certificate,other:documentCopy.other})[kind]} · {choices[kind]==='none'?t.none:choices[kind]==='profile'?t.profileDocument:library?.find(row=>row.reference===choices[kind])?.name??t.library}</p>)}
         {id===2&&questions.map(q=>{const answer=answers[q.key];return <p key={q.key}>{q.prompt} · {typeof answer==='boolean'?(answer?t.yes:t.no):answer===undefined?t.none:[answer].flat().map(v=>q.options?.find(o=>o.key===v)?.label??String(v)).join(', ')}</p>})}
        </div><button type="button" disabled={busy||uncertain} onClick={()=>go(id)}>{labels[5]}</button>
       </div>)}
      {options&&<fieldset className="application-contact" disabled={busy||uncertain}>
       <legend>{contact.title}</legend>
       <p><strong>{data.job.employer}</strong> {contact.purpose}</p>
       <div>{options.channels.map(channel=><label key={channel}><input type="checkbox" checked={granted.includes(channel)}
        onChange={event=>{
         setPermission({scope,channels:event.target.checked?[...granted,channel]:granted.filter(item=>item!==channel)});
         key.current=crypto.randomUUID();
        }}/>{channel==='whatsapp'?'WhatsApp':contact[channel]}</label>)}</div>
       <p>{contact.note}</p>
      </fieldset>}
      {!standalone&&<p>{t.review}</p>}
      </div>}
      <div className="apply-actions">
      {step===3&&<>
       {!blocked&&!error&&<div className="apply-confirmation">
        <strong>{review.ready}</strong>
        {data.job.employer&&<b>{data.job.employer}</b>}
        <p>{review.share}</p>
       </div>}
       <p className="professional-apply-privacy">{t.privacy}</p>
      </>}
      {conflict&&<p role="alert">{t.changed} <a href={`?view=job-search&section=apply&kind=apply&offer=${encodeURIComponent(offer)}`} target="_blank" rel="noopener noreferrer">{{
       fr:'Ouvrir le brouillon actuel dans un autre onglet pour comparer vos modifications',
       en:'Open the current draft in another tab to compare your changes',
       ln:'Fungolá brouillon ya sikoyo na onglet mosusu mpo na kokokanisa mbongwana',
       sw:'Fungua rasimu ya sasa kwenye kichupo kingine ili kulinganisha mabadiliko',
      }[locale]}</a></p>}
      {error&&<p role="alert">{error}</p>}
      {uncertain&&<p role="status">{t.checking} {!busy&&<button type="button" onClick={()=>void checkReceipt()}>{t.retry}</button>}</p>}
      <button key={step} type="submit" className="button button-primary" disabled={Boolean(preview&&step===3)||blocked}>
       {step===3?(busy?t.sending:t.submit):next===3?labels[4]:labels[3]}
      </button>
      {supportsDraft&&<button type="button" onClick={()=>void manualSave()} disabled={Boolean(preview)||conflict||busy||uncertain||pending||!validIdentity}>{t.saveDraft}</button>}
      {position>0&&<button type="button" disabled={busy||uncertain} onClick={()=>go(steps[position-1])}>{labels[6]}</button>}
      {!preview&&step===0&&!standalone&&<a href={profiles}>{t.createProfile}</a>}
      </div>
     </form>}
  </>}
 </section>;
}

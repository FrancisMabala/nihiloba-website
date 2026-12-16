'use client';
import {useEffect,useRef,useState} from 'react';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import {jobSearchRequest,JobSearchError} from '../../lib/job-search-api';
import {professionalApplicationCopy} from '../../lib/professional-application-copy';
import {candidateLibraryCopy} from '../../lib/candidate-library-copy';
import {documentKinds,documentRuleCopy,legacyDocumentRequirements,profileDocumentKind,
 type DocumentChoice,type DocumentKind,type DocumentRequirements,type DocumentSelection} from '../../lib/professional-application-documents';
import {ProfessionalScreening,type ScreeningAnswers,type ScreeningAnswer,type ScreeningQuestion} from './professional-screening';
import {ApplicantProfilePicker,ApplicationDocumentFields,type ApplicationProfile,type ApplicationFile} from './professional-application-fields';
import {contactText,validContact,type ContactOptions,type ContactChannel} from '../../lib/application-contact';
import './professional-job-apply.css';

type Application={reference:string;status:string};
type Profile=ApplicationProfile;
type LibraryEntry=ApplicationFile;
type Draft={reference:string;revision:number;job_revision:string;profile_ref:string;expected_profile_revision:string;document_selection:DocumentSelection;screening_answers?:ScreeningAnswers;updated_at:string};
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
const detail=(locale:Locale,offer:string)=>`${locale==='en'?'':`/${locale}`}/shida/emplois/${encodeURIComponent(offer)}`;
const applicationPath=(locale:Locale,reference:string)=>`${locale==='fr'?'/fr/shida/mes-candidatures':`${locale==='en'?'':`/${locale}`}/shida/my-applications`}/${encodeURIComponent(reference)}`;

export function ProfessionalJobApply({locale,binding,offer,onUnauthorized}:{locale:Locale;binding:string;offer:string;onUnauthorized:()=>void}){
 const t=professionalApplicationCopy[locale],documentCopy=documentRuleCopy[locale];
 const [data,setData]=useState<Preflight|null>(null),[selection,setSelection]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false),[submitted,setSubmitted]=useState(false),[revision,setRevision]=useState(0);
 const [library,setLibrary]=useState<LibraryEntry[]|null>(null),[libraryError,setLibraryError]=useState(false),[choices,setChoices]=useState(emptyChoices);
 const [touched,setTouched]=useState(untouched);
 const [libraryOffset,setLibraryOffset]=useState(0),[libraryHasMore,setLibraryHasMore]=useState(false),[libraryBusy,setLibraryBusy]=useState(false);
 const [draft,setDraft]=useState<Draft|null>(null),[draftLoaded,setDraftLoaded]=useState(false),[draftError,setDraftError]=useState(false),[draftNotice,setDraftNotice]=useState('');
 const [answers,setAnswers]=useState<ScreeningAnswers>({});
 const sending=useRef(false),alive=useRef(false),key=useRef(crypto.randomUUID()),unauthorized=useRef(onUnauthorized);
 const [permission,setPermission]=useState<{scope:string;channels:ContactChannel[]}>();
 const options=validContact(data?.contact_options)&&data?.job.employer?.trim()?data.contact_options:undefined;
 const scope=JSON.stringify([binding,offer,data?.job.revision,data?.job.employer,selection,options?.revision]);
 const granted=permission?.scope===scope?permission.channels:[];
 const contact=contactText[locale];
 const supportsDraft=Boolean(data?.profiles.some(row=>row.revision));
 useEffect(()=>{unauthorized.current=onUnauthorized},[onUnauthorized]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 useEffect(()=>{let active=true;const controller=new AbortController();jobSearchRequest<Preflight>(binding,locale,`jobs/${encodeURIComponent(offer)}/application`,'GET',undefined,controller.signal).then(value=>{if(active){setData(value);setSelection(previous=>value.profiles.some(p=>p.reference===previous)?previous:value.profiles[0]?.reference??'');setError('')}}).catch(value=>{if(active){if(value instanceof JobSearchError&&value.status===401)unauthorized.current();else setError(t.error)}});return()=>{active=false;controller.abort()}},[binding,locale,offer,revision,t.error]);
 useEffect(()=>{let active=true;const controller=new AbortController();fetch(`/api/shida/personal/candidate-document-library?language=${locale}&offset=0`,{credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'X-Shida-Session':binding}}).then(async response=>{if(response.status===401){unauthorized.current();throw Error();}if(!response.ok)throw Error();return response.json() as Promise<{entries:LibraryEntry[];has_more:boolean}>;}).then(result=>{if(!Array.isArray(result.entries))throw Error();if(active){setLibrary(result.entries.filter(row=>documentKinds.includes(row.category)));setLibraryOffset(result.entries.length);setLibraryHasMore(result.has_more);setLibraryError(false)}}).catch(()=>{if(active)setLibraryError(true)});return()=>{active=false;controller.abort()}},[binding,locale,revision]);
 async function moreFiles(){if(libraryBusy||!libraryHasMore)return;setLibraryBusy(true);try{const response=await fetch(`/api/shida/personal/candidate-document-library?language=${locale}&offset=${libraryOffset}`,{credentials:'same-origin',cache:'no-store',headers:{'X-Shida-Session':binding}});if(response.status===401){onUnauthorized();throw Error();}if(!response.ok)throw Error();const result=await response.json() as {entries:LibraryEntry[];has_more:boolean};if(!Array.isArray(result.entries))throw Error();setLibrary(previous=>[...(previous??[]),...result.entries.filter(row=>documentKinds.includes(row.category))]);setLibraryOffset(value=>value+result.entries.length);setLibraryHasMore(result.has_more);}catch{setLibraryError(true)}finally{setLibraryBusy(false)}}
 useEffect(()=>{if(!supportsDraft||data?.application)return;let active=true;const controller=new AbortController();jobSearchRequest<{draft:Draft|null}>(binding,locale,`jobs/${encodeURIComponent(offer)}/application/draft`,'GET',undefined,controller.signal).then(result=>{if(!active)return;setDraft(result.draft);setTouched(untouched);setDraftLoaded(true);setDraftError(false);if(result.draft){setSelection(result.draft.profile_ref);setAnswers(result.draft.screening_answers??{});setChoices(restoreChoices(result.draft.document_selection));}}).catch(value=>{if(!active)return;if(value instanceof JobSearchError&&value.status===401)unauthorized.current();setDraftError(true);setDraftLoaded(true)});return()=>{active=false;controller.abort()}},[binding,locale,offer,revision,supportsDraft,data?.application]);
 async function refresh(){return jobSearchRequest<Preflight>(binding,locale,`jobs/${encodeURIComponent(offer)}/application`)}
 const profile=data?.profiles.find(row=>row.reference===selection);
 const requirements=data?.job.document_requirements??legacyDocumentRequirements;
 const requestedKinds=documentKinds.filter(kind=>requirements[kind]);
 const missingDocument=requestedKinds.some(kind=>requirements[kind]==='required'&&(!profile?.revision||choices[kind]==='none'));
 function documentChoice(kind:DocumentKind,rules:DocumentRequirements):DocumentChoice{
  if(!rules[kind])return {kind:'none'};
  const choice=choices[kind];if(choice==='none'||choice==='profile'&&profileDocumentKind(kind))return {kind:choice};
  const row=library?.find(item=>item.reference===choice&&item.category===kind);
  const saved=draft?.document_selection[kind];if(saved?.kind==='library'&&saved.reference===choice&&!touched[kind]){if(row&&row.revision!==saved.revision)throw Error('document_changed');return saved;}
  if(!row)throw Error('document_changed');return {kind:'library',reference:row.reference,revision:row.revision};
 }
 function documentSelection(latest:Preflight):DocumentSelection{
  const rules=latest.job.document_requirements??legacyDocumentRequirements;
  return {cv:documentChoice('cv',rules),cover_letter:documentChoice('cover_letter',rules),
   diploma:documentChoice('diploma',rules),...(latest.job.document_requirements===undefined?{}:{
    certificate:documentChoice('certificate',rules),other:documentChoice('other',rules),
   })};
 }
 function changeProfile(value:string){setPermission(undefined);setSelection(value);const next=data?.profiles.find(row=>row.reference===value);setChoices(data?.job.document_requirements===undefined?
  {...emptyChoices,cv:next?.documents?.cv?'profile':'none',cover_letter:next?.documents?.cover_letter?'profile':'none'}:emptyChoices);
  setTouched(untouched);key.current=crypto.randomUUID();}
 function answerQuestion(question:string,value:ScreeningAnswer|undefined){setAnswers(previous=>{const next={...previous};if(value===undefined)delete next[question];else next[question]=value;return next;});setError('');key.current=crypto.randomUUID();}
 async function saveDraft(latest:Preflight,current:Profile){
  if(!current.revision)throw Error('draft_unavailable');
  const result=await jobSearchRequest<{draft:Draft}>(binding,locale,`jobs/${encodeURIComponent(offer)}/application/draft`,'PUT',{expected_revision:draft?.revision??null,expected_job_revision:latest.job.revision,profile_ref:selection,expected_profile_revision:current.revision,document_selection:documentSelection(latest),...(latest.job.screening_questions?.length?{screening_answers:answers}:{})});
  setDraft(result.draft);setDraftError(false);return result.draft;
 }
 async function manualSave(){if(!data||busy||!profile?.revision||!draftLoaded)return;setBusy(true);setDraftNotice('');setDraftError(false);try{const latest=await refresh();const current=latest.profiles.find(row=>row.reference===selection);if(!current||latest.job.status!=='open'||latest.job.revision!==data.job.revision||current.revision!==profile.revision)throw Error();await saveDraft(latest,current);if(alive.current)setDraftNotice(t.savedDraft);}catch(value){if(alive.current){if(value instanceof Error&&value.message==='document_changed')setError(t.changed);else setDraftError(true);}}finally{if(alive.current)setBusy(false);}}
 async function submit(){if(!data||!selection||sending.current||data.application||data.job.status!=='open'||profile?.revision&&(!draftLoaded||draftError))return;if(missingDocument){setError(documentCopy.missing);return;}if((data.job.screening_questions??[]).some(question=>question.required&&(answers[question.key]===undefined||typeof answers[question.key]==='string'&&!String(answers[question.key]).trim()||Array.isArray(answers[question.key])&&!(answers[question.key] as string[]).length))){setError(t.missingAnswer);return;}sending.current=true;setBusy(true);setError('');setUncertain(false);
  try{
   const latest=await refresh();if(!alive.current)return;setData(latest);
   if(latest.application)return;
   const current=latest.profiles.find(p=>p.reference===selection);
   if(latest.job.status!=='open'||latest.job.revision!==data.job.revision||!current||profile?.revision&&current.revision!==profile.revision){setError(t.changed);return;}
   if(granted.length&&(!options||latest.job.employer!==data.job.employer||!validContact(latest.contact_options)||
    latest.contact_options.revision!==options.revision||granted.some(channel=>!latest.contact_options!.channels.includes(channel)))){
    setPermission(undefined);setError(t.changed);return;
   }
   const saved=current.revision?await saveDraft(latest,current):null;
   setUncertain(true);
   try{const response=await jobSearchRequest<{application:Application;replayed:boolean}>(binding,locale,`jobs/${encodeURIComponent(offer)}/application`,'POST',{profile_ref:selection,expected_job_revision:latest.job.revision,idempotency_key:key.current,confirmed:true,...(granted.length&&options?{direct_contact:{channels:granted,revision:options.revision}}:{}),...(latest.job.screening_questions?.length?{screening_answers:answers}:{}),...(current.revision?{expected_profile_revision:current.revision,document_selection:documentSelection(latest),draft_reference:saved!.reference,expected_draft_revision:saved!.revision}:{})});if(alive.current){setData({...latest,application:response.application});setSubmitted(!response.replayed);setUncertain(false)}}
   catch(value){if(value instanceof JobSearchError&&value.status===401){unauthorized.current();return}if(value instanceof JobSearchError&&[409,404,422,429].includes(value.status)){setUncertain(false);setError(value.status===409?t.changed:t.error);setRevision(n=>n+1);return}try{const resolved=await refresh();if(alive.current){setData(resolved);setUncertain(false);if(!resolved.application)setError(t.error)}}catch{if(alive.current)setError(t.error)}}
  }catch(value){if(alive.current){if(value instanceof JobSearchError&&value.status===401)unauthorized.current();else setError(value instanceof Error&&value.message==='document_changed'?t.changed:t.error)}}
  finally{sending.current=false;if(alive.current)setBusy(false)}
 }
 const profiles=`${locale==='en'?'':`/${locale}`}/shida/space?view=job-search&section=profiles&job=${encodeURIComponent(offer)}`;
 return <section className="professional-apply"><a href={detail(locale,offer)}>{t.back}</a><h2>{t.title}</h2>
  {!data?<p role={error?'alert':'status'}>{error||t.loading} {error&&<button type="button" onClick={()=>setRevision(n=>n+1)}>{t.retry}</button>}</p>:<>
   <h3>{data.job.title}</h3>
   {data.application?<div role="status"><p>{submitted?t.sent:t.existing}</p><p>{data.job.employer} · {data.application.reference}</p><a className="button button-primary" href={applicationPath(locale,data.application.reference)}>{t.view}</a></div>
    :data.job.status!=='open'?<p role="status">{t.closed}</p>
    :data.profiles.length===0?<><p>{t.profileNeeded}</p><a className="button button-primary" href={profiles}>{t.createProfile}</a></>
    :<form onSubmit={event=>{event.preventDefault();void submit()}}>
      <ApplicantProfilePicker locale={locale} profiles={data.profiles} selection={selection} disabled={busy} onChange={changeProfile}/>
      {draft&&<p role="status">{t.resumedDraft}</p>}
      {draftNotice&&<p role="status">{draftNotice}</p>}
      {draftError&&<p role="alert">{t.draftError} <button type="button" onClick={()=>setRevision(n=>n+1)}>{t.retry}</button></p>}
      {profile?.revision&&<ApplicationDocumentFields locale={locale} profile={profile} requirements={requirements}
       choices={choices} files={library} disabled={busy}
       onChange={(kind,value)=>{setChoices(previous=>({...previous,[kind]:value}));setTouched(previous=>({...previous,[kind]:true}));setError('');key.current=crypto.randomUUID()}}>
       {libraryHasMore&&<button type="button" disabled={libraryBusy||libraryOffset>=3000} onClick={()=>void moreFiles()}>{candidateLibraryCopy[locale].more}</button>}
       {libraryError&&<p role="alert">{t.libraryUnavailable}</p>}
       <a href={`${locale==='en'?'':`/${locale}`}/shida/space?view=job-search&section=documents`}>{t.manageDocuments}</a>
      </ApplicationDocumentFields>}
      {missingDocument&&<p role="status">{documentCopy.missing}</p>}
      <ProfessionalScreening locale={locale} questions={data.job.screening_questions??[]} answers={answers} onChange={answerQuestion} disabled={busy}/>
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
      <p>{t.review}</p>
      <p className="professional-apply-privacy">{t.privacy}</p>
      {error&&<p role="alert">{error}</p>}
      {uncertain&&<p role="status">{t.checking}</p>}
      {profile?.revision&&<button type="button" onClick={()=>void manualSave()} disabled={busy||!draftLoaded||draftError}>{t.saveDraft}</button>}
      <button type="submit" className="button button-primary" disabled={busy||!selection||missingDocument||Boolean(profile?.revision&&(!draftLoaded||draftError))}>
       {busy?t.sending:t.submit}
      </button> <a href={profiles}>{t.createProfile}</a>
     </form>}
  </>}
 </section>;
}

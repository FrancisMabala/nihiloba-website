'use client';
import {CandidateRecruiterPreview,type RecruiterProjection} from './candidate-recruiter-preview';
import {RecordActions} from './record-actions';
import {individualApplicationCopy} from '../../lib/individual-application-copy';
import {candidateWorkspaceCopy} from '../../lib/candidate-workspace-copy';
import {SpaceIcon} from './account-space-icon';
import {fileValidation} from '../../lib/file-validation';
import {useCallback,useEffect,useRef,useState} from 'react';
import {sourcingCopy,type SourcingChoices} from '../../lib/candidate-sourcing-copy';
import {copyFinalPhoto,destinationCopy,type PhotoDestination} from './candidate-account-photo';
import {jobSearchRequest,JobSearchError} from '../../lib/job-search-api';
import {ProfessionalProfileForm} from './professional-profile-form';
import {candidateCopy} from '../../lib/candidate-profile-copy';
import {useWorkDraft,WenzeLeaveDialog,leaveWork} from '../../lib/wenze-work';
import {candidateUX,candidateResumeStep} from '../../lib/candidate-ux';
import {useConfirmation} from './confirmation-dialog';
import {confirmationActions} from '../../lib/confirmation-actions';
import {OccasionalSummary} from './occasional-profile-summary';
import {initial} from '../../lib/occasional-form';
import {OccasionalWizard} from './occasional-wizard';
import {occText} from '../../lib/occasional-copy';
import './candidate-profile-space.css';
type Locale=keyof typeof candidateCopy;
class CandidateValidationError extends Error {}
type Kind='professional'|'occasional_work';
type Values=Record<string,string|string[]|boolean|null|Record<string,unknown>[]>;
type Photo={asset_ref:string;url:string};
type Draft={editing?:string|null;public_ref:string;profile_type:Kind;state:string;revision:number;values:Values;return_job_ref:string|null;updated_at?:string;photo?:Photo|null};
type Profile={recruiter_preview?:RecruiterProjection;reference:string;type:Kind;version:string;archived:boolean;visibility:string;values:Values;has_cv:boolean;photo?:Photo|null};
type Data={progress:Draft[];profiles:Profile[];metadata:{sourcing_choices?:boolean;communes?:string[];categories:{id:string;label:string}[];required:Record<Kind,string[]>}};
const lists=new Set(['desired_titles','skills','work_types','languages','preferred_areas']);
const structured=new Set(['experience_entries','education_entries']);
const saveIssue={
 fr:{candidate_history_date_invalid:'Vérifiez les dates de vos expériences et formations : utilisez AAAA-MM et placez le début avant la fin.',candidate_history_invalid:'Terminez ou retirez les expériences et formations incomplètes.',candidate_experience_conflict:'Retirez les expériences ou décochez « Je débute ma carrière ».',candidate_document_unavailable:'Votre CV ne peut pas être utilisé. Téléversez-le à nouveau ou continuez sans CV.',candidate_document_invalid:'Le nom du CV est invalide. Renommez le fichier et réessayez.',candidate_document_edit_separate:'Enregistrez le profil, puis modifiez le CV depuis vos documents.',candidate_category_invalid:'Choisissez à nouveau un secteur d’activité.'},
 en:{candidate_history_date_invalid:'Check your experience and education dates: use YYYY-MM and put the start before the end.',candidate_history_invalid:'Complete or remove unfinished experience and education entries.',candidate_experience_conflict:'Remove the experience entries or uncheck “I am starting my career”.',candidate_document_unavailable:'Your CV cannot be used. Upload it again or continue without one.',candidate_document_invalid:'The CV filename is invalid. Rename the file and try again.',candidate_document_edit_separate:'Save the profile, then change the CV in your documents.',candidate_category_invalid:'Choose your sector again.'},
 ln:{candidate_history_date_invalid:'Tala badati ya misala mpe mateya: koma AAAA-MM, mpe ebandeli ezala liboso ya bosuka.',candidate_history_invalid:'Silisa to longola misala mpe mateya oyo etikali naino.',candidate_experience_conflict:'Longola misala to longola elembo ya kobanda mosala.',candidate_document_unavailable:'CV na yo ekoki kosalelama te. Tinda yango lisusu to koba kozanga CV.',candidate_document_invalid:'Nkombo ya CV ebongi te. Bongola nkombo mpe meka lisusu.',candidate_document_edit_separate:'Bomba profil, sima bongola CV na mikanda na yo.',candidate_category_invalid:'Pona lisusu lolenge ya mosala.'},
 sw:{candidate_history_date_invalid:'Kagua tarehe za kazi na elimu: tumia YYYY-MM na uweke mwanzo kabla ya mwisho.',candidate_history_invalid:'Kamilisha au ondoa taarifa za kazi na elimu zisizokamilika.',candidate_experience_conflict:'Ondoa uzoefu wa kazi au acha kuchagua “Ninaanza kazi”.',candidate_document_unavailable:'CV yako haiwezi kutumika. Pakia tena au endelea bila CV.',candidate_document_invalid:'Jina la faili la CV si sahihi. Libadilishe na ujaribu tena.',candidate_document_edit_separate:'Hifadhi wasifu, kisha badilisha CV kwenye nyaraka zako.',candidate_category_invalid:'Chagua sekta yako tena.'}
} as const;
const moreSaveIssue={
 fr:{candidate_social_link_invalid:'Vérifiez votre lien professionnel dans les informations facultatives : utilisez une adresse Web complète ou un lien de réseau social pris en charge.',candidate_photo_unavailable:'Votre photo n’est plus disponible. Retirez-la ou téléversez-la à nouveau.',candidate_cv_choice_required:'Choisissez un CV ou continuez sans CV avant de créer le profil.',candidate_document_required:'Choisissez un CV ou continuez sans CV avant de créer le profil.',candidate_confirmation_required:'Confirmez les informations avant de créer le profil.',professional_profile_required_fields:'Vérifiez les champs obligatoires de votre recherche, de vos compétences et de votre expérience.',candidate_progress_too_large:'Raccourcissez les descriptions ou retirez des entrées pour enregistrer ce profil.'},
 en:{candidate_social_link_invalid:'Check your professional link under optional details: use a complete web address or a supported social link.',candidate_photo_unavailable:'Your photo is no longer available. Remove it or upload it again.',candidate_cv_choice_required:'Choose a CV or continue without one before creating the profile.',candidate_document_required:'Choose a CV or continue without one before creating the profile.',candidate_confirmation_required:'Confirm the information before creating the profile.',professional_profile_required_fields:'Check the required job search, skills and experience fields.',candidate_progress_too_large:'Shorten descriptions or remove entries to save this profile.'},
 ln:{candidate_social_link_invalid:'Tala lien ya mosala na makambo ya kopona: salelá adresse Web mobimba to lien ya réseau social oyo endimami.',candidate_photo_unavailable:'Foto na yo ezali lisusu te. Longola yango to tinda yango lisusu.',candidate_cv_choice_required:'Pona CV to koba kozanga CV liboso ya kosala profil.',candidate_document_required:'Pona CV to koba kozanga CV liboso ya kosala profil.',candidate_confirmation_required:'Ndima makambo oyo liboso ya kosala profil.',professional_profile_required_fields:'Tala bisika ya kokoma oyo esengami mpo na boluki ya mosala, mayele mpe makambo osalá.',candidate_progress_too_large:'Kómisa maloba mokuse to longola makambo mosusu mpo na kobomba profil.'},
 sw:{candidate_social_link_invalid:'Kagua kiungo chako cha kazi kwenye maelezo ya hiari: tumia anwani kamili ya tovuti au kiungo cha mtandao wa kijamii kinachokubalika.',candidate_photo_unavailable:'Picha yako haipatikani tena. Iondoe au ipakie tena.',candidate_cv_choice_required:'Chagua CV au endelea bila CV kabla ya kuunda wasifu.',candidate_document_required:'Chagua CV au endelea bila CV kabla ya kuunda wasifu.',candidate_confirmation_required:'Thibitisha taarifa kabla ya kuunda wasifu.',professional_profile_required_fields:'Kagua sehemu zinazohitajika za utafutaji wa kazi, ujuzi na uzoefu.',candidate_progress_too_large:'Fupisha maelezo au ondoa vipengele ili kuhifadhi wasifu.'},
} as const;
const inputValues=(values:Values):Record<string,string>=>Object.fromEntries(Object.entries(values).map(([key,value])=>[key,structured.has(key)?JSON.stringify(value??[]):Array.isArray(value)?value.join(', '):value==null?'':String(value)]));
export function candidateSaveIssueMessage(locale:Locale,code:string){return code in saveIssue[locale]?saveIssue[locale][code as keyof typeof saveIssue.fr]:code in moreSaveIssue[locale]?moreSaveIssue[locale][code as keyof typeof moreSaveIssue.fr]:candidateCopy[locale].error;}
function isCandidateSaveIssue(code:string){return Object.hasOwn(saveIssue.fr,code)||Object.hasOwn(moreSaveIssue.fr,code);}
export function candidateValues(values:Record<string,string>):Values{return Object.fromEntries(Object.entries(values).filter(([key])=>key!=='_edit_version').map(([key,value])=>[key,key==='job_alerts_enabled'||key==='no_experience'?value==='true':structured.has(key)?JSON.parse(value||'[]'):lists.has(key)?value.split(',').map(v=>v.trim()).filter(Boolean):value]));}
export function professionalDraftValues(values:Record<string,string>,editing:boolean):Values{
 const payload=candidateValues(values);
 if(editing){delete payload.cv_choice;delete payload.cv_asset_ref;delete payload.cv_filename;}
 else payload.cv_choice=values.cv_choice||(values.cv_asset_ref?'1':'2');
 return payload;
}
function SavedHouseholdProfile({profile,communes,locale,compact=false}:{profile:Profile;communes:string[];locale:Locale;compact?:boolean}){
 const values=inputValues(profile.values);
 const answers=initial(values,communes);
 return <>
  <OccasionalSummary locale={locale} answers={answers} compact={compact} legacy={values.occasional_answers?undefined:values}/>
  {!compact&&<h3>{candidateCopy[locale].visibility}</h3>}
  <p>{occText(locale,answers.discovery?'visible':'private')}</p>
 </>;
}
export function CandidateProfileSpace({locale,binding,onUnauthorized,onProfileChange,revision=0}:{onProfileChange?:()=>void;revision?:number;locale:Locale;binding:string;onUnauthorized:()=>void}){
 const t=candidateCopy[locale],u=candidateUX[locale],prefix=locale==='en'?'':`/${locale}`;
 const [data,setData]=useState<Data|null>(null),[draft,setDraft]=useState<Draft|null>(null),[profile,setProfile]=useState<Profile|null>(null),[values,setValues]=useState<Record<string,string>>({}),[step,setStep]=useState(0),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[conflict,setConflict]=useState(false),[dirty,setDirty]=useState(false),[confirmed,setConfirmed]=useState(false),[consent,setConsent]=useState<Profile|null>(null),[review,setReview]=useState<{profile:Profile;revision:number}|null>(null),[success,setSuccess]=useState<Kind|null>(null);
 const [reading,setReading]=useState<Profile|null>(null),[updated,setUpdated]=useState(false),[historyEditing,setHistoryEditing]=useState(false);
 const {request:ask,confirmation}=useConfirmation(locale);
 const dialogs=confirmationActions[locale];
 const finalIntent=useRef<({action:string;public_ref:string;revision:number;confirmed:boolean}&Partial<SourcingChoices>)|null>(null);
 const [returnJob,setReturnJob]=useState<string|null>(null);
 const [finalPending,setFinalPending]=useState(false);
 const lock=useRef(false),alive=useRef(true),keys=useRef<Partial<Record<Kind,string>>>({});
 const unauthorized=useRef(onUnauthorized);useEffect(()=>{unauthorized.current=onUnauthorized;},[onUnauthorized]);
 const copyController=useRef<AbortController|null>(null);
 const reviewReturn=useRef<HTMLElement|null>(null);
 const focusReview=useCallback((node:HTMLElement|null)=>{node?.focus();},[]);
 const [copyStatus,setCopyStatus]=useState<'saved'|'check'>();
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;copyController.current?.abort();};},[binding]);
 useWorkDraft(dirty||historyEditing,t.error);
 const api=useCallback(async(path='',body?:unknown,query:Record<string,string>={},method?:string,signal?:AbortSignal)=>{const file=body instanceof File;const response=await fetch(`/api/shida/personal/candidate${path}/?${new URLSearchParams({language:locale,...query})}`,{method:method??(body===undefined?'GET':'POST'),cache:'no-store',credentials:'same-origin',signal,headers:{'X-Shida-Session':binding,...(body!==undefined?{'Content-Type':file?body.type:'application/json'}:{})},body:body===undefined?undefined:file?body:JSON.stringify(body)});if(response.status===401){if(!signal?.aborted&&alive.current)unauthorized.current();throw new Error('401');}if(!response.ok){if(response.status===422){const issue=await response.json().catch(()=>null);throw new CandidateValidationError(typeof issue?.code==='string'&&isCandidateSaveIssue(issue.code)?issue.code:'422');}throw new Error(String(response.status));}return response.json();},[binding,locale]);
 const draftRef=draft?.public_ref;
 const sourcingPreview=useCallback(async(signal:AbortSignal)=>{
  const result=await api('',{action:'preview',...(draftRef?{public_ref:draftRef}:{}),values:professionalDraftValues(values,false)},{},undefined,signal);
  const preview=result?.recruiter_preview;
  if(!preview||typeof preview!=='object'||Array.isArray(preview)||!Array.isArray(preview.desired_titles))throw Error('preview');
  return preview;
 },[api,draftRef,values]);
 const suggestTitles=useCallback(async(category:string,query:string,signal:AbortSignal)=>{
  const result=await api('/title-suggestions',undefined,{category,query},undefined,signal);
  if(!Array.isArray(result.suggestions))throw Error();
  return result.suggestions.slice(0,12).filter((item:unknown):item is {title:string}=>Boolean(item&&typeof item==='object'&&'title' in item&&typeof item.title==='string'&&item.title.length<=140)).map((item:{title:string})=>item.title);
 },[api]);
 const loadPhoto=useCallback(async(reference:string,signal:AbortSignal)=>{
  if(!/^AST_[A-Za-z0-9_-]{1,76}$/.test(reference))throw Error();
  const response=await fetch(`/api/shida/personal/candidate/photo/?${new URLSearchParams({asset_ref:reference})}`,{cache:'no-store',credentials:'same-origin',signal,headers:{'X-Shida-Session':binding}});
  if(response.status===401){if(!signal?.aborted&&alive.current)unauthorized.current();throw Error('401');}
  if(!response.ok||response.headers.get('content-type')?.split(';')[0]!=='image/jpeg')throw Error();
  const blob=await response.blob();if(blob.size>5*1024*1024)throw Error();return blob;
 },[binding]);
 const opened=useRef(false);
 const [prefilled,setPrefilled]=useState(false);
 const [recoverRef,setRecoverRef]=useState<string|null>(null);
 const profileRead=useRef<AbortController|null>(null);
 const load=useCallback(()=>{
  profileRead.current?.abort();
  const controller=new AbortController();profileRead.current=controller;
  return api('',undefined,{},'GET',controller.signal).then(async(result:Data)=>{
  if(controller.signal.aborted||!alive.current)return;
  const queryJob=new URLSearchParams(window.location.search);
  const job=queryJob.get('job');
  let suggestions:Record<string,string>|null=null;
  if(!opened.current&&queryJob.get('profile')==='professional'&&!queryJob.has('record')&&job&&/^JOB_[A-Za-z0-9_-]{1,96}$/.test(job)
    &&!result.profiles.some(p=>p.type==='professional'&&!p.archived)
    &&!result.progress.some(d=>d.profile_type==='professional'&&['active','expired'].includes(d.state))){
   try{
    const reply=await jobSearchRequest<{suggestions:Record<string,string>|null}>(binding,locale,'jobs/'+job+'/application/profile-suggestions','GET',undefined,controller.signal);
    suggestions=reply.suggestions;
   }catch(error){
    if(controller.signal.aborted||!alive.current)return;
    if(error instanceof JobSearchError&&error.status===401){unauthorized.current();return}
   }
   if(controller.signal.aborted||!alive.current)return;
  }
  setConsent(null);setReview(null);setData(result);
  if(opened.current)return;opened.current=true;
  const type=queryJob.get('profile'),ref=queryJob.get('record');
  if(type!=='professional'&&type!=='occasional_work')return;
  const existing=result.profiles.find(p=>p.type===type&&!p.archived);
  if(type==='occasional_work'&&queryJob.get('mode')==='view'){if(existing&&existing.reference===ref)setReading(existing);return;}
  const drafts=result.progress.filter(d=>d.profile_type===type&&['active','expired'].includes(d.state));
  const editingDraft=existing&&drafts.find(d=>d.editing===existing.reference);
  if(editingDraft&&editingDraft.state==='active'&&(!ref||ref===existing?.reference||ref===editingDraft.public_ref)){setDraft(editingDraft);setValues(inputValues(editingDraft.values));return;}
  if(existing&&(!ref||ref===existing.reference)){setProfile(existing);setValues(inputValues(existing.values));return;}
  const target=ref?drafts.find(d=>d.public_ref===ref):drafts[0];
  if(target?.state==='expired'){setRecoverRef(target.public_ref);return;}
  if(ref&&!target||existing)return;
  // A link may open a blank form; only an explicit save creates a private draft.
  const entry=target??{public_ref:'',profile_type:type,state:'new',revision:0,values:suggestions??{},return_job_ref:null};
  setPrefilled(Boolean(suggestions));setDraft(entry);setValues(inputValues(entry.values));setReturnJob(entry.return_job_ref);
  setStep(target?candidateResumeStep(entry.values,result.metadata.required[type],type):0);
  }).catch((error:unknown)=>{if(!controller.signal.aborted)throw error;});
 },[api,binding,locale]);
 useEffect(()=>{
  void load().catch(()=>{if(alive.current)setMessage(t.error);});
  return ()=>profileRead.current?.abort();
 },[load,t.error,revision]);
 async function run(action:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setMessage('');setConflict(false);try{await action();}catch(error){if(alive.current){const code=error instanceof Error?error.message:'';setConflict(code==='409');setMessage(code==='409'?t.conflict:candidateSaveIssueMessage(locale,code));}}finally{lock.current=false;if(alive.current)setBusy(false);}}
 const begin=(d:Draft)=>{setCopyStatus(undefined);setRecoverRef(null);finalIntent.current=null;setFinalPending(false);setReturnJob(d.return_job_ref);setDraft(d);setProfile(null);setValues(inputValues(d.values));setStep(candidateResumeStep(d.values,data?.metadata.required[d.profile_type]??[],d.profile_type));setDirty(false);setConfirmed(false);setSuccess(null);};
 function editRecord(existing:Profile){
  setConsent(null);setReview(null);
  const edit=data?.progress.find(d=>d.editing===existing.reference&&['active','expired'].includes(d.state));
  setReading(null);setSuccess(null);setCopyStatus(undefined);
  if(edit){void run(async()=>begin(edit.state==='expired'?await api('',{action:'recover',public_ref:edit.public_ref,revision:edit.revision}):edit));return;}
  delete keys.current[existing.type];setProfile(existing);setDraft(null);setValues(inputValues(existing.values));setStep(0);setDirty(false);setConfirmed(false);
 }
 const profilesPath=prefix+'/shida/space/?view=job-search&section=profiles';
 const kind=profile?.type??draft?.profile_type??'professional';
 function change(key:string,value:string){finalIntent.current=null;setFinalPending(false);setValues(old=>({...old,[key]:value}));setDirty(true);setConfirmed(false);}
 async function save(){if(kind==='occasional_work'&&(draft||profile)){let current=draft;
  if(!current?.public_ref){keys.current.occasional_work??=crypto.randomUUID();current=await api('',{action:'start',profile_type:kind,operation_key:keys.current.occasional_work,return_job_ref:returnRef,...(profile?{edit_ref:profile.reference,edit_version:profile.version}:{})});setDraft(current);}
  const payload=candidateValues(values);delete payload._edit_version;
  const result=await api('',{action:'save',public_ref:current!.public_ref,revision:current!.revision,values:payload});setDraft(result);setDirty(false);return result as Draft;
 }if(profile){await api('/profile',{action:'update',reference:profile.reference,version:profile.version,values:candidateValues(values)});onProfileChange?.();setProfile(null);}else if(draft){let current=draft;
  if(!current.public_ref){keys.current[current.profile_type]??=crypto.randomUUID();current=await api('',{action:'start',profile_type:current.profile_type,operation_key:keys.current[current.profile_type],return_job_ref:returnRef});
   // Start can resolve to an active draft created in another tab. Never adopt its revision for local edits.
   if(current.revision!==1||current.state!=='active'||Object.keys(current.values).length||(current.return_job_ref??null)!==(returnRef??null)){
    if(alive.current){setConflict(true);setMessage(t.conflict)}
    throw Error('409');
   }
   if(alive.current)setDraft(current);
  }
  const result=await api('',{action:'save',public_ref:current.public_ref,revision:current.revision,values:current.profile_type==='professional'?professionalDraftValues(values,Boolean(current.editing)):candidateValues(values)});if(alive.current){setDraft(result);setDirty(false);}return result as Draft;}setDirty(false);}
 async function exit(){await save();if(alive.current){setDraft(null);setProfile(null);setDirty(false);}await load();}
 const returnRef=returnJob??draft?.return_job_ref??(typeof window!=='undefined'?new URLSearchParams(window.location.search).get('job'):null);
 const returnLink=returnRef&&/^[A-Za-z0-9_-]{1,64}$/.test(returnRef)?`${prefix}/shida/emplois/${encodeURIComponent(returnRef)}`:null;
 async function completeCopy(choice:PhotoDestination|undefined,reference:unknown,controller:AbortController){
  if(!choice||controller.signal.aborted||!alive.current)return;
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]);
  try{
   if(typeof reference!=='string'||!reference||choice.binding!==binding)throw Error();
   const current:Data=await api('',undefined,{},undefined,signal);
   const source=current.profiles.find(row=>row.reference===reference&&row.type==='professional'&&!row.archived);
   if(source?.photo?.asset_ref!==choice.source)throw Error();
   const blob=await loadPhoto(choice.source,signal);
   await copyFinalPhoto(binding,choice,blob,signal);
   if(!controller.signal.aborted)setCopyStatus('saved');
  }catch{if(!controller.signal.aborted)setCopyStatus('check');}
 }
 async function finishProfessional(choices?:SourcingChoices,choice?:PhotoDestination){
  const controller=new AbortController();copyController.current=controller;setCopyStatus(undefined);
  if(profile){
   await api('/profile',{action:'update',reference:profile.reference,version:profile.version,values:candidateValues(values)});
   await completeCopy(choice,profile.reference,controller);
   if(controller.signal.aborted)return;
   setProfile(null);setDirty(false);onProfileChange?.();await load();return;
  }
  if(!draft?.editing&&!confirmed)return;
  if(!finalIntent.current){
   const saved=await save();
   if(!saved)return;
   finalIntent.current={action:'finalize',public_ref:saved.public_ref,revision:saved.revision,confirmed:true,...(data?.metadata.sourcing_choices===true&&!draft?.editing?choices:undefined)};
  }
  setFinalPending(true);
  try{
   const completed=await api('',finalIntent.current);
   await completeCopy(choice,completed?.state==='completed'?completed.result_profile_ref:null,controller);
   if(controller.signal.aborted)return;
  }catch(error){if(error instanceof CandidateValidationError){finalIntent.current=null;setFinalPending(false);}throw error;}
  finalIntent.current=null;setFinalPending(false);delete keys.current.professional;
  setDraft(null);setDirty(false);setSuccess('professional');onProfileChange?.();await load();
 }
 async function changePhoto(file?:File){
  if(file){const error=fileValidation(file,locale,5,['image/jpeg','image/png','image/webp'],'JPEG, PNG, WebP');if(error)throw Error(error);}
  if(lock.current||finalPending||conflict||historyEditing)throw Error(t.error);
  lock.current=true;setBusy(true);setMessage('');finalIntent.current=null;setConfirmed(false);
  try{
   let target:Record<string,string>;
   if(profile){
    const saved:Profile=dirty?await api('/profile',{action:'update',reference:profile.reference,version:profile.version,values:candidateValues(values)}):profile;
    if(alive.current){setProfile(saved);setDirty(false);}
    target={target:'profile',reference:saved.reference,version:saved.version};
   }else{
    const saved=await save();if(!saved)throw Error();
    target={target:'draft',reference:saved.public_ref,revision:String(saved.revision)};
   }
   if(!alive.current)throw Error(t.error);
   const result:Draft|Profile=file?await api('/photo',file,target):await api('/photo',{...target,...(target.target==='draft'?{revision:Number(target.revision)}:{})},{},'DELETE');
   if(alive.current){
    if(target.target==='draft')setDraft(result as Draft);else setProfile(result as Profile);
    setValues(inputValues(result.values));setDirty(false);
   }
  }catch(error){
   if(alive.current&&error instanceof Error&&error.message==='409'){setConflict(true);setMessage(t.conflict);}
   throw Error(error instanceof Error&&error.message==='409'?t.conflict:t.error);
  }finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 if(profile?.type==='occasional_work'&&typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('preview')==='1'){
  const c=individualApplicationCopy[locale],editUrl=new URL(window.location.href);editUrl.searchParams.delete('preview');
  return <section className="candidate-workspace"><h2>{c.profile}</h2><SavedHouseholdProfile profile={profile} communes={data?.metadata.communes??[]} locale={locale}/><a href={editUrl.pathname+editUrl.search}>{c.edit}</a>{returnRef&&<p><a href={prefix+'/shida/space?'+new URLSearchParams({view:'job-offer',kind:'apply',offer:returnRef})}>{c.title}</a></p>}</section>;
 }
 return <section className="candidate-workspace" aria-busy={busy}>
  <WenzeLeaveDialog locale={locale} title={u.leave} onSave={async()=>{if(lock.current||finalPending||conflict||historyEditing)throw Error();lock.current=true;try{await save();}finally{lock.current=false;}}}/>
  {confirmation}
  {message&&<div role="alert" className="candidate-notice">{message}<button disabled={busy} onClick={()=>void run(async()=>{await load();if(draft){const next=(await api()) as Data;const current=next.progress.find(d=>draft.public_ref?d.public_ref===draft.public_ref:d.profile_type===draft.profile_type&&d.state==='active');if(current&&current.state==='active')begin(current);else{finalIntent.current=null;setFinalPending(false);setDraft(null);setDirty(false);}}else if(profile){const next=(await api()) as Data;const current=next.profiles.find(p=>p.reference===profile.reference);if(current){setProfile(current);setValues(inputValues(current.values));setDirty(false);}}})}>{t.reload}</button></div>}
  {copyStatus&&!draft&&!profile&&<p className="candidate-notice" role={copyStatus==='saved'?'status':'alert'}>{destinationCopy[locale][copyStatus==='saved'?4:3]}</p>}
  {success&&<p role="status" className="candidate-notice">{success==='professional'?(data?.metadata.sourcing_choices===true?sourcingCopy[locale].success:t.success):occText(locale,updated?'updated':'saved')}</p>}
  {prefilled&&draft?.state==='new'&&kind==='professional'&&!draft.public_ref&&step===0&&<p role="status" className="candidate-notice">{{
   fr:'Informations reprises de votre candidature. Vérifiez votre ville et votre CV avant de confirmer.',
   en:'Details copied from your application. Review your city and CV before confirming.',
   ln:'Makambo euti na candidature na yo. Talá engumba mpe CV na yo liboso ya kondima.',
   sw:'Taarifa zimetoka kwenye ombi lako. Kagua mji wako na CV kabla ya kuthibitisha.',
  }[locale]}</p>}
  {!data&&!message&&<p role="status">{t.loading}</p>}
  {data&&(draft||profile)&&kind==='occasional_work'?<OccasionalWizard locale={locale} values={values} communes={data.metadata.communes??[]} editing={!!profile||!!draft?.editing} busy={busy||conflict} pending={finalPending} change={v=>change('occasional_answers',v)} onSave={()=>void run(exit)} onFinish={()=>void run(async()=>{if(!finalIntent.current){const s=await save();if(!s)return;finalIntent.current={action:'finalize',public_ref:s.public_ref,revision:s.revision,confirmed:true};}setFinalPending(true);await api('',finalIntent.current);setFinalPending(false);finalIntent.current=null;setDraft(null);setProfile(null);setDirty(false);setUpdated(Boolean(profile||draft?.editing));setSuccess('occasional_work');delete keys.current.occasional_work;if(returnRef&&new URLSearchParams(window.location.search).get("from")==="mission"){window.location.assign(prefix+"/shida/space?"+new URLSearchParams({view:"job-offer",kind:"apply",offer:returnRef}));return}await load();})}/>:data&&(draft||profile)?<ProfessionalProfileForm key={binding+":"+(profile?.reference??"professional-draft")} locale={locale} values={values} step={step}
    categories={data.metadata.categories} editing={Boolean(profile||draft?.editing)} documentEditSeparate={Boolean(draft?.editing)} existingCV={Boolean(profile?.has_cv||draft?.editing&&data.profiles.find(p=>p.reference===draft.editing)?.has_cv)}
    busy={busy||conflict} frozen={finalPending} confirmed={confirmed} setConfirmed={setConfirmed} onHistoryEditingChange={setHistoryEditing}
    setStep={setStep} change={change} save={()=>void run(exit)} loadSourcingPreview={sourcingPreview} sourcingEnabled={data.metadata.sourcing_choices===true&&!profile&&!draft?.editing} finish={(choices,destination)=>void run(()=>finishProfessional(choices,destination))}
    photoBinding={binding} photo={profile?.photo??draft?.photo} uploadPhoto={file=>changePhoto(file)} removePhoto={()=>changePhoto()} loadPhoto={loadPhoto} suggestTitles={suggestTitles}
    upload={async file=>{
     const error=fileValidation(file,locale,10,['application/pdf'],'PDF');if(error)throw Error(error);
     if(lock.current)throw Error(t.error);lock.current=true;setBusy(true);
     try{const result=await api('/document',file);if(!result.asset_ref)throw Error();change('cv_asset_ref',result.asset_ref);change('cv_filename',file.name);change('cv_choice','1');}
     catch{throw Error(t.error);}finally{lock.current=false;setBusy(false);}
    }}/>:data&&reading?<div className="occ-read">
   <a href={profilesPath}>← {occText(locale,'backProfiles')}</a><h2>{occText(locale,'profileTitle')}</h2>
   <div className="candidate-profile-panel"><SavedHouseholdProfile locale={locale} profile={reading} communes={data.metadata.communes??[]}/>
   <a className="space-primary-action" href={profilesPath+'&profile=occasional_work&record='+encodeURIComponent(reading.reference)}>{occText(locale,'editProfile')}</a></div></div>:data&&<>
   <div className="candidate-profile-grid job-profile-cards">{(['professional','occasional_work'] as Kind[]).map(type=>{const existing=data.profiles.find(p=>p.type===type&&!p.archived),progress=data.progress.filter(d=>d.profile_type===type&&['active','expired'].includes(d.state));if(recoverRef&&data.progress.some(d=>d.public_ref===recoverRef&&d.state==='expired')&&!progress.some(d=>d.public_ref===recoverRef))return null;return <article key={type} className="candidate-profile-panel"><h3 tabIndex={-1}><SpaceIcon name={type==='professional'?'management':'people'}/>{candidateWorkspaceCopy[locale][type==='professional'?'company':'individual']}</h3>{(!existing||type==='professional')&&<p>{candidateWorkspaceCopy[locale][type==='professional'?'companyHelp':'individualHelp']}</p>}{existing?<> {type==='occasional_work'?<>
   <SavedHouseholdProfile locale={locale} profile={existing} communes={data.metadata.communes??[]} compact/>
   <a className="workspace-inline-link" href={profilesPath+'&profile=occasional_work&mode=view&record='+encodeURIComponent(existing.reference)}>{occText(locale,'view')}</a>
  </>:<><p>{t[existing.visibility as 'private']??existing.visibility}</p><p>{typeof existing.values.city==='string'?existing.values.city:''}</p></>}
  <button className="button-primary" disabled={busy} onClick={()=>editRecord(existing)}>{type==='occasional_work'?occText(locale,'editProfile'):t.edit}</button><RecordActions locale={locale} name={candidateWorkspaceCopy[locale][type==='professional'?'company':'individual']}>{type==='professional'&&<button type="button" disabled={busy} aria-expanded={review?.profile===existing&&review.revision===revision} onClick={event=>{
   const menu=event.currentTarget.closest('details');reviewReturn.current=menu?.querySelector('summary')??null;menu?.removeAttribute('open');setConsent(null);setReview(review?.profile===existing&&review.revision===revision?null:{profile:existing,revision});
  }}>{t.visibility}</button>}<button className={type==='occasional_work'?'occ-text-action':undefined} disabled={busy} onClick={event=>{
    const trigger=event.currentTarget.closest('details')?.querySelector('summary');
    const successFocus=event.currentTarget.closest('article')?.querySelector('h3');
    ask({returnFocus:()=>trigger??null,successFocus,title:t.archive,description:dialogs.archiveCandidate,confirmLabel:t.archive,severity:'warning',onConfirm:async()=>{await api('/profile',{action:'archive',reference:existing.reference,version:existing.version});onProfileChange?.();void load().catch(()=>setMessage(t.error));}});}}>{t.archive}</button></RecordActions>
  {review?.profile===existing&&review.revision===revision&&<section className="candidate-visibility-review" tabIndex={-1} ref={focusReview} aria-label={t.visibility}>
   <h4>{t.visibility}</h4>
   {existing.version&&existing.recruiter_preview?<><CandidateRecruiterPreview locale={locale} profile={existing.recruiter_preview}/>
    <label className="candidate-checkbox"><input type="checkbox" checked={consent===existing} onChange={e=>setConsent(e.target.checked?existing:null)}/>{t.consent}</label><button className="button-primary" disabled={busy||consent!==existing} onClick={()=>void run(async()=>{setConsent(null);await api('/profile',{action:'visibility',reference:existing.reference,version:existing.version,visibility:'open_to_work',consent:true});onProfileChange?.();setConsent(null);await load();})}>{t.open}</button></>:<p role="alert">{t.error}</p>}
   {existing.visibility!=='private'&&<button disabled={busy} onClick={()=>void run(async()=>{await api('/profile',{action:'visibility',reference:existing.reference,version:existing.version,visibility:'private'});setConsent(null);onProfileChange?.();await load();})}>{t.hide}</button>}
   <button type="button" disabled={busy} onClick={()=>{setReview(null);setConsent(null);reviewReturn.current?.focus();}}>{t.cancel}</button>
  </section>}
  </>:<>{progress.length?progress.filter(d=>!recoverRef||d.public_ref===recoverRef).map(d=><div key={d.public_ref} className="candidate-draft-card"><p className="profile-privacy"><SpaceIcon name="lock"/>{d.state==='expired'?t.expired:candidateWorkspaceCopy[locale].draft}</p><button className="button-primary" disabled={busy} onClick={()=>void run(async()=>{begin(d.state==='expired'?await api('',{action:'recover',public_ref:d.public_ref,revision:d.revision}):d);})}>{d.state==='expired'?t.recover:candidateWorkspaceCopy[locale].resume}</button><RecordActions locale={locale} name={candidateWorkspaceCopy[locale][type==='professional'?'company':'individual']}><button disabled={busy} onClick={event=>{
    const trigger=event.currentTarget.closest('details')?.querySelector('summary');
    const successFocus=event.currentTarget.closest('article')?.querySelector('h3');
    ask({returnFocus:()=>trigger??null,successFocus,title:u.remove,description:u.removeHelp,confirmLabel:u.delete,cancelLabel:u.keep,severity:'danger',onConfirm:async()=>{await api('',{action:'cancel',public_ref:d.public_ref,revision:d.revision});setRecoverRef(null);delete keys.current[d.profile_type];void load().catch(()=>setMessage(t.error));}});}} className="candidate-danger">{candidateWorkspaceCopy[locale].remove}</button></RecordActions></div>):<><button className="button-primary" disabled={busy} onClick={()=>void run(async()=>{keys.current[type]??=crypto.randomUUID();begin(await api('',{action:'start',profile_type:type,operation_key:keys.current[type],return_job_ref:returnRef}));})}>{candidateWorkspaceCopy[locale].start}</button></>}</>}</article>;})}</div>
   {data.profiles.some(p=>!['professional','occasional_work'].includes(p.type))&&<p>{t.legacy}</p>}
  </>}
  {returnLink&&<nav className="candidate-actions"><a onClick={async e=>{e.preventDefault();if(await leaveWork())window.location.assign(returnLink);}} href={returnLink}>{t.returnJob} →</a></nav>}
 </section>;
}

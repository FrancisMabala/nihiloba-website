'use client';
import Image from 'next/image';
import {CandidateAccountPhoto,destinationCopy,type PhotoDestination} from './candidate-account-photo';
import {useEffect,useRef,useState} from 'react';
import {CandidateRecruiterPreview,type RecruiterProjection} from './candidate-recruiter-preview';
import {sourcingCopy,type SourcingChoices} from '../../lib/candidate-sourcing-copy';
import {candidateWorkspaceCopy} from '../../lib/candidate-workspace-copy';
import {candidateCopy} from '../../lib/candidate-profile-copy';
import {candidateUX,candidateSearchFields,candidateOptionalFields} from '../../lib/candidate-ux';
import {formText} from '../../lib/professional-form-copy';
import {CandidateChips} from './candidate-chips';
import {CandidateSelector} from './candidate-selector';
import {TextEditor} from '../../lib/text-editor-v1';
import {ProfessionalHistoryEditor} from './professional-history-editor';

type Props={
 photoBinding?:string;
 locale:keyof typeof candidateCopy; values:Record<string,string>; step:number; categories:{id:string;label:string}[];
 editing:boolean; documentEditSeparate?:boolean; existingCV:boolean; busy:boolean; frozen:boolean; confirmed:boolean;
 setConfirmed:(value:boolean)=>void; setStep:(step:number)=>void; change:(key:string,value:string)=>void;
 onHistoryEditingChange?:(editing:boolean)=>void;
 loadSourcingPreview?:(signal:AbortSignal)=>Promise<RecruiterProjection>; sourcingEnabled?:boolean; save:()=>void; finish:(choices?:SourcingChoices,destination?:PhotoDestination)=>void; upload:(file:File)=>Promise<void>;
 photo?:{asset_ref:string}|null; uploadPhoto?:(file:File)=>Promise<void>; removePhoto?:()=>Promise<void>;
 loadPhoto?:(reference:string,signal:AbortSignal)=>Promise<Blob>;
 suggestTitles?:(category:string,query:string,signal:AbortSignal)=>Promise<string[]>;
};
const experienceFields=['experience_level','skills','description'];
const split=(value='')=>value.split(',').map(part=>part.trim()).filter(Boolean);
type HistoryEntry={title?:string;organization?:string;institution?:string;qualification?:string;start_date?:string;end_date?:string;current?:boolean};
export function invalidHistoryDates(entry:{start_date?:string;end_date?:string;current?:boolean}){
 const valid=(value?:string)=>{
  if(!value)return true;
  if(!/^\d{4}-\d{2}(?:-\d{2})?$/.test(value))return false;
  const [year,month,day]=value.split('-').map(Number);
  if(year<1||month<1||month>12)return false;
  return day===undefined||day>=1&&day<=new Date(Date.UTC(year,month,0)).getUTCDate();
 };
 const {start_date:start,end_date:end,current}=entry;
 return !valid(start)||!valid(end)||Boolean(current&&end)||Boolean(start&&end&&start.slice(0,Math.min(start.length,end.length))>end.slice(0,Math.min(start.length,end.length)));
}
export function ProfessionalProfileForm({locale,photoBinding,loadSourcingPreview,sourcingEnabled=false,values,step,categories,editing,documentEditSeparate=false,existingCV,busy,frozen,confirmed,setConfirmed,setStep,change,save,finish,upload,photo,uploadPhoto,removePhoto,loadPhoto,suggestTitles,onHistoryEditingChange}:Props){
 const t=candidateCopy[locale],u=candidateUX[locale],c=(key:Parameters<typeof formText>[1])=>formText(locale,key);
 const form=useRef<HTMLFormElement>(null),fileInput=useRef<HTMLInputElement>(null);
 const [errors,setErrors]=useState<string[]>([]),[returning,setReturning]=useState(false),[optional,setOptional]=useState(false),[fileError,setFileError]=useState('');
 const [historyError,setHistoryError]=useState<'historyIncomplete'|'historyDateInvalid'|'historyConflict'|null>(null);
 const [experienceEditing,setExperienceEditing]=useState(false),[educationEditing,setEducationEditing]=useState(false);
 useEffect(()=>{onHistoryEditingChange?.(experienceEditing||educationEditing);},[experienceEditing,educationEditing,onHistoryEditingChange]);
 useEffect(()=>()=>onHistoryEditingChange?.(false),[onHistoryEditingChange]);
 const [uploading,setUploading]=useState(false),uploadLock=useRef(false);
 const [titleQuery,setTitleQuery]=useState(''),[suggestionState,setSuggestionState]=useState<{category:string;query:string;items:string[];status:'ready'|'loading'|'error'}|null>(null);
 const [photoPreview,setPhotoPreview]=useState<{ref:string;url:string;loader:Props['loadPhoto']}|null>(null),[photoFailed,setPhotoFailed]=useState(false),[photoRetry,setPhotoRetry]=useState(0),[photoError,setPhotoError]=useState('');
 const category=values.primary_category||'',photoRef=photo?.asset_ref;
 useEffect(()=>{
  if(!category||!suggestTitles)return;
  const controller=new AbortController();
  const timer=setTimeout(()=>{
   setSuggestionState({category,query:titleQuery,items:[],status:'loading'});
   void suggestTitles(category,titleQuery.slice(0,80),controller.signal).then(items=>{if(!controller.signal.aborted)setSuggestionState({category,query:titleQuery,items,status:'ready'});}).catch(()=>{if(!controller.signal.aborted)setSuggestionState({category,query:titleQuery,items:[],status:'error'});});
  },250);
  return()=>{clearTimeout(timer);controller.abort();};
 },[category,titleQuery,suggestTitles]);
 useEffect(()=>{
  if(!photoRef||!loadPhoto)return;
  const controller=new AbortController();let objectUrl:string|undefined;
  void loadPhoto(photoRef,controller.signal).then(blob=>{
   if(controller.signal.aborted)return;objectUrl=URL.createObjectURL(blob);setPhotoPreview({ref:photoRef,url:objectUrl,loader:loadPhoto});setPhotoFailed(false);
  }).catch(()=>{if(!controller.signal.aborted)setPhotoFailed(true);});
  return()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[photoRef,photoRetry,loadPhoto]);
 const [destination,setDestination]=useState<PhotoDestination>();
 const [replacement,setReplacement]=useState<PhotoDestination>();
 const shownPhoto=photoPreview&&photoPreview.ref===photoRef&&photoPreview.loader===loadPhoto?photoPreview.url:null;
 const suggestions=suggestionState?.category===category&&suggestionState.query===titleQuery?suggestionState:null;
 const title=(field:string)=>t.fields[field as keyof typeof t.fields]||field;
 const missing=(keys:string[])=>keys.filter(key=>!values[key]?.trim());
 const choices=split(values.work_types);
 const schedules=Object.values(candidateUX).flatMap(copy=>copy.contracts.slice(0,2));
 const contracts=[...new Set([...u.contracts,...choices])];
 const attached=Boolean(values.cv_asset_ref||existingCV&&values.cv_choice!=='2');
 const history=(key:'experience_entries'|'education_entries')=>{try{const result=JSON.parse(values[key]||'[]');return Array.isArray(result)?result:[];}catch{return [];}};
 const experienceEntries=history('experience_entries');
 const educationEntries=history('education_entries');
 const requiredExperienceFields=values.no_experience==='true'||experienceEntries.length>0?['skills','description']:experienceFields;
 const invalid=missing([...candidateSearchFields,...requiredExperienceFields]);
 const draftHistoryProblem=experienceEntries.some((entry:HistoryEntry)=>invalidHistoryDates(entry))||educationEntries.some((entry:HistoryEntry)=>invalidHistoryDates(entry))?'historyDateInvalid':values.no_experience==='true'&&experienceEntries.length>0?'historyConflict':null;
 const invalidHistory=Boolean(draftHistoryProblem)||experienceEntries.some((entry:HistoryEntry)=>!entry.title?.trim())||educationEntries.some((entry:HistoryEntry)=>!entry.institution?.trim()||!entry.qualification?.trim());
 const historySummary=(key:'experience_entries'|'education_entries')=>history(key).map((entry:{title?:string;organization?:string;qualification?:string;institution?:string;start_date?:string;end_date?:string;current?:boolean})=>[entry.title||entry.qualification,entry.organization||entry.institution,[entry.start_date,entry.current?'…':entry.end_date].filter(Boolean).join(' – ')].filter(Boolean).join(' · ')).join('\n');
 const filename=values.cv_filename||t.uploaded;
 const unavailable=busy||uploading||frozen;
 const offerChoices=sourcingEnabled&&!editing;
 const consentText=sourcingCopy[locale];
 const [sourcing,setSourcing]=useState<SourcingChoices>({search_visible:false,allow_invitations:false});
 const [preview,setPreview]=useState<{load:Props['loadSourcingPreview'];profile:RecruiterProjection|null}|null>(null);
 const [previewRetry,setPreviewRetry]=useState(0);
 const previewRequired=step===2&&offerChoices&&sourcing.search_visible&&!frozen;
 const currentPreview=preview&&preview.load===loadSourcingPreview?preview.profile:undefined;
 useEffect(()=>{
  if(!previewRequired||!loadSourcingPreview)return;
  const controller=new AbortController();
  const resolve=(profile:RecruiterProjection|null)=>{
   if(!controller.signal.aborted)setPreview({load:loadSourcingPreview,profile});
  };
  void loadSourcingPreview(controller.signal).then(resolve,()=>resolve(null));
  return()=>controller.abort();
 },[previewRequired,loadSourcingPreview,previewRetry]);
 function changeChoices(next:SourcingChoices){
  setConfirmed(false);
  if(!next.search_visible)setPreview(null);
  setSourcing(next);
 }
 function go(next:number){
  if(step===2&&next!==2){setDestination(undefined);setReplacement(undefined);}
  setErrors([]);setHistoryError(null);setStep(next);requestAnimationFrame(()=>form.current?.querySelector<HTMLElement>('h2')?.focus());}
 function edit(next:number,target?:'details'|'cv'){
  setReturning(true);setOptional(target==='details');go(next);
  if(target)requestAnimationFrame(()=>target==='cv'?fileInput.current?.focus():form.current?.querySelector<HTMLElement>('details summary')?.focus());
 }
 const selectedCopy=destination&&destination.source===photoRef&&destination.binding===photoBinding&&shownPhoto?destination:undefined;
 const needsConfirmation=!!selectedCopy?.avatar&&replacement!==selectedCopy;
 function advance(){
  if(step===2){if(!invalid.length&&!invalidHistory&&(editing||confirmed)&&(!previewRequired||currentPreview)){if(!needsConfirmation)finish(offerChoices?sourcing:undefined,selectedCopy);}return;}
  if(step===1&&(experienceEditing||educationEditing)){setHistoryError('historyIncomplete');form.current?.querySelector<HTMLElement>('.professional-history-list')?.focus();return;}
  if(step===1&&invalidHistory){setHistoryError(draftHistoryProblem||'historyIncomplete');form.current?.querySelector<HTMLElement>('.professional-history-list')?.focus();return;}
  const incomplete=missing(step===0?candidateSearchFields:requiredExperienceFields);
  if(incomplete.length){setErrors(incomplete);form.current?.querySelector<HTMLElement>('[data-field="'+incomplete[0]+'"] button,[data-field="'+incomplete[0]+'"] input,[data-field="'+incomplete[0]+'"] textarea')?.focus();return;}
  go(returning?2:step+1);setReturning(false);
 }
 function saveDraft(){
  if(step===1&&(experienceEditing||educationEditing)){setHistoryError('historyIncomplete');form.current?.querySelector<HTMLElement>('.professional-history-list')?.focus();return;}
  if(draftHistoryProblem){setHistoryError(draftHistoryProblem);setStep(1);requestAnimationFrame(()=>form.current?.querySelector<HTMLElement>('.professional-history-list')?.focus());return;}
  save();
 }
 function field(key:string){
  const value=values[key]||'',required=[...candidateSearchFields,...requiredExperienceFields].includes(key),name=title(key);
  const error=errors.includes(key)&&!value.trim();
  let control;
  if(['primary_category','experience_level','availability'].includes(key)){
   const items=key==='primary_category'?categories.map(item=>({value:item.id,label:item.label})):(key==='availability'?u.availability:u.experience).map(item=>({value:item,label:item}));
   if(value&&!items.some(item=>item.value===value))items.push({value,label:value});
   control=<CandidateSelector label={name} value={value} options={items} prompt={c(key==='primary_category'?'sector':key==='availability'?'availability':'level')} onChange={v=>{if(key==='primary_category')setTitleQuery('');change(key,v);}} invalid={error}/>;
  }else if(['desired_titles','skills','languages'].includes(key)){
   control=<><CandidateChips key={key==='desired_titles'?category:key} label={name} value={value} onChange={v=>change(key,v)} required={required} max={key==='desired_titles'?3:20} add={u.add} remove={u.removeItem} hint={key==='desired_titles'?c('roles'):undefined} placeholder={key==='skills'?c('skill'):undefined} suggestions={key==='desired_titles'?suggestions?.items:undefined} onQueryChange={key==='desired_titles'?setTitleQuery:undefined}/>{key==='desired_titles'&&category&&<small role="status">{suggestions?.status==='error'?c('suggestionsUnavailable'):suggestions?.status==='loading'?c('suggestionsLoading'):c('suggestedTitles')}</small>}</>;
  }else if(key==='work_types'){
   control=<fieldset className="work-types"><legend>{name} *</legend><div>{[true,false].map(schedule=><div key={String(schedule)}><strong>{c(schedule?'schedule':'contract')}</strong>{contracts.filter(option=>schedules.includes(option)===schedule).map(option=><label key={option}><input type="checkbox" checked={choices.includes(option)} onChange={e=>change(key,(e.target.checked?[...choices,option]:choices.filter(item=>item!==option)).join(', '))}/>{option}</label>)}</div>)}</div></fieldset>;
  }else{
   control=key==='description'?<><small>{c('intro')}</small><TextEditor locale={locale} label={name+(required?' *':'')} count italicMarker="*" maxLength={2000} value={value} disabled={unavailable} onValue={next=>change(key,next)}/></>:<label><span>{name}{required?' *':''}</span><input type={key==='social_link'?'url':'text'} required={required} maxLength={2000} value={value} onChange={e=>change(key,e.target.value)}/></label>;
  }
  return <div key={key} data-field={key} className={['description','work_types','desired_titles','availability'].includes(key)?'candidate-wide':''}>{control}{error&&<small role="alert">{c('required')} · {name}</small>}</div>;
 }
 function reviewRow(key:string,value:string,name=title(key)){return value&&<div key={key} className={key==='description'?'review-introduction':''}><dt>{name}</dt><dd>{value}</dd></div>;}
 const groups=[t.steps[0],t.steps[1],u.reviewGroups[2]];
 return <div className="candidate-wizard-layout professional-wizard">
  <div>
   <div className="professional-progress" role="progressbar" aria-label={t.title} aria-valuemin={1} aria-valuemax={3} aria-valuenow={step+1} aria-valuetext={t.steps[step]}>
    {c('step')} {step+1} {c('of')} 3
    <div aria-hidden="true">{t.steps.map((name,index)=><span key={name} data-complete={index<=step}/>)}</div>
   </div>
  <form inert={busy||uploading} noValidate ref={form} className="candidate-form" onSubmit={e=>{e.preventDefault();if(!busy&&!uploading)advance();}}>
   <h2 tabIndex={-1}>{step===0?c('question'):step===1?groups[1]:t.review}</h2>
   {step<2?<><div className="candidate-fields">{(step===0?['primary_category','city','desired_titles','work_types','availability']:experienceFields).map(field)}</div>
    {step===0&&<div className="candidate-alert-choice"><label className="candidate-checkbox"><input type="checkbox" checked={values.job_alerts_enabled==='true'} onChange={e=>change('job_alerts_enabled',String(e.target.checked))}/>{c('alerts')}</label><p>{c('alertsHelp')}</p><p>{offerChoices?consentText.later:candidateWorkspaceCopy[locale].privacy}</p></div>}
    {step===1&&<><div className="professional-history-list" tabIndex={-1}><label className="professional-history-no-experience"><input type="checkbox" checked={values.no_experience==='true'} disabled={unavailable||experienceEntries.length>0} onChange={event=>change('no_experience',String(event.target.checked))}/><span><strong>{c('noExperience')}</strong><small>{c('noExperienceHelp')}</small></span></label><ProfessionalHistoryEditor locale={locale} kind="experience" value={values.experience_entries||'[]'} disabled={unavailable} onEditingChange={setExperienceEditing} onChange={value=>{if(values.no_experience==='true')change('no_experience','false');change('experience_entries',value);}}/><ProfessionalHistoryEditor locale={locale} kind="education" value={values.education_entries||'[]'} disabled={unavailable} onEditingChange={setEducationEditing} onChange={value=>change('education_entries',value)}/>{historyError&&<p role="alert">{c(historyError)}</p>}</div><details className="candidate-optional" open={optional} onToggle={e=>setOptional(e.currentTarget.open)}><summary>{c('optional')}</summary><div className="candidate-fields">{candidateOptionalFields.map(field)}</div></details>
     {uploadPhoto&&<fieldset className="candidate-photo"><legend>{c('photo')}</legend><p>{c('photoHelp')}</p>{shownPhoto&&<Image unoptimized src={shownPhoto} width={96} height={96} alt={c('photo')}/>}{photoRef&&photoFailed&&<p role="alert">{c('photoUnavailable')} <button type="button" disabled={unavailable} onClick={()=>{setPhotoFailed(false);setPhotoRetry(n=>n+1);}}>{t.reload}</button></p>}
      {photoBinding&&<CandidateAccountPhoto key={photoBinding+":"+photoRef} binding={photoBinding} photoRef={shownPhoto?photoRef:undefined} choice={selectedCopy} chooseDestination={setDestination} locale={locale} disabled={unavailable} upload={uploadPhoto} error={t.error}/>}
      <label className="candidate-upload">{photoRef?c('replace'):c('addPhoto')}<input aria-label={photoRef?`${c('replace')} · ${c('photo')}`:c('addPhoto')} type="file" accept="image/jpeg,image/png,image/webp" disabled={unavailable} onChange={async e=>{
       const file=e.target.files?.[0];e.target.value='';if(!file||uploadLock.current)return;uploadLock.current=true;setUploading(true);setPhotoError('');
       try{await uploadPhoto(file);}catch(error){setPhotoError(error instanceof Error?error.message:t.error);}finally{uploadLock.current=false;setUploading(false);}
      }}/></label>{photoRef&&removePhoto&&<button type="button" disabled={unavailable} onClick={async()=>{if(uploadLock.current)return;uploadLock.current=true;setUploading(true);setPhotoError('');try{await removePhoto();}catch(error){setPhotoError(error instanceof Error?error.message:t.error);}finally{uploadLock.current=false;setUploading(false);}}}>{c('removePhoto')}</button>}{photoError&&<p role="alert">{photoError}</p>}</fieldset>}
     {documentEditSeparate?<p className="candidate-notice">{c('cvEditSeparate')}</p>:<fieldset><legend>CV</legend><p>{c('pdf')}</p>{attached&&<p>{filename}</p>}
      <label className="candidate-upload">{attached?c('replace'):c('upload')}<input ref={fileInput} aria-label={attached?c('replace'):c('upload')} type="file" accept="application/pdf" disabled={unavailable} onChange={async e=>{
       const file=e.target.files?.[0];e.target.value='';if(!file||uploadLock.current)return;
       uploadLock.current=true;setUploading(true);setFileError('');
       try{await upload(file);}catch(error){setFileError(error instanceof Error?error.message:t.error);}finally{uploadLock.current=false;setUploading(false);}
      }}/></label>{(attached||values.cv_choice==='1')&&<button type="button" disabled={unavailable} onClick={()=>{change('cv_asset_ref','');change('cv_filename','');change('cv_choice','2');setFileError('');}}>{attached?u.removeItem:t.noCV}</button>}{fileError&&<p role="alert">{fileError}</p>}</fieldset>}</>}
   </>:<>{groups.map((name,index)=><section className="candidate-review-group" key={name}><header><h3>{name}</h3><button type="button" disabled={unavailable} onClick={()=>edit(index===0?0:1,index===2?'details':undefined)}>{c((['editSearch','editExperience','editDetails'] as const)[index])}</button></header>
   <dl className="candidate-review">{index===0?<>{reviewRow('primary_category',categories.find(cat=>cat.id===values.primary_category)?.label||values.primary_category)}{['desired_titles','city'].map(key=>reviewRow(key,values[key]))}{[true,false].map(schedule=>reviewRow(String(schedule),choices.filter(option=>schedules.includes(option)===schedule).join(', '),c(schedule?'schedule':'contract')))}{reviewRow('availability',values.availability)}{reviewRow('job_alerts_enabled',c(values.job_alerts_enabled==='true'?'alertsOn':'alertsOff'),c('alerts'))}</>:index===1?<>{experienceFields.map(key=>reviewRow(key,values[key]))}{values.no_experience==='true'&&reviewRow('no_experience',c('noExperience'))}{reviewRow('experience_entries',historySummary('experience_entries'),c('historyExperience'))}{reviewRow('education_entries',historySummary('education_entries'),c('historyEducation'))}</>:<>{candidateOptionalFields.map(key=>reviewRow(key,values[key]))}<div><dt>{c('photo')}</dt><dd>{shownPhoto?<Image unoptimized src={shownPhoto} width={80} height={80} alt={c('photo')}/>:photoRef?c('photo'):c('noPhoto')}</dd></div><div><dt>CV</dt><dd>{attached?filename:documentEditSeparate?c('cvEditSeparate'):<>{c('noFile')} <button type="button" disabled={unavailable} onClick={()=>edit(1,'cv')}>{c('upload')}</button></>}</dd></div></>}</dl></section>)}
   {selectedCopy&&shownPhoto&&<section className="candidate-copy-option">
    <Image unoptimized src={shownPhoto} alt={c('photo')} width={64} height={64}/>
    <label className="candidate-checkbox"><input type="checkbox" checked disabled={unavailable} onChange={()=>setDestination(undefined)}/>{destinationCopy[locale][0]}</label>
    <p>{selectedCopy.name} · {destinationCopy[locale][1]}</p>
    {selectedCopy.avatar&&<label className="candidate-checkbox"><input type="checkbox" checked={!needsConfirmation} disabled={unavailable}
     onChange={event=>setReplacement(event.target.checked?selectedCopy:undefined)}/>{destinationCopy[locale][2]}</label>}
   </section>}
   {offerChoices?<fieldset className="candidate-sourcing">
    <legend>{consentText.title}</legend>
    <label className="candidate-privacy-toggle"><span>{consentText.search}<small>{consentText.searchHelp}</small></span>
     <input type="checkbox" role="switch" aria-label={consentText.search} disabled={unavailable} checked={sourcing.search_visible} onChange={event=>changeChoices({search_visible:event.target.checked,allow_invitations:false})}/>
    </label>
    <label className="candidate-privacy-toggle"><span>{consentText.invite}<small id="invitation-prerequisite">{sourcing.search_visible?consentText.inviteHelp:consentText.prerequisite}</small></span>
     <input type="checkbox" role="switch" aria-label={consentText.invite} aria-describedby="invitation-prerequisite" disabled={unavailable||!sourcing.search_visible} checked={sourcing.allow_invitations} onChange={event=>changeChoices({...sourcing,allow_invitations:event.target.checked})}/>
    </label>
    {sourcing.search_visible&&(currentPreview?<CandidateRecruiterPreview locale={locale} profile={currentPreview}/>:currentPreview===null?<p role="alert">{t.error} <button type="button" onClick={()=>{setPreview(null);setPreviewRetry(n=>n+1)}}>{t.reload}</button></p>:!frozen&&<p role="status">{t.loading}</p>)}
    <p>{consentText.privacy}</p>
    <a href="#candidate-blocked-organizations">{consentText.blocked}</a>
   </fieldset>:<p className="candidate-notice">{t.privacy}</p>}{!editing&&<label className="candidate-checkbox"><input type="checkbox" checked={confirmed} disabled={unavailable||(previewRequired&&!currentPreview)} onChange={e=>setConfirmed(e.target.checked)}/>{offerChoices?consentText.confirm:t.confirm}</label>}</>}
   <div className="candidate-actions">{step>0&&<button type="button" disabled={unavailable} onClick={()=>{if(step===1&&(experienceEditing||educationEditing)){setHistoryError('historyIncomplete');form.current?.querySelector<HTMLElement>('.professional-history-list')?.focus();return;}setReturning(false);go(step-1);}}>{t.back}</button>}<button type="button" disabled={unavailable} onClick={saveDraft}>{t.save}</button><button className="button-primary" disabled={busy||uploading||(previewRequired&&!currentPreview)||step===2&&(needsConfirmation||invalid.length>0||invalidHistory||!editing&&!confirmed)}>{step===2?(editing?t.update:offerChoices?consentText.create:t.create):returning?c('backReview'):step===1?c('check'):t.next}</button></div>
  </form></div></div>;
}

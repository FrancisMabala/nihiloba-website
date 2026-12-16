'use client';

import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {candidateDocumentCopy} from '../../lib/candidate-document-copy';
import {candidateLibraryCopy} from '../../lib/candidate-library-copy';
import {TextEditor} from '../../lib/text-editor-v1';
import {editorWords,printWords} from '../../lib/document-editor-copy';
import {useWorkDraft,leaveWork,WenzeLeaveDialog} from '../../lib/wenze-work';
import {OfferText} from './offer-text';
import {ProfessionalHistoryEditor} from './professional-history-editor';
import {CandidateDocumentLibrary} from './candidate-document-library';
import {useConfirmation} from './confirmation-dialog';
import './candidate-document-workspace.css';

type Locale=keyof typeof candidateDocumentCopy;
type Kind='cv'|'cover_letter';
type Values=Record<string,unknown>;
type DocumentSummary={reference:string;kind:Kind;name:string;revision:number;is_default:boolean;updated_at:string};
type DocumentDetail=DocumentSummary&{values:Values;has_photo?:boolean;photo_jpeg?:string;photo_upload_enabled?:boolean;versions:{reference:string;revision:number;created_at:string;asset_ref:string|null}[];versions_has_more?:boolean};
type Props={locale:Locale;binding:string;onUnauthorized:()=>void;surface?:'builder'|'library'|'all'};
const photoLabels={
 fr:['Ajouter une photo','Changer la photo','Retirer la photo','Les versions déjà enregistrées garderont cette photo.'],
 en:['Add a photo','Change photo','Remove photo','Previously saved versions will keep this photo.'],
 ln:['Bakisa fɔtɔ','Bongola fɔtɔ','Longola fɔtɔ','Baversio oyo obombá liboso ekobatela fɔtɔ oyo.'],
 sw:['Ongeza picha','Badilisha picha','Ondoa picha','Matoleo yaliyohifadhiwa awali yatabaki na picha hii.'],
} as const;
async function documentPhoto(file:File){
 if(!file.size||file.size>5242880||!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error();
 const bitmap=await createImageBitmap(file);
 try{
  const canvas=document.createElement('canvas'),scale=Math.min(1,192/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  const ctx=canvas.getContext('2d');
  if(!ctx||Math.min(canvas.width,canvas.height)<32)throw Error();
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const quality of [.86,.7,.5]){
   const jpeg=canvas.toDataURL('image/jpeg',quality).split(',')[1];
   if(jpeg?.startsWith('/9j/')&&jpeg.length<=36000)return jpeg;
  }
  throw Error();
 }finally{bitmap.close();}
}
const templates=['classic','modern','elegant'] as const;
const fields=['personal_name','email','phone','city'] as const;
const listFields=['skills','languages','certifications'] as const;
const text=(value:unknown)=>typeof value==='string'?value:'';
const items=(value:unknown)=>Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'):[];
const entries=(value:unknown)=>Array.isArray(value)?value.filter((item):item is Record<string,unknown>=>Boolean(item&&typeof item==='object')):[];

// Keep legacy/custom colours legible using the PDF exporter's tinted-panel contrast rule.
function printPalette(hex:string){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 const panel=rgb.map(channel=>.9+.1*channel);
 const luminance=(channels:number[])=>channels.reduce((sum,c,i)=>
  sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
 let ink=rgb;
 while((luminance(panel)+.05)/(luminance(ink)+.05)<4.5)ink=ink.map(c=>.8*c);
 const css=(channels:number[])=>'rgb('+channels.map(c=>Math.round(c*255)).join(', ')+')';
 return {'--document-accent':css(ink),'--document-panel':css(panel)} as React.CSSProperties;
}

const pageControls={
 fr:['Page précédente','Page suivante','Agrandir'],en:['Previous page','Next page','Zoom in'],
 ln:['Lokasa ya liboso','Lokasa elandi','Kokómisa monene'],sw:['Ukurasa uliopita','Ukurasa unaofuata','Kuza'],
};

function DocumentPreview({locale,language,color,template,children}:{
 locale:Locale;language:Locale;color:string;template:string;children:React.ReactNode;
}){
 const paper=useRef<HTMLElement>(null);
 const [zoom,setZoom]=useState(false);
 const [position,setPosition]=useState({page:0,total:1});
 const {page,total}=position;
 useLayoutEffect(()=>{
  const sheet=paper.current;
  if(!sheet)return;
  // CSS columns fragment the original selectable text. Each track advances by its own width.
  function measure(){
   if(!sheet?.clientWidth)return;
   const scale=sheet.getBoundingClientRect().width/(210*96/25.4);
   sheet.style.setProperty('--paper-scale',String(scale));
   const tracks=Array.from(sheet.querySelectorAll<HTMLElement>('.doc-columns>div'));
   // A narrow gutter prevents fractional pixels from exposing adjacent columns.
   const layout=tracks.map(track=>{
    const gap=parseFloat(getComputedStyle(track).columnGap);
    const step=track.getBoundingClientRect().width/scale+gap;
    return {track,step,pages:Math.round((track.scrollWidth+gap)/step)};
   });
   const count=Math.max(1,...layout.map(item=>item.pages));
   const current=Math.min(page,count-1);
   for(const {track,step,pages} of layout){
    track.style.visibility=current>=pages?'hidden':'visible';
    track.scrollLeft=current*step;
   }
   if(current!==page||count!==total)setPosition({page:current,total:count});
  }
  measure();
  const observer=new ResizeObserver(measure);
  observer.observe(sheet);
  document.fonts.addEventListener('loadingdone',measure);
  return ()=>{observer.disconnect();document.fonts.removeEventListener('loadingdone',measure);};
 },[children,page,total]);
 function move(next:number){
  setPosition({page:next,total});
  const viewport=paper.current?.parentElement;
  if(viewport){
   viewport.scrollTo({left:0});
   viewport.parentElement?.scrollTo({top:0});
  }
 }
 return <div className="candidate-document-preview">
  <div className="doc-page-controls">
   {total>1&&<>
   <button type="button" aria-label={pageControls[locale][0]} disabled={page===0} onClick={()=>move(page-1)}>←</button>
   <output aria-live="polite">{page+1} / {total}</output>
   <button type="button" aria-label={pageControls[locale][1]} disabled={page===total-1} onClick={()=>move(page+1)}>→</button>
   </>}
   <button type="button" aria-label={pageControls[locale][2]} aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?'−':'+'}</button>
  </div>
  <div className="doc-page-window" data-zoom={zoom} tabIndex={zoom?0:undefined} role="region" aria-label={candidateDocumentCopy[locale].preview}>
  <article ref={paper} className="candidate-document-paper" lang={language} style={printPalette(color)} data-template={template}>{children}</article></div>
 </div>;
}

export function CandidateDocumentWorkspace(props:Props){
 return <BoundDocuments key={props.binding} {...props}/>;
}
function BoundDocuments({locale,binding,onUnauthorized,surface='all'}:Props){
 const t=candidateDocumentCopy[locale],w=editorWords[locale];
 const [documents,setDocuments]=useState<DocumentSummary[]|null>(null),[selected,setSelected]=useState<DocumentDetail|null>(null),[values,setValues]=useState<Values>({}),[mode,setMode]=useState<'edit'|'templates'|'preview'>('edit');
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[notice,setNotice]=useState(''),[dirty,setDirty]=useState(false),[prefill,setPrefill]=useState<Values|null>(null),[hasMore,setHasMore]=useState(false);
 const [libraryRevision,setLibraryRevision]=useState(0);
 const [reviewing,setReviewing]=useState(false);
 const [saving,setSaving]=useState(false),[saveIssue,setSaveIssue]=useState<'failed'|'conflict'|null>(null);
 const [experience,setExperience]=useState(false),[education,setEducation]=useState(false);
 const editing=experience||education,blocked=busy||saving||editing||dirty;
 const menu=useRef<HTMLDetailsElement>(null);
 const writing=useRef(false),changes=useRef(0),session=useRef(0);
 useWorkDraft(dirty||editing,w.pending);
 const alive=useRef(true),createKeys=useRef<Partial<Record<Kind,string>>>({});
 const {request:confirm,confirmation}=useConfirmation(locale);
 const lifetime=useRef<AbortController|null>(null);
 const urls=useRef(new Set<string>());
 useLayoutEffect(()=>{
  const controller=new AbortController(),owned=urls.current;
  lifetime.current=controller;alive.current=true;
  return()=>{alive.current=false;controller.abort();owned.forEach(url=>URL.revokeObjectURL(url));owned.clear();};
 },[]);
 const privateFetch=useCallback(async(url:string,options:RequestInit)=>{
  const controller=lifetime.current;
  if(!controller||controller.signal.aborted)throw Error();
  const response=await fetch(url,{...options,signal:AbortSignal.any([controller.signal,AbortSignal.timeout(25000)])});
  if(!alive.current||controller.signal.aborted)throw Error();
  if(response.status===401){onUnauthorized();throw Error();}
  return response;
 },[onUnauthorized]);
 useEffect(()=>{
  const dismiss=(event:Event)=>{if(menu.current?.open&&!menu.current.contains(event.target as Node))menu.current.open=false;};
  document.addEventListener('pointerdown',dismiss);document.addEventListener('focusin',dismiss);
  return()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('focusin',dismiss);};
 },[]);
 const api=useCallback(async(path='',body?:object,query:Record<string,string>={})=>{
  const response=await privateFetch(`/api/shida/personal/candidate-documents${path}/?${new URLSearchParams({language:locale,...query})}`,{method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',headers:{'X-Shida-Session':binding,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  if(!response.ok)throw Error(String(response.status));
  return response.json();
 },[binding,locale,privateFetch]);
 const load=useCallback(async(offset=0)=>{try{const result=await api('',undefined,{offset:String(offset)}) as {documents:DocumentSummary[];has_more:boolean};if(alive.current){setDocuments(previous=>offset?[...(previous??[]),...result.documents]:result.documents);setHasMore(result.has_more);setError(false);}}catch{if(alive.current)setError(true);}},[api]);
 useEffect(()=>{if(surface==='library')return;let active=true;void api('',undefined,{offset:'0'}).then((result:{documents:DocumentSummary[];has_more:boolean})=>{if(active){setDocuments(result.documents);setHasMore(result.has_more);setError(false);}}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[api,surface]);
 async function run(action:()=>Promise<void>){if(busy)return;setBusy(true);setError(false);setNotice('');try{await action();}catch{if(alive.current)setError(true);}finally{if(alive.current)setBusy(false);}}
 function open(document:DocumentDetail){if(!alive.current)return;session.current++;setExperience(false);setEducation(false);setSaveIssue(null);setPrefill(null);if(document.reference!==selected?.reference)setMode('edit');setSelected(document);setValues(document.values);setDirty(false);}
 async function openReference(reference:string){open(await api('/'+encodeURIComponent(reference)) as DocumentDetail);}
 async function moreVersions(){if(!selected)return;await run(async()=>{const result=await api('/'+encodeURIComponent(selected.reference),undefined,{versions_offset:String(selected.versions.length)}) as DocumentDetail;setSelected(previous=>previous&&previous.reference===result.reference?{...previous,versions:[...previous.versions,...result.versions],versions_has_more:result.versions_has_more}:previous);});}
 function change(key:string,value:unknown){
  changes.current++;setNotice('');setValues(previous=>({...previous,[key]:value}));setDirty(true);
 }
 async function reviewProfile(){
  setReviewing(true);
  await run(async()=>{
   const response=await privateFetch(`/api/shida/personal/candidate/?language=${locale}`,{credentials:'same-origin',cache:'no-store',headers:{'X-Shida-Session':binding}});
   if(!response.ok)throw Error();
   const data=await response.json();if(!alive.current)return;
   const profile=data.profiles?.find((item:Values)=>item.type==='professional'&&item.archived===false)?.values;
   if(!profile){setNotice(w.missing);return;}
   const source:Values={city:text(profile.city).slice(0,120),summary:text(profile.description).slice(0,2000),legacy_education:text(profile.education).slice(0,2000)};
   for(const key of listFields)source[key]=items(profile[key]).slice(0,20).map(value=>value.slice(0,120));
   for(const key of ['experience_entries','education_entries'])source[key]=entries(profile[key]).slice(0,10).map(row=>Object.fromEntries(Object.entries(row).filter(([field])=>['organization','institution','title','qualification','description','start_date','end_date','current'].includes(field))));
   setPrefill(source);
  });setReviewing(false);
 }
 async function create(kind:Kind){if(selected)return;await run(async()=>{
  createKeys.current[kind]??=crypto.randomUUID();
  const imported=kind==='cv'?prefill:{city:prefill?.city};
  const created=await api('',{action:'create',kind,operation_key:createKeys.current[kind],import_profile:false,values:{...imported,name:kind==='cv'?t.cv:t.letter,locale,template:'classic',color:'#164536'}}) as DocumentDetail;
  delete createKeys.current[kind];open(created);await load();
 });}
 const save=useCallback(async()=>{
  if(!selected||!dirty||busy||writing.current||saveIssue==='conflict')return false;
  const revision=changes.current,token=session.current;
  writing.current=true;setSaving(true);setSaveIssue(null);
  try{
   const result=await api('',{action:'save',reference:selected.reference,expected_revision:selected.revision,values}) as DocumentDetail;
   if(!alive.current||session.current!==token)return false;
   if(result.reference!==selected.reference||!Number.isInteger(result.revision)||result.revision<selected.revision)throw Error();
   setSelected(result);
   setDocuments(rows=>rows?.map(row=>row.reference===result.reference?{...row,name:result.name,updated_at:result.updated_at,revision:result.revision}:row)??null);
   if(changes.current!==revision)return false;
   setDirty(false);setNotice(t.saved);return true;
  }catch(reason){
   if(alive.current&&session.current===token)setSaveIssue(reason instanceof Error&&reason.message==='409'?'conflict':'failed');
   return false;
  }finally{writing.current=false;if(alive.current&&session.current===token)setSaving(false);}
 },[selected,dirty,busy,saveIssue,api,values,t.saved]);
 useEffect(()=>{
  if(!dirty||busy||saving||saveIssue||!selected)return;
  const timer=setTimeout(()=>void save(),1400);
  return()=>clearTimeout(timer);
 },[dirty,busy,saving,saveIssue,selected,save]);
 async function back(){
  if(writing.current||busy||!(await leaveWork()))return;
  session.current++;setSelected(null);setValues({});setExperience(false);setEducation(false);setSaveIssue(null);setDirty(false);setNotice('');
 }
 const photoInput=useRef<HTMLInputElement>(null);
 const [addPhoto,replacePhoto,removePhoto,retainPhoto]=photoLabels[locale];
 const photo=selected?.has_photo&&selected.photo_jpeg?.startsWith('/9j/')?'data:image/jpeg;base64,'+selected.photo_jpeg:null;
 async function changePhoto(file:File|null){
  if(!selected||blocked||writing.current||(file&&!selected.photo_upload_enabled))return;
  const token=session.current,controller=lifetime.current;
  setBusy(true);setError(false);setNotice('');
  try{
   const values=file?{jpeg:await documentPhoto(file)}:{};
   if(controller?.signal.aborted||token!==session.current||!alive.current)return;
   const result=await api('',{action:file?'add_photo':'remove_photo',reference:selected.reference,expected_revision:selected.revision,values}) as DocumentDetail;
   if(token!==session.current||!alive.current)return;
   if(result.reference!==selected.reference||!!result.has_photo!==!!file||result.revision<selected.revision)throw Error();
   // Photo commands never replace the text being edited during the upload.
   setSelected(result);await load();
  }catch(error){
   if(alive.current&&token===session.current){
    if(error instanceof Error&&error.message==='409')setSaveIssue('conflict');
    else setError(true);
    if(!file)throw error;
   }
  }finally{if(alive.current)setBusy(false);}
 }
 async function command(action:'duplicate'|'snapshot'|'set_default'|'archive'){
  if(!selected)return;
  await run(async()=>{const result=await api('',{action,reference:selected.reference,expected_revision:selected.revision,...(action==='duplicate'?{operation_key:crypto.randomUUID()}: {})}) as DocumentDetail;
   if(action==='archive'){setSelected(null);setValues({});}else open(result);
   setNotice(action==='snapshot'?t.version:t.saved);await load();
  });
 }
 async function download(version?:string){if(!selected||dirty)return;await run(async()=>{
  const query=new URLSearchParams({language:locale,...(version?{version}:{})});
  const response=await privateFetch(`/api/shida/personal/candidate-documents/${encodeURIComponent(selected.reference)}/pdf?${query}`,{credentials:'same-origin',cache:'no-store',headers:{'X-Shida-Session':binding}});
  if(!response.ok||response.headers.get('content-type')?.split(';')[0]!=='application/pdf')throw Error();
  const blob=await response.blob();if(!alive.current||lifetime.current?.signal.aborted)return;if(!blob.size||blob.size>10*1024*1024)throw Error();
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`${(text(values.name)||selected.name||'SHIDA').replace(/[^\p{L}\p{N}._-]+/gu,'-').slice(0,80)}.pdf`;
  urls.current.add(url);document.body.append(link);link.click();link.remove();setTimeout(()=>{if(urls.current.delete(url))URL.revokeObjectURL(url);},60000);
 });}
 async function keepVersion(version:string){if(!selected||dirty)return;await run(async()=>{
  const response=await privateFetch(`/api/shida/personal/candidate-document-library?language=${locale}`,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'X-Shida-Session':binding,'Content-Type':'application/json'},body:JSON.stringify({action:'save_generated',document_reference:selected.reference,version_reference:version,operation_key:crypto.randomUUID()})});
  if(!response.ok)throw Error();
  setLibraryRevision(value=>value+1);setNotice(candidateLibraryCopy[locale].saved);
 });}
 const kind=selected?.kind??'cv';
 const incomplete=!text(values.personal_name).trim()?t.personalName:kind==='cover_letter'&&!text(values.letter_body).trim()?t.letterBody:'';
 const label=(key:typeof fields[number]|typeof listFields[number])=>({personal_name:t.personalName,email:t.email,phone:t.phone,city:t.city,skills:t.skills,languages:t.languages,certifications:t.certifications})[key];
 const input=(key:string,name:string,limit:number,type='text')=><label key={key}>{name}<input type={type} value={text(values[key])} maxLength={limit} disabled={busy} onChange={event=>change(key,event.target.value)}/></label>;
 const listField=(key:typeof listFields[number])=>{
  const list=items(values[key]);
  return <details key={key} className="doc-section"><summary>{label(key)}</summary>
   {list.map((item,index)=><div className="doc-item" key={index}><input aria-label={`${label(key)} ${index+1}`} value={item} maxLength={120} disabled={busy} onChange={event=>change(key,list.map((entry,i)=>i===index?event.target.value:entry))}/><button type="button" aria-label={`${w.remove} · ${label(key)} ${index+1}`} disabled={busy} onClick={()=>change(key,list.filter((_,i)=>i!==index))}>−</button></div>)}
   <button type="button" disabled={busy||list.length>=20} onClick={()=>change(key,[...list,''])}>+ {w.add}</button></details>;
 };
 const documentLocale=selected&&Object.hasOwn(printWords,text(values.locale))?text(values.locale) as Locale:locale;
 const labels=printWords[documentLocale];
 const previewEntries=(data:Values,key:'experience_entries'|'education_entries')=>entries(data[key]).map((entry,index)=>{
  const title=(key==='experience_entries'?[entry.title,entry.organization]:[entry.qualification,entry.institution]).map(text).filter(Boolean).join(' · ');
  const dates=[text(entry.start_date),entry.current?labels.current:text(entry.end_date)].filter(Boolean).join(' – ');
  return <div key={index}>{title&&<p>{title}</p>}{dates&&<p>{dates}</p>}{text(entry.description)&&<OfferText documentLines value={text(entry.description)}/>}</div>;
 });
 const color=/^#[0-9a-f]{6}$/i.test(text(values.color))?text(values.color):'#164536';
 const style=text(values.template)||'classic';
 const narrative=(key:string,name:string,maxLength:number)=><TextEditor locale={locale} label={name} count italicMarker="*" maxLength={maxLength} rows={kind==='cv'?5:12} value={text(values[key])} disabled={busy} onValue={value=>change(key,value)}/>;
 const section=(title:string,body:React.ReactNode,expanded=false)=><details className="doc-section" open={expanded}><summary>{title}</summary>{body}</details>;
 const review=(data:Values)=>{
  const contacts=[data.city,data.address,data.email,data.phone].map(text).filter(Boolean);
  const groups=listFields.map(key=>({key,values:items(data[key]).filter(item=>item.trim())})).filter(group=>group.values.length);
  const sidebar=kind==='cv'&&style==='modern'&&groups.length>0;
  const lists=groups.map(({key,values})=><div key={key}><h4>{labels[key]}</h4>
   {sidebar?<ul>{values.map((name,index)=><li key={index}>{name}</li>)}</ul>:<p>{values.join(' · ')}</p>}
  </div>);
  return <div className="doc-columns" data-sidebar={sidebar}>
   <div>
    <div className="doc-print-heading">
     {photo&&<picture><img src={photo} alt="" width={91} height={106} className="document-photo-print"/></picture>}
     {(selected||text(data.personal_name))&&<h3>{text(data.personal_name)||labels[kind]}</h3>}
     {kind==='cv'&&text(data.job_title)&&<p>{text(data.job_title)}</p>}
     {contacts.length>0&&<p>{contacts.join(style==='elegant'?' · ':'\n')}</p>}
    </div>
    {kind==='cv'?<>
     {text(data.summary).trim()&&<><h4>{labels.summary}</h4><OfferText documentLines value={text(data.summary)}/></>}
     {entries(data.experience_entries).length>0&&<><h4>{labels.experience}</h4>{previewEntries(data,'experience_entries')}</>}
     {(entries(data.education_entries).length>0||text(data.legacy_education).trim())&&<><h4>{labels.education}</h4>{previewEntries(data,'education_entries')}{text(data.legacy_education)&&<p>{text(data.legacy_education)}</p>}</>}
     {!sidebar&&lists}
    </>:<>
     {(['letter_date','employer','job_title'] as const).map(key=>text(data[key])&&<p key={key}>{text(data[key])}</p>)}
     {text(data.subject)&&<h4>{text(data.subject)}</h4>}
     <OfferText documentLines value={text(data.letter_body)}/>{text(data.closing)&&<p>{text(data.closing)}</p>}
    </>}
   </div>
   {sidebar&&<div>{lists}</div>}
  </div>;
 };
 return <section className="candidate-document-workspace" aria-busy={busy}>
  {confirmation}
  {surface!=='library'&&<>
  {selected&&<WenzeLeaveDialog locale={locale} onSave={async()=>{if(editing||!await save())throw Error();}}/>}
  <header className="candidate-document-header"><h2>{selected?text(values.name)||t.untitled:t.title}</h2>
   {!selected&&<div className="candidate-document-actions"><button type="button" onClick={()=>void create('cv')} disabled={busy}>+ {t.newCV}</button><button type="button" onClick={()=>void create('cover_letter')} disabled={busy}>+ {t.newLetter}</button></div>}</header>
  {!selected&&<><label className="candidate-document-import"><input type="checkbox" checked={reviewing||!!prefill} onChange={event=>event.target.checked?void reviewProfile():setPrefill(null)} disabled={busy}/>{t.importProfile}</label>
   {prefill&&<aside className="doc-import"><strong>{w.review}</strong>{review(prefill)}</aside>}</>}
  {!selected&&<p className="candidate-document-privacy">{t.private}</p>}
  {notice&&<p role="status">{notice}</p>}
  {error&&<p role="alert">{t.error} <button type="button" onClick={()=>void load()}>{t.retry}</button></p>}
  {!documents&&!error&&<p role="status">{t.loading}</p>}
  {documents&&!selected&&<>{documents.length===0?<p className="candidate-document-empty">{t.empty}</p>:<div className="candidate-document-list">{documents.map(row=><button type="button" key={row.reference} onClick={()=>void run(()=>openReference(row.reference))} disabled={busy}><span className="candidate-document-kind" aria-hidden="true">{row.kind==='cv'?'CV':'✉'}</span><span><strong>{row.name||t.untitled}</strong><small>{row.kind==='cv'?t.cv:t.letter}{row.is_default?` · ${t.default}`:''}</small></span><time dateTime={row.updated_at}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(row.updated_at))}</time></button>)}</div>}{hasMore&&<button type="button" disabled={busy||documents.length>=3000} onClick={()=>void load(documents.length)}>{t.more}</button>}</>}
  {selected&&<><div className="candidate-document-toolbar">
    <button type="button" onClick={()=>void back()} disabled={busy||saving}>‹ {t.back}</button>
    <div><button type="button" disabled={busy||saving||!dirty||saveIssue==='conflict'} onClick={()=>void save()}>{t.save}</button>
     <button type="button" disabled={blocked} onClick={()=>void download()}>{t.download}</button>
     <details ref={menu} className="doc-menu" onClick={event=>{if((event.target as Element).closest('button')){event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus();}}} onKeyDown={event=>{if(event.key==='Escape'){event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus();}}}><summary aria-label={w.more}>•••</summary>
   <div className="candidate-document-secondary-actions">{incomplete&&<small>{t.freeze} · {incomplete} *</small>}<button type="button" disabled={blocked||!!incomplete} onClick={()=>void command('snapshot')}>{t.freeze}</button><button type="button" disabled={blocked} onClick={()=>void command('duplicate')}>{t.duplicate}</button>{kind==='cv'&&!selected.is_default&&<button type="button" disabled={blocked} onClick={()=>void command('set_default')}>{t.makeDefault}</button>}<button type="button" disabled={blocked} onClick={()=>confirm({title:t.archive,description:t.confirmArchive,confirmLabel:t.archive,onConfirm:()=>command('archive')})}>{t.archive}</button></div>
     </details>
    </div></div>
   {saveIssue?<p role="alert">{saveIssue==='conflict'?<>{w.conflict} <button type="button" onClick={()=>confirm({title:w.reload,description:w.discard,confirmLabel:w.reload,onConfirm:()=>run(()=>openReference(selected.reference))})}>{w.reload}</button></>:<>{t.error} <button type="button" onClick={()=>void save()}>{t.retry}</button></>}</p>:<small role="status">{saving?w.saving:editing?w.finish:dirty?w.pending:''}</small>}
   {dirty&&!saving&&!saveIssue&&<small className="doc-action-help">{w.ready}</small>}
   <nav className="candidate-document-mobile-tabs" aria-label={t.title}>{(['edit','templates','preview'] as const).map(tab=><button type="button" key={tab} aria-pressed={mode===tab} onClick={()=>setMode(tab)}>{tab==='edit'?w.content:tab==='templates'?w.styles:t.preview}</button>)}</nav>
   <div className="candidate-document-editor" data-mode={mode}>
    <div className="candidate-document-fields" hidden={mode==='templates'} key={selected.reference}>
     {input('name',t.name,120)}
     {typeof selected.has_photo==='boolean'&&<div className="document-photo-tools">
      {photo&&<picture><img src={photo} alt="" width={56} height={64}/></picture>}
      {selected.photo_upload_enabled&&<><input hidden ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" disabled={blocked}
       onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void changePhoto(file);}}/>
      <button type="button" disabled={blocked} onClick={()=>photoInput.current?.click()}>{selected.has_photo?replacePhoto:addPhoto}</button></>}
      {selected.has_photo&&<button type="button" disabled={blocked} onClick={()=>confirm({title:removePhoto,description:retainPhoto,confirmLabel:removePhoto,onConfirm:()=>changePhoto(null)})}>{removePhoto}</button>}
     </div>}
     {section(w.identity,<div className="candidate-document-field-grid">{fields.map(key=>input(key,label(key),{personal_name:160,email:254,phone:50,city:120}[key]))}</div>,true)}
     {kind==='cv'?<>
      {input('job_title',t.jobTitle,160)}
      {section(t.summary,narrative('summary',t.summary,2000),true)}
      {section(t.experience,<ProfessionalHistoryEditor locale={locale} kind="experience" value={JSON.stringify(entries(values.experience_entries))} disabled={busy} onEditingChange={setExperience} onChange={value=>change('experience_entries',JSON.parse(value))}/>)}
      {section(t.education,<><ProfessionalHistoryEditor locale={locale} kind="education" value={JSON.stringify(entries(values.education_entries))} disabled={busy} onEditingChange={setEducation} onChange={value=>change('education_entries',JSON.parse(value))}/>{text(values.legacy_education)&&<label>{w.legacy}<textarea maxLength={2000} value={text(values.legacy_education)} onChange={e=>change('legacy_education',e.target.value)}/></label>}</>)}
      {listFields.map(listField)}
     </>:<>
      {input('employer',t.employer,160)}{input('job_title',t.jobTitle,160)}
      {input('letter_date',w.date,10,'date')}{input('subject',w.subject,180)}
      {narrative('letter_body',t.letterBody,8000)}{input('closing',w.closing,250)}
     </>}
    </div>
    {mode==='templates'&&<div className="doc-options"><h3>{t.template}</h3><div className="doc-styles">{templates.map(item=><button type="button" key={item} aria-pressed={style===item} onClick={()=>change('template',item)}><span className="doc-thumb" aria-hidden="true" data-template={item} style={{'--document-accent':color} as React.CSSProperties}><i/><i/><i/><i/></span>{t[item]}</button>)}</div>
    <h3>{t.color}</h3><div className="doc-colors">{['#164536','#16406B','#30343B','#623A73','#833D2E','#075C64'].map(value=><button key={value} type="button" style={{background:value}} aria-label={t.color+' '+value} aria-pressed={color.toUpperCase()===value} onClick={()=>change('color',value)}>{color.toUpperCase()===value?'✓':''}</button>)}</div></div>}
    <DocumentPreview key={selected.reference+"-preview"} locale={locale} language={documentLocale} color={color} template={style}>{review(values)}</DocumentPreview>
   </div>
   {selected.versions.length>0&&<div className="candidate-document-versions"><h3>{t.freeze}</h3>{selected.versions.map(version=><span className="candidate-document-version" key={version.reference}><button type="button" disabled={blocked} onClick={()=>void download(version.reference)}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(version.created_at))} · {version.revision}</button><button type="button" disabled={blocked} onClick={()=>void keepVersion(version.reference)}>{candidateLibraryCopy[locale].generated}</button></span>)}{selected.versions_has_more&&<button type="button" disabled={blocked||selected.versions.length>=3000} onClick={()=>void moreVersions()}>{t.more}</button>}</div>}
  </>}
  </>}
  {surface!=='builder'&&<CandidateDocumentLibrary locale={locale} binding={binding} onUnauthorized={onUnauthorized} revision={libraryRevision}/>}
 </section>;
}

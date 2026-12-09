'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {candidateDocumentCopy} from '../../lib/candidate-document-copy';
import {candidateLibraryCopy} from '../../lib/candidate-library-copy';
import {ProfessionalHistoryEditor} from './professional-history-editor';
import {CandidateDocumentLibrary} from './candidate-document-library';
import {useConfirmation} from './confirmation-dialog';
import './candidate-document-workspace.css';

type Locale=keyof typeof candidateDocumentCopy;
type Kind='cv'|'cover_letter';
type Values=Record<string,unknown>;
type DocumentSummary={reference:string;kind:Kind;name:string;revision:number;is_default:boolean;updated_at:string};
type DocumentDetail=DocumentSummary&{values:Values;versions:{reference:string;revision:number;created_at:string;asset_ref:string|null}[];versions_has_more?:boolean};
type Props={locale:Locale;binding:string;onUnauthorized:()=>void;surface?:'builder'|'library'|'all'};
const templates=['classic','modern','elegant'] as const;
const fields=['personal_name','email','phone','city'] as const;
const listFields=['skills','languages','certifications'] as const;
const text=(value:unknown)=>typeof value==='string'?value:'';
const items=(value:unknown)=>Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'):[];
const entries=(value:unknown)=>Array.isArray(value)?value.filter((item):item is Record<string,unknown>=>Boolean(item&&typeof item==='object')):[];

export function CandidateDocumentWorkspace({locale,binding,onUnauthorized,surface='all'}:Props){
 const t=candidateDocumentCopy[locale];
 const [documents,setDocuments]=useState<DocumentSummary[]|null>(null),[selected,setSelected]=useState<DocumentDetail|null>(null),[values,setValues]=useState<Values>({}),[mode,setMode]=useState<'edit'|'preview'>('edit');
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[notice,setNotice]=useState(''),[dirty,setDirty]=useState(false),[importProfile,setImportProfile]=useState(false),[hasMore,setHasMore]=useState(false);
 const [libraryRevision,setLibraryRevision]=useState(0);
 const alive=useRef(true),createKeys=useRef<Partial<Record<Kind,string>>>({});
 const {request:confirm,confirmation}=useConfirmation(locale);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const api=useCallback(async(path='',body?:object,query:Record<string,string>={})=>{
  const response=await fetch(`/api/shida/personal/candidate-documents${path}/?${new URLSearchParams({language:locale,...query})}`,{method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',headers:{'X-Shida-Session':binding,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  if(response.status===401){onUnauthorized();throw Error();}
  if(!response.ok)throw Error();
  return response.json();
 },[binding,locale,onUnauthorized]);
 const load=useCallback(async(offset=0)=>{try{const result=await api('',undefined,{offset:String(offset)}) as {documents:DocumentSummary[];has_more:boolean};if(alive.current){setDocuments(previous=>offset?[...(previous??[]),...result.documents]:result.documents);setHasMore(result.has_more);setError(false);}}catch{if(alive.current)setError(true);}},[api]);
 useEffect(()=>{if(surface==='library')return;let active=true;void api('',undefined,{offset:'0'}).then((result:{documents:DocumentSummary[];has_more:boolean})=>{if(active){setDocuments(result.documents);setHasMore(result.has_more);setError(false);}}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[api,surface]);
 async function run(action:()=>Promise<void>){if(busy)return;setBusy(true);setError(false);setNotice('');try{await action();}catch{if(alive.current)setError(true);}finally{if(alive.current)setBusy(false);}}
 function open(document:DocumentDetail){setSelected(document);setValues(document.values);setDirty(false);setMode('edit');}
 async function openReference(reference:string){open(await api('/'+encodeURIComponent(reference)) as DocumentDetail);}
 async function moreVersions(){if(!selected)return;await run(async()=>{const result=await api('/'+encodeURIComponent(selected.reference),undefined,{versions_offset:String(selected.versions.length)}) as DocumentDetail;setSelected(previous=>previous&&previous.reference===result.reference?{...previous,versions:[...previous.versions,...result.versions],versions_has_more:result.versions_has_more}:previous);});}
 function change(key:string,value:unknown){setValues(previous=>({...previous,[key]:value}));setDirty(true);}
 async function create(kind:Kind){await run(async()=>{createKeys.current[kind]??=crypto.randomUUID();const created=await api('',{action:'create',kind,operation_key:createKeys.current[kind],import_profile:importProfile,values:{name:kind==='cv'?t.cv:t.letter,locale,template:'classic',color:'#164536'}}) as DocumentDetail;delete createKeys.current[kind];open(created);await load();});}
 async function save(){if(!selected)return;await run(async()=>{const result=await api('',{action:'save',reference:selected.reference,expected_revision:selected.revision,values}) as DocumentDetail;open(result);setNotice(t.saved);await load();});}
 async function command(action:'duplicate'|'snapshot'|'set_default'|'archive'){
  if(!selected)return;
  await run(async()=>{const result=await api('',{action,reference:selected.reference,expected_revision:selected.revision,...(action==='duplicate'?{operation_key:crypto.randomUUID()}: {})}) as DocumentDetail;
   if(action==='archive'){setSelected(null);setValues({});}else open(result);
   setNotice(action==='snapshot'?t.version:t.saved);await load();
  });
 }
 async function download(version?:string){if(!selected||dirty)return;await run(async()=>{
  const query=new URLSearchParams({language:locale,...(version?{version}:{})});
  const response=await fetch(`/api/shida/personal/candidate-documents/${encodeURIComponent(selected.reference)}/pdf?${query}`,{credentials:'same-origin',cache:'no-store',headers:{'X-Shida-Session':binding}});
  if(response.status===401){onUnauthorized();throw Error();}
  if(!response.ok||response.headers.get('content-type')?.split(';')[0]!=='application/pdf')throw Error();
  const blob=await response.blob();if(!blob.size||blob.size>10*1024*1024)throw Error();
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`${(text(values.name)||selected.name||'SHIDA').replace(/[^\p{L}\p{N}._-]+/gu,'-').slice(0,80)}.pdf`;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 });}
 async function keepVersion(version:string){if(!selected||dirty)return;await run(async()=>{
  const response=await fetch(`/api/shida/personal/candidate-document-library?language=${locale}`,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'X-Shida-Session':binding,'Content-Type':'application/json'},body:JSON.stringify({action:'save_generated',document_reference:selected.reference,version_reference:version,operation_key:crypto.randomUUID()})});
  if(response.status===401){onUnauthorized();throw Error();}
  if(!response.ok)throw Error();
  setLibraryRevision(value=>value+1);setNotice(candidateLibraryCopy[locale].saved);
 });}
 const kind=selected?.kind??'cv';
 const label=(key:typeof fields[number]|typeof listFields[number])=>({personal_name:t.personalName,email:t.email,phone:t.phone,city:t.city,skills:t.skills,languages:t.languages,certifications:t.certifications})[key];
 const field=(key:typeof fields[number])=><label key={key}>{label(key)}<input value={text(values[key])} maxLength={key==='personal_name'?160:200} disabled={busy} onChange={event=>change(key,event.target.value)}/></label>;
 const listField=(key:typeof listFields[number])=><label key={key}>{label(key)}<input value={items(values[key]).join(', ')} maxLength={1000} disabled={busy} onChange={event=>change(key,event.target.value.split(',').map(part=>part.trim()).filter(Boolean))}/><small>{t.separate}</small></label>;
 const previewEntries=(key:'experience_entries'|'education_entries')=>entries(values[key]).map((entry,index)=><div key={index}><strong>{text(entry.title)||text(entry.qualification)}</strong><span>{text(entry.organization)||text(entry.institution)}</span><small>{[text(entry.start_date),text(entry.end_date)].filter(Boolean).join(' – ')}</small><p>{text(entry.description)}</p></div>);
 return <section className="candidate-document-workspace" aria-busy={busy}>
  {confirmation}
  {surface!=='library'&&<>
  <header className="candidate-document-header"><h2>{t.title}</h2><div className="candidate-document-actions"><button type="button" onClick={()=>void create('cv')} disabled={busy}>+ {t.newCV}</button><button type="button" onClick={()=>void create('cover_letter')} disabled={busy}>+ {t.newLetter}</button></div></header>
  {!selected&&<label className="candidate-document-import"><input type="checkbox" checked={importProfile} onChange={event=>setImportProfile(event.target.checked)} disabled={busy}/>{t.importProfile}</label>}
  <p className="candidate-document-privacy">{t.private}</p>
  {notice&&<p role="status">{notice}</p>}
  {error&&<p role="alert">{t.error} <button type="button" onClick={()=>void load()}>{t.retry}</button></p>}
  {!documents&&!error&&<p role="status">{t.loading}</p>}
  {documents&&!selected&&<>{documents.length===0?<p className="candidate-document-empty">{t.empty}</p>:<div className="candidate-document-list">{documents.map(row=><button type="button" key={row.reference} onClick={()=>void run(()=>openReference(row.reference))} disabled={busy}><span className="candidate-document-kind" aria-hidden="true">{row.kind==='cv'?'CV':'✉'}</span><span><strong>{row.name||t.untitled}</strong><small>{row.kind==='cv'?t.cv:t.letter}{row.is_default?` · ${t.default}`:''}</small></span><time dateTime={row.updated_at}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(row.updated_at))}</time></button>)}</div>}{hasMore&&<button type="button" disabled={busy||documents.length>=3000} onClick={()=>void load(documents.length)}>{t.more}</button>}</>}
  {selected&&<><div className="candidate-document-toolbar"><button type="button" onClick={()=>{setSelected(null);setValues({});setDirty(false);}} disabled={busy}>{t.back}</button><div><button type="button" disabled={busy||!dirty} onClick={()=>void save()}>{t.save}</button><button type="button" disabled={busy||dirty} onClick={()=>void download()}>{t.download}</button></div></div>
   <nav className="candidate-document-mobile-tabs" aria-label={t.title}><button type="button" aria-pressed={mode==='edit'} onClick={()=>setMode('edit')}>{t.edit}</button><button type="button" aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}>{t.preview}</button></nav>
   <div className="candidate-document-editor" data-mode={mode}>
    <div className="candidate-document-fields"><label>{t.name}<input value={text(values.name)} maxLength={160} disabled={busy} onChange={event=>change('name',event.target.value)}/></label>
     <div className="candidate-document-field-grid">{fields.map(field)}</div>
     {kind==='cv'?<><label>{t.summary}<textarea value={text(values.summary)} maxLength={4000} rows={5} disabled={busy} onChange={event=>change('summary',event.target.value)}/></label><ProfessionalHistoryEditor locale={locale} kind="experience" value={JSON.stringify(entries(values.experience_entries))} disabled={busy} onChange={value=>change('experience_entries',JSON.parse(value))}/><ProfessionalHistoryEditor locale={locale} kind="education" value={JSON.stringify(entries(values.education_entries))} disabled={busy} onChange={value=>change('education_entries',JSON.parse(value))}/>{listFields.map(listField)}</>:<><label>{t.employer}<input value={text(values.employer)} maxLength={160} disabled={busy} onChange={event=>change('employer',event.target.value)}/></label><label>{t.jobTitle}<input value={text(values.job_title)} maxLength={160} disabled={busy} onChange={event=>change('job_title',event.target.value)}/></label><label>{t.letterBody}<textarea value={text(values.letter_body)} maxLength={12000} rows={12} disabled={busy} onChange={event=>change('letter_body',event.target.value)}/></label></>}
     <div className="candidate-document-field-grid"><label>{t.template}<select value={text(values.template)||'classic'} disabled={busy} onChange={event=>change('template',event.target.value)}>{templates.map(value=><option key={value} value={value}>{t[value]}</option>)}</select></label><label>{t.color}<input type="color" value={/^#[0-9a-f]{6}$/i.test(text(values.color))?text(values.color):'#164536'} disabled={busy} onChange={event=>change('color',event.target.value)}/></label></div>
    </div>
    <div className="candidate-document-preview"><article className="candidate-document-paper" style={{'--document-accent':/^#[0-9a-f]{6}$/i.test(text(values.color))?text(values.color):'#164536'} as React.CSSProperties} data-template={text(values.template)||'classic'}><h3>{text(values.personal_name)||selected.name}</h3><p>{[text(values.city),text(values.email),text(values.phone)].filter(Boolean).join(' · ')}</p>{kind==='cv'?<><h4>{t.summary}</h4><p>{text(values.summary)}</p>{previewEntries('experience_entries').length>0&&<><h4>{t.experience}</h4>{previewEntries('experience_entries')}</>}{previewEntries('education_entries').length>0&&<><h4>{t.education}</h4>{previewEntries('education_entries')}</>}{listFields.map(key=>items(values[key]).length>0&&<div key={key}><h4>{label(key)}</h4><p>{items(values[key]).join(' · ')}</p></div>)}</>:<><p>{text(values.employer)}</p><h4>{text(values.job_title)}</h4><p className="candidate-document-letter">{text(values.letter_body)}</p></>}</article></div>
   </div>
   <div className="candidate-document-secondary-actions"><button type="button" disabled={busy||dirty} onClick={()=>void command('snapshot')}>{t.freeze}</button><button type="button" disabled={busy||dirty} onClick={()=>void command('duplicate')}>{t.duplicate}</button>{kind==='cv'&&!selected.is_default&&<button type="button" disabled={busy||dirty} onClick={()=>void command('set_default')}>{t.makeDefault}</button>}<button type="button" disabled={busy||dirty} onClick={()=>confirm({title:t.archive,description:t.confirmArchive,confirmLabel:t.archive,onConfirm:()=>command('archive')})}>{t.archive}</button></div>
   {selected.versions.length>0&&<div className="candidate-document-versions"><h3>{t.freeze}</h3>{selected.versions.map(version=><span className="candidate-document-version" key={version.reference}><button type="button" disabled={busy||dirty} onClick={()=>void download(version.reference)}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(version.created_at))} · {version.revision}</button><button type="button" disabled={busy||dirty} onClick={()=>void keepVersion(version.reference)}>{candidateLibraryCopy[locale].generated}</button></span>)}{selected.versions_has_more&&<button type="button" disabled={busy||dirty||selected.versions.length>=3000} onClick={()=>void moreVersions()}>{t.more}</button>}</div>}
  </>}
  </>}
  {surface!=='builder'&&<CandidateDocumentLibrary locale={locale} binding={binding} onUnauthorized={onUnauthorized} revision={libraryRevision}/>}
 </section>;
}

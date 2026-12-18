'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {candidateLibraryCopy} from '../../lib/candidate-library-copy';
import {fileValidation} from '../../lib/file-validation';
import {useConfirmation} from './confirmation-dialog';
import './candidate-document-library.css';

type Locale=keyof typeof candidateLibraryCopy;
type Category='cv'|'cover_letter'|'diploma'|'certificate'|'other';
type Entry={reference:string;name:string;category:Category;revision:number;is_default:boolean;updated_at:string;source_version_ref?:string|null};
type Props={locale:Locale;binding:string;onUnauthorized:()=>void;revision:number};
const categories=['all','cv','cover_letter','diploma','certificate','other'] as const;
const prefix='/api/shida/personal/candidate-document-library';

type UploadProps=Pick<Props,'locale'|'binding'|'onUnauthorized'>&{
 attempts:Map<string,string>;category:Category;disabled:boolean;label?:string;onBusy:(busy:boolean)=>void;
 onError:(message:string)=>void;onSaved:(entry:Entry)=>void|Promise<void>;
};

export function CandidatePdfUpload({locale,binding,attempts,category,disabled,label,onBusy,onError,onSaved,onUnauthorized}:UploadProps){
 const t=candidateLibraryCopy[locale];
 const active=useRef<AbortController|null>(null);
 const [filename,setFilename]=useState('');
 useEffect(()=>()=>{active.current?.abort()},[binding]);
 async function upload(file:File){
  if(disabled||active.current)return;
  if(fileValidation(file,locale,10,['application/pdf'],'PDF')){onError(t.invalid);return;}
  const controller=new AbortController();
  active.current=controller;onBusy(true);onError('');setFilename(file.name);
  try{
   const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
   const fingerprint=binding+':'+category+':'+Array.from(new Uint8Array(digest)).join('.');
   const key=attempts.get(fingerprint)??crypto.randomUUID();
   attempts.set(fingerprint,key);
   const response=await fetch(prefix+'/upload?'+new URLSearchParams({language:locale,category}),{
    method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,body:file,
    headers:{'X-Shida-Session':binding,'Content-Type':'application/pdf','Idempotency-Key':key},
   });
   if(controller.signal.aborted)return;
   if(response.status===401){onUnauthorized();return;}
   if(!response.ok)throw Error();
   const entry=await response.json() as Entry;
   if(entry.category!==category||!/^CLD_[a-zA-Z0-9_-]+$/.test(entry.reference)||!entry.name?.trim()
      ||!Number.isSafeInteger(entry.revision)||entry.revision<1)throw Error();
   attempts.delete(fingerprint);
   if(!controller.signal.aborted)await onSaved(entry);
  }catch{if(!controller.signal.aborted)onError(t.error);}
  finally{active.current=null;if(!controller.signal.aborted){onBusy(false);setFilename('');}}
 }
 return <span className="candidate-upload-control">
  <label className="candidate-library-upload">+ {t.upload}
   <input type="file" accept="application/pdf,.pdf" disabled={disabled}
    aria-label={label?t.upload+' · '+label:t.upload} onChange={event=>{
     const file=event.target.files?.[0];event.target.value='';if(file)void upload(file);
    }}/>
  </label>
  {filename&&<span role="status">{t.loading} {filename}<progress aria-label={t.loading}/></span>}
 </span>;
}

export function CandidateDocumentLibrary({locale,binding,onUnauthorized,revision}:Props){
 const t=candidateLibraryCopy[locale];
 const [category,setCategory]=useState<typeof categories[number]>('all'),[entries,setEntries]=useState<Entry[]|null>(null),[hasMore,setHasMore]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [editing,setEditing]=useState<string|null>(null),[name,setName]=useState(''),[preview,setPreview]=useState<{reference:string;url:string}|null>(null);
 const [attempts]=useState(()=>new Map<string,string>());
 const alive=useRef(true);
 const {request:confirm,confirmation}=useConfirmation(locale);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview.url);},[preview]);
 const request=useCallback(async(path='',options:RequestInit={},query:Record<string,string>={})=>{
  const headers=new Headers(options.headers);headers.set('X-Shida-Session',binding);
  const response=await fetch(`${prefix}${path}?${new URLSearchParams({language:locale,...query})}`,{cache:'no-store',credentials:'same-origin',...options,headers});
  if(response.status===401){onUnauthorized();throw Error();}
  if(!response.ok)throw Error();
  return response;
 },[binding,locale,onUnauthorized]);
 const load=useCallback(async(offset=0)=>{
  try{const response=await request('',{}, {...(category==='all'?{}:{category}),offset:String(offset)});const result=await response.json() as {entries:Entry[];has_more:boolean};if(!Array.isArray(result.entries))throw Error();
   if(alive.current){setEntries(previous=>offset?[...(previous??[]),...result.entries]:result.entries);setHasMore(result.has_more);setError('');}
  }catch{if(alive.current)setError(t.error);}
 },[category,request,t.error]);
 useEffect(()=>{let active=true;void request('',{}, {...(category==='all'?{}:{category}),offset:'0'}).then(response=>response.json()).then((result:{entries:Entry[];has_more:boolean})=>{if(!Array.isArray(result.entries))throw Error();if(active){setEntries(result.entries);setHasMore(result.has_more);setError('');}}).catch(()=>{if(active)setError(t.error);});return()=>{active=false;};},[category,request,revision,t.error]);
 async function run(action:()=>Promise<void>){if(busy)return;setBusy(true);setError('');setNotice('');try{await action();}catch{if(alive.current)setError(t.error);}finally{if(alive.current)setBusy(false);}}
 async function command(body:object){const response=await request('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return response.json() as Promise<Entry>;}
 async function replace(row:Entry,file:File){const invalid=fileValidation(file,locale,10,['application/pdf'],'PDF');if(invalid){setError(t.invalid);return;}
  await run(async()=>{await request(`/${encodeURIComponent(row.reference)}/replace`,{method:'POST',headers:{'Content-Type':'application/pdf'},body:file},{expected_revision:String(row.revision)});setNotice(t.saved);await load();});
 }
 async function mutate(row:Entry,action:'rename'|'set_default'|'archive'){
  await run(async()=>{await command({action,reference:row.reference,expected_revision:row.revision,...(action==='rename'?{name}:{})});setEditing(null);setNotice(action==='archive'?t.removed:t.saved);await load();});
 }
 async function read(row:Entry,download:boolean){await run(async()=>{
  const response=await request(`/${encodeURIComponent(row.reference)}/pdf`,{}, {download:String(download)});
  if(response.headers.get('content-type')?.split(';')[0]!=='application/pdf')throw Error();
  const blob=await response.blob();if(!blob.size||blob.size>10*1024*1024)throw Error();const url=URL.createObjectURL(blob);
  if(download){const link=document.createElement('a');link.href=url;link.download=`${row.name.replace(/[^\p{L}\p{N}._-]+/gu,'-').slice(0,80)||'SHIDA'}.pdf`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
  else setPreview({reference:row.reference,url});
 });}
 return <section className="candidate-library" aria-busy={busy}>
  {confirmation}
  <header><h2>{t.title}</h2><CandidatePdfUpload attempts={attempts} locale={locale} binding={binding} category={category==='all'?'other':category}
    disabled={busy} onBusy={setBusy} onUnauthorized={onUnauthorized} onError={message=>{setError(message);setNotice('')}}
    onSaved={async()=>{setNotice(t.saved);await load()}}/></header>
  <p className="candidate-library-hint">{t.pdf}</p>
  <div className="candidate-library-filters" aria-label={t.title}>{categories.map(value=><button type="button" key={value} disabled={busy} aria-pressed={category===value} onClick={()=>{setCategory(value);setEntries(null);}}>{t[value]}</button>)}</div>
  {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}
  {!entries&&!error&&<p role="status">{t.loading}</p>}
  {entries?.length===0&&<p className="candidate-library-empty">{t.empty}</p>}
  {entries&&entries.length>0&&<div className="candidate-library-list">{entries.map(row=><div className="candidate-library-row" key={row.reference}>
   <span className="candidate-library-file-icon" aria-hidden="true">PDF</span><div className="candidate-library-file-details"><strong>{row.name}</strong><small>{t[row.category]}{row.is_default?` · ${t.default}`:''}</small></div>
   <div className="candidate-library-row-actions"><button type="button" disabled={busy} onClick={()=>void read(row,false)}>{t.preview}</button><button type="button" disabled={busy} onClick={()=>void read(row,true)}>{t.download}</button><button type="button" disabled={busy} onClick={()=>{setEditing(row.reference);setName(row.name);}}>{t.rename}</button>{row.category==='cv'&&!row.is_default&&<button type="button" disabled={busy} onClick={()=>void mutate(row,'set_default')}>{t.makeDefault}</button>}<label>{t.replace}<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)void replace(row,file);}}/></label><button type="button" disabled={busy} onClick={()=>confirm({title:t.remove,description:t.confirm,confirmLabel:t.remove,onConfirm:()=>mutate(row,'archive')})}>{t.remove}</button></div>
   {editing===row.reference&&<form onSubmit={event=>{event.preventDefault();void mutate(row,'rename');}}><label>{t.rename}<input value={name} onChange={event=>setName(event.target.value)} maxLength={120} required/></label><button type="submit" disabled={busy}>{t.save}</button><button type="button" onClick={()=>setEditing(null)}>{t.cancel}</button></form>}
  </div>)}</div>}
  {entries&&hasMore&&<button type="button" disabled={busy||entries.length>=3000} onClick={()=>void load(entries.length)}>{t.more}</button>}
  {preview&&<div className="candidate-library-preview"><strong>{entries?.find(row=>row.reference===preview.reference)?.name??t.preview}</strong><a href={preview.url} target="_blank" rel="noopener noreferrer">{t.openPreview}</a><button type="button" onClick={()=>setPreview(null)}>{t.cancel}</button></div>}
 </section>;
}

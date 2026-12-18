'use client';
import {useEffect,useRef,useState} from 'react';
import {JobSearchError,jobSearchRequest} from '../../lib/job-search-api';
import {useConfirmation} from './confirmation-dialog';
import styles from './external-records.module.css';

import {trackerCopy} from "../../lib/tracker-copy";
const statuses=['submitted','interview','offer','declined','withdrawn'];
type Entry={reference:string;revision:number;title:string;organization:string;applied_on:string;job_url:string|null;status:string;notes:string|null};
function blank():Entry{
 return {reference:'EXT_'+crypto.randomUUID().replaceAll('-',''),revision:0,title:'',organization:'',applied_on:'',job_url:null,status:'submitted',notes:null};
}
export function ExternalRecords({binding,locale,unauthorized}:{binding:string;locale:keyof typeof trackerCopy;unauthorized:()=>void}){
 const t=trackerCopy[locale],{request,confirmation}=useConfirmation(locale);
 const [open,setOpen]=useState(false),[items,setItems]=useState<Entry[]>(),[edit,setEdit]=useState<Entry>();
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const mutation=useRef<AbortController|null>(null);
 useEffect(()=>()=>{mutation.current?.abort();},[binding]);
 const start=useRef<HTMLButtonElement>(null),prefill=useRef('');
 useEffect(()=>{
  if(!location.hash.startsWith('#external='))return;
  prefill.current=location.hash.slice(10);
  start.current?.click();
 },[]);
 useEffect(()=>{
  if(!open)return;
  const controller=new AbortController(),signal=controller.signal;
  async function load(){
   try{
    const result=await jobSearchRequest<{records:Entry[]}>(binding,locale,'external-records','GET',undefined,signal);
    if(signal.aborted)return;
    const slug=prefill.current;
    if(slug&&/^[a-zA-Z0-9_-]{1,250}$/.test(slug)){
     const response=await fetch('/api/shida/public-jobs/'+encodeURIComponent(slug)+'/full/?language='+locale,{signal,cache:'no-store'});
     if(response.status===401)throw new JobSearchError(401);
     const job=response.ok?(await response.json()).item:null;
     if(signal.aborted)return;
     if(job?.origin==='external'){
      const source=job.external_source?.canonical_url;
      setEdit({...blank(),title:job.title,organization:job.employer?.name??'',job_url:source?.startsWith('https://')?source:null});
     }
     prefill.current='';
     history.replaceState(history.state,'',location.pathname+location.search);
    }
    setItems(result.records);
   }catch(e){if(!signal.aborted){if(e instanceof JobSearchError&&e.status===401)unauthorized();else setError(true);}}
  }
  void load();return ()=>controller.abort();
 },[binding,locale,open,retry,unauthorized]);
 async function save(entry:Entry,remove=false){
  if(mutation.current&&!mutation.current.signal.aborted)return;
  const controller=new AbortController();
  mutation.current=controller;
  const {reference,revision,...record}=entry;
  setBusy(true);setError(false);
  try{
   const result=await jobSearchRequest<{records:Entry[]}>(binding,locale,'external-records','PUT',
    {reference,expected_revision:revision,record:remove?null:record},controller.signal);
   if(controller.signal.aborted)return;
   setItems(result.records);setEdit(undefined);
  }catch(e){
   if(controller.signal.aborted)return;
   if(e instanceof JobSearchError&&e.status===401)unauthorized();
   if(remove)throw e;
   setError(true);
  }finally{if(!controller.signal.aborted){mutation.current=null;setBusy(false);}}
 }
 return <section className={styles.tracker}>
  <button type="button" ref={start} className="workspace-inline-link" aria-expanded={open} disabled={busy||!!edit} onClick={()=>{setOpen(!open);setItems(undefined);setError(false);}}>{t[0]}</button>
  {open&&<>
   <p>{t[2]}</p>
   {error&&<p role="alert">{t[19]} {!items&&<button onClick={()=>{setError(false);setRetry(v=>v+1);}}>{t[22]}</button>}</p>}
   {!items&&!error&&<p role="status">{t[20]}</p>}
   {items&&(edit?<form key={edit.reference} onSubmit={event=>{
    event.preventDefault();if(busy)return;
    const data=new FormData(event.currentTarget),read=(name:string)=>String(data.get(name)??'').trim();
    void save({...edit,title:read('title'),organization:read('organization'),applied_on:read('applied_on'),job_url:read('job_url')||null,status:read('status'),notes:read('notes')||null});
   }}>
    <h3>{edit.revision?t[23]:t[1]}</h3>
    <label>{t[3]}<input autoFocus required name="title" defaultValue={edit.title} maxLength={180}/></label>
    <label>{t[4]}<input required name="organization" defaultValue={edit.organization} maxLength={180}/></label>
    <label>{t[5]}<input required name="applied_on" type="date" defaultValue={edit.applied_on}/></label>
    <label>{t[6]}<input name="job_url" type="url" pattern="https://.+" defaultValue={edit.job_url??''} maxLength={2048}/></label>
    <label>{t[7]}<select name="status" defaultValue={edit.status}>{statuses.map((status,i)=><option key={status} value={status}>{t[9+i]}</option>)}</select></label>
    <label>{t[8]}<textarea name="notes" rows={3} maxLength={2000} defaultValue={edit.notes??''}/></label>
    <div className="candidate-actions"><button className="button button-primary" disabled={busy}>{t[14]}</button>
    <button type="button" disabled={busy} onClick={()=>{setEdit(undefined);setError(false);}}>{t[15]}</button></div>
   </form>:<>
    {!items.length&&<p>{t[21]}</p>}
    <button className="button button-secondary" disabled={busy} onClick={()=>setEdit(blank())}>{t[1]}</button>
    {items.map(row=><article key={row.reference}>
     <small>{t[23]} · {row.applied_on}</small>
     <h3>{row.title} · {row.organization}</h3>
     <p>{t[9+statuses.indexOf(row.status)]}</p>
     <div className="candidate-actions"><button disabled={busy} onClick={()=>setEdit(row)}>{t[16]}</button>
     <button disabled={busy} onClick={()=>request({title:t[18],description:row.title+' · '+row.organization,confirmLabel:t[17],severity:'danger',onConfirm:()=>save(row,true),errorMessage:()=>t[19]})}>{t[17]}</button></div>
    </article>)}
   </>)}
  </>}{confirmation}
 </section>;
}

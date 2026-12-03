'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {medaRelayPreferenceCopy} from '../../lib/meda-delivery-copy';
import type {MedaLocale} from '../../lib/meda-copy';

type Preference={whatsapp_text_relay:boolean};
const endpoint='/api/shida/personal/meda/relay-preference/';

export function MedaRelayPreference({binding,locale}:{binding:string;locale:MedaLocale}){
 const words=medaRelayPreferenceCopy[locale];
 const [enabled,setEnabled]=useState<boolean|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 const [saved,setSaved]=useState(false);
 const alive=useRef(false),request=useRef(0);
 const read=useCallback(async()=>{
  const ticket=++request.current;
  setBusy(true);setError(false);setSaved(false);
  try{
   const response=await fetch(endpoint,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(15000),headers:{'x-shida-session':binding}});
   if(!response.ok)throw new Error('preference_unavailable');
   const data:Preference=await response.json();
   if(alive.current&&ticket===request.current)setEnabled(data.whatsapp_text_relay===true);
  }catch{if(alive.current&&ticket===request.current)setError(true);}
  finally{if(alive.current&&ticket===request.current)setBusy(false);}
 },[binding]);
 useEffect(()=>{
  alive.current=true;
  const currentRequest=request;
  void Promise.resolve().then(()=>{if(alive.current)void read();});
  return()=>{alive.current=false;currentRequest.current++;};
 },[read]);
 async function update(){
  if(enabled===null||busy)return;
  const ticket=++request.current;
  setBusy(true);setError(false);setSaved(false);
  try{
   const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json','x-shida-session':binding},body:JSON.stringify({whatsapp_text_relay:!enabled})});
   if(!response.ok)throw new Error('preference_unavailable');
   const data:Preference=await response.json();
   if(alive.current&&ticket===request.current){setEnabled(data.whatsapp_text_relay===true);setSaved(true);}
  }catch{if(alive.current&&ticket===request.current)setError(true);}
  finally{if(alive.current&&ticket===request.current)setBusy(false);}
 }
 return <section className="meda-relay-preference" aria-busy={busy}>
  <label><input type="checkbox" checked={enabled===true} disabled={enabled===null||busy} onChange={()=>void update()}/><span>{words.label}</span></label>
  <p>{words.detail}</p>
  {busy&&enabled===null&&<p role="status">{words.loading}</p>}
  {error&&<p role="alert">{words.error} <button type="button" disabled={busy} onClick={()=>void read()}>{words.retry}</button></p>}
  {saved&&<p role="status">{words.saved}</p>}
 </section>;
}

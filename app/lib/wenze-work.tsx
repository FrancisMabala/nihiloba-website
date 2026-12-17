"use client";
import {useEffect,useRef,useState,useId} from "react";
import {wenzeUX} from "./wenze-ux-copy";
import type {WenzeLocale} from "./wenze-copy";
import {ConfirmationDialog} from '../components/shida/confirmation-dialog';
import {discardChangesCopy} from '../components/shida/discard-changes';
import {draftUX} from './draft-ux-copy';
const drafts=new Set<symbol>();
export function useWorkDraft(dirty:boolean,_message:string){
 void _message;
 const id=useRef(Symbol("wenze-draft"));
 useEffect(()=>{const key=id.current;if(dirty)drafts.add(key);else drafts.delete(key);return()=>{drafts.delete(key);};},[dirty]);
 useEffect(()=>{if(!dirty)return;const unload=(event:BeforeUnloadEvent)=>event.preventDefault();window.addEventListener("beforeunload",unload);return()=>window.removeEventListener("beforeunload",unload);},[dirty]);
}
export function leaveWork():Promise<boolean>{
 if(!drafts.size)return Promise.resolve(true);
 return new Promise(resolve=>{const event=new CustomEvent("wenze-leave",{cancelable:true,detail:resolve});if(window.dispatchEvent(event))resolve(false);});
}
export function WenzeLeaveDialog({locale,onSave,title}:{locale:WenzeLocale;onSave?:()=>Promise<void>;title?:string}){
 const c=draftUX[locale],copy=discardChangesCopy[locale], [choice,setChoice]=useState('keep'),[saving,setSaving]=useState(false),[error,setError]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),pending=useRef<((value:boolean)=>void)|null>(null),[open,setOpen]=useState(false),id=useId();
 const finish=(value:boolean)=>{pending.current?.(value);pending.current=null;dialog.current?.close();setOpen(false);};
 useEffect(()=>{const listener=(event:Event)=>{if(event.defaultPrevented)return;event.preventDefault();if(pending.current){(event as CustomEvent<(value:boolean)=>void>).detail(false);return;}pending.current=(event as CustomEvent<(value:boolean)=>void>).detail;setChoice("keep");setError("");setOpen(true);};window.addEventListener("wenze-leave",listener);return()=>{window.removeEventListener("wenze-leave",listener);pending.current?.(false);};},[]);
 useEffect(()=>{if(open){dialog.current?.showModal();dialog.current?.querySelector<HTMLInputElement>("input:checked")?.focus();}},[open]);
 async function proceed(){if(saving)return;if(choice==='keep')return finish(false);if(choice==='save'){setSaving(true);setError('');try{await onSave?.();finish(true);}catch{setError(c.failed);}finally{setSaving(false);}}else finish(true);}
 if(onSave)return <dialog ref={dialog} className="shida-confirmation qs-leave-dialog" data-severity="warning" aria-describedby={id+"-description"} aria-labelledby={id} onClick={event=>{
 if(saving||event.target!==event.currentTarget)return;
 const box=event.currentTarget.getBoundingClientRect();
 if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)finish(false);
 }} onCancel={e=>{e.preventDefault();if(!saving)finish(false);}}><span className="shida-confirmation-symbol" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 3 2 21h20ZM12 10v4m0 3v.1"/></svg></span><h2 id={id}>{title??copy.title}</h2><p id={id+"-description"}>{locale==='fr'?copy.description:c.help}</p><fieldset disabled={saving}>{(['keep','save','discard'] as const).map(key=><label key={key} className={`qs-leave-choice qs-leave-${key}`}><input autoFocus={key==='keep'} type="radio" name={id} checked={choice===key} onChange={()=>setChoice(key)}/><span>{key==='keep'&&locale==='fr'?'Continuer la modification':c[key]}{key==='discard'&&<small>{c.discardHelp}</small>}</span></label>)}</fieldset>{error&&<p role="alert">{error}</p>}<div className="shida-confirmation-actions"><button disabled={saving} onClick={()=>finish(false)}>{c.cancel}</button><button className="shida-confirmation-submit" disabled={saving} onClick={()=>void proceed()}>{saving?wenzeUX(locale,'saving'):c.continue}</button></div></dialog>;
 return open?<ConfirmationDialog locale={locale} options={{title:locale==='fr'?copy.title:wenzeUX(locale,'unsaved'),description:locale==='fr'?copy.description:wenzeUX(locale,'leaveHelp'),severity:'warning',discard:true,cancelLabel:locale==='fr'?'Continuer la modification':wenzeUX(locale,'keep'),confirmLabel:locale==='fr'?copy.action:wenzeUX(locale,'discard'),onConfirm:()=>finish(true)}} onClose={()=>finish(false)}/>:null;
}

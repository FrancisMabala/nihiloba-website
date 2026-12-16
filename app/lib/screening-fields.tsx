'use client';
import {useId} from 'react';

export type ScreeningAnswer=boolean|string|number|string[];
export type ScreeningQuestion={key:string;type:'yes_no'|'single_choice'|'multiple_choice'|'number'|'date'|'short_text'|'long_text';prompt:string;required:boolean;options?:{key:string;label:string}[]};
export type ScreeningAnswers=Record<string,ScreeningAnswer>;

export function ScreeningFields({labels:t,questions,answers,onChange,disabled}:{labels:{questions:string;answerRequired:string;yes:string;no:string;chooseAnswer:string};questions:ScreeningQuestion[];answers:ScreeningAnswers;onChange:(key:string,value:ScreeningAnswer|undefined)=>void;disabled:boolean}){
 const group=useId();
 if(!questions.length)return null;
 return <fieldset className="professional-screening" disabled={disabled}><legend>{t.questions}</legend>{questions.map(question=>{
  const value=answers[question.key];
  const label=<span className="professional-screening-label">{question.prompt}{question.required&&<span aria-label={t.answerRequired}> *</span>}</span>;
  if(question.type==='multiple_choice')return <fieldset key={question.key} className="professional-screening-choices"><legend>{label}</legend>{question.options?.map(option=><label key={option.key}><input type="checkbox" checked={Array.isArray(value)&&value.includes(option.key)} onChange={event=>{const selected=Array.isArray(value)?value:[];const next=event.target.checked?[...selected,option.key]:selected.filter(key=>key!==option.key);onChange(question.key,next.length?next:undefined);}}/>{option.label}</label>)}</fieldset>;
  if(question.type==='yes_no')return <label key={question.key}>{label}<select value={typeof value==='boolean'?String(value):''} aria-required={question.required} onChange={event=>onChange(question.key,event.target.value===''?undefined:event.target.value==='true')}><option value="">{t.chooseAnswer}</option><option value="true">{t.yes}</option><option value="false">{t.no}</option></select></label>;
  if(question.type==='single_choice')return <fieldset key={question.key} className="professional-screening-choices">
   <legend>{label}</legend>
   {question.options?.map(option=><label key={option.key}>
    <input type="radio" name={group+question.key} checked={value===option.key} value={option.key} onChange={()=>onChange(question.key,option.key)}/>{option.label}
   </label>)}
   {!disabled&&<label><input type="radio" name={group+question.key} checked={value===undefined} onChange={()=>onChange(question.key,undefined)}/>{t.chooseAnswer}</label>}
  </fieldset>;
  if(question.type==='long_text')return <label key={question.key}>{label}<textarea rows={4} maxLength={1200} aria-required={question.required} value={typeof value==='string'?value:''} onChange={event=>onChange(question.key,event.target.value||undefined)}/></label>;
  return <label key={question.key}>{label}<input type={question.type==='number'?'number':question.type==='date'?'date':'text'} min={question.type==='number'?-1000000000:undefined} max={question.type==='number'?1000000000:undefined} step={question.type==='number'?'any':undefined} maxLength={question.type==='short_text'?240:undefined} aria-required={question.required} value={typeof value==='string'||typeof value==='number'?value:''} onChange={event=>onChange(question.key,event.target.value===''?undefined:question.type==='number'?Number(event.target.value):event.target.value)}/></label>;
 })}</fieldset>;
}

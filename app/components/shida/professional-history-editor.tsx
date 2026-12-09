'use client';

import {useState} from 'react';

type Locale='fr'|'en'|'ln'|'sw';
type Kind='experience'|'education';
type Entry={title?:string;organization?:string;institution?:string;qualification?:string;start_date?:string;end_date?:string;current?:boolean;description?:string};
type Props={locale:Locale;kind:Kind;value:string;onChange:(value:string)=>void;disabled:boolean};

const copy={
 fr:{experience:'Expériences professionnelles',education:'Formations',add:'Ajouter',remove:'Retirer',current:'En cours',title:'Fonction',organization:'Organisation',institution:'Établissement',qualification:'Diplôme ou formation',start:'Début',end:'Fin',description:'Détails',dateHint:'AAAA-MM ou AAAA-MM-JJ',limit:'Dix entrées maximum'},
 en:{experience:'Work experience',education:'Education',add:'Add',remove:'Remove',current:'Current',title:'Role',organization:'Organisation',institution:'Institution',qualification:'Qualification or course',start:'Start',end:'End',description:'Details',dateHint:'YYYY-MM or YYYY-MM-DD',limit:'Up to ten entries'},
 ln:{experience:'Misala osalá',education:'Mateya',add:'Bakisa',remove:'Longola',current:'Ezali kokoba',title:'Mosala',organization:'Ebongiseli',institution:'Eteyelo',qualification:'Diplôme to mateya',start:'Ebandeli',end:'Bosuka',description:'Makambo mosusu',dateHint:'AAAA-MM to AAAA-MM-JJ',limit:'Kino makambo zomi'},
 sw:{experience:'Uzoefu wa kazi',education:'Elimu',add:'Ongeza',remove:'Ondoa',current:'Inaendelea',title:'Nafasi',organization:'Shirika',institution:'Taasisi',qualification:'Shahada au mafunzo',start:'Mwanzo',end:'Mwisho',description:'Maelezo',dateHint:'YYYY-MM au YYYY-MM-DD',limit:'Hadi vipengele kumi'},
} as const;

export function ProfessionalHistoryEditor({locale,kind,value,onChange,disabled}:Props){
 const t=copy[locale];
 const [expanded,setExpanded]=useState<number|null>(null);
 let entries:Entry[]=[];
 try{const parsed=JSON.parse(value||'[]');if(Array.isArray(parsed))entries=parsed.filter(item=>item&&typeof item==='object').slice(0,10);}catch{ /* The original value remains untouched until an explicit edit. */ }
 const update=(next:Entry[])=>onChange(JSON.stringify(next));
 const patch=(index:number,field:keyof Entry,next:string|boolean)=>update(entries.map((entry,i)=>i===index?{...entry,[field]:next,...(field==='current'&&next===true?{end_date:''}:{})}:entry));
 const first=kind==='experience'?'title':'qualification';
 const second=kind==='experience'?'organization':'institution';
 return <section className="professional-history" aria-label={t[kind]}>
  <div className="professional-history-heading"><h3>{t[kind]}</h3><button type="button" disabled={disabled||entries.length>=10} onClick={()=>{update([...entries,kind==='experience'?{title:'',organization:'',current:false}:{qualification:'',institution:'',current:false}]);setExpanded(entries.length);}} aria-label={`${t.add} · ${t[kind]}`}>+ {t.add}</button></div>
  {entries.length===0&&<p className="professional-history-hint">{t.limit}</p>}
  {entries.map((entry,index)=><div className="professional-history-entry" key={index}>
   <div className="professional-history-heading"><button type="button" className="professional-history-toggle" aria-expanded={expanded===index} disabled={disabled} onClick={()=>setExpanded(expanded===index?null:index)}><span>{entry[first]||`${t[kind]} ${index+1}`}{entry[second]?` · ${entry[second]}`:''}</span><span aria-hidden="true">{expanded===index?'−':'+'}</span></button><button type="button" disabled={disabled} onClick={()=>{update(entries.filter((_,i)=>i!==index));setExpanded(null);}} aria-label={`${t.remove} · ${entry[first]||index+1}`}>{t.remove}</button></div>
   {expanded===index&&<div className="professional-history-fields">
    <label>{t[first]}<input value={entry[first]||''} required maxLength={160} disabled={disabled} onChange={event=>patch(index,first,event.target.value)}/></label>
    <label>{t[second]}<input value={entry[second]||''} required={kind==='education'} maxLength={160} disabled={disabled} onChange={event=>patch(index,second,event.target.value)}/></label>
    <label>{t.start}<input value={entry.start_date||''} inputMode="numeric" placeholder={t.dateHint} disabled={disabled} onChange={event=>patch(index,'start_date',event.target.value)}/></label>
    {!entry.current&&<label>{t.end}<input value={entry.end_date||''} inputMode="numeric" placeholder={t.dateHint} disabled={disabled} onChange={event=>patch(index,'end_date',event.target.value)}/></label>}
    <label className="professional-history-current"><input type="checkbox" checked={!!entry.current} disabled={disabled} onChange={event=>patch(index,'current',event.target.checked)}/>{t.current}</label>
    <label className="professional-history-description">{t.description}<textarea value={entry.description||''} maxLength={1000} disabled={disabled} onChange={event=>patch(index,'description',event.target.value)}/></label>
   </div>}
  </div>)}
 </section>;
}

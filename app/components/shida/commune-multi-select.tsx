import {useId,useState} from 'react';
import {searchName} from './registration-quartier';
import './commune-multi-select.css';

export const selectedCommunes=(value:string)=>[...new Set(value.split(/[,\n]/).map(name=>name.trim()).filter(Boolean))];

type Props={value:string;options:string[];onChange:(value:string)=>void;separator?:','|'\n';label:string;searchLabel:string;summary:(count:number)=>string;selectAllLabel:string;clearLabel:string;removeLabel:string;inline?:boolean};

export function CommuneMultiSelect({value,options,onChange,separator='\n',label,searchLabel,summary,selectAllLabel,clearLabel,removeLabel,inline=false}:Props){
 const [open,setOpen]=useState(false),[query,setQuery]=useState('');
 const id=useId(),selected=selectedCommunes(value);
 const visible=options.filter(name=>searchName(name).includes(searchName(query)));
 const update=(names:string[])=>onChange(names.join(separator));
 const toggle=(name:string)=>update(selected.includes(name)?selected.filter(item=>item!==name):[...selected,name]);
 const menu=<div className="commune-multi-menu"><label className="commune-multi-search" htmlFor={`${id}-search`}>{searchLabel}<input id={`${id}-search`} type="search" value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')event.preventDefault();}}/></label><div className="commune-multi-actions"><button type="button" onClick={()=>update([...selected,...visible.filter(name=>!selected.includes(name))])}>{selectAllLabel}</button><button type="button" onClick={()=>update(selected.filter(name=>!visible.includes(name)))}>{clearLabel}</button></div><div className="commune-multi-list" role="group" aria-label={label}>{visible.map(name=><label key={name}><input type="checkbox" checked={selected.includes(name)} onChange={()=>toggle(name)}/><span>{name}</span></label>)}</div></div>;
 if(inline)return <div className="commune-multi-select commune-multi-inline">{menu}</div>;
 return <div className="commune-multi-select ws-zone-picker" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}} onKeyDown={event=>{if(event.key==='Escape'){setOpen(false);document.getElementById(id)?.focus();}}}><label htmlFor={id}>{label}</label><button type="button" id={id} aria-expanded={open} onClick={()=>{setQuery('');setOpen(!open);}}>{summary(selected.length)} <span aria-hidden="true">▾</span></button>{open&&<div className="ws-zone-menu">{menu}</div>}<div className="ws-zone-tags">{selected.map(name=><button type="button" key={name} aria-label={`${removeLabel} ${name}`} onClick={()=>toggle(name)}>{name} ×</button>)}</div></div>;
}

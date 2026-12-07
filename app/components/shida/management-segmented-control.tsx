'use client';
import type {KeyboardEvent} from 'react';
import './management-segmented-control.css';

export function ManagementSegmentedControl<T extends string>({label,options,value,onChange}:{label:string;options:readonly {value:T;label:string}[];value:T;onChange:(value:T)=>void}){
 function onKeyDown(event:KeyboardEvent<HTMLDivElement>){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const buttons=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
  const current=buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(current+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
  event.preventDefault();buttons[next]?.focus();
 }
 return <div className="shida-segmented-control" role="group" aria-label={label} onKeyDown={onKeyDown}>{options.map(option=><button type="button" key={option.value} aria-pressed={option.value===value} onClick={()=>onChange(option.value)}>{option.label}</button>)}</div>;
}

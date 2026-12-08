"use client";
import {useEffect,useRef,useState} from 'react';
import {useWenzeApi} from '../../lib/wenze-seller-api';
import type {WenzeLocale} from '../../lib/wenze-copy';
import {sellerText} from '../../lib/wenze-seller-copy';
import {reportScheduleText} from '../../lib/wenze-report-schedule-copy';
import {NotificationActionMenu} from './notification-action-menu';

type Timing={zone:string;weekday:number;month_day:number;clock:string};
type Dates={next_run_at:string|null;period_start:string|null;period_end:string|null};
type Schedule=Dates&{frequency:string;enabled:boolean;formats:string[];timing?:Timing;timezone?:string;revision:number;last_run?:string};
function DatesView({dates,zone,locale}:{dates:Dates;zone:string;locale:WenzeLocale}){
 const format=(s:string,time=false,end=false)=>new Intl.DateTimeFormat(locale,{timeZone:zone,dateStyle:'long',...(time?{timeStyle:'short'}:{})}).format(new Date(Date.parse(s)-(end?1:0)));
 return dates.next_run_at&&dates.period_start&&dates.period_end?<dl className="wm-report-dates"><div><dt>{reportScheduleText(locale,'next')}</dt><dd>{format(dates.next_run_at,true)}</dd></div><div><dt>{reportScheduleText(locale,'period')}</dt><dd>{format(dates.period_start)} – {format(dates.period_end,false,true)}</dd></div></dl>:null;
}
export function ReportSchedules({base,items,zone,locale,reload}:{base:string;items:Schedule[];zone:string;locale:WenzeLocale;reload:()=>Promise<void>}){
 const {request}=useWenzeApi(),t=(key:string)=>sellerText(locale,key);
 const [edit,setEdit]=useState(false),[frequency,setFrequency]=useState('weekly'),[timing,setTiming]=useState<Timing>({zone,weekday:0,month_day:1,clock:'09:00'}),[formats,setFormats]=useState<string[]>(['pdf']);
 const [preview,setPreview]=useState<Dates|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),lock=useRef(false);
 function open(f:string){const existing=items.find(s=>s.frequency===f);setFrequency(f);setTiming(existing?.timing??{zone,weekday:0,month_day:1,clock:'09:00'});const selected=existing?.formats.filter(x=>x==='pdf'||x==='xlsx');setFormats(selected?.length?selected:['pdf']);setEdit(true);setError('');}
 useEffect(()=>{if(!edit)return;let active=true;const task=setTimeout(()=>{setPreview(null);void request(base+'/report-schedules/'+frequency+'/preview',{method:'POST',body:JSON.stringify(timing)}).then(value=>{if(active){setPreview(value as Dates);setError('');}}).catch(()=>{if(active)setError(t('unavailable'));});},100);return()=>{active=false;clearTimeout(task);};},[base,edit,frequency,timing,request,locale]); // eslint-disable-line react-hooks/exhaustive-deps
 async function save(f:string,selected:string[],settings:Timing,enabled:boolean){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await request(base+'/report-schedules/'+f,{method:'PUT',body:JSON.stringify({language:locale,enabled,timing:settings,formats:selected,expected_revision:items.find(s=>s.frequency===f)?.revision})});await reload();setEdit(false);}catch{setError(t('unavailable'));}finally{lock.current=false;setBusy(false);}}
 return <div className="wm-period wm-schedules">{error&&<p role="alert">{error}</p>}{!edit?<><header className="wm-schedule-toolbar"><button className="seller-primary" onClick={()=>open(items.some(s=>s.frequency==='weekly')?'monthly':'weekly')}>+ {reportScheduleText(locale,'create')}</button></header>{items.map(s=>{const scheduleZone=s.timing?.zone??s.timezone??zone,clock=s.timing?.clock,weekday=s.timing?.weekday,dayName=weekday==null?'':new Intl.DateTimeFormat(locale,{weekday:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1+weekday))),timingLabel=s.frequency==='weekly'?(weekday==null?'':reportScheduleText(locale,'everyWeekday').replace('{day}',dayName)):s.timing?.month_day?reportScheduleText(locale,'monthDay').replace('{day}',String(s.timing.month_day)):reportScheduleText(locale,'lastMonthDay');const toggleLabel=reportScheduleText(locale,s.enabled?'pause':'resume');return <section className="wm-schedule" key={s.frequency}><div className="wm-schedule-head"><div><h3>{reportScheduleText(locale,s.frequency==='weekly'?'weekly':'monthly')}</h3><span className="wm-schedule-state" data-active={s.enabled}>{reportScheduleText(locale,s.enabled?'active':'paused')}</span></div><NotificationActionMenu label={reportScheduleText(locale,'actions')} disabled={busy||!s.timing} actions={[reportScheduleText(locale,'edit'),toggleLabel]} onAction={action=>{if(!s.timing)return;if(action===reportScheduleText(locale,'edit'))open(s.frequency);else void save(s.frequency,s.formats.filter(f=>f!=='whatsapp_summary').length?s.formats.filter(f=>f!=='whatsapp_summary'):['pdf'],s.timing,!s.enabled);}}/></div>{clock&&<p className="wm-schedule-time">{timingLabel} {reportScheduleText(locale,'at')} {clock} · {scheduleZone}</p>}<DatesView dates={s} zone={scheduleZone} locale={locale}/><p className="wm-schedule-formats">{s.formats.filter(f=>f==='pdf'||f==='xlsx').map(f=>f.toUpperCase()).join(' · ')||'PDF'}</p>{s.last_run&&<a className="wm-schedule-last" href={'?view=reports&store='+base.split('/').pop()+'&run='+s.last_run+'#'+s.last_run}>{reportScheduleText(locale,'last')}</a>}</section>;})}</> :<section className="wm-schedule-editor">
   <h2>{reportScheduleText(locale,items.some(s=>s.frequency===frequency)?'editHeading':'create')}</h2>
   <form className="wm-schedule-form" onSubmit={e=>{e.preventDefault();void save(frequency,formats,timing,true);}}>
    <div className="wm-schedule-fields">
     <label>{reportScheduleText(locale,'frequency')}
      <select value={frequency} onChange={e=>open(e.target.value)}><option value="weekly">{reportScheduleText(locale,'weeklyOption')}</option><option value="monthly">{reportScheduleText(locale,'monthlyOption')}</option></select>
     </label>
     <label>{reportScheduleText(locale,'generationDay')}
      <select value={frequency==='weekly'?timing.weekday:timing.month_day} onChange={e=>setTiming({...timing,[frequency==='weekly'?'weekday':'month_day']:Number(e.target.value)})}>
       {frequency==='weekly'?Array.from({length:7},(_,i)=><option key={i} value={i}>{new Intl.DateTimeFormat(locale,{weekday:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1+i)))}</option>):<><option value={0}>{reportScheduleText(locale,'lastDay')}</option>{Array.from({length:31},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</>}
      </select>
     </label>
     <label>{reportScheduleText(locale,'time').replace('{zone}',timing.zone.split('/').pop()??timing.zone)}
      <input type="time" required value={timing.clock} onChange={e=>setTiming({...timing,clock:e.target.value})}/>
     </label>
    </div>
    {frequency==='monthly'&&timing.month_day>28&&<p className="wm-schedule-help">{reportScheduleText(locale,'monthEndHelp')}</p>}
    <fieldset className="wm-schedule-formats-field"><legend>{reportScheduleText(locale,'formats')}</legend>
     {(['pdf','xlsx'] as const).map(f=><label key={f}><input type="checkbox" checked={formats.includes(f)} onChange={e=>setFormats(e.target.checked?[...formats,f]:formats.filter(v=>v!==f))}/>{f==='pdf'?'PDF':reportScheduleText(locale,'excel')}</label>)}
    </fieldset>
    <p className="wm-schedule-help">{reportScheduleText(locale,'readyNotice')}</p>
    {preview&&<DatesView dates={preview} zone={timing.zone} locale={locale}/>}
    <div className="wm-schedule-actions"><button type="submit" className="seller-primary" disabled={busy||!formats.length||!timing.clock}>{reportScheduleText(locale,'save')}</button><button type="button" disabled={busy} onClick={()=>setEdit(false)}>{t('cancel')}</button></div>
   </form>
  </section>}</div>;
}
export type {Schedule};

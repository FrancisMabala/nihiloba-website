'use client';
import Image from 'next/image';
import {useEffect,useState,type ReactNode} from 'react';
import {missionTerms,missionProblem,payload,type MissionValues,type Terms} from '../../lib/mission-form';
import {listingText} from '../../lib/personal-missions-copy';
import {missionText} from '../../lib/mission-copy';
import {occText,type OccLocale} from '../../lib/occasional-copy';
import {candidateMissions,weekdays,toggle,workCities} from '../../lib/occasional-form';
import {personalOfferCopy} from '../../lib/personal-offer-copy';
import {MissionPresentation} from './mission-presentation';
import {offerFormCopy} from '../../lib/personal-offer-form';
import {quartiersFor} from './registration-quartier';
import {MissionPicker} from './mission-picker';
import './occasional-wizard.css';
type PreviewIdentity = {owner_name: string; public_label: string; photo_ref: string | null};
type Review = MissionValues & {preview_identity?: PreviewIdentity};

function PreviewAuthor({identity,binding,locale}:{identity:PreviewIdentity;binding:string;locale:OccLocale}){
 const ref=identity.photo_ref;
 const [src,setSrc]=useState<string>();
 useEffect(()=>{
   if(!ref || !/^AST_[A-Za-z0-9_-]{1,76}$/.test(ref) || !binding)return;
   const ctrl=new AbortController();
   let url:string|undefined;
   void fetch('/api/shida/personal/employer-photo/?'+new URLSearchParams({asset_ref:ref}),{
     credentials:'same-origin',cache:'no-store',signal:ctrl.signal,headers:{'X-Shida-Session':binding}
   }).then(async r=>{
     if(!r.ok||r.headers.get('content-type')?.split(';')[0]!=='image/jpeg')return;
     const blob=await r.blob();
     if(!ctrl.signal.aborted && blob.size && blob.size<=5242880){
       url=URL.createObjectURL(blob);
       setSrc(url);
     }
   }).catch(()=>{ /* The public label remains visible if the image is unavailable. */ });
   return ()=>{ctrl.abort();if(url)URL.revokeObjectURL(url)};
 },[binding,ref]);
 const label={fr:'Votre nom · visible par vous uniquement',en:'Your name · only visible to you',ln:'Nkombo na yo · kaka yo nde omoni yango',sw:'Jina lako · unaona wewe tu'}[locale];
 return <>
   {identity.owner_name && <div style={{background:'#f4f5f6',borderRadius:16,padding:16,marginBottom:16,overflowWrap:'anywhere'}}><small>{label}</small><br/><strong>{identity.owner_name}</strong></div>}
   <p>{missionText(locale,'candidatePreview')}</p>
   <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:12}}>
     {src ? <Image src={src} width={48} height={48} alt="" unoptimized onError={()=>setSrc(undefined)} style={{borderRadius:'50%',objectFit:'cover'}}/> : <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="#f3f5f4"/><g stroke="#53635c" strokeWidth="2" fill="none"><circle cx="24" cy="18" r="6"/><path d="M12 36v-3c0-9 24-9 24 0v3Z"/></g></svg>}
     <strong>{identity.public_label}</strong>
   </div>
 </>;
}
type Props={binding?:string;editLabel?:string;locations?:{kinshasa_communes:string[];quartiers:Record<string,string[]>};locale:OccLocale;values:MissionValues;change:(v:MissionValues)=>void;busy:boolean;pending:boolean;preview:(v:MissionValues)=>Promise<MissionValues>;cancel:()=>void;save?:()=>void;publish:()=>void};
export function MissionWizard({binding,editLabel,locations,locale,values,change,busy,pending,preview,cancel,save,publish}:Props){
 const t=(k:string)=>missionText(locale,k),o=(k:string)=>occText(locale,k),c=personalOfferCopy[locale],m=missionTerms(values);
 const [step,go]=useState(0),[result,setResult]=useState<Review|null>(null),[confirmed,confirm]=useState(false),[error,setError]=useState(''),[checking,check]=useState(false),[manual,setManual]=useState<boolean|null>(null),[customDays,showDays]=useState(!!m.schedule_note),[ref,reference]=useState<{kinshasa_communes:string[];quartiers:Record<string,string[]>}>(locations??{kinshasa_communes:[],quartiers:{}});
 useEffect(()=>{if(locations)return;const ctl=new AbortController();void fetch('/api/shida/registration-reference/?resource=locations',{signal:ctl.signal}).then(r=>r.ok?r.json():null).then(r=>{if(r)reference(r)}).catch(()=>{});return()=>ctl.abort()},[locations]);
 const [old]=useState(()=>values.mission_terms?{}:values);
 const [payChosen,choosePay]=useState(!!m.rate||!old.budget);
 const update=(v:MissionValues,p:Partial<Terms>={})=>{confirm(false);setError('');change({...values,...v,mission_terms:JSON.stringify({...m,...p})})};
 const fail=(key:string)=>{setError(key);requestAnimationFrame(()=>document.querySelector<HTMLElement>('#mission-'+key)?.focus())};
 async function next(){const invalid=missionProblem(values,m,step,ref.kinshasa_communes);if(invalid){fail(invalid);return}if(step===1&&!payChosen){fail('rate');return}
 if(step===0){go(1);return}check(true);
 try{setResult(await preview(payload(values)));confirm(false);go(2)}catch(err){const key=err instanceof Error?err.message:'';const simple=['category','custom','job','short_summary','work_city','commune','quartier'].includes(key);if(simple)go(0);else go(1);fail(key)}finally{check(false)}}
 const field=(key:string,label:string,node:ReactNode)=><div className="mission-field" id={'mission-'+key} tabIndex={-1}><strong>{label}</strong>{node}{error===key&&<small role="alert">{key==='short_summary'?t('descriptionHelp'):o('invalid')}</small>}</div>;
 const input=(k:string,label:string,v:string,cb:(s:string)=>void,type='text')=>field(k,label,<input aria-label={label} maxLength={160} type={type} value={v} onChange={e=>cb(e.target.value)}/>);
 const choices=(k:string,label:string,keys:string[],selected:string[],cb:(v:string)=>void,translate=t)=>field(k,label,<div>{k==='category'&&<p>{listingText(locale,'workExample')}</p>}<div className="occ-options">{keys.map(v=><button className="button" type="button" key={v} aria-pressed={selected.includes(v)} onClick={()=>cb(v)}><span aria-hidden="true">{selected.includes(v)?'●':'○'}</span> {translate(v)}</button>)}</div></div>);
 const loc=(k:string,v:string)=>{if(k!=='quartier')setManual(null);update({...k==='work_city'?{commune:'',quartier:''}:k==='commune'?{quartier:''}:{},[k]:v})};
 const location=(k:string,label:string,opts:string[],strict=false)=>field(k,label,<MissionPicker id={'select-'+k} value={values[k]||''} label={label} options={opts} strict={strict} onChange={v=>loc(k,v)}/>);
 const flag=(k:'date_flexible'|'overnight')=><label className="candidate-checkbox"><input type="checkbox" checked={m[k]} onChange={e=>update({},k==='date_flexible'?{date_flexible:e.target.checked,day:''}:{overnight:e.target.checked})}/>{t(k)}</label>;
 const kin=values.work_city?.trim().toLowerCase()==='kinshasa';
 const quartiers=ref.quartiers?.[values.commune||'']?.length?ref.quartiers[values.commune!]:quartiersFor(values.commune||'');
 const useManual=manual??(!kin||!!values.quartier&&!quartiers.includes(values.quartier));
 const prior=(value:string|null|undefined)=>value&&<p className="mission-prior">{t('prior')} · {value}</p>;
 const experiences=Array.from(new Set([...offerFormCopy[locale].experience,...(m.experience?[m.experience]:[])]));
 const categoryOptions=[...candidateMissions,'custom'];
 return <div className="occ-wizard mission-wizard"><div className="mission-progress"><span>{listingText(locale,'stepProgress').replace('{n}',String(step+1))} · {t(['s1','s2','review'][step])}</span><progress value={step+1} max={3} aria-label={listingText(locale,'stepProgress').replace('{n}',String(step+1))}/></div><ol className="candidate-steps">{['s1','s2','review'].map((k,i)=><li key={k} aria-current={step===i?'step':undefined}><span>{i<step?'✓':i+1}</span>{t(k)}</li>)}</ol><form className="candidate-form" onSubmit={e=>{e.preventDefault();if(step<2)void next();else if(confirmed)publish()}}><h2>{t(step===0?'s1':step===1?'conditions':editLabel?'reviewChanges':'reviewAction')}</h2><fieldset className="occ-body" disabled={busy||pending||checking}>
 {step===0&&<>{field('category',t('type')+' *',<MissionPicker id="select-category" strict label={t('type')+' *'} options={categoryOptions.map(t)} value={m.category?t(m.category):''} onChange={name=>{const category=categoryOptions.find(k=>t(k)===name)||'';update({job:values.job||(!category||category==='custom'?'':name)},{category,custom:category==='custom'?m.custom:''})}}/>)}
 {!categoryOptions.includes(m.category)&&<p className="mission-type-help" role="status">{listingText(locale,'chooseWorkType')}{m.category&&<> {listingText(locale,'savedWorkType')}: {m.category}</>}</p>}
 {m.category==='custom'&&input('custom',t('customName')+' *',m.custom,v=>update({job:!values.job||values.job===m.custom?v:values.job},{custom:v}))}
 {input('job',t('job')+' *',values.job||'',v=>update({job:v}))}
 {field('short_summary',t('short_summary')+' *',<textarea aria-label={t('short_summary')} maxLength={1500} value={values.short_summary||''} placeholder={t('descriptionHelp')} onChange={e=>update({short_summary:e.target.value})}/>)}
 <h3>{t('workplace')}</h3><p>{t('privacy')}</p><div className="occ-inline">{location('work_city',o('city')+' *',workCities)}{kin?location('commune',c.fields.commune+' *',ref.kinshasa_communes,true):input('commune',c.fields.commune,values.commune||'',v=>loc('commune',v))}
 {(!kin||values.commune)&&<div>{useManual?input('quartier',t('district'),values.quartier||'',v=>loc('quartier',v)):location('quartier',t('district'),quartiers,true)}{kin&&<button className="mission-link" type="button" onClick={()=>setManual(!useManual)}>{t(useManual?'chooseListed':'manual')}</button>}</div>}</div></>}
 {step===1&&<div className="mission-condition-grid"><div>{!m.frequency&&prior(old.duration_frequency)}{choices('frequency',t('frequency')+' *',['once','regular'],[m.frequency],v=>{if(v!==m.frequency)update({},v==='once'?{frequency:v,weekdays:[],schedule_note:'',start_date:''}:{frequency:v,day:'',date_flexible:false})})}
 {m.frequency==='once'&&<>{flag('date_flexible')}{!m.date_flexible&&input('day',t('day'),m.day,v=>update({},{day:v}),'date')}</>}
 {m.frequency==='regular'&&<>{choices('weekdays',o('days'),weekdays,m.weekdays,v=>update({},{weekdays:toggle(m.weekdays,v)}),o)}{!customDays&&<button type="button" className="mission-link" onClick={()=>showDays(true)}>{t('schedule_note')}</button>}{customDays&&input('schedule_note',t('schedule_note'),m.schedule_note,v=>update({},{schedule_note:v}))}{input('start_date',t('start_date'),m.start_date,v=>update({},{start_date:v}),'date')}</>}
 {!m.hours&&prior(old.work_schedule)}{choices('hours',t('hours')+' *',['fixed','flexible'],[m.hours],v=>{if(v!==m.hours)update({},{hours:v,start:'',end:'',overnight:false})})}
 {m.hours==='fixed'&&<><div className="occ-inline">{input('start',t('start'),m.start,v=>update({},{start:v}),'time')}{input('end',t('end'),m.end,v=>update({},{end:v}),'time')}</div>{flag('overnight')}</>}
 </div><div>{!payChosen&&prior(old.budget)}{choices('rate',t('pay'),['omit','agree','amount'],[m.rate||(payChosen?'omit':'')],v=>{choosePay(true);if(v!==(m.rate||'omit'))update({},{rate:v==='omit'?'':v,amount:'',unit:'',currency:''})},v=>t(v==='agree'?'agreePay':v==='omit'?'nonSpecified':'indicateAmount'))}
 {m.rate==='amount'&&<div className="occ-inline">{input('amount',o('amount'),m.amount,v=>update({},{amount:v}))}{(['currency','unit'] as const).map(k=><label key={k}>{o(k)}<select aria-label={o(k)} value={m[k]} onChange={e=>update({},{[k]:e.target.value})}><option value="">—</option>{(k==='currency'?['USD','CDF']:['hour','day','mission']).map(v=><option value={v} key={v}>{o(v)}</option>)}</select></label>)}</div>}
 {field('experience',t('experience'),<select aria-label={t('experience')} value={m.experience} onChange={e=>update({},{experience:e.target.value})}><option value="">—</option>{experiences.map(x=><option key={x}>{x}</option>)}</select>)}</div></div>}
 {step===2&&result&&<>{binding && result.preview_identity ? <PreviewAuthor key={result.preview_identity.photo_ref??'none'} binding={binding} identity={result.preview_identity} locale={locale}/> : <p>{t('candidatePreview')}</p>}<MissionPresentation locale={locale} title={result.job||''} location={[result.work_city,result.commune,result.quartier].filter(Boolean).join(', ')} description={result.short_summary} frequency={result.duration_frequency} hours={result.work_schedule} pay={result.budget} experience={result.optional_experience}/><div className="mission-review-links"><button className="mission-link" type="button" onClick={()=>go(0)}>{t('change1')}</button><button className="mission-link" type="button" onClick={()=>go(1)}>{t('change2')}</button></div><label className="candidate-checkbox"><input type="checkbox" checked={confirmed} onChange={e=>confirm(e.target.checked)}/>{t('checked')}</label></>}
 </fieldset>{error&&!document.getElementById('mission-'+error)&&<p role="alert">{c.error}</p>}
 {save&&step===0&&(!old.duration_frequency||m.frequency)&&(!old.work_schedule||m.hours)&&payChosen&&<button className="mission-link" type="button" disabled={busy||pending} onClick={save}>{c.save}</button>}
 <div className="candidate-actions"><button className="button" type="button" disabled={busy||pending||checking} onClick={()=>step?go(step-1):cancel()}>{step?c.back:listingText(locale,'cancel')}</button><button className="button button-primary" disabled={busy||checking||step===2&&!confirmed}>{step===2?(editLabel||t('publishListing')):step===1?t('reviewAction'):c.next}</button></div></form></div>
}

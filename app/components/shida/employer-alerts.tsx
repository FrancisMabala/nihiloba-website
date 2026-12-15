'use client';

import {useEffect,useRef,useState} from 'react';
import {jobSearchRequest,type JobSavedSearch,type JobSavedSearches,type JobSavedSearchCriteria,type JobSearchItem,type JobSearchList} from '../../lib/job-search-api';
import {MarketplaceImage} from './marketplace-image';
import {useConfirmation} from './confirmation-dialog';
import './employer-alerts.css';

type Locale='fr'|'en'|'ln'|'sw';
type Frequency=JobSavedSearch['frequency'];
type Form={name:string;criteria:Record<keyof JobSavedSearchCriteria,string>;frequency:Frequency};
const emptyForm=():Form=>({name:'',criteria:{query:'',city:'',area:'',commune:'',category:'',contract:''},frequency:'daily'});
const copy={
 fr:{new:'Nouvelle alerte',saved:'Recherches enregistrées',none:'Aucune recherche enregistrée.',name:'Nom de la recherche',query:'Métier ou mots clés',city:'Ville',area:'Province ou région',commune:'Commune',category:'Catégorie',contract:'Contrat',frequency:'Fréquence',instant:'Immédiate',daily:'Résumé quotidien',weekly:'Résumé hebdomadaire',off:'Désactivée',save:'Enregistrer',cancel:'Annuler',edit:'Modifier',pause:'Mettre en pause',resume:'Réactiver',remove:'Supprimer',removeQuestion:'Supprimer cette recherche enregistrée ?',followed:'Entreprises suivies',followEmpty:'Suivez une entreprise pour choisir ses alertes.',on:'Alertes Web activées',notOn:'Alertes Web désactivées',web:'Les alertes d’offres apparaissent sur SHIDA. Aucun message WhatsApp n’est envoyé automatiquement.',error:'Impossible d’enregistrer ce changement.',retry:'Réessayer',loading:'Chargement…',limit:'Vous pouvez enregistrer jusqu’à 20 recherches.',required:'Indiquez au moins un critère.',updated:'Préférence enregistrée.',previous:'Précédent',next:'Suivant',all:'Toutes'},
 en:{new:'New alert',saved:'Saved searches',none:'No saved searches yet.',name:'Search name',query:'Role or keywords',city:'City',area:'Province or region',commune:'District',category:'Category',contract:'Contract',frequency:'Frequency',instant:'Instant',daily:'Daily summary',weekly:'Weekly summary',off:'Off',save:'Save',cancel:'Cancel',edit:'Edit',pause:'Pause',resume:'Resume',remove:'Delete',removeQuestion:'Delete this saved search?',followed:'Followed organisations',followEmpty:'Follow an organisation to choose its alerts.',on:'Web alerts on',notOn:'Web alerts off',web:'Job alerts appear on SHIDA. No automatic WhatsApp messages are sent.',error:'Could not save this change.',retry:'Try again',loading:'Loading…',limit:'You can save up to 20 searches.',required:'Add at least one search criterion.',updated:'Preference saved.',previous:'Previous',next:'Next',all:'All'},
 ln:{new:'Mayebisi ya sika',saved:'Boluki ebombami',none:'Boluki ebombami ezali naino te.',name:'Nkombo ya boluki',query:'Mosala to maloba ya koluka',city:'Engumba',area:'Etuka',commune:'Komini',category:'Etape',contract:'Lolenge ya contrat',frequency:'Ntango ya mayebisi',instant:'Na mbala moko',daily:'Mokolo na mokolo',weekly:'Pɔsɔ na pɔsɔ',off:'Ekangami',save:'Bomba',cancel:'Tika',edit:'Bongisa',pause:'Pema',resume:'Fungola lisusu',remove:'Longola',removeQuestion:'Longola boluki oyo ebombami?',followed:'Baentreprise olandaka',followEmpty:'Landa entreprise mpo na kopona mayebisi.',on:'Mayebisi ya Web efungwami',notOn:'Mayebisi ya Web ekangami',web:'Mayebisi ya mosala ekomonana na SHIDA. WhatsApp ekotinda nsango yango moko te.',error:'Tokoki kobomba mbongwana oyo te.',retry:'Meka lisusu',loading:'Kozwa…',limit:'Okoki kobomba boluki 20.',required:'Lakisa likambo moko ya koluka.',updated:'Boponi ebombami.',previous:'Ya liboso',next:'Ya sima',all:'Nyonso'},
 sw:{new:'Arifa mpya',saved:'Utafutaji uliohifadhiwa',none:'Bado hakuna utafutaji uliohifadhiwa.',name:'Jina la utafutaji',query:'Kazi au maneno muhimu',city:'Jiji',area:'Mkoa au eneo',commune:'Wilaya',category:'Aina',contract:'Mkataba',frequency:'Marudio',instant:'Mara moja',daily:'Muhtasari wa kila siku',weekly:'Muhtasari wa kila wiki',off:'Zimezimwa',save:'Hifadhi',cancel:'Ghairi',edit:'Hariri',pause:'Sitisha',resume:'Washa tena',remove:'Futa',removeQuestion:'Futa utafutaji huu uliohifadhiwa?',followed:'Mashirika unayofuata',followEmpty:'Fuata shirika ili kuchagua arifa zake.',on:'Arifa za Web zimewashwa',notOn:'Arifa za Web zimezimwa',web:'Arifa za kazi zinaonekana kwenye SHIDA. Hakuna ujumbe wa WhatsApp unaotumwa kiotomatiki.',error:'Imeshindikana kuhifadhi mabadiliko.',retry:'Jaribu tena',loading:'Inapakia…',limit:'Unaweza kuhifadhi hadi utafutaji 20.',required:'Weka angalau kigezo kimoja cha kutafuta.',updated:'Chaguo limehifadhiwa.',previous:'Iliyotangulia',next:'Inayofuata',all:'Zote'},
} as const;
const fields=['query','city','area','commune'] as const;
const frequencies=['instant','daily','weekly','off'] as const;
function fromSearch(search:JobSavedSearch):Form{return {name:search.name,criteria:Object.fromEntries(Object.entries(search.criteria).map(([key,value])=>[key,value??''])) as Form['criteria'],frequency:search.frequency}}

export function EmployerAlerts({locale,binding,unauthorized,revision}:{locale:Locale;binding:string;unauthorized:()=>void;revision:number}){
 const t=copy[locale];
 const [data,setData]=useState<{searches:JobSavedSearches;following:JobSearchList}|null>(null),[page,setPage]=useState(1),[reload,setReload]=useState(0);
 const [editing,setEditing]=useState<JobSavedSearch|null|undefined>(undefined),[form,setForm]=useState<Form>(emptyForm),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const auth=useRef(unauthorized),lock=useRef(false),generation=useRef(0);
 const {request:confirm,confirmation}=useConfirmation(locale);
 useEffect(()=>{auth.current=unauthorized},[unauthorized]);
 useEffect(()=>{const ctrl=new AbortController(),epoch=++generation.current;
  Promise.all([jobSearchRequest<JobSavedSearches>(binding,locale,'saved-searches','GET',undefined,ctrl.signal),jobSearchRequest<JobSearchList>(binding,locale,`following?page=${page}&cards=1`,'GET',undefined,ctrl.signal)]).then(([searches,following])=>{if(!ctrl.signal.aborted&&generation.current===epoch){setData({searches,following});setError('')}}).catch(value=>{if(!ctrl.signal.aborted&&generation.current===epoch){if(value.status===401)auth.current();else setError(t.error)}});
  return()=>{generation.current=epoch+1;ctrl.abort()};},[binding,locale,page,revision,reload,t.error]);
 function update(key:keyof Form['criteria'],value:string){setForm(current=>({...current,criteria:{...current.criteria,[key]:value}}))}
 function begin(search?:JobSavedSearch){failedAlert.current=null;setEditing(search??null);setForm(search?fromSearch(search):emptyForm());setError('');setNotice('')}
 function refresh(){setReload(value=>value+1)}
 const failedAlert=useRef<{binding:string;epoch:number;relation:string;enabled:boolean}|null>(null);
 async function mutate(path:string,method:'POST'|'PUT',body:unknown,alert?:{relation:string;enabled:boolean}){
  if(lock.current)return false;
  const epoch=generation.current;
  lock.current=true;failedAlert.current=null;setBusy(true);setError('');setNotice('');
  try{
   await jobSearchRequest(binding,locale,path,method,body);
   if(epoch!==generation.current)return false;
   setNotice(t.updated);refresh();return true;
  }catch(value){
   if(epoch!==generation.current)return false;
   const status=(value as {status?:number}).status;
   if(status===401)auth.current();
   else{
    if(alert&&(!status||status>=500))failedAlert.current={...alert,binding,epoch};
    setError(t.error);if(status===409)refresh();
   }
   return false;
  }finally{lock.current=false;setBusy(false)}
 }
 function setCompanyAlert(relation:string,enabled:boolean){
  return mutate(`relations/${relation}/notifications`,'PUT',{enabled},{relation,enabled});
 }
 function retry(){
  const target=failedAlert.current;
  if(target&&target.binding===binding&&target.epoch===generation.current&&
    data?.following.items.some(item=>item.relation_ref===target.relation&&item.available&&!!item.notifications!==target.enabled)){
   void setCompanyAlert(target.relation,target.enabled);
  }else refresh();
 }
 async function save(){const criteria=Object.fromEntries(Object.entries(form.criteria).map(([key,value])=>[key,value.trim()||null]));if(!Object.values(criteria).some(Boolean)){setError(t.required);return}if(!form.name.trim()){setError(t.name);return}const result=await mutate(editing?`saved-searches/${editing.reference}`:'saved-searches',editing?'PUT':'POST',{name:form.name.trim(),criteria,frequency:form.frequency,...(editing?{expected_revision:editing.revision}:{})});if(result)setEditing(undefined)}
 function remove(search:JobSavedSearch){confirm({title:t.removeQuestion,description:search.name,confirmLabel:t.remove,cancelLabel:t.cancel,retryLabel:t.retry,onConfirm:async()=>{await mutate(`saved-searches/${search.reference}/delete`,'POST',{expected_revision:search.revision})}})}
 const searches=data?.searches.searches??[],following=data?.following;
 return <div className="employer-alerts candidate-web-alerts">{confirmation}<p className="candidate-alert-delivery-note">{t.web}</p>
  {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error} <button type="button" disabled={busy} onClick={retry}>{t.retry}</button></p>}
  {!data&&!error&&<p role="status">{t.loading}</p>}
  {data&&<><section><div className="candidate-alert-section-heading"><h3>{t.saved}</h3>{editing===undefined&&searches.length<20&&<button type="button" onClick={()=>begin()}>{t.new}</button>}</div>
   {!searches.length&&editing===undefined&&<p>{t.none}</p>}
   {searches.length>=20&&<p>{t.limit}</p>}
   <div className="candidate-saved-search-list">{searches.map(search=><div className="candidate-saved-search-row" key={search.reference}><span><strong>{search.name}</strong><small>{Object.values(search.criteria).filter(Boolean).join(' · ')}</small><small>{t[search.frequency]}</small></span><div><button type="button" disabled={busy} onClick={()=>begin(search)}>{t.edit}</button><button type="button" disabled={busy} onClick={()=>void mutate(`saved-searches/${search.reference}`,'PUT',{name:search.name,criteria:search.criteria,frequency:search.frequency==='off'?'daily':'off',expected_revision:search.revision})}>{search.frequency==='off'?t.resume:t.pause}</button><button type="button" disabled={busy} onClick={()=>remove(search)}>{t.remove}</button></div></div>)}</div>
   {editing!==undefined&&<form className="candidate-saved-search-form" onSubmit={event=>{event.preventDefault();void save()}}><label>{t.name}<input value={form.name} maxLength={80} onChange={event=>setForm(current=>({...current,name:event.target.value}))}/></label>
    {fields.map(key=><label key={key}>{t[key]}<input value={form.criteria[key]} maxLength={120} onChange={event=>update(key,event.target.value)}/></label>)}
    <label>{t.category}<select value={form.criteria.category} onChange={event=>update('category',event.target.value)}><option value="">{t.all}</option>{(data.searches.categories??[]).map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
    <label>{t.contract}<select value={form.criteria.contract} onChange={event=>update('contract',event.target.value)}><option value="">{t.all}</option>{(data.searches.contracts??[]).map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
    <label>{t.frequency}<select value={form.frequency} onChange={event=>setForm(current=>({...current,frequency:event.target.value as Frequency}))}>{frequencies.map(frequency=><option key={frequency} value={frequency}>{t[frequency]}</option>)}</select></label>
    <div><button type="submit" disabled={busy}>{t.save}</button><button type="button" disabled={busy} onClick={()=>setEditing(undefined)}>{t.cancel}</button></div></form>}
  </section><section><h3>{t.followed}</h3>{!following?.items.length&&<p>{t.followEmpty}</p>}
   {following?.items.map((item:JobSearchItem)=><div className="employer-alert-row" key={item.relation_ref}><span className="workspace-record-icon follow-tile"><MarketplaceImage src={item.logo??null} alt="" sizes="44px" fallback={Array.from(item.name||'')[0]?.toLocaleUpperCase(locale)||'•'}/></span><strong>{item.name}</strong><button role="switch" type="button" aria-checked={!!item.notifications} aria-label={`${item.name}: ${item.notifications?t.on:t.notOn}`} disabled={busy||!item.available} onClick={()=>void setCompanyAlert(item.relation_ref,!item.notifications)}>{item.notifications?t.on:t.notOn}</button></div>)}
   {following&&(page>1||following.has_more)&&<nav className="candidate-actions">{page>1&&<button type="button" disabled={busy} onClick={()=>setPage(value=>value-1)}>{t.previous}</button>}{following.has_more&&<button type="button" disabled={busy} onClick={()=>setPage(value=>value+1)}>{t.next}</button>}</nav>}
  </section></>}
 </div>;
}

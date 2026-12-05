"use client";
import Link from 'next/link';
import {createContext,useContext,useEffect,useRef,useState,useCallback,type ReactNode} from 'react';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import {restorePersonalSession,PERSONAL_SESSION_EVENT,type PersonalSession,PersonalSessionError} from '../../lib/personal-session-browser';
import {LOGIN_EVENT,loginUnconfirmed} from '../../lib/personal-login-browser';
import {PERSONAL_PROFILE_EVENT} from '../../lib/personal-profile-browser';
import {PersonalWhatsAppLogin} from './personal-whatsapp-login';
import {restaurantReviewCopy,restaurantReviewReasons} from '../../lib/restaurant-review-copy';

const words={en:{save:'♡ Favourite',saved:'♥ Saved',added:'Added to favourites',removed:'Removed from favourites',follow:'Follow boutique',following:'Following',favourites:'My favourites',empty:'No favourites yet.',login:'Sign in to save favourites, follow boutiques or review your purchases.',close:'Close',failed:'This action is unavailable. Please try again.',check:'Checking…',eligible:'Only buyers with a completed SHIDA order from this boutique can leave a review.',shopResponse:'Boutique response',signIn:'Sign in',refresh:'Refresh'},fr:{save:'♡ Favori',saved:'♥ Enregistré',added:'Ajouté aux favoris',removed:'Retiré des favoris',follow:'Suivre la boutique',following:'Abonné',favourites:'Mes favoris',empty:'Aucun favori pour le moment.',login:'Connectez-vous pour enregistrer des favoris, suivre des boutiques ou évaluer vos achats.',close:'Fermer',failed:'Cette action est indisponible. Réessayez.',check:'Vérification…',eligible:'Seuls les acheteurs ayant une commande SHIDA terminée dans cette boutique peuvent laisser un avis.',shopResponse:'Réponse de la boutique',signIn:'Se connecter',refresh:'Actualiser'},ln:{save:'♡ Bomba',saved:'♥ Ebombami',added:'Ebombami',removed:'Elongolami',follow:'Landa butiki',following:'Ozali kolanda',favourites:'Biloko nalingaka',empty:'Eloko ebombami naino te.',login:'Kotá mpo na kobomba biloko, kolanda babutiki to kopesa makanisi na yo.',close:'Kanga',failed:'Esimbi te. Meka lisusu.',check:'Tozali kotala…',eligible:'Kaka basombi oyo bazwaki komande ya SHIDA na butiki oyo bakoki kopesa makanisi.',shopResponse:'Eyano ya butiki',signIn:'Kota',refresh:'Talá lisusu'},sw:{save:'♡ Hifadhi',saved:'♥ Imehifadhiwa',added:'Imeongezwa kwenye vipendwa',removed:'Imeondolewa kwenye vipendwa',follow:'Fuata duka',following:'Unafuata',favourites:'Vipendwa vyangu',empty:'Bado hakuna vipendwa.',login:'Ingia ili kuhifadhi vipendwa, kufuata maduka au kutoa maoni kuhusu ununuzi wako.',close:'Funga',failed:'Imeshindikana. Jaribu tena.',check:'Inakagua…',eligible:'Wanunuzi waliokamilisha agizo la SHIDA katika duka hili pekee wanaweza kutoa maoni.',shopResponse:'Jibu la duka',signIn:'Ingia',refresh:'Onyesha upya'}};
type ReviewSummary={average:number|null;count:number};
type Buyer={binding:string|null;checking:boolean;login:()=>void;loginCompleted:number;productSaved:(reference:string,binding:string)=>Promise<boolean>;reviewSummary:ReviewSummary|null;setReviewSummary:(value:ReviewSummary|null)=>void};
const Context=createContext<Buyer>({binding:null,checking:false,login:()=>{},loginCompleted:0,productSaved:async()=>false,reviewSummary:null,setReviewSummary:()=>{}});
export function useWenzeBuyer(){return useContext(Context);}
export async function buyerRequest(path:string,binding:string,method='GET',body?:unknown,signal?:AbortSignal){
 const response=await fetch(`/api/shida/personal/wenze-buyer/${path}/`,{method,credentials:'same-origin',cache:'no-store',headers:{'X-Shida-Session':binding,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal});
 if(!response.ok)throw Error(String(response.status));return response.json();
}
export function WenzeBuyerProvider({locale,children,loginMessage}:{locale:Locale|"ln"|"sw";children:ReactNode;loginMessage?:string}){
 const [session,setSession]=useState<PersonalSession|null>(null),[checking,setChecking]=useState(true),[open,setOpen]=useState(false),[failed,setFailed]=useState(false),[loginCompleted,setLoginCompleted]=useState(0);
 const [reviewSummary,setReviewSummary]=useState<ReviewSummary|null>(null);
 const loginPanel=useRef<HTMLElement>(null),t=locale==="ln"?{signIn:"Kota",close:"Kanga",login:"Kota mpo na kokoba",failed:"Meka lisusu."}:locale==="sw"?{signIn:"Ingia",close:"Funga",login:"Ingia ili kuendelea",failed:"Jaribu tena."}:words[locale];
 const productBatch=useRef<{binding:string;pending:Map<string,{resolve:(saved:boolean)=>void;reject:(reason:unknown)=>void}[]>;timer:ReturnType<typeof setTimeout>|null;controller:AbortController}|null>(null);
 const cancelProductBatch=useCallback(()=>{const batch=productBatch.current;if(!batch)return;if(batch.timer)clearTimeout(batch.timer);batch.controller.abort();for(const waiters of batch.pending.values())for(const waiter of waiters)waiter.reject(Error('session_changed'));productBatch.current=null;},[]);
 const productSaved=useCallback((reference:string,binding:string):Promise<boolean>=>{
  let batch=productBatch.current;
  if(!batch||batch.binding!==binding){
   cancelProductBatch();
   batch={binding,pending:new Map(),timer:null,controller:new AbortController()};productBatch.current=batch;
  }
  return new Promise((resolve,reject)=>{
   const waiters=batch.pending.get(reference)??[];waiters.push({resolve,reject});batch.pending.set(reference,waiters);
   if(batch.timer)return;
   batch.timer=setTimeout(async()=>{
    batch.timer=null;
    const pending=batch.pending;batch.pending=new Map();
    try{
     const references=[...pending.keys()],saved=new Set<string>();
     for(let index=0;index<references.length;index+=50){
      const result=await buyerRequest('relations/products/states',binding,'POST',{references:references.slice(index,index+50)},batch.controller.signal);
      if(!Array.isArray(result.saved))throw Error('invalid_saved_state');
      for(const item of result.saved)if(typeof item==='string')saved.add(item);
     }
     for(const [ref,entries] of pending)for(const entry of entries)entry.resolve(saved.has(ref));
    }catch(reason){for(const entries of pending.values())for(const entry of entries)entry.reject(reason);}
   },0);
  });
 },[cancelProductBatch]);
 useEffect(()=>{if(productBatch.current&&productBatch.current.binding!==session?.binding)cancelProductBatch();},[session?.binding,cancelProductBatch]);
 useEffect(()=>()=>cancelProductBatch(),[cancelProductBatch]);
 useEffect(()=>{if(open){loginPanel.current?.scrollIntoView({block:"center",behavior:"smooth"});loginPanel.current?.focus();}},[open]);
 useEffect(()=>{let alive=true,epoch=0;let request:AbortController|null=null;
  async function check(clear=false){const ticket=++epoch;request?.abort();const controller=new AbortController();request=controller;if(clear)setSession(null);setChecking(true);const timer=setTimeout(()=>controller.abort(),12000);
   try{const value=await restorePersonalSession(controller.signal);if(alive&&ticket===epoch){setSession(value);setFailed(false);setOpen(false);}}
   catch(error){if(alive&&ticket===epoch){const denied=loginUnconfirmed()||(error instanceof PersonalSessionError&&[401,403,409].includes(error.status));if(denied)setSession(null);setFailed(!denied);}}
   finally{clearTimeout(timer);if(alive&&ticket===epoch)setChecking(false);}
  }
  const changed=()=>void check(true),focus=()=>void check(),storage=(e:StorageEvent)=>{if(e.key===PERSONAL_PROFILE_EVENT)focus();else if(!e.key||[PERSONAL_SESSION_EVENT,LOGIN_EVENT,'shida-personal-login-unconfirmed'].includes(e.key))changed();};
  void check();window.addEventListener(PERSONAL_SESSION_EVENT,changed);window.addEventListener(LOGIN_EVENT,changed);window.addEventListener(PERSONAL_PROFILE_EVENT,focus);window.addEventListener('focus',focus);window.addEventListener('storage',storage);
  return()=>{alive=false;++epoch;request?.abort();window.removeEventListener(PERSONAL_SESSION_EVENT,changed);window.removeEventListener(LOGIN_EVENT,changed);window.removeEventListener(PERSONAL_PROFILE_EVENT,focus);window.removeEventListener('focus',focus);window.removeEventListener('storage',storage);};
 },[]);
 return <Context.Provider value={{binding:session?.binding??null,checking,login:()=>{setLoginCompleted(0);setOpen(true);},loginCompleted,productSaved,reviewSummary,setReviewSummary}}>{open&&<section ref={loginPanel} tabIndex={-1} className="wzp-buyer-login container" role="region" aria-label={t.signIn}><button className="wzp-close" onClick={()=>{try{sessionStorage.removeItem('shida-pending-favourite');}catch{/* Storage may be unavailable. */}setOpen(false);}}>{t.close}</button><p>{loginMessage??t.login}</p>{failed&&<p role="alert">{t.failed}</p>}<PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>{setLoginCompleted(value=>value+1);window.dispatchEvent(new Event(PERSONAL_SESSION_EVENT));}}/></section>}{children}</Context.Provider>;
}
export function WenzeStoreRating({locale}:{locale:Locale}){
 const {reviewSummary}=useContext(Context);
 if(!reviewSummary?.count||reviewSummary.average===null)return null;
 return <a className="wzp-store-rating" href="#reviews">{new Intl.NumberFormat(locale).format(reviewSummary.average)} ★ · {new Intl.NumberFormat(locale).format(reviewSummary.count)} {restaurantReviewCopy[locale].reviews}</a>;
}
export function WenzeRelation({locale,reference,kind,follow=false,iconOnly=false}:{locale:Locale;reference:string;kind:'wenze_store'|'wenze_product';follow?:boolean;iconOnly?:boolean}){
 const buyer=useContext(Context),t=words[locale];
 return <Relation key={`${buyer.binding}:${reference}`} buyer={buyer} t={t} reference={reference} kind={kind} follow={follow} iconOnly={iconOnly}/>;
}
function Relation({buyer,t,reference,kind,follow,iconOnly}:{buyer:Buyer;t:typeof words.en|typeof words.fr;reference:string;kind:string;follow:boolean;iconOnly:boolean}){
 const [enabled,setEnabled]=useState(false),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false),[notice,setNotice]=useState(''),alive=useRef(true),requestEpoch=useRef(0);
 const path=`relations/${kind}/${reference}`,relation=follow?'following':'saved';
 const {binding,productSaved}=buyer;
 useEffect(()=>{alive.current=true;const epoch=++requestEpoch.current;if(binding)void (kind==='wenze_product'?productSaved(reference,binding):buyerRequest(path,binding).then(v=>Boolean(v[relation]))).then(value=>{if(alive.current&&requestEpoch.current===epoch){setEnabled(value);setReady(true);}}).catch(()=>{if(alive.current&&requestEpoch.current===epoch)setReady(false);});return()=>{alive.current=false;};},[binding,productSaved,kind,path,reference,relation]);
 useEffect(()=>{if(!binding||!buyer.loginCompleted||follow)return;let pending:{kind:string;reference:string;path:string;at:number}|null=null;try{pending=JSON.parse(sessionStorage.getItem('shida-pending-favourite')??'null');}catch{sessionStorage.removeItem('shida-pending-favourite');}if(!pending||pending.kind!==kind||pending.reference!==reference||pending.path!==location.pathname||Date.now()-pending.at>600000)return;
  sessionStorage.removeItem('shida-pending-favourite');const epoch=++requestEpoch.current;void buyerRequest(path,binding,'PUT',{relation:'saved',enabled:true}).then(()=>{if(alive.current&&requestEpoch.current===epoch){setEnabled(true);setReady(true);setNotice(t.added);window.dispatchEvent(new CustomEvent('shida-favourites-changed',{detail:{kind,reference,enabled:true}}));}}).catch(()=>{if(alive.current&&requestEpoch.current===epoch)setError(true);});
 },[binding,buyer.loginCompleted,follow,kind,path,reference,t.added]);
 useEffect(()=>{if(follow)return;const changed=(event:Event)=>{const item=(event as CustomEvent<{kind:string;reference:string;enabled:boolean}>).detail;if(item?.kind===kind&&item.reference===reference){setEnabled(item.enabled);setReady(true);}};window.addEventListener('shida-favourites-changed',changed);return()=>window.removeEventListener('shida-favourites-changed',changed);},[follow,kind,reference]);
 async function toggle(){if(!buyer.binding){if(!follow)try{sessionStorage.setItem('shida-pending-favourite',JSON.stringify({kind,reference,path:location.pathname,at:Date.now()}));}catch{/* The sign-in path remains usable without storage. */}buyer.login();return;}if(busy)return;++requestEpoch.current;setBusy(true);setError(false);setNotice('');let current=enabled;try{if(!ready){const value=await buyerRequest(path,buyer.binding);current=Boolean(value[relation]);if(alive.current){setEnabled(current);setReady(true);}}if(alive.current)setEnabled(!current);const value=await buyerRequest(path,buyer.binding,'PUT',{relation,enabled:!current});if(alive.current){setEnabled(value.enabled);if(!follow){setNotice(value.enabled?t.added:t.removed);window.dispatchEvent(new CustomEvent('shida-favourites-changed',{detail:{kind,reference,enabled:value.enabled}}));}}}catch{if(alive.current){setEnabled(current);setError(true);}}finally{if(alive.current)setBusy(false);}}
 return <div className={iconOnly?"wzp-relation wzp-relation-icon":"wzp-relation"}><button type="button" aria-pressed={ready?enabled:undefined} disabled={buyer.checking||busy} onClick={()=>void toggle()}>{iconOnly?<><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill={enabled?"currentColor":"none"} stroke="currentColor" strokeWidth="1.5"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg><span className="wzp-visually-hidden">{enabled?t.saved:t.save}</span></>:follow?(enabled?t.following:t.follow):(enabled?t.saved:t.save)}</button>{notice&&<small role="status" className="wzp-visually-hidden">{notice}</small>}{error&&<small role="alert">{t.failed}</small>}</div>;
}
export function WenzeFavourites({locale}:{locale:Locale}){
 return <Link className="wzp-favourites-link" href={`${locale==='en'?'':'/'+locale}/shida/space/?view=favourites`}>{words[locale].favourites}</Link>;
}
type Review={review_ref:string;rating:number;comment:string|null;seller_response?:string|null;revision:number;status:string;verified_experience:boolean};
export function WenzeReviews({locale,storeRef}:{locale:Locale;storeRef:string}){
 const buyer=useContext(Context);return <Reviews key={`${buyer.binding}:${storeRef}`} buyer={buyer} locale={locale} storeRef={storeRef}/>;
}
function Reviews({buyer,locale,storeRef}:{buyer:Buyer;locale:Locale;storeRef:string}){
 const t=restaurantReviewCopy[locale],w=words[locale],base=`stores/${storeRef}`;
 const {setReviewSummary}=buyer;
 const [data,setData]=useState<{items:Review[];total:number;summary:{average:number|null;count:number}}|null>(null),[page,setPage]=useState(1),[eligibility,setEligibility]=useState<{eligible:boolean;existing_review:Review|null}|null>(null),[rating,setRating]=useState(5),[comment,setComment]=useState(''),[error,setError]=useState(false),[busy,setBusy]=useState(false),[report,setReport]=useState<string|null>(null),[reason,setReason]=useState('inaccurate'),[notice,setNotice]=useState('');
 const alive=useRef(true),loadEpoch=useRef(0),own=eligibility?.existing_review;
 const load=useCallback(async()=>{const ticket=++loadEpoch.current;try{const response=await fetch(`/api/shida/wenze-reviews/${storeRef}/?page=${page}`,{cache:'no-store'});if(!response.ok)throw Error();const value=await response.json();if(alive.current&&ticket===loadEpoch.current){setData(value);setReviewSummary(value.summary);setError(false);}}catch{if(alive.current&&ticket===loadEpoch.current){setError(true);setData(null);setReviewSummary(null);}}},[storeRef,page,setReviewSummary]);
 const privateLoad=useCallback(async()=>{if(!buyer.binding)return;try{const value=await buyerRequest(`${base}/review-eligibility`,buyer.binding);if(alive.current){setEligibility(value);setRating(value.existing_review?.rating??5);setComment(value.existing_review?.comment??'');}}catch{if(alive.current)setEligibility(null);}},[buyer.binding,base]);
 // These loaders update state only after a network response or failure.
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{alive.current=true;void privateLoad();return()=>{alive.current=false;};},[privateLoad]);
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{void load();},[load]);
 async function act(path:string,method:string,body:unknown){if(!buyer.binding){buyer.login();return;}setBusy(true);setNotice('');try{await buyerRequest(path,buyer.binding,method,body);if(alive.current){if(path.endsWith('/report')){setReport(null);setNotice(t.reportSaved);}else{await privateLoad();await load();}}}catch{if(alive.current)setNotice(w.failed);}finally{if(alive.current)setBusy(false);}}
 return <section id="reviews" className="wzp-reviews" aria-labelledby="wenze-reviews"><h2 id="wenze-reviews">{t.reviews}</h2>{error?<p role="alert">{t.failed} <button onClick={()=>void load()}>{w.refresh}</button></p>:!data?<p role="status">{w.check}</p>:<><p>{data.summary.count?`${data.summary.average} ★ · ${data.summary.count}`:t.noReviews}</p>{data.items.map(item=><article key={item.review_ref}><strong>{item.rating} ★</strong> · {t.reviewer}{item.verified_experience&&<span> · {t.verified}</span>}{item.comment&&<p>{item.comment}</p>}{item.seller_response&&<p>{w.shopResponse}: {item.seller_response}</p>}<button onClick={()=>{if(!buyer.binding)buyer.login();else setReport(item.review_ref);}}>{t.report}</button></article>)}{data.total>5&&<nav><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>{t.previous}</button><span>{page}</span><button disabled={page*5>=data.total} onClick={()=>setPage(p=>p+1)}>{t.next}</button></nav>}</>}
 <p>{w.eligible}</p>{!buyer.binding&&!buyer.checking&&<button onClick={buyer.login}>{w.signIn}</button>}
 {eligibility?.eligible&&own?.status!=='hidden'&&<form onSubmit={e=>{e.preventDefault();void act(`${base}/review`,'PUT',{rating,comment:comment.trim()||null,expected_revision:own?.revision??null});}}><h3>{own?t.update:t.leave}</h3><label>{t.rating}<select value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} ★</option>)}</select></label><label>{t.comment}<textarea maxLength={2000} value={comment} onChange={e=>setComment(e.target.value)}/></label><button disabled={busy}>{t.publish}</button>{own?.status==='visible'&&<button type="button" disabled={busy} onClick={()=>void act(`${base}/review/withdraw`,'POST',{expected_revision:own.revision})}>{t.withdraw}</button>}</form>}
 {report&&<form onSubmit={e=>{e.preventDefault();void act(`${base}/reviews/${report}/report`,'POST',{reason});}}><label>{t.report}<select value={reason} onChange={e=>setReason(e.target.value)}>{Object.entries(restaurantReviewReasons[locale]).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><button disabled={busy}>{t.report}</button><button type="button" onClick={()=>setReport(null)}>{w.close}</button></form>}{notice&&<p role="status">{notice}</p>}
 </section>;
}

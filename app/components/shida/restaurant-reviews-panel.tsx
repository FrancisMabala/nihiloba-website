"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
import {DashboardApiError,request} from '../../lib/restaurant-seller-browser';
import {restaurantReviewCopy,restaurantReviewReasons} from '../../lib/restaurant-review-copy';
import {refinementCopy} from '../../lib/restaurant-refinement-copy';
import {useWorkDraft} from '../../lib/restaurant-work';
import type {RestaurantLocale} from '../../services/shida/restaurants-client';
import './restaurant-reviews-panel.css';

type Review={review_ref:string;rating:number;comment:string|null;seller_response:string|null;revision:number;verified_experience:boolean;created_at:string;edited?:boolean};
type Page={items:Review[];total:number;average?:number|null;distribution?:Record<number,number>};

export function RestaurantSellerReviews({path,binding,locale,onPreview}:{path:string;binding:string;locale:RestaurantLocale;onPreview?:()=>void}){
 const t=restaurantReviewCopy[locale],c=refinementCopy[locale];
 const [page,setPage]=useState(1),[data,setData]=useState<Page|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false);
 const [active,setActive]=useState<string|null>(null),[mode,setMode]=useState<'response'|'report'|null>(null),[response,setResponse]=useState(''),[reason,setReason]=useState('inaccurate'),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const reading=useRef(0),writing=useRef(false);
 useWorkDraft(active!==null||busy,t.response,locale);
 const load=useCallback(async(p:number)=>{const epoch=++reading.current;setLoading(true);setFailed(false);try{const value=await request(`${path}/reviews?page=${p}&page_size=10`,{},binding) as Page;if(epoch===reading.current){setData(value);setPage(p);}}catch{if(epoch===reading.current)setFailed(true);}finally{if(epoch===reading.current)setLoading(false);}},[path,binding]);
 useEffect(()=>{const sequence=reading;const timer=setTimeout(()=>void load(1),0);return()=>{clearTimeout(timer);sequence.current++;};},[load]);
 async function mutate(item:Review,kind:'response'|'report'){if(writing.current)return;writing.current=true;setBusy(true);setMessage('');try{await request(`${path}/reviews/${item.review_ref}/${kind}`,{method:kind==='response'?'PUT':'POST',body:JSON.stringify(kind==='response'?{response:response.trim(),expected_revision:item.revision}:{reason,message:null})},binding);setActive(null);setMode(null);setResponse('');setMessage(kind==='report'?t.reportSaved:'');await load(page);}catch(error){if(error instanceof DashboardApiError&&[404,409].includes(error.status)){setActive(null);setMode(null);setResponse('');setMessage(t.conflict);await load(page);}else setMessage(t.failed);}finally{writing.current=false;setBusy(false);}}
 function open(item:Review,next:'response'|'report'){setActive(item.review_ref);setMode(next);setResponse(item.seller_response??'');setReason('inaccurate');setMessage('');}
 const number=new Intl.NumberFormat(locale);
 return <section className="rst-reviews rst-review-management"><header className="rst-actions"><h2>{t.reviews}</h2><div>{onPreview&&<button type="button" disabled={busy} onClick={onPreview}>{c.preview}</button>}<button type="button" disabled={loading||busy||active!==null} onClick={()=>void load(page)}>{c.refresh}</button></div></header>
 {loading?<p role="status">{c.loading}</p>:failed?<p role="alert">{t.failed} <button type="button" onClick={()=>void load(page)}>{c.retry}</button></p>:data&&<>
 {data.total===0?<div className="rst-review-empty"><h3>{c.emptyReviews}</h3><p>{c.reviewEligibility}</p></div>:<>
 <div className="rst-review-summary"><p><strong>{typeof data.average==='number'?number.format(data.average):t.rating}</strong> {typeof data.average==='number'&&'★'} <span>{c.count}: {number.format(data.total)}</span></p>{data.distribution&&<dl aria-label={t.distribution}>{[5,4,3,2,1].map(score=><div key={score}><dt>{score} ★</dt><dd><meter min={0} max={Math.max(1,data.total)} value={data.distribution?.[score]??0} aria-label={`${score} ★`}/><span>{number.format(data.distribution?.[score]??0)}</span></dd></div>)}</dl>}</div>
 <div className="rst-review-list">{data.items.map(item=><article key={item.review_ref}><header><span className="rst-review-avatar" aria-hidden="true">★</span><div><strong>{t.reviewer}</strong><p><span aria-label={`${item.rating} ${t.stars}`}>{'★'.repeat(item.rating)}{'☆'.repeat(5-item.rating)}</span> · <time dateTime={item.created_at}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(new Date(item.created_at))}</time>{item.edited&&<> · {t.edited}</>}{item.verified_experience&&<> · {t.verified}</>}</p></div></header>{item.comment&&<p>{item.comment}</p>}{item.seller_response&&<p className="rst-review-response"><strong>{t.response}:</strong> {item.seller_response}</p>}
 {active===item.review_ref?<div className="rst-review-action">{mode==='response'?<><label>{t.response}<textarea maxLength={2000} value={response} onChange={event=>setResponse(event.target.value)}/></label><button type="button" disabled={busy||!response.trim()} onClick={()=>void mutate(item,'response')}>{t.publishResponse}</button></>:<><label>{t.report}<select value={reason} onChange={event=>setReason(event.target.value)}>{Object.entries(restaurantReviewReasons[locale]).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><button type="button" disabled={busy} onClick={()=>void mutate(item,'report')}>{t.report}</button></>}<button type="button" disabled={busy} onClick={()=>{setActive(null);setMode(null);}}>{c.cancel}</button></div>:<div className="rst-review-actions"><button type="button" disabled={busy||active!==null} onClick={()=>open(item,'response')}>{item.seller_response?t.editResponse:t.response}</button><button type="button" disabled={busy||active!==null} onClick={()=>open(item,'report')}>{t.report}</button></div>}</article>)}</div>
 <nav className="rst-actions" aria-label={t.reviews}>{page>1&&<button type="button" disabled={busy||active!==null} onClick={()=>void load(page-1)}>{t.previous}</button>}{page*10<data.total&&<button type="button" disabled={busy||active!==null} onClick={()=>void load(page+1)}>{t.next}</button>}</nav></>}
 </>}{message&&<p role="status">{message}</p>}</section>;
}

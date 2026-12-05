'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {DashboardApiError,request} from '../../lib/restaurant-seller-browser';
import {validShare} from '../../lib/restaurant-seller-contract';
import {restaurantPath} from '../../lib/restaurant-i18n';
import {refinementCopy} from '../../lib/restaurant-refinement-copy';
import {restaurantSharingCopy} from '../../lib/restaurant-sharing-copy';
import type {RestaurantLocale} from '../../services/shida/restaurants-client';
import './restaurant-sharing-flat.css';

type Destination='webPage'|'webMenu'|'restaurant'|'menu';
type Status='checking'|'ready'|'unpublished'|'unavailable'|'whatsappUnavailable';
const options:Destination[]=['webPage','webMenu','restaurant','menu'];

export function RestaurantSharing({establishment,name,binding,locale,isMalewa=false,whatsappAvailable=false,onFailure}:{establishment:string;name:string;binding:string;locale:RestaurantLocale;isMalewa?:boolean;whatsappAvailable?:boolean;onFailure:(error:unknown)=>void}){
 const c=refinementCopy[locale],copy=restaurantSharingCopy[locale];
 const [destination,setDestination]=useState<Destination>('webPage'),[status,setStatus]=useState<Status>('checking'),[link,setLink]=useState<string|null>(null),[logo,setLogo]=useState<string|null>(null),[ready,setReady]=useState(false),[message,setMessage]=useState('');
 const canvas=useRef<HTMLCanvasElement>(null),epoch=useRef(0),failureHandler=useRef(onFailure);
 useEffect(()=>{failureHandler.current=onFailure;},[onFailure]);
 const label=(choice:Destination)=>choice==='webPage'?(isMalewa?copy.malewaPage:copy.page):choice==='webMenu'?copy.onlineMenu:choice==='restaurant'?(isMalewa?copy.malewaWa:copy.restaurantWa):copy.menuWa;
 function choose(choice:Destination){if(choice===destination)return;epoch.current++;setDestination(choice);setStatus('checking');setLink(null);setLogo(null);setReady(false);setMessage('');}
 const resolve=useCallback(async()=>{
  const token=++epoch.current;setStatus('checking');setLink(null);setLogo(null);setReady(false);setMessage('');
  try{
   const response=await fetch(`/api/shida/restaurant-public-status/${encodeURIComponent(establishment)}`,{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw new Error('public_status_unavailable');
   const publicStatus:unknown=await response.json();
   if(!publicStatus||typeof publicStatus!=='object'||typeof (publicStatus as {available?:unknown}).available!=='boolean')throw new Error('invalid_public_status');
   if(token!==epoch.current)return;
   if(!(publicStatus as {available:boolean}).available){setStatus('unpublished');return;}
   const publicLogo=(publicStatus as {logo_url?:unknown}).logo_url;
   setLogo(typeof publicLogo==='string'&&/^https:\/\//.test(publicLogo)?publicLogo:null);
   if(destination==='restaurant'||destination==='menu'){
    if(!whatsappAvailable){setStatus('whatsappUnavailable');return;}
    const value=await request(`personal/restaurants/${encodeURIComponent(establishment)}/links/${destination}`,{method:'POST'},binding);
    if(!validShare(value,establishment,destination)||value.qr_content!==value.public_url)throw new Error('invalid_share');
    if(token===epoch.current){setLink(value.public_url);setStatus('ready');}
   }else{
    if(!/^RST_[A-Za-z0-9_-]{1,120}$/.test(establishment))throw new Error('invalid_ref');
    const suffix=`/${encodeURIComponent(establishment)}${destination==='webMenu'?'/menu':''}`;
    setLink(new URL(restaurantPath(locale,suffix),'https://nihiloba.com').href);setStatus('ready');
   }
  }catch(error){if(token===epoch.current){setStatus('unavailable');if(error instanceof DashboardApiError&&[401,403,404].includes(error.status))failureHandler.current(error);}}
 },[establishment,destination,binding,locale,whatsappAvailable]);
 useEffect(()=>{const sequence=epoch;const timer=setTimeout(()=>void resolve(),0);return()=>{clearTimeout(timer);sequence.current++;};},[resolve]);
 useEffect(()=>{let cancelled=false;if(link)void import('qrcode').then(async QR=>{if(canvas.current&&!cancelled){await QR.toCanvas(canvas.current,link,{width:256,margin:4,errorCorrectionLevel:'M'});if(!cancelled)setReady(true);}}).catch(()=>{if(!cancelled){setLink(null);setStatus('unavailable');}});return()=>{cancelled=true;};},[link]);
 async function copyLink(){if(!link)return;try{await navigator.clipboard.writeText(link);setMessage(c.copied);}catch{setMessage(c.failure);}}
 async function share(){if(!link)return;if(!navigator.share){await copyLink();return;}try{await navigator.share({title:name,text:label(destination),url:link});}catch(error){if(!(error instanceof DOMException&&error.name==='AbortError'))await copyLink();}}
 async function poster(){
  if(!canvas.current||!ready||!link)return null;
  const sequence=epoch.current,choice=destination,publicLogo=logo;
  const qr=document.createElement('canvas');qr.width=canvas.current.width;qr.height=canvas.current.height;
  const qrContext=qr.getContext('2d');if(!qrContext)return null;qrContext.drawImage(canvas.current,0,0);
  const sheet=document.createElement('canvas');sheet.width=800;sheet.height=1050;
  const ctx=sheet.getContext('2d');if(!ctx)return null;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,800,1050);
  if(publicLogo){await new Promise<void>(done=>{const img=new Image();let settled=false;const finish=()=>{if(!settled){settled=true;done();}};const timer=setTimeout(finish,1500);img.crossOrigin='anonymous';img.onload=()=>{clearTimeout(timer);if(settled)return;try{const scale=Math.min(100/img.width,76/img.height);ctx.drawImage(img,400-img.width*scale/2,24,img.width*scale,img.height*scale);}catch{}finish();};img.onerror=()=>{clearTimeout(timer);finish();};img.src=publicLogo;});}
  if(sequence!==epoch.current)return null;
  ctx.fillStyle='#183d32';ctx.textAlign='center';ctx.font='bold 34px Georgia, serif';
  const title=name.length>45?`${name.slice(0,42)}…`:name;ctx.fillText(title,400,150,700);
  ctx.font='28px Georgia, serif';ctx.fillText(label(choice),400,215,700);
  ctx.drawImage(qr,144,280,512,512);
  ctx.font='22px Arial, sans-serif';ctx.fillText(choice.startsWith('web')?copy.scan:copy.scanWa,400,850,710);
  ctx.fillStyle='#647269';ctx.font='18px Arial, sans-serif';ctx.fillText(copy.brand,400,995,710);
  return {image:sheet.toDataURL('image/png'),choice};
 }
 function downloadStandalone(){if(!ready||!canvas.current)return;const anchor=document.createElement('a');anchor.href=canvas.current.toDataURL('image/png');anchor.download=`SHIDA-${destination}-QR.png`;anchor.click();}
 async function downloadBranded(){try{const result=await poster();if(!result)return;const anchor=document.createElement('a');anchor.href=result.image;anchor.download=`SHIDA-${result.choice}.png`;anchor.click();}catch{setMessage(c.failure);}}
 function print(){
  if(!ready)return;const win=window.open('','_blank','width=800,height=850');if(!win){setMessage(c.failure);return;}
  win.opener=null;win.document.title=`${name} · SHIDA`;win.document.documentElement.lang=locale;
  const style=win.document.createElement('style');style.textContent='body{margin:0;text-align:center;background:#fff}img{display:block;width:min(100%,190mm);height:auto;margin:auto}@page{size:A4;margin:8mm}';win.document.head.append(style);
  const image=win.document.createElement('img');image.alt=`${name} · ${label(destination)}`;win.document.body.append(image);
  void poster().then(result=>{if(!result){win.close();return;}image.alt=`${name} · ${label(result.choice)}`;image.onload=()=>{win.focus();win.print();};image.src=result.image;}).catch(()=>{win.close();setMessage(c.failure);});
 }
 return <section className="rst-share-panel rst-sharing-flat" aria-label={c.share}>
  <div className="rst-sharing-destinations" role="group" aria-label={c.share}>
   {options.map(choice=><button type="button" key={choice} aria-pressed={destination===choice} onClick={()=>choose(choice)}>{label(choice)}</button>)}
  </div>
  {status==='checking'&&<p role="status">{c.loading}</p>}
  {status!=='checking'&&status!=='ready'&&<div className="rst-sharing-unavailable" role="status"><p>{status==='unpublished'?copy.unpublished:status==='whatsappUnavailable'?copy.whatsappUnavailable:copy.unavailable}</p><button type="button" onClick={()=>void resolve()}>{c.retry}</button></div>}
  {link&&<div className="rst-sharing-content"><div className="rst-sharing-qr"><canvas ref={canvas} role="img" aria-label={`${label(destination)} · QR`}/></div><div className="rst-sharing-description"><h2>{label(destination)}</h2><p>{destination.startsWith('web')?copy.scan:copy.scanWa}</p>{!destination.startsWith('web')&&<p>{c.sendHelp}</p>}<div className="rst-sharing-actions"><button type="button" onClick={()=>void copyLink()}>{c.copyLink}</button><button type="button" onClick={()=>void share()}>{c.shareAction}</button><button type="button" disabled={!ready} onClick={()=>void downloadBranded()}>{copy.branded}</button><button type="button" disabled={!ready} onClick={downloadStandalone}>{copy.standalone}</button><button type="button" disabled={!ready} onClick={print}>{c.print}</button></div><a href={link} target="_blank" rel="noopener noreferrer">{c.test}</a></div></div>}
  {message&&<p role="status">{message}</p>}
  <p className="rst-sharing-note">{copy.opening}</p>
 </section>;
}

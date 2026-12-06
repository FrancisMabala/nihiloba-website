'use client';
import {useEffect} from 'react';
import {useRouter} from 'next/navigation';

/** Refreshes organic sections only while the visitor is near the top of the page. */
export function WenzeOrganicRotation({intervalMinutes=30}:{intervalMinutes?:number}){
 const router=useRouter();
 useEffect(()=>{
  if(!Number.isFinite(intervalMinutes)||intervalMinutes<1)return;
  let pending=false;
  const ready=()=>document.visibilityState==='visible'&&window.scrollY<120&&
   !(document.activeElement instanceof HTMLElement&&document.activeElement.closest('form'));
  const refresh=()=>{if(pending&&ready()){pending=false;router.refresh();}};
  const timer=window.setInterval(()=>{pending=true;refresh();},intervalMinutes*60_000);
  window.addEventListener('scroll',refresh,{passive:true});
  document.addEventListener('visibilitychange',refresh);
  return()=>{window.clearInterval(timer);window.removeEventListener('scroll',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[intervalMinutes,router]);
 return null;
}

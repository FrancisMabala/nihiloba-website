"use client";

import {useEffect,useRef,useState} from "react";
import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import type {WenzeSearch,WenzeStore} from "../../types/shida-public";
import {StoreCard} from "./wenze-cards";

const copy={
  en:{more:"Load more shops",loading:"Loading shops…",error:"More shops could not be loaded. Try again."},
  fr:{more:"Voir plus de boutiques",loading:"Chargement des boutiques…",error:"Impossible de charger plus de boutiques. Réessayez."},
  ln:{more:"Tala baboutique mosusu",loading:"Baboutique ezali kozala…",error:"Tokoki kozwa baboutique mosusu te. Meka lisusu."},
  sw:{more:"Tazama maduka zaidi",loading:"Inapakia maduka…",error:"Maduka zaidi hayakupakiwa. Jaribu tena."},
} as const;

export function WenzeStoresLoadMore({initialItems,initialCursor,search,locale}:{
  initialItems:WenzeStore[];initialCursor:string|null;search:WenzeSearch;locale:Locale;
}){
  const [items,setItems]=useState(initialItems),[cursor,setCursor]=useState(initialCursor);
  const [busy,setBusy]=useState(false),[error,setError]=useState(false),inFlight=useRef(false),t=copy[locale];
  const loadedPages=useRef(0),storageKey=`wenze-stores:${locale}:${JSON.stringify(search)}`;
  function remember(scrollY=window.scrollY,pending=false){
    try{window.sessionStorage.setItem(storageKey,JSON.stringify({pages:loadedPages.current,scrollY,pending}));}catch{}
  }
  async function fetchPage(next:string){
    const params=new URLSearchParams({limit:"20",cursor:next});
    for(const key of ["query","city","area","category"] as const)if(search[key])params.set(key,search[key]!);
    const response=await fetch(`/api/shida/wenze-stores/?${params}`,{cache:"no-store"});
    if(!response.ok)throw new Error("Unavailable");
    const page=await response.json();
    if(!Array.isArray(page.items)||!(page.next_cursor===null||typeof page.next_cursor==="string"))throw new Error("Malformed");
    return page as {items:WenzeStore[];next_cursor:string|null};
  }
  function append(previous:WenzeStore[],next:WenzeStore[]){
    const seen=new Set(previous.map(item=>item.public_ref));
    return [...previous,...next.filter(item=>{
      if(!item||typeof item.public_ref!=="string"||seen.has(item.public_ref))return false;
      seen.add(item.public_ref);return true;
    })];
  }
  useEffect(()=>{
    let saved:{pages?:number;scrollY?:number;pending?:boolean}|null=null;
    try{saved=JSON.parse(window.sessionStorage.getItem(storageKey)||"null");}catch{}
    if(!saved?.pending||!Number.isInteger(saved.pages)||!saved.pages||saved.pages<1)return;
    try{window.sessionStorage.setItem(storageKey,JSON.stringify({...saved,pending:false}));}catch{}
    let alive=true;
    inFlight.current=true;
    void (async()=>{
      await Promise.resolve();
      if(!alive)return;
      setBusy(true);
      let restored=initialItems,next=initialCursor,count=0;
      while(next&&count<Math.min(saved.pages!,100)){
        const page=await fetchPage(next);
        restored=append(restored,page.items);next=page.next_cursor;count++;
      }
      if(!alive)return;
      loadedPages.current=count;setItems(restored);setCursor(next);
      const y=Number(saved.scrollY);
      if(Number.isFinite(y)&&y>=0)window.setTimeout(()=>{if(alive)window.scrollTo({top:y,behavior:"instant"})},250);
    })().catch(()=>{if(alive)setError(true)}).finally(()=>{if(alive){inFlight.current=false;setBusy(false)}});
    return()=>{alive=false};
  // The key changes by remounting this component for a new catalogue query.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[storageKey]);
  async function load(){
    if(inFlight.current||!cursor)return;
    inFlight.current=true;setBusy(true);setError(false);
    try{
      const page=await fetchPage(cursor);
      setItems(previous=>append(previous,page.items));
      setCursor(page.next_cursor);
      loadedPages.current++;remember();
    }catch{setError(true)}finally{inFlight.current=false;setBusy(false)}
  }
  return <>
    <div className="marketplace-grid wenze-store-grid" onClickCapture={event=>{
      if((event.target as HTMLElement).closest("a[href]"))remember(window.scrollY,true);
    }}>{items.map(store=><StoreCard key={store.public_ref} s={store} l={locale}/>)}</div>
    {error&&<p role="alert" className="wzp-load-error">{t.error}</p>}
    {cursor&&<div className="wzp-load-more"><button className="button button-secondary" type="button" disabled={busy} onClick={()=>void load()}>{busy?t.loading:t.more}</button></div>}
  </>;
}

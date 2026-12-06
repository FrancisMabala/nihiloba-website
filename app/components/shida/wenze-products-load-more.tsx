"use client";

import {useEffect,useRef,useState} from "react";
import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import type {WenzeProduct} from "../../types/shida-public";
import {wenzeDiscoveryQuery,type WenzeDiscoverySearch} from "../../lib/wenze-discovery";
import {ProductCard} from "./wenze-cards";

const copy={
  en:{more:"Load more products",loading:"Loading products…",error:"More products could not be loaded. Try again."},
  fr:{more:"Voir plus de produits",loading:"Chargement des produits…",error:"Impossible de charger plus de produits. Réessayez."},
  ln:{more:"Tala biloko mosusu",loading:"Biloko ezali kozala…",error:"Tokoki kozwa biloko mosusu te. Meka lisusu."},
  sw:{more:"Tazama bidhaa zaidi",loading:"Inapakia bidhaa…",error:"Bidhaa zaidi hazikupakiwa. Jaribu tena."},
} as const;

export function WenzeProductsLoadMore({initialItems,initialCursor,search,locale,rotationWindow,rotationCeiling,excludeRefs=[]}:{
  initialItems:WenzeProduct[];initialCursor:string|null;search:WenzeDiscoverySearch;locale:Locale;
  rotationWindow:number|null;rotationCeiling:string|null;excludeRefs?:string[];
}){
  const [items,setItems]=useState(initialItems),[cursor,setCursor]=useState(initialCursor);
  const [busy,setBusy]=useState(false),[error,setError]=useState(false);
  const inFlight=useRef(false),t=copy[locale];
  const loadedPages=useRef(0);
  const storageKey=`wenze-products:${locale}:${wenzeDiscoveryQuery({...search,
    rotation_window:rotationWindow==null?undefined:String(rotationWindow),
    rotation_ceiling:rotationCeiling==null?undefined:String(rotationCeiling)},null)}`;
  function remember(scrollY=window.scrollY,pending=false){
    try{window.sessionStorage.setItem(storageKey,JSON.stringify({pages:loadedPages.current,scrollY,pending}));}catch{}
  }
  async function fetchPage(next:string){
    const context={...search,cursor:next,rotation_window:rotationWindow==null?undefined:String(rotationWindow),
      rotation_ceiling:rotationCeiling==null?undefined:String(rotationCeiling)};
    const response=await fetch(`/api/shida/wenze-products/?${wenzeDiscoveryQuery(context)}&page_size=20`,{cache:"no-store"});
    if(!response.ok)throw new Error("Unavailable");
    const page=await response.json();
    if(!Array.isArray(page.items)||!(page.next_cursor===null||typeof page.next_cursor==="string"))throw new Error("Malformed");
    return page as {items:WenzeProduct[];next_cursor:string|null};
  }
  function append(previous:WenzeProduct[],next:WenzeProduct[]){
    const seen=new Set([...excludeRefs,...previous.map(item=>item.public_ref)]);
    return [...previous,...next.filter(item=>{
      if(!item||typeof item.public_ref!=="string"||seen.has(item.public_ref))return false;
      seen.add(item.public_ref);return true;
    })];
  }
  useEffect(()=>{
    if(search.sort!=="discover"||rotationWindow==null||rotationCeiling==null)return;
    const url=new URL(window.location.href);
    if(url.searchParams.get("rotation_window")===String(rotationWindow)&&
       url.searchParams.get("rotation_ceiling")===String(rotationCeiling))return;
    url.searchParams.set("rotation_window",String(rotationWindow));
    url.searchParams.set("rotation_ceiling",String(rotationCeiling));
    window.history.replaceState(window.history.state,"",url.pathname+url.search+url.hash);
  },[search.sort,rotationWindow,rotationCeiling]);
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
    <div className="marketplace-grid wenze-product-grid" onClickCapture={event=>{
      if((event.target as HTMLElement).closest("a[href]"))remember(window.scrollY,true);
    }}>{items.map(product=><ProductCard key={product.public_ref} p={product} l={locale}/>)}</div>
    {error&&<p role="alert" className="wzp-load-error">{t.error}</p>}
    {cursor&&<div className="wzp-load-more"><button className="button button-secondary" type="button" disabled={busy} onClick={()=>void load()}>{busy?t.loading:t.more}</button></div>}
  </>;
}

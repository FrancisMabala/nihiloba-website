"use client";

import {useEffect,useRef,useState} from "react";
import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import type {WenzeProduct} from "../../types/shida-public";
import {sharedProfileCopy} from "../../lib/shared-public-profile-copy";
import {ProductCard} from "./wenze-cards";

const messages={
  en:{more:"Load more articles",loading:"Loading articles…",error:"More articles could not be loaded. Try again."},
  fr:{more:"Voir plus d’articles",loading:"Chargement des articles…",error:"Impossible de charger plus d’articles. Réessayez."},
  ln:{more:"Tala biloko mosusu",loading:"Biloko ezali kozala…",error:"Tokoki kozwa biloko mosusu te. Meka lisusu."},
  sw:{more:"Tazama bidhaa zaidi",loading:"Inapakia bidhaa…",error:"Bidhaa zaidi hazikupakiwa. Jaribu tena."},
} as const;

export function WenzeSellerArticles({locale,profile,initialItems,initialCursor}:{
  locale:Locale;profile:string;initialItems:WenzeProduct[];initialCursor:string|null;
}) {
  const [items,setItems]=useState(initialItems),[cursor,setCursor]=useState(initialCursor);
  const [busy,setBusy]=useState(false),[error,setError]=useState(false);
  const inFlight=useRef(false),loadedPages=useRef(0);
  const storageKey=`wenze-seller:${locale}:${profile}`;
  const t=sharedProfileCopy[locale],m=messages[locale];
  function remember(pending=false) {
    try {sessionStorage.setItem(storageKey,JSON.stringify({pages:loadedPages.current,scrollY:window.scrollY,pending}));} catch {}
  }
  async function fetchPage(next:string) {
    const response=await fetch(`/api/shida/wenze-sellers/${profile}/?cursor=${encodeURIComponent(next)}`,{cache:"no-store"});
    if(!response.ok)throw Error("Unavailable");
    const page=await response.json();
    if(!Array.isArray(page.items)||!(page.next_cursor===null||typeof page.next_cursor==="string"))throw Error("Malformed");
    return page as {items:WenzeProduct[];next_cursor:string|null};
  }
  function append(previous:WenzeProduct[],next:WenzeProduct[]) {
    const seen=new Set(previous.map(item=>item.public_ref));
    return [...previous,...next.filter(item=>item&&typeof item.public_ref==="string"&&!seen.has(item.public_ref)&&!!seen.add(item.public_ref))];
  }
  useEffect(()=>{
    let saved:{pages?:number;scrollY?:number;pending?:boolean}|null=null;
    try {saved=JSON.parse(sessionStorage.getItem(storageKey)||"null");} catch {}
    if(!saved?.pending||!Number.isInteger(saved.pages)||!saved.pages||saved.pages<1)return;
    try {sessionStorage.setItem(storageKey,JSON.stringify({...saved,pending:false}));} catch {}
    let alive=true;
    inFlight.current=true;
    void (async()=>{
      setBusy(true);
      let restored=initialItems,next=initialCursor,count=0;
      while(next&&count<Math.min(saved.pages!,100)) {
        const page=await fetchPage(next);
        restored=append(restored,page.items);next=page.next_cursor;count++;
      }
      if(!alive)return;
      loadedPages.current=count;setItems(restored);setCursor(next);
      const y=Number(saved.scrollY);
      if(Number.isFinite(y)&&y>=0)window.setTimeout(()=>{if(alive)window.scrollTo({top:y,behavior:"instant"})},250);
    })().catch(()=>{if(alive)setError(true)}).finally(()=>{if(alive){inFlight.current=false;setBusy(false)}});
    return()=>{alive=false};
  // The key changes by remounting this component for a new seller.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[storageKey]);
  async function load() {
    if(inFlight.current||!cursor)return;
    inFlight.current=true;setBusy(true);setError(false);
    try {
      const page=await fetchPage(cursor);
      setItems(previous=>append(previous,page.items));setCursor(page.next_cursor);
      loadedPages.current++;remember();
    } catch {setError(true)} finally {inFlight.current=false;setBusy(false)}
  }
  return <section aria-labelledby="wenze-seller-articles">
    <h2 id="wenze-seller-articles">{items.length===0?`0 ${t.availableMany}`:
      `${new Intl.NumberFormat(locale).format(items.length)}${cursor?"+":""} ${items.length===1&&!cursor?t.availableOne:t.availableMany}`}</h2>
    {items.length?<div className="marketplace-grid wenze-product-grid" onClickCapture={event=>{
      if((event.target as HTMLElement).closest("a[href]"))remember(true);
    }}>{items.map(item=><ProductCard key={item.public_ref} p={item} l={locale} ownStore/>)}</div>:<p>{t.empty}</p>}
    {error&&<p role="alert">{m.error}</p>}
    {cursor&&<div className="wzp-load-more"><button className="button button-secondary" type="button" disabled={busy} onClick={()=>void load()}>{busy?m.loading:m.more}</button></div>}
  </section>;
}

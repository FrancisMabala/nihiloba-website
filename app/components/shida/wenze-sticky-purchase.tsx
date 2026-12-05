"use client";

import {useEffect,useState} from "react";
import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import {WenzeCartActions} from "./wenze-cart-actions";

const choose={en:"Choose an option",fr:"Choisir une option",ln:"Pona lolenge",sw:"Chagua aina"} as const;

export function WenzeStickyPurchase({locale,productReference,storeReference,negotiationUrl,allowAdvertisedPrice,variant=false}:{locale:Locale;productReference:string;storeReference?:string;negotiationUrl?:string|null;allowAdvertisedPrice?:boolean;variant?:boolean}){
  const [shown,setShown]=useState(false);
  useEffect(()=>{
    const target=document.getElementById("wenze-product-purchase");
    if(!target)return;
    const update=()=>setShown(target.getBoundingClientRect().bottom<0);
    update();
    const observer=new IntersectionObserver(update);
    observer.observe(target);
    window.addEventListener("scroll",update,{passive:true});
    window.addEventListener("resize",update);
    return()=>{observer.disconnect();window.removeEventListener("scroll",update);window.removeEventListener("resize",update);};
  },[]);
  if(!shown)return null;
  return <div className="wzp-sticky-purchase">
    {variant?<button type="button" className="button button-primary" onClick={()=>document.getElementById("wenze-product-purchase")?.scrollIntoView({behavior:"smooth",block:"center"})}>{choose[locale]}</button>
      :<WenzeCartActions locale={locale} productReference={productReference} storeReference={storeReference} negotiationUrl={negotiationUrl} allowAdvertisedPrice={allowAdvertisedPrice}/>}
  </div>;
}

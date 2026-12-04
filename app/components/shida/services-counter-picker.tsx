"use client";
import {useState} from "react";
import {offerPrice} from "../../lib/service-catalog";
import {counterCopy} from "../../lib/services-counter-copy";
import {MarketplaceImage} from "./marketplace-image";
import {ProfessionalCategoryArt} from "./professional-illustration";
import {formatServiceDuration} from "./service-format";
import type {ProviderLocale} from "../../lib/services-provider-copy";
import type {Line,Offering} from "./services-counter";

function shownPrice(value:string,locale:ProviderLocale){const [whole,fraction=""]=value.split(".");return new Intl.NumberFormat(locale).format(BigInt(whole))+(Number(fraction)?(locale==="fr"?",":".")+fraction:"");}

export function CounterPicker({offerings,locale,currency,hasLines,onAdd,editLine,onCancel}:{
 offerings:Offering[];locale:ProviderLocale;currency:string;hasLines:boolean;
 onAdd:(service:Offering,pack:Offering["packages"][number]|undefined,price:string,currency:string,quantity:number)=>boolean;
 editLine?:Line;onCancel:()=>void;
}){
 const t=counterCopy[locale],active=offerings.filter(s=>s.is_active==="yes");
 const [expanded,setExpanded]=useState(editLine?.offering_ref??"");
 const [choice,setChoice]=useState(editLine?.package_ref??(editLine?editLine.offering_ref:""));
 const [agreed,setAgreed]=useState(editLine?.unit_price??"");
 const [unit,setUnit]=useState(currency),[quantity,setQuantity]=useState(editLine?.quantity??1);
 const settingsPath=(locale==="en"?"":"/"+locale)+"/shida/seller/services/?view=services";
 function reset(){setChoice("");setAgreed("");setQuantity(1);}
 return <section className="svc-counter-picker"><h2>{t.choose}</h2>
  {!active.length&&<><p>{t.noServices}</p><a href={settingsPath}>{t.addService}</a></>}
  {active.map(service=>{
   const open=expanded===service.public_ref;
   const base=service.offer_terms?.pricing;
   const simpleFixed=!editLine&&!service.packages.length&&base?.mode==="fixed"&&/^\d{1,16}(?:\.\d{1,2})?$/.test(base.amount??"")&&!!base.currency;
   const options: (Offering["packages"][number]|undefined)[]=simpleFixed?[]:[...service.packages,undefined];
   return <div key={service.public_ref} className="svc-counter-offering">
    <button type="button" aria-expanded={simpleFixed?undefined:open} onClick={()=>{if(!simpleFixed){setExpanded(open?"":service.public_ref);reset();}}}>
     <span className="svc-counter-initial" aria-hidden="true">{service.images?.[0]?.url?<MarketplaceImage src={service.images[0].url} alt="" fallback={service.service_name.slice(0,1)} sizes="44px"/>:<ProfessionalCategoryArt category={service.category??""}/>}</span><span className="svc-counter-offering-name">{service.service_name}<small>{[simpleFixed?shownPrice(base.amount!,locale)+" "+base.currency:offerPrice(service.offer_terms,locale),service.service_duration_minutes?formatServiceDuration(service.service_duration_minutes):""].filter(Boolean).join(" · ")}</small></span>{!simpleFixed&&<span aria-hidden="true">{open?"⌃":"⌄"}</span>}
    </button>
    {simpleFixed&&<button type="button" className="svc-counter-quick-add" disabled={hasLines&&base.currency!==currency} aria-label={`${t.add} · ${service.service_name}`} onClick={()=>onAdd(service,undefined,base.amount!,base.currency!,1)}>+</button>}
    {open&&options.map(pack=>{
     const ref=pack?.public_ref??service.public_ref,selected=choice===ref;
     const basePrice=!pack?service.offer_terms?.pricing:undefined;
     const listed=(pack?.price??(basePrice?.mode==="fixed"?basePrice.amount:"")??"").replace(/[ \u00a0\u202f]/g,"").replace(",",".");
     const fixed=/^\d{1,16}(?:\.\d{1,2})?$/.test(listed),code=pack?.currency??basePrice?.currency??(hasLines?currency:unit);
     const mismatch=hasLines&&code!==currency;
     const starting=!pack&&service.packages.find(p=>p.price!=null);
     const label=pack?.name??(service.packages.length?t.custom:service.service_name);
     function add(){if(onAdd(service,pack,fixed?listed:agreed,code,quantity))reset();}
     return <div key={ref} className="svc-counter-option" data-selected={selected}>
      <button type="button" disabled={mismatch} aria-pressed={selected} onClick={()=>{setChoice(ref);setAgreed("");if(fixed&&!editLine){if(onAdd(service,pack,listed,code,1))setQuantity(1);}}}>
       <span>{label}{pack?.duration_minutes&&<small> · {formatServiceDuration(pack.duration_minutes)}</small>}</span><span>{basePrice?offerPrice(service.offer_terms,locale):fixed?shownPrice(listed,locale)+" "+code:pack?.price|| (starting?t.from+" "+starting.price+" "+starting.currency:t.quote)}</span>
      </button>
      {mismatch&&<small>{t.mismatch} {currency}.</small>}
      {selected&&!mismatch&&(!fixed||editLine)&&<div className="svc-counter-agreed">
       {!fixed&&<><label>{t.agreed}<input autoFocus inputMode="decimal" value={agreed} onChange={e=>setAgreed(e.target.value)}/></label>
        {!pack?.currency&&!basePrice?.currency&&<label>{t.currency}<select value={hasLines?currency:unit} disabled={hasLines} onChange={e=>setUnit(e.target.value)}><option>CDF</option><option>USD</option></select></label>}</>}
       {editLine&&<label>{t.quantity}<input type="number" min="1" max="100" value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/></label>}
       <button type="button" onClick={add}>{editLine?t.confirm:t.add}</button>
      </div>}
     </div>;
    })}
   </div>;
  })}
  {editLine&&<button type="button" onClick={onCancel}>{t.back}</button>}
 </section>;
}

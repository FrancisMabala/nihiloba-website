import type {OfferTerms} from "../../lib/service-catalog";
import {catalogCopy} from "../../lib/service-catalog";
import {scheduleCopy} from "../../lib/services-calendar-copy";
import {workingDays, type WorkingInterval} from "../../lib/services-hours-model";
import {ShopIcon} from "./wenze-shop-icons";
import "./service-customer-presentation.css";

type Locale="fr"|"en"|"ln"|"sw";
const words={
 fr:{communes:(n:number,city?:string|null)=>`${n} commune${n>1?"s":""}${city?` à ${city}`:""}`,show:"Voir les communes",about:"À propos du service",price:"Prix",duration:"Durée"},
 en:{communes:(n:number,city?:string|null)=>`${n} commune${n===1?"":"s"}${city?` in ${city}`:""}`,show:"View communes",about:"About this service",price:"Price",duration:"Duration"},
 ln:{communes:(n:number,city?:string|null)=>`Bakomine ${n}${city?` na ${city}`:""}`,show:"Tala bakomine",about:"Na ntina ya mosala",price:"Ntalo",duration:"Ntango"},
 sw:{communes:(n:number,city?:string|null)=>`Maeneo ${n}${city?` huko ${city}`:""}`,show:"Angalia maeneo",about:"Kuhusu huduma",price:"Bei",duration:"Muda"}
} as const;

export function ServicePriceDuration({locale,price,duration,estimated=false}:{locale:Locale;price?:string|null;duration?:string|null;estimated?:boolean}){
 const t=words[locale];
 return <dl className="svc-presentation-facts">{price&&<div><dt>{t.price}</dt><dd>{price}</dd></div>}{duration&&<div><dt>{estimated?catalogCopy(locale).estimated:t.duration}</dt><dd>{duration}</dd></div>}</dl>;
}

export function ServiceLocations({locale,delivery,city,legacyMode,legacyCommune}:{locale:Locale;delivery?:OfferTerms["delivery"];city?:string|null;legacyMode?:string|null;legacyCommune?:string|null}){
 const t=catalogCopy(locale),modes=delivery?.modes??[],communes=[...new Set((delivery?.communes??[]).filter(Boolean))];
 return <div className="svc-presentation-locations">{modes.length?modes.map(mode=><div className="svc-presentation-location" key={mode}><strong>{t[mode as "workplace"|"customer"|"remote"|"agreed"]??mode}</strong>{mode==="workplace"&&delivery?.workplace&&<span>{delivery.workplace}</span>}</div>):legacyMode&&<div className="svc-presentation-location"><strong>{legacyMode}</strong></div>}
 {communes.length>1?<details className="svc-presentation-communes"><summary><span>{words[locale].communes(communes.length,city)}</span><span className="svc-presentation-disclosure">{words[locale].show}<ShopIcon name="chevronDown"/></span></summary><ul>{communes.map(commune=><li key={commune}>{commune}</li>)}</ul></details>:communes.length===1?<p>{communes[0]}{city?`, ${city}`:""}</p>:legacyCommune&&<p>{legacyCommune}{city&&city!==legacyCommune?`, ${city}`:""}</p>}
 </div>;
}

export function ServiceWeeklyHours({locale,hours,timezone,className}:{locale:Locale;hours:WorkingInterval[];timezone?:string|null;className?:string}){
 return <WeeklyHoursPresentation locale={locale} intervals={hours.map(h=>({weekday:workingDays.indexOf(h.day),start:h.start,end:h.end}))} timezone={timezone} className={className}/>;
}

export type WeeklyDisplayInterval={weekday:number;start:string;end:string};
export function WeeklyHoursPresentation({locale,intervals,timezone,nextDay,className}:{locale:Locale;intervals:WeeklyDisplayInterval[];timezone?:string|null;nextDay?:string;className?:string}){
 const copy=scheduleCopy[locale],groups:{start:number;end:number;intervals:WeeklyDisplayInterval[]}[]=[];
 for(let day=0;day<7;day++){
  const rows=intervals.filter(h=>h.weekday===day).sort((a,b)=>a.start.localeCompare(b.start)||a.end.localeCompare(b.end));
  const previous=groups.at(-1);
  if(previous&&JSON.stringify(previous.intervals.map(h=>[h.start,h.end]))===JSON.stringify(rows.map(h=>[h.start,h.end])))previous.end=day;
  else groups.push({start:day,end:day,intervals:rows});
 }
 let zone=timezone;
 if(timezone==="Africa/Kinshasa")zone=copy.zone;
 else if(timezone){try{zone=new Intl.DateTimeFormat(locale,{timeZone:timezone,timeZoneName:"longGeneric"}).formatToParts(new Date("2026-01-15T12:00:00Z")).find(part=>part.type==="timeZoneName")?.value??timezone;}catch{zone=timezone.split("/").at(-1)?.replaceAll("_"," ")??timezone;}}
 return <div className="svc-presentation-week"><dl className={className}>{groups.map(group=><div key={group.start}><dt>{copy.days[group.start]}{group.end>group.start?`–${copy.days[group.end]}`:""}</dt><dd>{group.intervals.length?group.intervals.map((h,index)=><span key={index}>{h.start}–{h.end}{h.end<h.start&&nextDay?` (${nextDay})`:""}</span>):<span>{copy.closed}</span>}</dd></div>)}</dl>{zone&&<small>{zone}</small>}</div>;
}

export function ServiceDescription({locale,description,headingLevel=3}:{locale:Locale;description:string|null|undefined;headingLevel?:2|3}){
 return description?<section className="svc-presentation-description">{headingLevel===2?<h2>{words[locale].about}</h2>:<h3>{words[locale].about}</h3>}<p>{description}</p></section>:null;
}

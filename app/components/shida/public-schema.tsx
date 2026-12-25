import {safePublicImageUrl} from "../../lib/safe-public-url";
import {advertisedPriceCapability} from "../../lib/wenze-advertised-price";
import type {PublicJob,WenzeProduct} from "../../types/shida-public";
import {canonicalPath,genuine,openJob,origin} from "../../lib/public-discovery";

export function Schema({data}:{data:object|null}){
  if(!data)return null;
  const json=JSON.stringify({"@context":"https://schema.org",...data}).replace(/</g,"\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:json}}/>;
}

export function Publisher(){
  const publisher=origin+"/#organization";
  return <Schema data={{"@graph":[
    {"@type":"Organization","@id":publisher,name:"NIHILOBA",url:origin+"/"},
    {"@type":"WebSite","@id":origin+"/#website",name:"NIHILOBA",url:origin+"/",publisher:{"@id":publisher}},
  ]}}/>;
}

export function business(type:"Hotel"|"Store"|"Restaurant",item:{name:string|null},path:string,city?:string|null,country?:string|null){
  if(!genuine(item)||!item.name)return null;
  return {"@type":type,name:item.name,url:origin+canonicalPath(path),
    ...(city?{address:{"@type":"PostalAddress",addressLocality:city,addressCountry:country||undefined}}:{})};
}

export function productOffer(item:WenzeProduct,path:string){
  const stock=item.available_stock;
  if(!genuine(item)||!item.name||!advertisedPriceCapability(item).canBuy||item.price_negotiable||item.has_variants||!item.price||
    !/^\d+(\.\d+)?$/.test(item.price)||!(Number(item.price)>0)||!Number.isFinite(Number(item.price))||
    !item.currency||!["CDF","USD"].includes(item.currency)||stock==null||!Number.isSafeInteger(stock)||stock<0||
    (item.store&&!genuine(item.store)))return null;
  const url=origin+canonicalPath(path);
  // Only permanent public Wenze product photos shown in the gallery belong in Search.
  const image=item.images.map(photo=>safePublicImageUrl(photo.url)).filter((src):src is string=>
    !!src&&/^https:\/\/res\.cloudinary\.com\/dbrxpvmzp\/image\/upload\/(?:v\d+\/)?shida\/wenze-products\/(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)?$/.test(src));
  return {"@type":"Product",name:item.name,url,
    ...(image.length?{image}:{}),
    ...(item.description?.trim()?{description:item.description.trim()}:{}),
    offers:{"@type":"Offer",url,price:item.price,priceCurrency:item.currency,
    availability:"https://schema.org/"+(stock>0?"InStock":"OutOfStock")}};
}

// Only a full, visibly published job may be passed here. The current anonymous API
// exposes a summary. Neither a member response nor a preview is a public detail.
export function jobPosting(job:PublicJob,access:"public-detail"|"member"|"preview"|"collection",path:string){
  if(access!=="public-detail"||!openJob(job)||job.offer_type!=="enterprise"||!job.application_available||
    !job.description?.trim()||!job.title||!job.employer.name||job.employer.identity_type==="individual"||
    !job.location.city||!job.location.country_code||!job.published_at||!(Date.parse(job.published_at)<=Date.now())||
    !job.application_deadline||!job.apply_url?.startsWith("https://")||
    (job.origin==="external"&&(!job.external_verified||job.application_mode!=="redirect"||!job.external_source?.canonical_url)))return null;
  return {"@type":"JobPosting",url:origin+canonicalPath(path),title:job.title,description:job.description,
    datePosted:job.published_at,validThrough:job.application_deadline,
    hiringOrganization:{"@type":"Organization",name:job.employer.name},
    jobLocation:{"@type":"Place",address:{"@type":"PostalAddress",addressLocality:job.location.city,addressCountry:job.location.country_code}}};
}

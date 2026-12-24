import type { MetadataRoute } from "next";
import {canonicalPath,equivalents,genuine,openJob,origin,safeKey} from "./lib/public-discovery";
import {getRestaurants} from "./services/shida/restaurants-client";
import {medaPreviews} from "./services/shida/meda-preview";
import {publicProfileRef} from "./lib/public-profile-browser";
import { getApartments, getJobEmployer, publicHotelPage, getWenzeProducts, getJobs, getServices, getWenzeStores } from "./services/shida/public-client";

export const dynamic = "force-dynamic";

const corporatePages = ["", "/about", "/products", "/shida", "/education", "/contact", "/privacy"];
const legalRoutes = [
  "/shida/terms", "/shida/terms/1.0", "/fr/shida/conditions", "/fr/shida/conditions/1.0",
  "/shida/privacy", "/shida/privacy/1.0", "/fr/shida/confidentialite", "/fr/shida/confidentialite/1.0",
  "/shida/business/terms", "/shida/business/terms/1.0", "/fr/shida/business/conditions", "/fr/shida/business/conditions/1.0",
];
const routes = ["/shida/transport", "/fr/shida/transport", "/shida/business", "/fr/shida/business", "/shida/ecole", "/fr/shida/ecole", "/ln/shida/ecole", "/sw/shida/ecole", ...["en", "fr"].flatMap((locale) => corporatePages.map((page) => `/${locale}${page}`)).filter((route) => route !== "/en/shida"), "/shida", "/shida/emplois", "/fr/shida/emplois", "/shida/appartements", "/fr/shida/appartements", "/shida/hotels", "/fr/shida/hotels", "/shida/services", "/fr/shida/services", "/en/data-protection", "/fr/protection-des-donnees", "/en/security", "/fr/securite", "/en/terms", "/fr/conditions-utilisation", "/en/faq", "/fr/faq", "/en/acceptable-use", "/fr/utilisation-acceptable", "/en/trust", "/fr/confiance", ...legalRoutes, ...legalRoutes.filter(route => route.endsWith("/1.0")).map(route => route.replace("/1.0", "/1.1"))];

const localizedTrustRoutes: Record<string, { en: string; fr: string }> = {
  "/shida/terms/1.1": { en: "/shida/terms/1.1", fr: "/fr/shida/conditions/1.1" },
  "/fr/shida/conditions/1.1": { en: "/shida/terms/1.1", fr: "/fr/shida/conditions/1.1" },
  "/shida/privacy/1.1": { en: "/shida/privacy/1.1", fr: "/fr/shida/confidentialite/1.1" },
  "/fr/shida/confidentialite/1.1": { en: "/shida/privacy/1.1", fr: "/fr/shida/confidentialite/1.1" },
  "/shida/business/terms/1.1": { en: "/shida/business/terms/1.1", fr: "/fr/shida/business/conditions/1.1" },
  "/fr/shida/business/conditions/1.1": { en: "/shida/business/terms/1.1", fr: "/fr/shida/business/conditions/1.1" },
  "/shida/terms": { en: "/shida/terms", fr: "/fr/shida/conditions" },
  "/fr/shida/conditions": { en: "/shida/terms", fr: "/fr/shida/conditions" },
  "/shida/terms/1.0": { en: "/shida/terms/1.0", fr: "/fr/shida/conditions/1.0" },
  "/fr/shida/conditions/1.0": { en: "/shida/terms/1.0", fr: "/fr/shida/conditions/1.0" },
  "/shida/privacy": { en: "/shida/privacy", fr: "/fr/shida/confidentialite" },
  "/fr/shida/confidentialite": { en: "/shida/privacy", fr: "/fr/shida/confidentialite" },
  "/shida/privacy/1.0": { en: "/shida/privacy/1.0", fr: "/fr/shida/confidentialite/1.0" },
  "/fr/shida/confidentialite/1.0": { en: "/shida/privacy/1.0", fr: "/fr/shida/confidentialite/1.0" },
  "/shida/business/terms": { en: "/shida/business/terms", fr: "/fr/shida/business/conditions" },
  "/fr/shida/business/conditions": { en: "/shida/business/terms", fr: "/fr/shida/business/conditions" },
  "/shida/business/terms/1.0": { en: "/shida/business/terms/1.0", fr: "/fr/shida/business/conditions/1.0" },
  "/fr/shida/business/conditions/1.0": { en: "/shida/business/terms/1.0", fr: "/fr/shida/business/conditions/1.0" },
  "/shida": { en: "/shida", fr: "/fr/shida" },
  "/fr/shida": { en: "/shida", fr: "/fr/shida" },
  "/shida/appartements": { en: "/shida/appartements", fr: "/fr/shida/appartements" },
  "/fr/shida/appartements": { en: "/shida/appartements", fr: "/fr/shida/appartements" },
  "/shida/hotels": { en: "/shida/hotels", fr: "/fr/shida/hotels" },
  "/fr/shida/hotels": { en: "/shida/hotels", fr: "/fr/shida/hotels" },
  "/shida/services": { en: "/shida/services", fr: "/fr/shida/services" },
  "/fr/shida/services": { en: "/shida/services", fr: "/fr/shida/services" },
  "/en/data-protection": { en: "/en/data-protection", fr: "/fr/protection-des-donnees" },
  "/fr/protection-des-donnees": { en: "/en/data-protection", fr: "/fr/protection-des-donnees" },
  "/en/security": { en: "/en/security", fr: "/fr/securite" },
  "/fr/securite": { en: "/en/security", fr: "/fr/securite" },
  "/en/terms": { en: "/en/terms", fr: "/fr/conditions-utilisation" },
  "/fr/conditions-utilisation": { en: "/en/terms", fr: "/fr/conditions-utilisation" },
  "/en/faq": { en: "/en/faq", fr: "/fr/faq" },
  "/fr/faq": { en: "/en/faq", fr: "/fr/faq" },
  "/en/acceptable-use": { en: "/en/acceptable-use", fr: "/fr/utilisation-acceptable" },
  "/fr/utilisation-acceptable": { en: "/en/acceptable-use", fr: "/fr/utilisation-acceptable" },
  "/en/trust": { en: "/en/trust", fr: "/fr/confiance" },
  "/fr/confiance": { en: "/en/trust", fr: "/fr/confiance" },
};

async function pages<T>(read:(page:number)=>Promise<{items:T[];more:boolean}>,add:(item:T)=>void){
  for(let page=1;;page++){
    const result=await read(page);
    for(const item of result.items)add(item);
    if(!result.more)return;
  }
}
async function cursors<T>(read:(cursor?:string)=>Promise<{items:T[];next_cursor:string|null}>,add:(item:T)=>void){
  const seen=new Set<string>();
  let cursor:string|undefined;
  do{
    const result=await read(cursor);
    for(const item of result.items)add(item);
    cursor=result.next_cursor||undefined;
    if(cursor&&seen.has(cursor))throw Error("Repeated catalog cursor");
    if(cursor)seen.add(cursor);
  }while(cursor);
}

// Cache only anonymous canonical URLs. Concurrent crawls share the same build.
// The detail endpoints still recheck visibility on each read.
let snapshot:Promise<MetadataRoute.Sitemap>|undefined;
let validUntil=0;
export default function sitemap():Promise<MetadataRoute.Sitemap>{
  if(snapshot&&Date.now()<validUntil)return snapshot;
  validUntil=Infinity;
  snapshot=buildSitemap().then(rows=>{
    validUntil=Math.min(Date.now()+300_000, (Math.floor(Date.now()/86400000)+1)*86400000);
    return rows;
  },error=>{
    validUntil=0;
    throw error;
  });
  return snapshot;
}

async function buildSitemap():Promise<MetadataRoute.Sitemap>{
  const entries=new Map<string,MetadataRoute.Sitemap[number]>();
  function group(paths:Record<string,string>){
    const languages:Record<string,string>={};
    for(const [lang,path] of Object.entries(paths))languages[lang]=origin+canonicalPath(path);
    languages["x-default"]=languages.en;
    for(const url of Object.values(languages))entries.set(url,{url,alternates:{languages}});
  }
  for(const path of routes){
    if(path.match(/^\/(?:fr\/|ln\/|sw\/)?shida(?:\/|$)/)&&!localizedTrustRoutes[path])continue;
    const suffix=path.replace(/^\/(en|fr)(?=\/|$)/,"");
    group(localizedTrustRoutes[path]??{en:"/en"+suffix,fr:"/fr"+suffix});
  }
  group({en:"/about/shida",fr:"/fr/about/shida"});
  group({en:"/shida/business",fr:"/fr/shida/business"});
  for(const suffix of ["","/transport","/ecole","/emplois","/wenze","/services","/restaurants","/meda","/hotels","/appartements"])
    group(equivalents("/shida"+suffix));
  function listing(path:string,key:unknown,record:object){
    if(safeKey(key)&&genuine(record))group(equivalents("/shida/"+path+"/"+encodeURIComponent(key)));
  }
  const employers=new Set<string>();
  const sources=[
    async()=>pages(async page=>{
      const result=await getJobs({page,page_size:50});
      return {...result,more:page<result.pagination.total_pages};
    },job=>{
      if(!openJob(job))return;
      listing("emplois",job.slug||job.public_ref,job);
      const employer=job.employer;
      if(employer.identity_type!=="individual"&&safeKey(employer.public_ref))employers.add(employer.public_ref);
    }),
    async()=>pages(async page=>{
      const result=await getApartments({page,page_size:50});
      return {...result,more:page*result.page_size<result.total};
    },item=>{
      if(item.availability_state&&item.availability_state.toLowerCase()!=="available")return;
      listing("appartements",item.slug,item);
      if(genuine(item)&&item.owner)listing("appartements/proprietaires",item.owner.slug||item.owner.public_ref,item.owner);
    }),
    async()=>pages(async page=>{
      const result=await getServices({page,page_size:50},"public");
      return {...result,more:page*result.page_size<result.total};
    },item=>{
      if(!genuine(item)||!genuine(item.provider))return;
      listing("services",item.slug,item);
      listing("services/providers",item.provider.slug,item.provider);
    }),
    async()=>pages(async page=>{
      const result=await publicHotelPage(page);
      return {...result,more:result.has_more};
    },item=>listing("hotels",item.slug,item)),
    async()=>pages(async page=>{
      const result=await getRestaurants("en",{page:String(page)},50,"public");
      return {...result,more:page*result.page_size<result.total};
    },item=>{if(item.name)listing("restaurants",item.public_ref,item)}),
    async()=>pages(async page=>{
      const result=await medaPreviews(page);
      return {...result,more:result.has_more};
    },item=>listing("meda",item.reference,item)),
    async()=>cursors(cursor=>getWenzeStores({cursor,limit:50},"public"),item=>{
      if(item.selling_mode!=="individual")listing("wenze",item.slug||item.public_ref,item);
    }),
    async()=>cursors(cursor=>getWenzeProducts({cursor,sort:"newest"},20,"public"),item=>{
      if(!genuine(item)||(item.store&&!genuine(item.store)))return;
      listing("wenze/products",item.slug||item.public_ref,item);
      const ref=item.seller_profile?.profile_ref;
      if(ref&&publicProfileRef.test(ref)&&item.store?.selling_mode==="individual")listing("wenze/sellers",ref,item.seller_profile!);
    }),
  ];
  // Isolate upstream failures and bound fan-out, including for large collections.
  async function worker(){
    while(sources.length){
      const read=sources.shift();
      if(read)await read().catch(()=>console.warn("Public sitemap source unavailable"));
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  for(const ref of employers)sources.push(async()=>{
    const employer=await getJobEmployer(ref,"en").catch(()=>null);
    if(employer&&!employer.business_ref&&employer.identity_type!=="individual"&&!/^BUS[-_]/.test(employer.public_ref))
      listing("organisations",employer.public_ref,employer);
  });
  await Promise.all([worker(),worker(),worker()]);
  return [...entries.values()].sort((a,b)=>a.url.localeCompare(b.url));
}

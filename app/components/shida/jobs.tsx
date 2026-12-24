import { searchTitle, publicSummary } from "../../lib/marketplace-search";
import {compactMarketplaceCopy} from "../../lib/compact-marketplace-copy";
import {MarketplaceSearchSubmit} from "./marketplace-search-submit";
import {MarketplaceWelcome} from "./marketplace-welcome";
import {JobFilterSheet} from "./job-filter-sheet";
import {jobSearchPath} from "../../lib/job-search-copy";
import {candidateRecommendationsCopy} from "../../lib/candidate-recommendations-copy";
import {JobCategories, JobCategoryIcon, jobDiscoveryCopy, type JobCategory} from "./job-discovery-ui";
import {ActiveSearchFilters} from "./active-search-filters";
import {marketplaceDiscoveryCopy} from "../../lib/marketplace-discovery-copy";
import type {Metadata} from "next";
import {JobsDiscoveryHero, JobsInvitations} from "./jobs-discovery-final";
import {JobListDetail} from "./job-list-detail";
import Link from "next/link";
import "./jobs-public.css";
import "./management-segmented-control.css";
import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import {safePublicImageUrl} from "../../lib/safe-public-url";
import { notFound } from "next/navigation";
import { outsideJobPages } from "../../lib/public-collection-metadata";
import {getJobPreview, getJobs, getJobCategories, jobSearchQuery, ShidaApiError} from "../../services/shida/public-client";
import type {JobCollection, JobSearch} from "../../types/shida-public";
import {ButtonLink} from "../button-link";
import "./mission-management.css";
import {marketplacePath, MarketplaceState} from "./marketplace";
import {JobAccess} from "./job-access";
import {copy, contractLabel} from "./job-presentation";
import {JobDetailPage} from "./job-detail-reader";
import {openJob,currentJob} from "../../lib/public-discovery";
export {JobDetailPage};

export async function PublicJobPage({locale,slug}:{locale:Locale;slug:string}){
  const job=await getJobPreview(slug,locale).catch((error:unknown)=>{
    if(error instanceof ShidaApiError&&error.kind==="not-found")notFound();
    throw error;
  });
  const list=marketplacePath(locale,"/shida/emplois/");
  const preview=<section className="section container">
    <Link href={list}>{copy[locale].jobs}</Link>
    <h1>{job.title}</h1>
    <p>{publicSummary(job.employer.name,job.location.city,job.professional_category)}</p>
    <p>{job.summary_preview||job.short_summary||job.description_preview}</p>
    {currentJob(job)?<Link href={list+"?offer="+encodeURIComponent(slug)} className="button button-primary">{copy[locale].details}</Link>:<p>{copy[locale].jobUnavailable}</p>}
  </section>;
  return <JobDetailPage locale={locale} slug={slug} preview={preview}/>;
}
function viewHref(locale:Locale,search:JobSearch,view:"professional"|"individual"){return `${marketplacePath(locale,"/shida/emplois")}${jobSearchQuery({...search,view,page:1})}`;}
function pageHref(locale:Locale,search:JobSearch,page:number){return `${marketplacePath(locale,"/shida/emplois")}${jobSearchQuery({...search,page})}`;}
function JobFilters({locale,search,categories}:{locale:Locale;search:JobSearch;categories:JobCategory[]}) {
  const t=copy[locale];
  return <form className="jobs-public-filters mp-search" action={marketplacePath(locale,"/shida/emplois")} method="get" role="search" aria-label={t.search}>
    {search.view&&<input type="hidden" name="view" value={search.view}/>}
    <div className="jobs-search-primary mp-search-primary">
      <label><span>{t.search}</span><input type="search" name="query" defaultValue={search.query} placeholder={compactMarketplaceCopy[locale].jobSearch} maxLength={120}/></label>
      <label><span>{t.city}</span><input name="city" defaultValue={search.city} placeholder={t.city} maxLength={120}/></label>
      <MarketplaceSearchSubmit label={marketplaceDiscoveryCopy[locale].search}/>
    </div>
    <div className="jobs-search-secondary">
      <JobFilterSheet locale={locale} submit={marketplaceDiscoveryCopy[locale].search}>
        <div className="jobs-search-advanced"><label>{jobDiscoveryCopy[locale].categories}<select name="category" defaultValue={search.category||""}><option value="">{jobDiscoveryCopy[locale].all}</option>{search.category&&!categories.some(c=>c.id===search.category)&&<option value={search.category}>{search.category}</option>}{categories.map(c=><option value={c.id} key={c.id}>{c.label}</option>)}</select></label>
          <label>{t.contract}<select name="contract" defaultValue={search.contract?.toLowerCase()||""}><option value="">—</option>{Array.from(new Set(["cdi","cdd","stage",...(search.contract?[search.contract.toLowerCase()]:[])])).map(key=><option key={key} value={key}>{contractLabel(key,locale)}</option>)}</select></label>
          <label>{t.area}<input name="area" defaultValue={search.area} maxLength={120}/></label>
          <label>{t.commune}<input name="commune" defaultValue={search.commune} maxLength={120}/></label>
        </div>
      </JobFilterSheet>

    </div>
  <ActiveSearchFilters locale={locale} path={marketplacePath(locale,"/shida/emplois")} query={jobSearchQuery(search)} values={{contract: search.contract ? {[search.contract]:contractLabel(search.contract,locale)||search.contract} : {}}} labels={{contract:t.contract,query:t.search,city:t.city,area:t.area,commune:t.commune,category:jobDiscoveryCopy[locale].categories}}/>
  </form>;
}
export function JobPagination({locale,search,collection}:{locale:Locale;search:JobSearch;collection:JobCollection}) {
  const t=copy[locale],p=collection.pagination;
  if(p.total_pages<=1)return null;
  return <nav className="jobs-pagination" aria-label={`${t.page} ${p.page} ${t.of} ${p.total_pages}`}>
    {p.page>1?<Link className="jobs-page-previous" href={pageHref(locale,search,p.page-1)} rel="prev">{t.previous}</Link>:<span className="jobs-page-previous" aria-disabled="true">{t.previous}</span>}
    <span className="jobs-page-position" aria-current="page">{t.page} {p.page} {t.of} {p.total_pages}</span>
    {p.page<p.total_pages?<Link className="jobs-page-next" href={pageHref(locale,search,p.page+1)} rel="next">{t.next}</Link>:<span className="jobs-page-next" aria-disabled="true">{t.next}</span>}
  </nav>;
}
export async function JobCollectionPage({locale,search,initialOffer}:{locale:Locale;search:JobSearch;initialOffer?:string}) {
  const t=copy[locale],u=jobDiscoveryCopy[locale];
  const collectionRequest=getJobs({...search,page:search.page??1,page_size:search.page_size??12},locale);
  const categoriesRequest=getJobCategories(locale).catch(()=>[] as JobCategory[]);
  let collection:JobCollection|undefined;
  try { collection=await collectionRequest; }
  catch(error){if(!(error instanceof ShidaApiError)||error.kind==="not-found")throw error;}
  if (collection && outsideJobPages(search.page ?? 1, collection.pagination.total_pages)) notFound();
  const categories=await categoriesRequest; // Optional discovery metadata starts alongside the job list.
  const activeItems=collection?.items??[];
  const filtered=Boolean(search.query||search.city||search.area||search.commune||search.contract||search.category||search.view||(search.page??1)>1);
  const welcome=collection?.pagination.total_items===0&&!filtered;
  const emptyMessage=filtered?u.filtered:u.empty;
  return <JobAccess locale={locale} initialOffer={initialOffer}><div className="jobs-public marketplace-public" lang={locale}>
    <div className="container">
      <JobsDiscoveryHero locale={locale}/>
    <section id="job-discovery" className="jobs-public-discovery" aria-labelledby="job-discovery-title">
      <JobFilters locale={locale} search={search} categories={categories}/>
      <JobCategories locale={locale} search={search} categories={categories}/><nav className="job-offer-tabs mp-chips shida-segmented-control" aria-label={t.jobs}>
        <Link href={pageHref(locale,{...search,view:undefined},1)} className={!search.view?"job-offer-tab-active":undefined} aria-current={!search.view?"page":undefined}>{compactMarketplaceCopy[locale].all}</Link>
        <Link href={viewHref(locale,search,"professional")} className={search.view==="professional"?"job-offer-tab-active":undefined} aria-current={search.view==="professional"?"page":undefined}>{compactMarketplaceCopy[locale].professional}</Link>
        <Link href={viewHref(locale,search,"individual")} className={search.view==="individual"?"job-offer-tab-active":undefined} aria-current={search.view==="individual"?"page":undefined}>{compactMarketplaceCopy[locale].individual}</Link>
      </nav>
      <div className="jobs-results-heading mp-results-heading"><h2 id="job-discovery-title">{compactMarketplaceCopy[locale].jobs}</h2><div className="jobs-results-tools"><Link href={jobSearchPath(locale,'overview')}>{candidateRecommendationsCopy[locale].title}</Link>{collection&&<p className="marketplace-result-count" role="status">{collection.pagination.total_items} {collection.pagination.total_items===1?t.result:t.results}</p>}</div></div>
      <div className="job-results" id="job-results">
        {collection?<>
          {activeItems.length?<JobListDetail key={jobSearchQuery(search)} items={activeItems} locale={locale}/>:welcome?<MarketplaceWelcome market="emplois" locale={locale}>{null}</MarketplaceWelcome>:<div className="job-view-empty"><JobCategoryIcon category={null}/><MarketplaceState>{emptyMessage}</MarketplaceState>{filtered&&<ButtonLink href={marketplacePath(locale,"/shida/emplois")} variant="secondary">{u.clear}</ButtonLink>}<ButtonLink href={marketplacePath(locale,"/shida")} variant="text">{t.exploreMarketplaces}</ButtonLink></div>}
          <JobPagination locale={locale} search={search} collection={collection}/>
        </>:<div className="job-api-error" role="alert"><MarketplaceState>{t.unavailable}</MarketplaceState><ButtonLink href={pageHref(locale,search,search.page??1)} variant="secondary">{t.retry}</ButtonLink></div>}
      </div>
    </section>
    <JobsInvitations locale={locale}/>
    </div>
  </div></JobAccess>;
}

function metadataBase(locale:Locale,path:string,title:string,description:string|undefined,image:string|null):Metadata{const canonical=marketplacePath(locale,path);return {title,description,alternates:{canonical,languages:{en:path,fr:`/fr${path}`,ln:`/ln${path}`,sw:`/sw${path}`,"x-default":path}},openGraph:{title,description,url:canonical,images:[{url:image||"/NIHILOBA_logo.png",alt:title}]}};}
export function jobsMetadata(locale:Locale):Metadata{const t=copy[locale];return metadataBase(locale,"/shida/emplois",searchTitle(locale,"jobs"),t.intro,null);}
export async function jobMetadata(locale:Locale,slug:string):Promise<Metadata>{
  try {
    const item=await getJobPreview(slug,locale);
    if(!openJob(item))return {title:item.title,robots:{index:false,follow:true}};
    return metadataBase(locale,`/shida/emplois/${item.slug||item.public_ref}`,`${item.title}${item.location.city ? " · "+item.location.city : ""} — ${item.employer.name} | SHIDA`,publicSummary(item.summary_preview || item.short_summary || item.title,item.employer.name,item.location.city),safePublicImageUrl(item.employer.profile_image?.url));
  } catch {return {title:copy[locale].jobs,robots:{index:false,follow:false}};}
}

export {JobCard} from "./job-presentation";

import {compactMarketplaceCopy} from "../../lib/compact-marketplace-copy";
import {MarketplaceSearchSubmit} from "./marketplace-search-submit";
import {catalogCopy,offerPrice} from "../../lib/service-catalog";
import {MarketplaceWelcome} from "./marketplace-welcome";
import {RestaurantRetry} from "./restaurant-retry";
import {marketName} from "../../lib/public-markets";
import {ProfessionalCategoryArt} from "./professional-illustration";
import "./service-detail-refinement.css";
import {IllustratedMarketplaceHero,ProfessionalIllustration} from './illustrated-marketplace-hero';
import {ProfessionalStorefront} from "./professional-storefront";
import {ActiveSearchFilters} from "./active-search-filters";
import {servicesAccountCopy} from "../../lib/services-account-navigation";
import {ServiceBranchChoice} from "./service-branch-choice";
import type { Metadata } from "next";
import Link from "next/link";
import { SERVICES_SLOGAN } from "../../lib/brand";
import { servicesDiscoveryCopy } from "../../lib/services-discovery-copy";
import "./services-public.css";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import {type ServiceLocale as Locale, servicesLocalizedPath as marketplacePath, serviceNavigationCopy} from "../../lib/services-i18n";
import {additionalServiceCopy,additionalPublicCopy,additionalCategoryLabels} from "../../lib/services-public-copy";
import { safePublicExternalUrl, safePublicImageUrl, safePublicWebsiteUrl } from "../../lib/safe-public-url";
import { getProfessionals, getService, getServiceAvailability, getServiceProvider, getServiceReviews, getServices, ShidaApiError, serviceSearchQuery } from "../../services/shida/public-client";
import { serviceCategories, type PublicService, type PublicServiceProvider, type PublicServiceSummary, type ServiceAvailability, type ServiceLocation, type ServiceOffering, type ServiceReviewCollection, type ServiceSearch } from "../../types/shida-public";
import { ButtonLink } from "../button-link";
import { ImageGallery } from "./image-gallery";
import { MarketplaceState, publicLocation } from "./marketplace";
import { MarketplaceImage } from "./marketplace-image";
import { MarketplaceBreadcrumb } from "./marketplace-primitives";
import { ServiceAvailabilityPanel } from "./service-availability";
import { ServiceOptionSelector } from "./service-options";
import { ServicesAdSlot } from "./services-ad-slot";

const categoryLabels:Record<string,{en:string;fr:string}>={beauty_wellness:{en:"Beauty & wellness",fr:"Beauté & bien-être"},home_housing:{en:"Home & housing",fr:"Maison & habitat"},repair_maintenance:{en:"Repair & maintenance",fr:"Réparation & entretien"},education_training:{en:"Private tutoring",fr:"Cours particuliers"},photo_video:{en:"Photo & video",fr:"Photo & vidéo"},professional_services:{en:"Professional services",fr:"Services professionnels"},cleaning:{en:"Cleaning",fr:"Nettoyage"}};
const copy={
 ...additionalServiceCopy,
  en:{services:"Services",title:"Find services on SHIDA",intro:"Discover eligible independent services and contact providers through SHIDA.",search:"Search services",placeholder:"Search services or providers…",filters:"More filters",city:"City",area:"Area",commune:"Commune",category:"Category",locationType:"Service location",rating:"Minimum provider rating",any:"Any",apply:"Apply filters",clear:"Clear filters",results:"services",empty:"No public services match your search.",unavailable:"Services are temporarily unavailable. Please try again shortly.",details:"View service",provider:"Provider",providerServices:"Services from this provider",duration:"Duration",minutes:"min",price:"Price",ratingLabel:"Provider rating",location:"Location",atProvider:"At provider location",atCustomer:"At customer location",both:"At provider or customer location",options:"Service options",description:"About this service",address:"Public service address",landmark:"Landmark",external:"Provider website / social profile",book:"Book with SHIDA",back:"All services",previous:"Previous",next:"Next",page:"Page",of:"of",image:"Service image unavailable",profileImage:"Provider image unavailable",notFound:"This service could not be found.",providerNotFound:"This provider could not be found.",providerProfile:"Service provider",noProviderServices:"No public services are available from this provider."},
  fr:{services:"Services",title:"Services sur SHIDA",intro:"Découvrez des services indépendants et contactez les prestataires via SHIDA.",search:"Rechercher des services",placeholder:"Rechercher un service ou un prestataire…",filters:"Plus de filtres",city:"Ville",area:"Zone",commune:"Commune",category:"Catégorie",locationType:"Lieu du service",rating:"Note minimale du prestataire",any:"Tous",apply:"Appliquer les filtres",clear:"Effacer les filtres",results:"services",empty:"Aucun service public ne correspond à votre recherche.",unavailable:"Les services sont temporairement indisponibles. Veuillez réessayer bientôt.",details:"Voir le service",provider:"Prestataire",providerServices:"Services de ce prestataire",duration:"Durée",minutes:"min",price:"Prix",ratingLabel:"Note du prestataire",location:"Localisation",atProvider:"Sur place",atCustomer:"À domicile",both:"Sur place ou à domicile",options:"Options du service",description:"À propos de ce service",address:"Adresse publique du service",landmark:"Repère",external:"Site / Réseau social",book:"Réserver avec SHIDA",back:"Tous les services",previous:"Précédent",next:"Suivant",page:"Page",of:"sur",image:"Image du service indisponible",profileImage:"Image du prestataire indisponible",notFound:"Ce service est introuvable.",providerNotFound:"Ce prestataire est introuvable.",providerProfile:"Prestataire de services",noProviderServices:"Aucun service public n’est disponible pour ce prestataire."},
} as const;

const publicCopy={
 ...additionalPublicCopy,
 en:{eyebrow:"LOCAL SKILLS. EVERYDAY HELP.",headline:"Find the right hands for the job.",intro:"From a fresh look to a home repair, discover independent service providers and arrange your next service with SHIDA.",bills:"My bill notices",manage:"My provider area",categories:"Explore by category",all:"All services",results:"Discover services",filtered:"Your search results",provider:"Put your skills to work.",providerIntro:"Create your service offering and manage requests, bookings and customer conversations from your Personal account.",start:"Offer a service",how:"Find a service. Explore the details. Make a request.",howIntro:"Choose a provider, review their services and prices, then continue with SHIDA to arrange the work.",image:"Braiding at a local salon"},
 fr:{eyebrow:"DES SAVOIR-FAIRE, TOUT PRÈS DE VOUS.",headline:"La bonne personne pour votre prochain projet.",intro:"Une nouvelle coiffure, une réparation à la maison… Découvrez des prestataires indépendants et organisez votre prochaine prestation avec SHIDA.",bills:"Mes avis de factures",manage:"Mon espace prestataire",categories:"Explorer par catégorie",all:"Tous les services",results:"Découvrez les services",filtered:"Résultats de votre recherche",provider:"Faites vivre votre savoir-faire.",providerIntro:"Présentez vos services et gérez vos demandes, réservations et échanges clients depuis votre compte personnel.",start:"Proposer un service",how:"Trouvez un service. Consultez les détails. Faites votre demande.",howIntro:"Choisissez un prestataire, découvrez ses services et tarifs, puis poursuivez avec SHIDA pour organiser la prestation.",image:"Séance de tresses dans un salon"}
} as const;


const directoryCopy={
 en:{title:"Find professional services",intro:"Explore services or find a professional. Compare their work, then book or request a quotation.",browse:"Browse services or professionals",professionals:"Professionals",profile:"View professional profile",empty:"No professionals match your search.",about:"About",area:"Service area"},
 fr:{title:"Trouvez un service professionnel",intro:"Explorez les services ou trouvez un professionnel. Découvrez son travail, puis réservez ou demandez un devis.",browse:"Explorer les services ou professionnels",professionals:"Professionnels",profile:"Voir le profil professionnel",empty:"Aucun professionnel ne correspond à votre recherche.",about:"À propos",area:"Zone de service"},
 ln:{title:"Luka misala ya bato ya mayele",intro:"Tala misala to luka mopesi mosala. Tala oyo asalaka, mpe réserver to senga devis.",browse:"Luka misala to bapesi misala",professionals:"Bapesi misala",profile:"Tala profil ya mopesi mosala",empty:"Mopesi mosala moko te akokani na boluki na yo.",about:"Na ntina na",area:"Esika ya mosala"},
 sw:{title:"Tafuta huduma za kitaalamu",intro:"Gundua huduma au tafuta mtaalamu. Angalia kazi yake, kisha weka miadi au omba makadirio.",browse:"Tafuta huduma au wataalamu",professionals:"Wataalamu",profile:"Tazama wasifu wa mtaalamu",empty:"Hakuna wataalamu wanaolingana na utafutaji wako.",about:"Kuhusu",area:"Eneo la huduma"},
} as const;
export function ProfessionalCard({profile,locale}:{profile:PublicServiceProvider;locale:Locale}){const dc=directoryCopy[locale],href=providerPath(locale,profile.slug),rating=ratingText(profile.rating,locale);return <article className="svc-professional-card"><Link href={href} className="svc-professional-photo"><MarketplaceImage src={safePublicImageUrl(profile.profile_image?.url)} alt={profile.name} fallback={profile.name.slice(0,1)} sizes="160px"/></Link><div><p className="service-category">{profile.categories.map(c=>serviceCategoryLabel(c,locale)).join(" · ")}</p><h2><Link href={href}>{profile.name}</Link></h2><p>{copy[locale].location}: {publicLocation(profile.location.city)||"—"}</p><p>{profile.service_count} {copy[locale].services}{rating&&` · ★ ${rating}`}</p><ButtonLink href={href} variant="secondary">{dc.profile}</ButtonLink></div></article>;}

function CategoryIcon({category}:{category:string}){const paths:Record<string,string>={beauty_wellness:"M8 3v7m8-7v7M5 10h6v7a3 3 0 0 1-6 0v-7Zm8 0h6v7a3 3 0 0 1-6 0v-7Z",home_housing:"m3 11 9-8 9 8M5 10v11h14V10M9 21v-7h6v7",repair_maintenance:"m14 5 4-2-1 5-4 3-7 10-3-3 9-8Z",education_training:"M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3ZM12 6v15",photo_video:"M3 6h5l2-3h4l2 3h5v15H3ZM16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0",professional_services:"M8 7V3h8v4M3 7h18v14H3ZM3 12h18M10 12v3h4v-3",cleaning:"m15 3-5 9M7 11l8 4-4 7-9-5ZM6 16l-2 3M10 18l-2 3"};return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={paths[category]||"M5 5h5v5H5ZM14 5h5v5h-5ZM5 14h5v5H5ZM14 14h5v5h-5Z"}/></svg>;}


export function serviceCategoryLabel(value:string,locale:Locale):string { return (locale==="ln"||locale==="sw"?additionalCategoryLabels[value]?.[locale]:categoryLabels[value]?.[locale])??copy[locale].services; }
function providerPath(locale:Locale,slug:string){return marketplacePath(locale,`/shida/services/providers/${encodeURIComponent(slug)}`);}
function servicePath(locale:Locale,slug:string){return marketplacePath(locale,`/shida/services/${encodeURIComponent(slug)}`);}
function servicePublicPath(item:PublicServiceSummary,locale:Locale){
 const safe=safePublicWebsiteUrl(item.public_detail_url);
 if(safe){const path=new URL(safe,"https://nihiloba.com").pathname.replace(/^\/(?:fr|ln|sw)(?=\/)/,"");if(path.startsWith("/shida/services/"))return marketplacePath(locale,path);}
 return servicePath(locale,item.slug);
}

function broadLocation(location:ServiceLocation){return publicLocation(location.quartier,location.commune,location.area,location.city);}
function serviceMode(item:PublicServiceSummary,locale:Locale){const t=copy[locale];if(item.location_type==="public_place"&&item.external_intervention_available)return t.both;if(item.location_type==="public_place")return t.atProvider;if(item.external_intervention_available)return t.atCustomer;return null;}
function ratingText(item:PublicServiceSummary["rating"],locale:Locale){return item.average_rating!=null&&item.rating_count>0?`${item.average_rating.toLocaleString(locale,{maximumFractionDigits:1})}/5 (${item.rating_count})`:null;}
function catalogLocation(item:PublicServiceSummary,locale:Locale){
 const d=item.offer_terms?.delivery,t=catalogCopy(locale);
 return d?[...d.modes.map(mode=>t[mode as "customer"|"workplace"|"agreed"|"remote"]),d.workplace,...d.communes].filter(Boolean).join(" · "):"";
}
function offeringPrice(option:ServiceOffering){if(!option.price)return null;return /[A-Za-z]{3}|[$€£]|CDF/i.test(option.price)?option.price:`${option.price}${option.currency?` ${option.currency}`:""}`;}
export function serviceDuration(minutes:number):string { if(minutes<60)return `${minutes} min`;const hours=Math.floor(minutes/60),rest=minutes%60;return `${hours} h${rest?` ${rest}`:""}`; }

export function ServiceCard({item,locale}:{item:PublicServiceSummary;locale:Locale}) {
  const t=copy[locale],serviceImage=safePublicImageUrl(item.image_preview?.url),providerImage=safePublicImageUrl(item.provider.profile_image?.url),image=serviceImage??providerImage,location=publicLocation(item.location.city),rating=ratingText(item.rating,locale),mode=serviceMode(item,locale),price=offerPrice(item.offer_terms,locale)||(item.starting_price?offeringPrice(item.starting_price):null),href=servicePublicPath(item,locale),category=serviceCategoryLabel(item.category,locale);
  const imageAlt=serviceImage?(item.image_preview?.alt||item.service_name):(item.provider.profile_image?.alt||item.provider.name);
  return <article className="marketplace-card service-card" data-category={item.category} data-has-image={Boolean(image)}>
    <Link className="marketplace-card-image service-card-image" href={href}>{image?<MarketplaceImage src={image} fallbackSrc={serviceImage?providerImage:null} alt={imageAlt} fallback={category} sizes="(max-width: 600px) 45vw, (max-width: 1000px) 30vw, 24vw"/>:<span className="svc-photo-placeholder" role="img" aria-label={category}><CategoryIcon category={item.category}/></span>}</Link>
    <div className="marketplace-card-body">{!image&&<span className="svc-category-placeholder"><CategoryIcon category={item.category}/></span>}<p className="service-category">{category}</p><h2><Link href={href}>{item.service_name}</Link></h2>
      <div className="service-provider-line"><span className="service-provider-mini"><MarketplaceImage src={providerImage} alt={item.provider.profile_image?.alt||item.provider.name} fallback={item.provider.name.slice(0,1).toUpperCase()} sizes="36px"/></span><Link href={providerPath(locale,item.provider.slug)}>{item.provider.name}</Link></div>
      {location&&<p className="marketplace-location">{location}</p>}
      <div className="marketplace-card-facts">{price&&<strong>{price}</strong>}{item.duration_minutes!=null&&<span>{item.availability_mode==="flexible"&&catalogCopy(locale).estimated+" · "}{serviceDuration(item.duration_minutes)}</span>}{rating&&<span aria-label={t.ratingLabel}>★ {rating}</span>}{mode&&<span>{mode}</span>}</div>
      {item.short_description&&<p className="marketplace-description">{item.short_description}</p>}<ButtonLink href={item.requests_enabled&&item.availability_mode==="flexible"?`${href}#booking`:href} variant="text">{item.requests_enabled&&item.availability_mode==="flexible"?catalogCopy(locale).send:t.details}</ButtonLink>
    </div>
  </article>;
}

export function ServiceResults({items,locale,ad}:{items:PublicServiceSummary[];locale:Locale;ad?:ReactNode}) {
  return <div className="marketplace-grid service-results-grid">{items.flatMap((item,index)=>[
    <ServiceCard item={item} locale={locale} key={item.public_ref}/>,
    index===3?<ServicesAdSlot locale={locale} key="services-results-ad">{ad}</ServicesAdSlot>:null,
  ])}</div>;
}

function pageHref(locale:Locale,search:ServiceSearch,page:number){return `${marketplacePath(locale,"/shida/services")}${serviceSearchQuery({...search,page})}`;}

function ServicePagination({locale,search,result,label}:{locale:Locale;search:ServiceSearch;result:{total:number;page:number;page_size:number}|undefined;label:string}) {
 const t=copy[locale];
 const pages=result?Math.max(1,Math.ceil(result.total/result.page_size)):1;
 if(!result||pages<=1)return null;
 return <nav className="marketplace-pagination" aria-label={`${label}: ${t.page} ${result.page} ${t.of} ${pages}`}><span>{result.page>1?<Link href={pageHref(locale,search,result.page-1)}>{t.previous}</Link>:t.previous}</span><span>{label} · {t.page} {result.page} {t.of} {pages}</span><span>{result.page<pages?<Link href={pageHref(locale,search,result.page+1)}>{t.next}</Link>:t.next}</span></nav>;
}

const professionalLoadingCopy={
 en:"Loading the professional directory…",
 fr:"Chargement de la liste des professionnels…",
 ln:"Kozela liste ya bapesi misala…",
 sw:"Inapakia orodha ya wataalamu…",
} as const;

async function ProfessionalDiscoveryResults({locale,search,request,clear,retry}:{locale:Locale;search:ServiceSearch;request:Promise<Awaited<ReturnType<typeof getProfessionals>>|undefined>;clear:ReactNode;retry:ReactNode}) {
 const providers=await request;
 const dc=directoryCopy[locale];
 const d=servicesDiscoveryCopy[locale];
 return <>
  {providers?providers.items.length?<div className="svc-professional-grid">{providers.items.map(profile=><ProfessionalCard key={profile.public_ref} profile={profile} locale={locale}/>)}</div>:<MarketplaceState>{dc.empty} {clear}</MarketplaceState>:<MarketplaceState>{d.unavailable} {retry}</MarketplaceState>}
  {search.mode==="professionals"&&<ServicePagination locale={locale} search={search} result={providers} label={dc.professionals}/>}
 </>;
}

export async function ServiceCollectionPage({locale,search}:{locale:Locale;search:ServiceSearch}) {
 const t=copy[locale],p=publicCopy[locale],d=servicesDiscoveryCopy[locale];
 const professionals=search.mode==="professionals";
 // Each section uses the existing eligible supply. Professional grouping happens
 // before pagination in the backend, never by deduplicating a page of services.
 const serviceRequest=getServices({...search,mode:undefined,page:professionals?1:search.page??1,page_size:professionals?4:search.page_size??8}).catch(()=>undefined);
 const providerRequest=getProfessionals({...search,page:professionals?search.page??1:1,page_size:professionals?search.page_size??12:4}).catch(()=>undefined);
 const result=await serviceRequest;
 const filtered=!!serviceSearchQuery({...search,page:undefined,page_size:undefined})||(search.page??1)>1;
 // The unfiltered welcome state requires both collections to be confirmed empty.
 const welcome=!filtered&&result?.total===0&&(await providerRequest)?.total===0;
 const clear=filtered&&<Link href={marketplacePath(locale,"/shida/services")}>{t.clear}</Link>;
 const retry=<RestaurantRetry label={{en:"Try again",fr:"Réessayer",ln:"Meka lisusu",sw:"Jaribu tena"}[locale]}/>;
 return <div className="services-public marketplace-public services-discovery-final">
 <div className="container">
 <IllustratedMarketplaceHero title={marketName(locale,"services")} slogan={SERVICES_SLOGAN} intro={d.intro} tone="services" sloganClassName="svc-brand-slogan" art={<ProfessionalIllustration/>}/></div>
  <section id="service-discovery" className="section marketplace-collection"><div className="container">
  <form className="marketplace-filters svc-public-filters mp-search" action={marketplacePath(locale,"/shida/services")} method="get">{professionals&&<input type="hidden" name="mode" value="professionals"/>}<div className="mp-search-primary"><label htmlFor="service-query"><span>{t.search}</span><input id="service-query" type="search" name="query" defaultValue={search.query} placeholder={d.placeholder}/></label><label><span>{t.city}</span><input name="city" placeholder={t.city} defaultValue={search.city}/></label><MarketplaceSearchSubmit label={({en:"Search",fr:"Rechercher",ln:"Luka",sw:"Tafuta"})[locale]}/></div><details className="marketplace-advanced-filters" open={Boolean(search.category||search.area||search.commune||search.location_type||search.min_rating)||undefined}><summary>{compactMarketplaceCopy[locale].filters}</summary><div className="marketplace-filter-grid"><label>{t.category}<select name="category" defaultValue={search.category||""}><option value="">{t.any}</option>{serviceCategories.map((category)=><option value={category} key={category}>{serviceCategoryLabel(category,locale)}</option>)}</select></label><label>{t.area}<input name="area" defaultValue={search.area}/></label><label>{t.commune}<input name="commune" defaultValue={search.commune}/></label>
    <label>{t.locationType}<select name="location_type" defaultValue={search.location_type||""}><option value="">{t.any}</option><option value="public_place">{t.atProvider}</option></select></label>
    <label>{t.rating}<select name="min_rating" defaultValue={search.min_rating?.toString()||""}><option value="">{t.any}</option>{[4,3,2,1].map((rating)=><option value={rating} key={rating}>{rating}+</option>)}</select></label>
  </div><div className="marketplace-filter-actions"><button className="button button-secondary" type="submit">{t.apply}</button></div></details><ActiveSearchFilters locale={locale} path={marketplacePath(locale,"/shida/services")} query={serviceSearchQuery(search)} labels={{query:t.search,city:t.city,category:t.category,area:t.area,commune:t.commune,location_type:t.locationType,min_rating:t.rating}} values={{category:Object.fromEntries(serviceCategories.map(category=>[category,serviceCategoryLabel(category,locale)])),location_type:{public_place:t.atProvider}}}/></form>
  <nav className="svc-public-categories mp-chips" aria-label={p.categories}><Link href={pageHref(locale,{...search,category:undefined},1)} aria-current={!search.category?"page":undefined}><CategoryIcon category="all"/>{p.all}</Link>{serviceCategories.map(category=><Link key={category} href={pageHref(locale,{...search,category},1)} aria-current={search.category===category?"page":undefined}><CategoryIcon category={category}/>{serviceCategoryLabel(category,locale)}</Link>)}</nav>
  {welcome?<MarketplaceWelcome market="services" locale={locale}><ButtonLink href={marketplacePath(locale,"/shida/service-requests?new=1")}>{servicesAccountCopy[locale].describe}</ButtonLink><ButtonLink variant="secondary" href={marketplacePath(locale,"/shida/seller/services")}>{d.offerAction}</ButtonLink></MarketplaceWelcome>:<>
  <section id="discover-services" aria-labelledby="discover-services-title"><div className="svc-results-heading mp-results-heading"><h2 id="discover-services-title">{d.services}</h2><Link href={`${pageHref(locale,{...search,mode:undefined,page_size:24},1)}#discover-services`}>{discoveryCopy[locale].all} →</Link></div>
  {result?result.items.length?<ServiceResults items={result.items} locale={locale}/>:<><MarketplaceState>{t.empty}</MarketplaceState>{clear}</>:<MarketplaceState>{t.unavailable} {retry}</MarketplaceState>}
  </section>
  <section id="discover-professionals" aria-labelledby="discover-professionals-title">
   <div className="svc-results-heading mp-results-heading"><h2 id="discover-professionals-title">{d.professionals}</h2><Link href={`${pageHref(locale,{...search,mode:"professionals",page_size:12},1)}#discover-professionals`}>{d.allProfessionals} →</Link></div>
   <Suspense fallback={<MarketplaceState>{professionalLoadingCopy[locale]}</MarketplaceState>}>
    <ProfessionalDiscoveryResults locale={locale} search={search} request={providerRequest} clear={clear} retry={retry}/>
   </Suspense>
  </section>
  {!professionals&&<ServicePagination locale={locale} search={search} result={result} label={t.services}/>}
  <section className="svc-discovery-invitations"><article><CategoryIcon category="education_training"/><div><h2>{d.need}</h2><p>{d.needIntro}</p><ButtonLink href={marketplacePath(locale,"/shida/service-requests?new=1")}>{servicesAccountCopy[locale].describe}</ButtonLink></div></article><article><CategoryIcon category="professional_services"/><div><h2>{d.offer}</h2><p>{d.offerIntro}</p><ButtonLink href={marketplacePath(locale,"/shida/seller/services")}>{d.offerAction}</ButtonLink></div></article></section>

  </>}</div></section></div>; }

export async function ServiceProviderPage({locale,slug}:{locale:Locale;slug:string}){
 const t=copy[locale];let profile;
 try{profile=await getServiceProvider(slug);}catch(error){if(error instanceof ShidaApiError&&error.kind==="not-found")notFound();if(!(error instanceof ShidaApiError))throw error;}
 if(!profile)return <MarketplaceState>{t.unavailable}</MarketplaceState>;
 let reviews:ServiceReviewCollection|undefined;try{if(profile.services[0])reviews=await getServiceReviews(profile.services[0].slug,1,10);}catch(error){if(!(error instanceof ShidaApiError))throw error;}
 return <ProfessionalStorefront profile={profile} reviews={reviews} locale={locale} labels={{category:value=>serviceCategoryLabel(value,locale),mode:item=>serviceMode(item,locale),duration:serviceDuration,unavailable:t.unavailable,empty:t.noProviderServices,external:t.external}}/>;
}

export function serviceAvailabilityRange(from?:string,today=new Date()){const valid=from&&/^\d{4}-\d{2}-\d{2}$/.test(from)?new Date(`${from}T12:00:00Z`):null,start=valid&&!Number.isNaN(valid.getTime())?valid:new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate()));const end=new Date(start);end.setUTCDate(end.getUTCDate()+30);return {from:start.toISOString().slice(0,10),to:end.toISOString().slice(0,10)};}
const reviewCopy={ln:{title:"Makanisi ya bakiliya",verified:"Kiliya oyo atalaki mosala",none:"Makanisi ya bato ezali naino te."},sw:{title:"Maoni ya wateja",verified:"Mteja aliyethibitishwa",none:"Bado hakuna maoni ya umma."},en:{title:"Customer reviews",verified:"Verified customer",none:"No public reviews yet."},fr:{title:"Avis clients",verified:"Client vérifié",none:"Pas encore d’avis public."}} as const;
const discoveryCopy={
 ln:{other:"Misala mosusu ya mopesi oyo",all:"Tala misala nyonso",breadcrumb:"Nzela ya lokasa"},
 sw:{other:"Huduma nyingine za mtoa huduma huyu",all:"Tazama huduma zote",breadcrumb:"Njia ya ukurasa"},
  en:{other:"Other services from this provider",all:"View all services",breadcrumb:"Breadcrumb"},
  fr:{other:"Autres services de ce prestataire",all:"Voir tous les services",breadcrumb:"Fil d’Ariane"},
} as const;

export async function ServiceDetailPage({locale,slug,from,option}:{locale:Locale;slug:string;from?:string;option?:string}){
  const t=copy[locale],rt=reviewCopy[locale],dt=discoveryCopy[locale];
  let item:PublicService|undefined;
  try{item=await getService(slug);}catch(error){if(error instanceof ShidaApiError&&error.kind==="not-found")notFound();if(!(error instanceof ShidaApiError))throw error;}
  if(!item)return <MarketplaceState>{t.unavailable}</MarketplaceState>;

  const selectedOption=item.offerings.length===1?item.offerings[0]:item.offerings.find((offering)=>offering.public_ref===option)||null,requiresOption=item.offerings.length>0,range=serviceAvailabilityRange(from);
  const availabilityRequest=!requiresOption||selectedOption?getServiceAvailability(item.slug,range.from,range.to,selectedOption?.public_ref):Promise.resolve(null);
  const [availabilityResult,reviewsResult,providerResult]=await Promise.allSettled([availabilityRequest,getServiceReviews(item.slug,1,10),getServiceProvider(item.provider.slug)]);
  const availability:ServiceAvailability|null=availabilityResult.status==="fulfilled"?availabilityResult.value:null;
  const reviews:ServiceReviewCollection|undefined=reviewsResult.status==="fulfilled"?reviewsResult.value:undefined;
  const providerServices=providerResult.status==="fulfilled"?providerResult.value.services.filter((service)=>service.public_ref!==item.public_ref&&service.slug!==item.slug):[];
  const otherServices=providerServices.slice(0,3),hasMoreProviderServices=providerServices.length>otherServices.length;
  const images=item.images.flatMap((image)=>{const url=safePublicImageUrl(image.url);return url?[{url,alt:image.alt}]:[];}),preview=safePublicImageUrl(item.image_preview?.url),detailImages=images.length>0?images:preview?[{url:preview,alt:item.image_preview?.alt??item.service_name}]:[],providerImage=safePublicImageUrl(item.provider.profile_image?.url),location=publicLocation(item.location.city),mode=serviceMode(item,locale),rating=ratingText(item.rating,locale),social=safePublicExternalUrl(item.social_link),path=servicePath(locale,item.slug),providerHref=providerPath(locale,item.provider.slug);

  return <div className="services-public svc-public-detail">
    <section className="service-detail-header"><div className="container"><MarketplaceBreadcrumb label={dt.breadcrumb} items={[{label:"SHIDA",href:marketplacePath(locale,"/shida")},{label:t.services,href:marketplacePath(locale,"/shida/services")},{label:item.service_name}]}/><div className="service-identity" data-category={item.category}><div className="service-identity-photo"><MarketplaceImage src={detailImages[0]?.url} alt={item.service_name} fallback={serviceCategoryLabel(item.category,locale)} sizes="180px"/></div><div><p className="eyebrow">{serviceCategoryLabel(item.category,locale)}</p><h1>{item.service_name}</h1><p>{t.provider}: {item.provider.name}</p><Link href={providerHref}>{directoryCopy[locale].profile} →</Link><div className="service-identity-facts">{item.duration_minutes!=null&&<span>{item.availability_mode==="flexible"&&catalogCopy(locale).estimated+" · "}{serviceDuration(item.duration_minutes)}</span>}{mode&&<span>{mode}</span>}</div></div><ProfessionalCategoryArt category={item.category}/></div></div></section>

    <section className="section service-detail-section"><div className="container">
      <div className="marketplace-detail service-detail-layout"><div className="marketplace-property-content service-detail-content">{detailImages.length>1&&<section className="marketplace-gallery-section service-gallery-section"><div><ImageGallery images={detailImages} title={item.service_name} fallback={t.image} photosLabel={t.services} sizes="(max-width: 720px) calc(100vw - 32px), 640px" variant="portfolio" locale={locale} thumbnailLimit={4}/></div></section>}
        <h2>{t.description}</h2><dl className="marketplace-property-details">{(item.offer_terms?.pricing||item.starting_price)&&<div><dt>{t.price}</dt><dd>{offerPrice(item.offer_terms,locale)||(item.starting_price&&offeringPrice(item.starting_price))}</dd></div>}{item.duration_minutes!=null&&<div><dt>{item.availability_mode==="flexible"?catalogCopy(locale).estimated:t.duration}</dt><dd>{serviceDuration(item.duration_minutes)}</dd></div>}{catalogLocation(item,locale)&&<div><dt>{t.locationType}</dt><dd>{catalogLocation(item,locale)}</dd></div>}{location&&<div><dt>{directoryCopy[locale].area}</dt><dd>{location}</dd></div>}{mode&&<div><dt>{t.locationType}</dt><dd>{mode}</dd></div>}{rating&&<div><dt>{t.ratingLabel}</dt><dd><a href="#reviews">★ {rating}</a></dd></div>}</dl>
        {item.description&&<section>{item.description.split(/\r?\n/).filter(Boolean).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</section>}
        {item.location.address_visibility==="public"&&(item.location.address||item.location.landmark)&&<section><h2>{t.address}</h2>{item.location.address&&<p>{item.location.address}</p>}{item.location.landmark&&<p><strong>{t.landmark}:</strong> {item.location.landmark}</p>}</section>}
        {social&&<p><a href={social} target="_blank" rel="noopener noreferrer">{t.external}</a></p>}
        <section className="service-professional-card"><h2>{t.providerProfile}</h2><div className="service-detail-provider"><span className="service-detail-provider-avatar"><MarketplaceImage src={providerImage} alt={item.provider.name} fallback={item.provider.name.slice(0,1)} sizes="52px"/></span><div><strong>{item.provider.name}</strong><p><Link href={providerHref}>{directoryCopy[locale].profile} →</Link></p></div></div></section>
      </div><aside id="booking" className="marketplace-action-card service-booking-flow">{item.requests_enabled&&item.availability_mode==="flexible"&&<section className="service-quotation"><h2>{catalogCopy(locale).send}</h2><Link className="button button-primary" href={`${marketplacePath(locale,"/shida/service-requests")}?service=${encodeURIComponent(item.public_ref)}`}>{catalogCopy(locale).send}</Link></section>}<ServiceBranchChoice locale={locale} branches={item.customer_branches??[]} specified={item.branch_coverage_specified??false}/>{<ServiceOptionSelector locale={locale} options={item.offerings} selected={selectedOption} path={path}/>}{item.intake_paused?<p>{catalogCopy(locale).paused}</p>:<ServiceAvailabilityPanel locale={locale} availability={availability} bookingUrl={item.availability_mode==="flexible"?(selectedOption?.booking_url||item.booking_url):item.booking_url} path={path} requiresOption={requiresOption} selectedOption={selectedOption} flexible={item.availability_mode==="flexible"}/>}</aside></div>
      <section id="reviews" className="service-reviews service-detail-followup" tabIndex={-1}><h2>{rt.title}</h2>{reviews?.items.length?reviews.items.map((review,index)=><article key={`${review.created_at}-${index}`}><div aria-label={`${review.rating} ${serviceNavigationCopy[locale].review}`}>{"★".repeat(review.rating)}{"☆".repeat(5-review.rating)}</div><p>{review.comment}</p><footer>{rt.verified}{review.created_at?` · ${new Intl.DateTimeFormat(locale,{dateStyle:"medium"}).format(new Date(`${review.created_at}T12:00:00Z`))}`:""}</footer></article>):<p>{reviews?rt.none:t.unavailable}</p>}</section>
      {otherServices.length>0&&<section className="service-related service-detail-followup"><div className="service-related-heading"><h2>{dt.other}</h2>{hasMoreProviderServices&&<ButtonLink href={providerHref} variant="text">{dt.all}</ButtonLink>}</div><ServiceResults items={otherServices} locale={locale}/></section>}
    </div></section>
  </div>;
}

function metadataBase(locale:Locale,path:string,title:string,description:string|undefined,image?:string|null):Metadata{const canonical=marketplacePath(locale,path);return {title,description,alternates:{canonical,languages:{en:path,fr:`/fr${path}`,ln:`/ln${path}`,sw:`/sw${path}`,"x-default":path}},openGraph:{title,description,url:canonical,images:[{url:image||"/NIHILOBA_logo.png",alt:title}]}};}
export function servicesMetadata(locale:Locale):Metadata{const t=copy[locale];return metadataBase(locale,"/shida/services",t.title,t.intro);}
export async function serviceMetadata(locale:Locale,slug:string):Promise<Metadata>{try{const item=await getService(slug),image=item.images.map((v)=>safePublicImageUrl(v.url)).find(Boolean)||safePublicImageUrl(item.image_preview?.url),location=broadLocation(item.location),title=`${item.service_name} | ${item.provider.name}`,base=item.short_description||item.description||undefined,description=base&&location?`${base} · ${location}`:base||location||undefined,canonical=servicePublicPath(item,locale);return{...metadataBase(locale,`/shida/services/${item.slug}`,title,description,image),alternates:{...metadataBase(locale,`/shida/services/${item.slug}`,title,description,image).alternates,canonical},openGraph:{title,description,url:canonical,images:[{url:image||"/NIHILOBA_logo.png",alt:title}]}};}catch{return {title:copy[locale].notFound,robots:{index:false,follow:false}};}}

export {ServiceDetailLoading} from "./service-loading";
export async function serviceProviderMetadata(locale:Locale,slug:string):Promise<Metadata>{try{const item=await getServiceProvider(slug),description=locale==="ln"?`Tala misala ya ${item.name} na SHIDA.`:locale==="sw"?`Gundua huduma za ${item.name} kwenye SHIDA.`:locale==="fr"?`Découvrez les services publics proposés par ${item.name} sur SHIDA.`:`Discover public services offered by ${item.name} on SHIDA.`;return metadataBase(locale,`/shida/services/providers/${item.slug}`,`${item.name} | SHIDA`,description,safePublicImageUrl(item.profile_image?.url));}catch{return {title:copy[locale].providerNotFound,robots:{index:false,follow:false}};}}

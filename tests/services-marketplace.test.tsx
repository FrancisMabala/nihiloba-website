import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { PassThrough } from "node:stream";
import { text } from "node:stream/consumers";
import { renderToPipeableStream, renderToStaticMarkup } from "react-dom/server";
import { prerenderToNodeStream } from "react-dom/static";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ServiceAvailabilityPanel } from "../app/components/shida/service-availability";
import { ServiceOptionSelector } from "../app/components/shida/service-options";
import { ServiceCard, ServiceCollectionPage, ServiceDetailLoading, ServiceDetailPage, ServiceProviderPage, ServiceResults, serviceAvailabilityRange, serviceDuration } from "../app/components/shida/services";
import { ServicesAdSlot } from "../app/components/shida/services-ad-slot";
import { ImageGallery } from "../app/components/shida/image-gallery";
import { serviceCategories, type PublicServiceSummary, type ServiceAvailability } from "../app/types/shida-public";
import ServiceRoute from "../app/(default)/shida/services/[service]/page";
import LocalizedServiceRoute from "../app/(localized)/[lang]/shida/services/[service]/page";
import {serviceMetadata,servicesMetadata,serviceCategoryLabel} from "../app/components/shida/services";
import {serviceCategoryExperience} from "../app/lib/services-category-experience";
import {servicesLocalizedPath} from "../app/lib/services-i18n";

const image={url:"https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/services/work.jpg",alt:"Consultation work"};
const location={country_code:"CD",city:"Kinshasa",area:null,commune:"Gombe",quartier:"Cliniques",address_visibility:"public" as const,address:"Avenue Publique 10",landmark:"Centre"};
const summary:PublicServiceSummary={public_ref:"SVC-1",slug:"consultation",provider:{public_ref:"SVP-1",slug:"patrick",name:"Patrick Mbuyi",profile_image:{...image,url:"https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/services/provider.jpg",alt:"Patrick Mbuyi"}},service_name:"Consultation générale",category:"professional_services",short_description:"Public summary",duration_minutes:90,starting_price:{public_ref:"SPK-1",name:"Standard",duration_minutes:90,price:"50 000 CDF",currency:"USD",description:null,booking_url:"https://wa.me/package"},location,location_type:"public_place",external_intervention_available:true,availability_mode:"time_slots",rating:{average_rating:4.8,rating_count:17},image_preview:image,public_detail_url:"https://nihiloba.com/shida/services/consultation",booking_url:"https://wa.me/service"};
const fixed:ServiceAvailability={service_ref:"SVC-1",availability_mode:"time_slots",requested_time_requires_provider_confirmation:true,from:"2026-08-12",to:"2026-09-11",slots:[{date:"2026-08-12",start_time:"10:30",end_time:"11:00",is_available:true,booking_url:"https://wa.me/exact-slot"},{date:"2026-08-13",start_time:"11:00",end_time:"11:30",is_available:false,booking_url:"https://wa.me/unavailable-slot"}],booking_url:null};

async function renderCollection(props:Parameters<typeof ServiceCollectionPage>[0]) {
 const {prelude}=await prerenderToNodeStream(<ServiceCollectionPage {...props}/>);
 return text(prelude);
}

afterEach(()=>vi.unstubAllGlobals());

it.each(["en","fr","ln","sw"] as const)("preserves %s across public routes, filters, metadata and category guidance",async locale=>{
 const prefix=locale==="en"?"":`/${locale}`;
 const entry=await LocalizedServiceRoute({params:Promise.resolve({lang:locale,service:"consultation"}),searchParams:Promise.resolve({option:"SPK-1",from:"2026-11-01"})});
 expect(entry.props).toMatchObject({locale,slug:"consultation",option:"SPK-1",from:"2026-11-01"});
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[summary],count:1,total:1,page:1,page_size:12}))));
 const html=await renderCollection({locale,search:{category:"professional_services",commune:"Gombe"}});
 expect(html).toContain(`href="${prefix}/shida/services/consultation"`);
 expect(html).toContain(`href="${prefix}/shida/seller/services"`);
 expect(html).toContain(`href="${prefix}/shida/services?commune=Gombe&amp;category=professional_services&amp;page=1`);
 for(const category of serviceCategories){expect(serviceCategoryLabel(category,locale)).toBeTruthy();expect(serviceCategoryExperience(category,locale)?.description).toBeTruthy();}
 expect(serviceCategoryExperience("health",locale)).toBeUndefined();
 expect(serviceCategoryExperience("__proto__",locale)).toBeUndefined();
 expect(servicesMetadata(locale).alternates?.languages).toMatchObject({ln:"/ln/shida/services",sw:"/sw/shida/services"});
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({...summary,description:"Brief",images:[],offerings:[],availability_endpoint:"/api/public/shida/services/consultation/availability"}))));
 expect((await serviceMetadata(locale,"consultation")).alternates?.canonical).toBe(`${prefix}/shida/services/consultation`);
 expect(servicesLocalizedPath(locale,"/shida/hotels")).toBe(`${prefix}/shida/hotels`);
});

describe("public Services marketplace",()=>{
  it("offers only the seven publishable groups and a clear empty state",async()=>{vi.stubGlobal("fetch",vi.fn(async()=>Response.json({items:[],count:0,total:0,page:1,page_size:12})));const html=await renderCollection({locale:"en",search:{}});expect(serviceCategories).toHaveLength(7);for(const category of serviceCategories)expect(html).toContain(`value="${category}"`);for(const category of ["health","food_catering","restaurant","transport","public_services","church_pastoral","other"])expect(html).not.toContain(`value="${category}"`);expect(html.replaceAll("<!-- -->","")).toContain("Welcome to Services!");expect(html).not.toContain('class="marketplace-module-guidance"');});
  it("renders service work first and localizes the canonical detail identity",()=>{const html=renderToStaticMarkup(<ServiceCard item={summary} locale="en"/>);expect(html).toContain("work.jpg");expect(html).toContain("provider.jpg");expect(html).toContain("Patrick Mbuyi");expect(html).toContain("Consultation générale");expect(html).toContain("Professional services");expect(html).toContain("Kinshasa");expect(html).not.toContain("Cliniques, Gombe, Kinshasa");expect(html).not.toContain("Avenue Publique 10");expect(html).toContain("1 h 30");expect(html).toContain("50 000 CDF");expect(html).not.toContain("50 000 CDF USD");expect(html).toContain("4.8/5 (17)");expect(html).toContain("At provider or customer location");expect(html).not.toContain('href="https://nihiloba.com/shida/services/consultation"');expect(renderToStaticMarkup(<ServiceCard item={summary} locale="fr"/>)).toContain('href="/fr/shida/services/consultation"');expect(html).toContain('href="/shida/services/consultation"');});

  it("loads canonical service routes by slug or public reference and preserves the backend action",async()=>{const detail={...summary,description:"Direct service",offerings:[],images:[],social_link:null,completion_mode:null,availability_mode:"flexible",availability_endpoint:"/api/public/shida/services/direct/availability",provider_phone:"PRIVATE PHONE",internal_id:99};const availability={service_ref:"SVC-1",availability_mode:"flexible",requested_time_requires_provider_confirmation:true,from:null,to:null,slots:[],booking_url:"https://api.nihiloba.com/go/service-booking"};const reviews={items:[],count:0,total:0,page:1,page_size:10};const fetchMock=vi.fn(async(input:string|URL|Request)=>{const url=String(input);if(url.includes("/missing-service"))return new Response("missing",{status:404});if(url.includes("/availability"))return new Response(JSON.stringify(availability));if(url.includes("/reviews"))return new Response(JSON.stringify(reviews));return new Response(JSON.stringify(detail));});vi.stubGlobal("fetch",fetchMock);const slugEntry=await ServiceRoute({params:Promise.resolve({service:"example-service"}),searchParams:Promise.resolve({})}),refEntry=await ServiceRoute({params:Promise.resolve({service:"SVC_PUBLIC_123"}),searchParams:Promise.resolve({})});expect(slugEntry.props).toMatchObject({locale:"en",slug:"example-service"});expect(refEntry.props).toMatchObject({locale:"en",slug:"SVC_PUBLIC_123"});const slugHtml=renderToStaticMarkup(await ServiceDetailPage({locale:"en",slug:"example-service"})),refHtml=renderToStaticMarkup(await ServiceDetailPage({locale:"en",slug:"SVC_PUBLIC_123"}));expect(slugHtml).toContain("Direct service");expect(refHtml).toContain("Direct service");expect(slugHtml).toContain("https://api.nihiloba.com/go/service-booking");expect(slugHtml).not.toContain("PRIVATE PHONE");expect(slugHtml).not.toContain("internal_id");expect(fetchMock.mock.calls.some(([url])=>String(url).includes("/services/example-service"))).toBe(true);expect(fetchMock.mock.calls.some(([url])=>String(url).includes("/services/SVC_PUBLIC_123"))).toBe(true);await expect(ServiceDetailPage({locale:"en",slug:"missing-service"})).rejects.toThrow("404")});

  it("provides an accessible route loading state",()=>{const html=renderToStaticMarkup(<ServiceDetailLoading locale="fr"/>);expect(html).toContain("Chargement du service");expect(html).toContain('role="status"');expect(html).toContain('aria-busy="true"')});
  it("falls back from service image to provider photo and then a lightweight category treatment",()=>{const providerFallback=renderToStaticMarkup(<ServiceCard item={{...summary,image_preview:null}} locale="en"/>),categoryFallback=renderToStaticMarkup(<ServiceCard item={{...summary,image_preview:null,provider:{...summary.provider,profile_image:null},rating:{average_rating:null,rating_count:0},starting_price:null,duration_minutes:null}} locale="fr"/>);expect(providerFallback).toContain("provider.jpg");expect(categoryFallback).toContain("Services professionnels");expect(categoryFallback).toContain(">PM<");expect(categoryFallback).not.toContain("service-card-image");expect(categoryFallback).not.toContain("Image du service indisponible");expect(categoryFallback).not.toContain("0/5");expect(categoryFallback).not.toContain("50 000");});
  it("collapses empty ad slots and labels an injected creative after the fourth result",()=>{const empty=renderToStaticMarkup(<ServicesAdSlot locale="en"/>),items=Array.from({length:5},(_,index)=>({...summary,public_ref:`SVC-${index}`,slug:`service-${index}`,service_name:`Service ${index}`})),html=renderToStaticMarkup(<ServiceResults locale="fr" items={items} ad={<div>Approved creative</div>}/>);expect(empty).toBe("");expect(html).toContain("Sponsorisé");expect(html).toContain("Approved creative");expect(html.indexOf("Service 3")).toBeLessThan(html.indexOf("Approved creative"));expect(html.indexOf("Approved creative")).toBeLessThan(html.indexOf("Service 4"));});
  it("supports zero, one and multiple package choices without exposing booking tokens",()=>{const option=summary.starting_price!,none=renderToStaticMarkup(<ServiceOptionSelector locale="en" options={[]} selected={null} path="/shida/services/x"/>),one=renderToStaticMarkup(<ServiceOptionSelector locale="fr" options={[option]} selected={option} path="/fr/shida/services/x"/>),many=renderToStaticMarkup(<ServiceOptionSelector locale="en" options={[option,{...option,public_ref:"SPK-2",name:"Premium",booking_url:"https://wa.me/premium"}]} selected={null} path="/shida/services/x"/>);expect(none).toBe("");expect(one).toContain('aria-pressed="true"');expect(many).toContain('value="SPK-2"');expect((many.match(/aria-pressed="false"/g)||[])).toHaveLength(2);expect(many).not.toContain("https://wa.me/premium");});
  it("disables flexible booking until a required package is selected",()=>{const html=renderToStaticMarkup(<ServiceAvailabilityPanel locale="en" availability={null} bookingUrl={summary.booking_url} path="/shida/services/consultation" requiresOption flexible/>);expect(html).toContain("Choose an option first");expect(html).toContain("disabled");expect(html).not.toContain('href="https://wa.me/service"');});
  it("handles zero, one and five work images without a heavy carousel",()=>{const none=renderToStaticMarkup(<ImageGallery images={[]} title="Service" fallback="Fallback" photosLabel="Photos"/>),one=renderToStaticMarkup(<ImageGallery images={[image]} title="Service" fallback="Fallback" photosLabel="Photos"/>),five=renderToStaticMarkup(<ImageGallery images={Array.from({length:5},(_,index)=>({...image,url:`${image.url}?v=${index}`}))} title="Service" fallback="Fallback" photosLabel="Photos"/>);expect(none).toContain("Fallback");expect(one).not.toContain("marketplace-thumbnails");expect(five).toContain("1 / 5");expect((five.match(/marketplace-thumbnail/g)||[]).length).toBeGreaterThanOrEqual(5);});
  it("keeps the availability range to exactly 31 inclusive days and preserves an explicit next range",()=>{expect(serviceAvailabilityRange(undefined,new Date("2026-08-12T12:00:00Z"))).toEqual({from:"2026-08-12",to:"2026-09-11"});expect(serviceAvailabilityRange("2026-09-12",new Date("2026-08-12T12:00:00Z"))).toEqual({from:"2026-09-12",to:"2026-10-12"});expect(serviceDuration(30)).toBe("30 min");expect(serviceDuration(90)).toBe("1 h 30");});
  it("shows a scheduled quote instead of unsupported fixed slots",()=>{const html=renderToStaticMarkup(<ServiceAvailabilityPanel locale="en" availability={fixed} bookingUrl={summary.booking_url} path="/shida/services/consultation"/>);expect(html).toContain("Request a scheduled quote");expect(html).toContain("No appointment is booked yet");expect(html).toContain("Request a quote in SHIDA");expect(html).not.toContain("exact-slot");expect(html).not.toContain("service-date-grid");});
  it("does not invent a quotation capability when availability fails",()=>{const html=renderToStaticMarkup(<ServiceAvailabilityPanel locale="fr" availability={null} bookingUrl={summary.booking_url} path="/fr/shida/services/consultation"/>);expect(html).toContain("disponibilités n’ont pas pu être chargées");expect(html).not.toContain("https://wa.me/service");expect(html).not.toContain("créneau disponible");});
  it("keeps flexible availability out of the slot UI and explains provider approval",()=>{const flexible:ServiceAvailability={service_ref:"SVC-2",availability_mode:"flexible",requested_time_requires_provider_confirmation:true,from:null,to:null,slots:[],booking_url:"https://wa.me/flexible-service"};const html=renderToStaticMarkup(<ServiceAvailabilityPanel locale="en" availability={flexible} bookingUrl="https://wa.me/fallback" path="/shida/services/flexible" flexible/>);expect(html).toContain("choose your preferred date and time");expect(html).toContain("provider will confirm");expect(html).toContain("Book on SHIDA");expect(html).toContain("https://wa.me/flexible-service");expect(html).not.toContain("service-date-grid");expect(html).not.toContain("slot=");});
  it("renders provider public addresses but never a private address",async()=>{const provider={public_ref:"SVP-1",slug:"patrick",name:"Patrick Mbuyi",profile_image:summary.provider.profile_image,location,categories:["health"],service_count:1,rating:summary.rating,services:[summary],phone:"private-phone",owner_id:77};vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(provider))).mockResolvedValueOnce(new Response(JSON.stringify({items:[],count:0,total:0,page:1,page_size:10}))).mockResolvedValueOnce(new Response(JSON.stringify({...provider,slug:"private-provider",location:{...location,address_visibility:"private",address:"SECRET HOME",landmark:"SECRET LANDMARK"},services:[]}))));const publicHtml=renderToStaticMarkup(await ServiceProviderPage({locale:"en",slug:"patrick-provider-render"})),privateHtml=renderToStaticMarkup(await ServiceProviderPage({locale:"fr",slug:"private-provider-render"}));expect(publicHtml).toContain("Avenue Publique 10");expect(publicHtml).toContain("Centre");expect(publicHtml).toContain("Consultation générale");expect(publicHtml).not.toContain("private-phone");expect(publicHtml).not.toContain("owner_id");expect(privateHtml).not.toContain("SECRET HOME");expect(privateHtml).not.toContain("SECRET LANDMARK");expect(privateHtml).toContain("Aucun service public");});
  it("renders selected packages, clickable anonymized reviews and survives availability failure",async()=>{const detail={...summary,availability_mode:"flexible",description:"First line\nSecond line",offerings:[summary.starting_price],images:Array.from({length:5},(_,index)=>({...image,url:`https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/services/${index+1}.jpg`,alt:`Work ${index+1}`})),social_link:"https://example.com/patrick",completion_mode:null,availability_endpoint:"/api/public/shida/services/consultation/availability",provider_phone:"PRIVATE",internal_schedule_id:123};const reviews={items:[{rating:5,comment:"Excellent service",reviewer_display:"verified_customer",created_at:"2026-08-10",reviewer_phone:"PRIVATE REVIEWER",service_request_id:99}],count:1,total:1,page:1,page_size:10};vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(detail))).mockResolvedValueOnce(new Response("down",{status:503})).mockResolvedValueOnce(new Response(JSON.stringify(reviews))));const html=renderToStaticMarkup(await ServiceDetailPage({locale:"en",slug:"consultation-render",from:"2026-08-12"}));expect(html).toContain("1 / 5");expect(html).toContain("1.jpg");expect(html).toContain("4.jpg");expect(html).not.toContain("5.jpg");expect(html).toContain("First line");expect(html).toContain("1. Choose an option");expect(html).toContain("Your selection");expect(html).toContain("50 000 CDF");expect(html).toContain("https://example.com/patrick");expect(html).toContain("Availability could not be loaded");expect(html).toContain('href="#reviews"');expect(html).toContain("Customer reviews");expect(html).toContain("Excellent service");expect(html).toContain("Verified customer");expect(html).not.toContain("PRIVATE REVIEWER");expect(html).not.toContain("service_request_id");expect(html).not.toContain("internal_schedule_id");});
  it("shows the provider avatar in the compact header and discovers other public provider services",async()=>{const related={...summary,public_ref:"SVC-2",slug:"related-service",service_name:"Related public service"},detail={...summary,provider:{...summary.provider,slug:"provider-with-services"},description:"Compact detail",offerings:[],images:[image],social_link:null,completion_mode:null,availability_endpoint:"/api/public/shida/services/service-with-provider/availability"},provider={public_ref:"SVP-1",slug:"provider-with-services",name:"Patrick Mbuyi",profile_image:summary.provider.profile_image,location,categories:["health"],service_count:2,rating:summary.rating,services:[detail,related]};const reviews={items:[],count:0,total:0,page:1,page_size:10};vi.stubGlobal("fetch",vi.fn(async(input:string|URL|Request)=>{const url=String(input);if(url.includes("/availability"))return new Response(JSON.stringify(fixed));if(url.includes("/reviews"))return new Response(JSON.stringify(reviews));if(url.includes("/providers/"))return new Response(JSON.stringify(provider));return new Response(JSON.stringify(detail));}));const html=renderToStaticMarkup(await ServiceDetailPage({locale:"fr",slug:"service-with-provider"}));expect(html).toContain("service-detail-header");expect(html).toContain("provider.jpg");expect(html).toContain("Patrick Mbuyi");expect(html).not.toContain("Provider:");expect(html).toContain("Autres services de ce prestataire");expect(html).toContain("Related public service");expect((html.match(/<article class="marketplace-card service-card"[^>]*>/g)||[])).toHaveLength(1);expect(html).not.toContain("phone");});
  it("does not render a related-services section when the provider has only the current service",async()=>{const detail={...summary,image_preview:null,provider:{...summary.provider,slug:"single-provider",profile_image:null},description:null,offerings:[],images:[],social_link:null,completion_mode:null,availability_endpoint:"/api/public/shida/services/single/availability"},provider={public_ref:"SVP-1",slug:"single-provider",name:"Patrick Mbuyi",profile_image:null,location,categories:["health"],service_count:1,rating:summary.rating,services:[detail]},reviews={items:[],count:0,total:0,page:1,page_size:10};vi.stubGlobal("fetch",vi.fn(async(input:string|URL|Request)=>{const url=String(input);if(url.includes("/availability"))return new Response(JSON.stringify(fixed));if(url.includes("/reviews"))return new Response(JSON.stringify(reviews));if(url.includes("/providers/"))return new Response(JSON.stringify(provider));return new Response(JSON.stringify(detail));}));const html=renderToStaticMarkup(await ServiceDetailPage({locale:"en",slug:"single-provider-service"}));expect(html).toContain("service-detail-provider-avatar");expect(html).toContain(">P<");expect(html).not.toContain("Other services from this provider");expect(html).not.toContain("marketplace-gallery-section");});
  it("shows the honest empty-review state without inventing testimonials",async()=>{const detail={...summary,offerings:[],images:[],description:null,completion_mode:null,availability_endpoint:"/api/public/shida/services/no-reviews/availability"};const reviews={items:[],count:0,total:0,page:1,page_size:10};vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(detail))).mockResolvedValueOnce(new Response(JSON.stringify(fixed))).mockResolvedValueOnce(new Response(JSON.stringify(reviews))));const html=renderToStaticMarkup(await ServiceDetailPage({locale:"en",slug:"no-reviews-render",from:"2026-08-12"}));expect(html).toContain("No public reviews yet.");expect(html).not.toContain("Verified customer");});
  it("has all English and French route files",()=>{for(const path of ["app/(default)/shida/services/page.tsx","app/(default)/shida/services/[service]/page.tsx","app/(default)/shida/services/[service]/loading.tsx","app/(default)/shida/services/providers/[provider]/page.tsx","app/(localized)/[lang]/shida/services/page.tsx","app/(localized)/[lang]/shida/services/[service]/page.tsx","app/(localized)/[lang]/shida/services/[service]/loading.tsx","app/(localized)/[lang]/shida/services/providers/[provider]/page.tsx"])expect(existsSync(resolve(path)),path).toBe(true);});
});

it('connects discovery to the Personal provider area and preserves filters across category links',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[],count:0,total:0,page:3,page_size:12}))));
 const html=await renderCollection({locale:'fr',search:{city:'Kinshasa',query:'repair',page:3}});
 expect(html).toContain('href="/fr/shida/seller/services"');
 expect(html).not.toContain('Mon espace prestataire');
 expect(html).toContain('Décrire mon besoin');
 expect(html).toContain('href="/fr/shida/service-requests?new=1"');
 expect(html).toContain('Explorer par catégorie');
 expect(html).toContain('category=cleaning');
 expect(html).toContain('city=Kinshasa');
 expect(html).toContain('query=repair');
 expect(html).toContain('page=1');
 expect(html).toContain('Aucun service public');
});

 it.each(["en","fr","ln","sw"] as const)("renders distinct professional discovery in %s without invented ratings",async locale=>{
 const profile={...summary.provider,location,categories:["professional_services"],service_count:3,rating:{average_rating:null,rating_count:0},services:[]};
 const fetcher=vi.fn(async(input)=>{
  const professionals=String(input).includes("mode=professionals");
  return Response.json({items:professionals?[profile]:[],count:professionals?1:0,total:professionals?36:0,page:professionals?2:1,page_size:professionals?12:4});
 });vi.stubGlobal("fetch",fetcher);
 const html=await renderCollection({locale,search:{mode:"professionals",page:2}});
 expect(String(fetcher.mock.calls[1][0])).toContain("mode=professionals");expect(html).toContain("svc-professional-card");expect(html).toContain("/services/providers/patrick");expect(html).not.toContain("4.8");expect(html).not.toContain("service-card-image");expect(html).toContain('name="mode"');
 const pagination=html.match(/<nav class="marketplace-pagination"[^>]*>.*?<\/nav>/)?.[0];
 const path=servicesLocalizedPath(locale,"/shida/services");
 expect(pagination).toContain(`href="${path}?mode=professionals&amp;page=1"`);
 expect(pagination).toContain(`href="${path}?mode=professionals&amp;page=3"`);
 });

 it('shows five separate services and one canonical professional, preserving independent failures',async()=>{
 const items=Array.from({length:5},(_,i)=>({...summary,public_ref:`SVC-${i}`,slug:`consultation-${i}`,rating:{average_rating:null,rating_count:0}}));
 const profile={...summary.provider,location,categories:["professional_services","education_training"],service_count:5,rating:{average_rating:null,rating_count:0},services:[]};
 const collection=(items:unknown[])=>({items,count:items.length,total:items.length,page:1,page_size:8});
 vi.stubGlobal('fetch',vi.fn(async(input)=>new Response(JSON.stringify(collection(String(input).includes('mode=professionals')?[profile]:items)))));
 const html=await renderCollection({locale:'fr',search:{query:'consultation',city:'Kinshasa'}});
 expect(html.match(/class="marketplace-card service-card"/g)).toHaveLength(5);
 expect(html.match(/class="svc-professional-card"/g)).toHaveLength(1);
 expect(html).toContain('Mosala na yo, na maboko ya bato ya mayele!');expect(html).toContain('lang="ln"');
 expect(html).not.toContain('svc-directory-modes');expect(html).not.toContain('Avenue Publique');expect(html).not.toContain('Verified');expect(html).not.toContain('★');
 vi.stubGlobal('fetch',vi.fn(async(input)=>String(input).includes('mode=professionals')?new Response('{}',{status:503}):new Response(JSON.stringify(collection(items)))));
 const partial=await renderCollection({locale:'en',search:{}});expect(partial).toContain('Professionals are temporarily unavailable');expect(partial.match(/class="marketplace-card service-card"/g)).toHaveLength(5);
 });

it("keeps public professionals visible when there are no individual service results",async()=>{
 const profile={...summary.provider,location,categories:[summary.category],service_count:1,rating:summary.rating,services:[]};
 vi.stubGlobal("fetch",vi.fn(async(input:string)=>{
  const items=new URL(input).searchParams.get("mode")==="professionals"?[profile]:[];
  return Response.json({items,total:items.length,count:items.length,page:1,page_size:4});
 }));
 const html=await renderCollection({locale:"sw",search:{}});
 expect(html).toContain('class="svc-professional-card"');
 expect(html).toContain(summary.provider.name);
 expect(html).not.toContain("welcome-services");
});

it.each([
 ["en","Loading the professional directory…"],
 ["fr","Chargement de la liste des professionnels…"],
 ["ln","Kozela liste ya bapesi misala…"],
 ["sw","Inapakia orodha ya wataalamu…"],
] as const)("streams service cards and keeps the %s directory heading and link stable",async(locale,loading)=>{
 const profile={...summary.provider,name:"Directory fixture",location,categories:[summary.category],service_count:1,rating:summary.rating,services:[]};
 const professionalResponse=Promise.withResolvers<Response>();
 const fetcher=vi.fn(async(input:string)=>new URL(input).searchParams.get("mode")==="professionals"
  ?professionalResponse.promise
  :Response.json({items:[summary],total:20,count:1,page:1,page_size:8}));
 vi.stubGlobal("fetch",fetcher);

 const output=new PassThrough();
 const shell=Promise.withResolvers<string>();
 let html="";
 output.setEncoding("utf8");
 output.on("data",(chunk:string)=>{
  html+=chunk;
  if(html.includes("Consultation générale")&&html.includes('class="marketplace-pagination"'))shell.resolve(html);
 });
 const renderer=renderToPipeableStream(<ServiceCollectionPage locale={locale} search={{}}/>,{
  onShellReady(){renderer.pipe(output);},
  onError:shell.reject,
 });
 const finished=new Promise<void>((resolve,reject)=>{
  output.once("end",resolve);
  output.once("error",reject);
 });
 const initialDeadline=setTimeout(()=>shell.reject(new Error("Service cards and pagination did not stream while the professional response was held.")),3000);
 try{
  const initialHtml=await shell.promise;
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(initialHtml).not.toContain(profile.name);
  const heading='id="discover-professionals-title"';
  const directoryLink='mode=professionals&amp;page=1&amp;page_size=12#discover-professionals"';
  expect(initialHtml).toContain(heading);
  expect(initialHtml).toContain(directoryLink);
  expect(initialHtml).toContain(`role="status"><p>${loading}</p>`);
  professionalResponse.resolve(Response.json({items:[profile],total:1,count:1,page:1,page_size:4}));
  await finished;
  expect(html).toContain(profile.name);
  expect(html).toContain('class="svc-professional-card"');
  expect(html.split(heading)).toHaveLength(2);
  expect(html.split(directoryLink)).toHaveLength(2);
  expect(fetcher).toHaveBeenCalledTimes(2);
 }finally{
  clearTimeout(initialDeadline);
  renderer.abort();
 }
});

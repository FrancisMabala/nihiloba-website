import {SharedProfileIdentity} from "./shared-public-profile";
import {PublicWenzeProfileReport} from "./public-profile-report";
import {wenzeSellerPath} from "../../lib/shared-public-profile";
import {sharedProfileCopy} from "../../lib/shared-public-profile-copy";
import {advertisedPriceCapability} from '../../lib/wenze-advertised-price';
import {MarketplaceSearchSubmit} from "./marketplace-search-submit";
import {RestaurantRetry} from "./restaurant-retry";
import {MarketplaceWelcome} from "./marketplace-welcome";
import {WenzeSellingInvitations} from "./wenze-selling-invitations";
import {WenzeBuyerSafety,WenzeShopReport} from "./wenze-shop-report";
import "./wenze-marketplace-refinement.css";
import {marketplaceLanguagePath} from "../../lib/marketplace-navigation";
import {quickSellCopy} from "../../lib/quick-sell-copy";
import productCategories from "../../lib/wenze-product-categories.json";
import {marketplaceDiscoveryCopy} from "../../lib/marketplace-discovery-copy";
import { WenzeCatalog } from "./wenze-catalog";
import { WenzeProductFacts } from "./wenze-product-facts";
import Image from "next/image";
import "./wenze-public.css";
import {WenzeDiscoveryHero,WenzePublicTabs,wenzeRefinementCopy} from "./wenze-discovery-hero";
import {SpaceIcon} from "./account-space-icon";
import Link from "next/link"; import type{Metadata}from"next"; import{notFound}from"next/navigation";
import type{ServiceLocale as Locale}from"../../lib/services-i18n"; import{safeWenzeBusinessContact,safePublicActionUrl,safePublicImageUrl,safePublicWebsiteUrl}from"../../lib/safe-public-url"; import{getWenzeProduct,getWenzeSeller,getWenzeStore,getWenzeStores,ShidaApiError}from"../../services/shida/public-client"; import type{WenzeProduct,WenzeSearch,WenzeStore,WenzeStoreSummary,WenzeStoreType}from"../../types/shida-public"; import{ButtonLink}from"../button-link"; import{ImageGallery}from"./image-gallery"; import{marketplacePath,MarketplaceState,publicLocation}from"./marketplace"; import{MarketplaceImage}from"./marketplace-image";
import{WenzeInquiryEntry}from"./wenze-inquiry-actions";
import{WenzeProposalEntry,type ProposalEntryTerms}from"./wenze-proposal-entry";
import{WenzeVariantSelector}from"./wenze-variant-selector";
import{WenzeDeliveryAreas,WenzeFulfillmentInfo}from"./wenze-fulfillment";
import{WenzeCartActions}from"./wenze-cart-actions";
import{MarketplaceBreadcrumb}from"./marketplace-primitives";
import {WenzeBuyerProvider,WenzeRelation,WenzeFavourites,WenzeReviews} from "./wenze-buyer";
const categories={fashion_clothing:["Fashion & clothing","Mode & vêtements"],shoes_accessories:["Shoes & accessories","Chaussures & accessoires"],phones_electronics:["Phones & electronics","Téléphones & électronique"],beauty_cosmetics:["Beauty & cosmetics","Beauté & cosmétiques"],food_drinks:["Food & drinks","Alimentation & boissons"],home_equipment:["Home & equipment","Maison & équipement"],furniture_decor:["Furniture & decor","Meubles & décoration"],hardware_diy:["Hardware & DIY","Quincaillerie & bricolage"],auto_moto_parts:["Auto & motorbike parts","Pièces auto & moto"],baby_children:["Baby & children","Bébé & enfants"],books_school_office:["Books, school & office","Livres, école & bureau"],sports_leisure:["Sports & leisure","Sport & loisirs"],health_hygiene:["Health & hygiene","Santé & hygiène"],other:["Other","Autre"]}as const;
const baseCopy={en:{intro:"Discover shops and products available through SHIDA.",search:"Search shops...",city:"City",area:"Area",category:"Category",all:"All categories",apply:"Search",empty:"No Wenze shops are available for this search.",products:"Products",noProducts:"This shop does not have any products available yet.",details:"View shop",viewProduct:"View product",buy:"Buy on SHIDA",open:"Open on SHIDA",neg:"Negotiable",fixed:"Fixed price",stockOne:"available",stockMany:"available",address:"Address",landmark:"Landmark",commune:"Commune",quartier:"Neighbourhood",location:"Store information",fulfillment:"Delivery and ordering",more:"Show more",less:"Show less",image:"Image unavailable"},fr:{intro:"Découvrez des boutiques et produits disponibles sur SHIDA.",search:"Rechercher une boutique...",city:"Ville",area:"Zone",category:"Catégorie",all:"Toutes les catégories",apply:"Rechercher",empty:"Aucune boutique Wenze n’est disponible pour cette recherche.",products:"Produits",noProducts:"Cette boutique n’a pas encore de produits disponibles.",details:"Voir la boutique",viewProduct:"Voir le produit",buy:"Acheter sur SHIDA",open:"Ouvrir sur SHIDA",neg:"Prix négociable",fixed:"Prix fixe",stockOne:"disponible",stockMany:"disponibles",address:"Adresse",landmark:"Repère",commune:"Commune",quartier:"Quartier",location:"Informations sur la boutique",fulfillment:"Livraison et commande",more:"Afficher plus",less:"Afficher moins",image:"Image indisponible"}}as const;
const copy={...baseCopy,
 ln:{noProducts:"Butiki oyo ezali naino na biloko te.",buy:"Somba na SHIDA",open:"Fungola na SHIDA",address:"Adresi",landmark:"Elembo ya esika",commune:"Komine",quartier:"Kartye",location:"Makambo ya butiki",fulfillment:"Komema mpe kosɛnga biloko",more:"Lakisa mingi",less:"Lakisa moke",intro:"Luka baboutique mpe biloko na SHIDA.",search:"Luka boutique",city:"Engumba",area:"Esika",category:"Lolenge",all:"Nyonso",apply:"Luka",empty:"Boutique ekokani na boluki ezali te.",products:"Biloko",details:"Tala boutique",viewProduct:"Tala eloko",neg:"Ntalo ekoki kosololama",fixed:"Ntalo ebongwani te",stockOne:"ezali",stockMany:"ezali",image:"Elilingi ezali te"},
 sw:{noProducts:"Bado hakuna bidhaa katika duka hili.",buy:"Nunua kwenye SHIDA",open:"Fungua kwenye SHIDA",address:"Anwani",landmark:"Alama ya eneo",commune:"Manispaa",quartier:"Mtaa",location:"Maelezo ya duka",fulfillment:"Uwasilishaji na kuagiza",more:"Onyesha zaidi",less:"Onyesha machache",intro:"Gundua maduka na bidhaa kwenye SHIDA.",search:"Tafuta duka",city:"Mji",area:"Eneo",category:"Aina",all:"Zote",apply:"Tafuta",empty:"Hakuna duka linalolingana na utafutaji.",products:"Bidhaa",details:"Tazama duka",viewProduct:"Tazama bidhaa",neg:"Bei inajadiliwa",fixed:"Bei maalumu",stockOne:"ipo",stockMany:"zipo",image:"Picha haipatikani"}
};

function label(code:string|null,l:Locale){return productCategories.find(row=>row.code===code)?.labels[l]??null}
function localizedWenzePath(url:string|null,l:Locale,fallback:string){
 const safe=safePublicWebsiteUrl(url);
 const path=safe?new URL(safe,"https://nihiloba.com").pathname.replace(/^\/(en|fr|ln|sw)(?=\/)/,""):fallback;
 return marketplaceLanguagePath(path.startsWith("/shida/wenze/")?path:fallback,l);
}
function productPath(l:Locale,p:WenzeProduct){return localizedWenzePath(p.public_detail_url,l,`/shida/wenze/products/${encodeURIComponent(p.slug||p.public_ref)}`)}
function storePath(l:Locale,s:WenzeStoreSummary){
 if(s.selling_mode==="individual")return marketplacePath(l,`/shida/wenze/${encodeURIComponent(s.public_ref)}`);
 return localizedWenzePath(s.public_detail_url,l,`/shida/wenze/${encodeURIComponent(s.slug||s.public_ref)}`);
}
export function wenzeStoreTypeLabel(type:WenzeStoreType|null|undefined,l:Locale){const labels={en:{online_only:"Online shop",online_and_physical:"Online and physical shop",unknown:"Shop"},fr:{online_only:"Boutique en ligne",online_and_physical:"Boutique en ligne et physique",unknown:"Boutique"},ln:{online_only:"Boutique ya internet",online_and_physical:"Boutique ya internet mpe ya esika",unknown:"Boutique"},sw:{online_only:"Duka la mtandaoni",online_and_physical:"Duka la mtandaoni na dukani",unknown:"Duka"}};return labels[l][type||"unknown"]??labels[l].unknown;}

function hasPhysicalStore(s:WenzeStoreSummary){return s.store_type==="online_and_physical";}
export function wenzePrice(price:string|null,currency:string|null,locale:Locale="en"){if(price && /^\d+(\.\d{1,2})?$/.test(price.trim()) && Number.isSafeInteger(Math.round(Number(price)*100)))return `${new Intl.NumberFormat(locale==="ln"?"fr-CD":locale==="sw"?"sw-CD":locale,{maximumFractionDigits:2}).format(Number(price))}${currency?` ${currency}`:""}`;if(!price)return null;const amount=price.trim(),embedded=amount.match(/^(.*?)(CDF|USD|EUR)$/i);if(embedded)return `${embedded[1].trim()} ${embedded[2].toUpperCase()}`;return `${amount}${currency?` ${currency}`:""}`.trim()}
function cardLocation(s:WenzeStoreSummary){if(!hasPhysicalStore(s))return "";return s.city?.toLowerCase()==="kinshasa"?publicLocation(s.commune,s.city):publicLocation(s.area||s.quartier,s.city)}
function proposalTerms(p:WenzeProduct):ProposalEntryTerms|undefined{
 const store=p.store;
 if(store?.selling_mode==='individual'&&p.individual_proposal_available===true&&p.price_negotiable&&p.available_stock!==0&&p.price&&(p.currency==='CDF'||p.currency==='USD'))return {store:store.public_ref,product:p.public_ref,price:p.price,currency:p.currency};
}
function WenzeProductSeller({p,l,expanded=false}:{p:WenzeProduct;l:Locale;expanded?:boolean}) {
  if(!p.store)return null;
  if(p.store.selling_mode!=="individual")return <Link className="wzp-product-seller" href={storePath(l,p.store)}>
    {expanded&&(({fr:"Vendu par",en:"Sold by",ln:"Motɛki",sw:"Muuzaji"})[l]+" ")}{p.store.name}
  </Link>;
  const copy=sharedProfileCopy[l],profile=p.seller_profile;
  const identity=<SharedProfileIdentity value={profile} locale={l} fallback={copy.seller} expanded={expanded}/>;
  if(!profile)return <span className="wzp-product-seller">{identity}</span>;
  const href=wenzeSellerPath(l,profile.profile_ref);
  return expanded?<div className="wzp-product-seller">{identity} <Link href={href}>{copy.viewSeller}</Link></div>
    :<Link className="wzp-product-seller" href={href}>{identity}</Link>;
}

function ProductCard({p,l}:{p:WenzeProduct;l:Locale}){const t=copy[l],image=p.images.map(i=>({...i,safe:safePublicImageUrl(i.url)})).find(i=>i.safe),price=wenzePrice(p.price,p.currency,l),path=productPath(l,p),action=safePublicActionUrl(p.buy_url),directEligible=advertisedPriceCapability(p).canBuy&&!p.has_variants&&p.available_stock!==0;return <article className={`marketplace-card wenze-product-card product-${p.category?.split(":")[0]||"other"}`}><Link className="marketplace-card-image" href={path}><MarketplaceImage src={image?.safe??null} alt={image?.alt||`${p.name} - photo 1`} fallback={t.image} sizes="(max-width: 600px) 46vw, (max-width: 1000px) 30vw, 280px"/></Link><div className="wzp-product-heart"><WenzeRelation locale={l} kind="wenze_product" reference={p.public_ref} iconOnly/></div><div className="marketplace-card-body"><h2><Link href={path}>{p.name}</Link></h2><strong className="wenze-card-price" aria-hidden={!price||undefined}>{price||"\u00a0"}</strong><WenzeProductFacts product={p} locale={l} compact/><WenzeProductSeller p={p} l={l}/>{p.store&&cardLocation(p.store)&&<p className="wenze-card-meta">{cardLocation(p.store)}</p>}<p className="wenze-card-meta"><span className="wenze-price-badge">{p.price_negotiable?t.neg:t.fixed}</span>{!p.has_variants&&p.available_stock!=null&&p.available_stock>0&&<span>{p.available_stock} {p.available_stock===1?t.stockOne:t.stockMany}</span>}</p>{p.price_negotiable&&action&&!proposalTerms(p)?<WenzeCartActions locale={l} productReference={p.public_ref} negotiationUrl={action} allowAdvertisedPrice={directEligible} compact/>:directEligible?<WenzeCartActions locale={l} productReference={p.public_ref} allowAdvertisedPrice={!!proposalTerms(p)} compact/>:<ButtonLink href={path}>{t.viewProduct}</ButtonLink>}</div></article>}
function StoreCard({s,l}:{s:WenzeStore;l:Locale}) {
 const t=copy[l],where=cardLocation(s),href=storePath(l,s),image=safePublicImageUrl(s.profile_image?.url);
 return <article className="marketplace-card wenze-store-card">
  <Link className="wzp-shop-mark" href={href} aria-label={`${t.details}: ${s.selling_mode==="individual"?quickSellCopy[l].individual:s.name}`}>{image?<Image src={image} alt={s.profile_image?.alt||s.name} width={88} height={88}/>:<span aria-hidden="true"><SpaceIcon name="shop"/></span>}<span className="wzp-shop-category">{label(s.category,l)||"Wenze"}</span></Link>
  <div className="marketplace-card-body"><p className="wenze-store-type">{s.selling_mode==="individual"?quickSellCopy[l].individual:wenzeStoreTypeLabel(s.store_type,l)}</p><h2><Link href={href}>{s.selling_mode==="individual"?quickSellCopy[l].individual:s.name}</Link></h2>{where&&<p className="marketplace-location">{where}</p>}{s.description&&<p className="marketplace-description">{s.description}</p>}<ButtonLink href={href}>{t.details}</ButtonLink></div>
 </article>;
}
const basePublicCopy={en:{discover:"Shops to discover",clear:"Clear filters",filters:"More filters",seller:"Seller area",browse:"Browse products",back:"All shops",unavailable:"This marketplace is temporarily unavailable.",shown:"shops shown",shownOne:"shop shown",shopInfo:"About this shop"},fr:{discover:"Boutiques à découvrir",clear:"Effacer les filtres",filters:"Plus de filtres",seller:"Espace vendeur",browse:"Voir les produits",back:"Toutes les boutiques",unavailable:"Ce marché est temporairement indisponible.",shown:"boutiques affichées",shownOne:"boutique affichée",shopInfo:"À propos de la boutique"}};
const publicCopy={...basePublicCopy,
 ln:{seller:"Esika ya motɛki",browse:"Tala biloko",shopInfo:"Na ntina na butiki",discover:"Baboutique ya kotala",clear:"Longola baponami",filters:"Baponami mosusu",back:"Baboutique",unavailable:"Wenze ezali kosala te. Meka lisusu.",shown:"baboutique elakisami",shownOne:"boutique elakisami"},
 sw:{seller:"Eneo la muuzaji",browse:"Tazama bidhaa",shopInfo:"Kuhusu duka hili",discover:"Gundua maduka",clear:"Ondoa vichujio",filters:"Vichujio zaidi",back:"Maduka",unavailable:"Wenze haipatikani. Jaribu tena.",shown:"maduka yameonyeshwa",shownOne:"duka limeonyeshwa"}
};

export async function WenzeCollection({l,search}:{l:Locale;search:WenzeSearch & {view?:string}}) {
 if(search.view!=="shops")return WenzeCatalog({locale:l,raw:Object.fromEntries(Object.entries(search).flatMap(([key,value])=>typeof value==="string"?[[key,value]]:[])),landing:true});
 const t=copy[l],u=publicCopy[l];let data;try{data=await getWenzeStores({...search,limit:20})}catch{}
 const hasAppliedFilters=[search.query,search.city,search.area,search.category,search.cursor].some(Boolean);
 const welcome=!!data&&!data.items.length&&![search.category,search.city,search.area,search.query,search.cursor].some(v=>v?.trim());
 const categoryHref=(category:string)=>{const query=new URLSearchParams({view:"shops"});for(const key of ["query","city","area"] as const)if(search[key])query.set(key,search[key]!);if(category)query.set("category",category);return marketplacePath(l,"/shida/wenze")+(query.size?`?${query}`:"");};
 return <WenzeBuyerProvider locale={l}><div className="marketplace-public"><div className="wenze-public wzp-landing container">

  <WenzeDiscoveryHero locale={l}/>
  <WenzePublicTabs locale={l} shops/><form className="marketplace-filters wzp-filters mp-search"><input type="hidden" name="view" value="shops"/><div className="wzp-search mp-search-primary"><label><span>{t.search}</span><input type="search" name="query" placeholder={t.search} defaultValue={search.query}/></label><label><span>{t.city}</span><input name="city" placeholder={t.city} defaultValue={search.city}/></label><MarketplaceSearchSubmit label={t.apply}/></div>
   <div className="wzp-filter-bottom"><details open={Boolean(search.area||search.category)||undefined}><summary>{u.filters}</summary><div className="marketplace-filter-grid"><label>{t.area}<input name="area" defaultValue={search.area}/></label><label>{t.category}<select name="category" defaultValue={search.category||""}><option value="">{t.all}</option>{Object.keys(categories).map(c=><option key={c} value={c}>{label(c,l)}</option>)}</select></label></div></details>{hasAppliedFilters?<Link className="wzp-clear-filters" href={marketplacePath(l,"/shida/wenze")+"?view=shops"}>{u.clear}</Link>:<button className="wzp-clear-filters" type="reset">{u.clear}</button>}</div>
  </form>
  <section className="wz-category-browser"><h2>{wenzeRefinementCopy[l].categories}</h2><nav className="mp-chips" aria-label={t.category}>{["","fashion_clothing","phones_electronics","home_equipment","beauty_cosmetics","food_drinks"].map(category=><Link key={category} href={categoryHref(category)} aria-current={(search.category||"")===category?"page":undefined}>{category?label(category,l):t.all}</Link>)}</nav><details><summary>{wenzeRefinementCopy[l].all}</summary><div className="wz-all-categories">{Object.keys(categories).map(category=><Link key={category} href={categoryHref(category)}>{label(category,l)}</Link>)}</div></details></section>
  <div id="saved-articles" className="wzp-landing-favourites"><WenzeFavourites locale={l}/></div><section aria-labelledby="wenze-shops"><div className="wzp-section-title mp-results-heading"><h2 id="wenze-shops">{u.discover}</h2>{data&&<span>{data.items.length} {data.items.length===1?u.shownOne:u.shown}</span>}</div>{data&&data.items.length?<div className="marketplace-grid wenze-store-grid">{data.items.map(s=><StoreCard key={s.public_ref} s={s} l={l}/>)}</div>:welcome?<MarketplaceWelcome market="shops" locale={l}><WenzeSellingInvitations compact locale={l}/></MarketplaceWelcome>:<div className="wz-results-state" role={data?undefined:"alert"}><p>{data?t.empty:u.unavailable}</p>{data?<Link className="button button-secondary" href={marketplacePath(l,"/shida/wenze")+"?view=shops"}>{u.clear}</Link>:<RestaurantRetry label={({en:"Try again",fr:"Réessayer",ln:"Meka lisusu",sw:"Jaribu tena"})[l]}/>}</div>}</section>{data?.next_cursor&&<Link className="button button-secondary" href={`${categoryHref(search.category||"")}&cursor=${encodeURIComponent(data.next_cursor)}`}>{({en:"Next shops",fr:"Boutiques suivantes",ln:"Baboutique elandi",sw:"Maduka yanayofuata"})[l]} →</Link>}{search.cursor&&<Link className="button button-secondary" href={categoryHref(search.category||"")}>{marketplaceDiscoveryCopy[l].first}</Link>}

 </div></div></WenzeBuyerProvider>;
}
function BusinessContact({url,l}:{url?:string|null;l:Locale}){
 const href=safeWenzeBusinessContact(url);
 if(!href)return null;
 return <a href={href} target="_blank" rel="noreferrer">{{en:"Contact shop on WhatsApp",fr:"Contacter la boutique sur WhatsApp",ln:"Sololá na butiki na WhatsApp",sw:"Wasiliana na duka kwenye WhatsApp"}[l]}</a>;
}
export async function WenzeStorePage({l,id}:{l:Locale;id:string}) {
 const t=copy[l],u=publicCopy[l];let s;try{s=await getWenzeStore(id)}catch(e){if(e instanceof ShidaApiError&&e.kind==="not-found")notFound()}
 if(!s)return <MarketplaceState>{u.unavailable}</MarketplaceState>;
 const where=cardLocation(s),kinshasa=s.city?.toLowerCase()==="kinshasa",action=safePublicActionUrl(s.order_url)||safePublicActionUrl(s.whatsapp_url),hasLocation=hasPhysicalStore(s)&&Boolean(s.commune||s.quartier||s.area||s.address||s.landmark);
 const about=({fr:"À propos",en:"About",ln:"Na ntina na",sw:"Kuhusu"})[l],reviews=({fr:"Avis clients",en:"Customer reviews",ln:"Makanisi ya basombi",sw:"Maoni ya wateja"})[l];
 return <WenzeBuyerProvider locale={l}><div className="wenze-public wzp-boutique container">
  <div className="wzp-topline"><MarketplaceBreadcrumb label={({fr:"Fil d’Ariane",en:"Breadcrumb",ln:"Nzela ya lokasa",sw:"Njia ya ukurasa"})[l]} items={[{label:"SHIDA",href:marketplacePath(l,"/shida")},{label:"Wenze",href:marketplacePath(l,"/shida/wenze")}]}/><Link href={marketplacePath(l,"/shida/wenze")}>← {u.back}</Link></div>
  <header className="wzp-store-heading">
   <div className="wzp-store-monogram" aria-hidden="true">{safePublicImageUrl(s.profile_image?.url??null)?<Image unoptimized src={safePublicImageUrl(s.profile_image?.url??null)!} alt="" width={72} height={72}/>:s.name.trim().slice(0,1).toUpperCase()}</div>
   <div className="wzp-store-identity"><p className="wzp-eyebrow">{label(s.category,l)||"Wenze"}</p><h1>{s.selling_mode==="individual"?quickSellCopy[l].individual:s.name}</h1><p className="wzp-store-location">{where||wenzeStoreTypeLabel(s.store_type,l)}</p></div>
   <div className="wzp-buyer-actions"><BusinessContact url={s.business_contact_url} l={l}/><WenzeShopReport locale={l} shop={{reference:s.public_ref,name:s.selling_mode==="individual"?sharedProfileCopy[l].seller:s.name}}/><WenzeRelation locale={l} kind="wenze_store" reference={s.public_ref} follow/><WenzeRelation locale={l} kind="wenze_store" reference={s.public_ref}/></div>
  </header>
  <div className="wzp-shop-navigation"><nav aria-label={({fr:"Dans cette boutique",en:"In this boutique",ln:"Na butiki oyo",sw:"Katika duka hili"})[l]}><a href="#products">{t.products} <span>{s.products.length}</span></a><Link href={marketplacePath(l,"/shida/wenze/catalog")+`?store=${encodeURIComponent(s.public_ref)}`}>{({fr:"Filtrer les produits",en:"Filter products",ln:"Pona biloko",sw:"Chuja bidhaa"})[l]}</Link><a href="#about">{about}</a><a href="#reviews">{reviews}</a></nav><WenzeFavourites locale={l}/></div>
  <section id="products" aria-labelledby="wenze-products" className="wzp-catalog"><div className="wzp-section-title"><h2 id="wenze-products">{t.products}</h2><span>{s.products.length} {l==="ln"?(s.products.length===1?"eloko":"biloko"):l==="sw"?"bidhaa":l==="fr"?(s.products.length===1?"article":"articles"):(s.products.length===1?"item":"items")}</span></div>{s.products.length?<div className="marketplace-grid wenze-product-grid">{s.products.map(p=><ProductCard key={p.public_ref} p={p} l={l}/>)}</div>:<div className="wenze-empty-products"><p>{t.noProducts}</p></div>}</section>
  <section id="about" className="wzp-about" aria-labelledby="wenze-about"><div className="wzp-about-story"><p className="wzp-eyebrow">{s.selling_mode==="individual"?quickSellCopy[l].individual:wenzeStoreTypeLabel(s.store_type,l)}</p><h2 id="wenze-about">{s.selling_mode==="individual"?quickSellCopy[l].individual:u.shopInfo}</h2>{s.description&&(s.description.length>300?<details className="wenze-store-description"><summary>{t.more}</summary><p className="wzp-story-copy">{s.description}</p></details>:<p className="wzp-story-copy">{s.description}</p>)}{hasLocation&&<dl className="marketplace-property-details">{kinshasa&&s.commune&&<div><dt>{t.commune}</dt><dd>{s.commune}</dd></div>}{kinshasa&&s.quartier&&<div><dt>{t.quartier}</dt><dd>{s.quartier}</dd></div>}{!kinshasa&&s.area&&<div><dt>{t.area}</dt><dd>{s.area}</dd></div>}{s.address&&<div><dt>{t.address}</dt><dd>{s.address}</dd></div>}{s.landmark&&<div><dt>{t.landmark}</dt><dd>{s.landmark}</dd></div>}</dl>}</div>
   <aside className="wzp-shop-info"><h2>{t.fulfillment}</h2><WenzeFulfillmentInfo fulfillment={s.fulfillment} locale={l} city={s.city} compact/><WenzeDeliveryAreas fulfillment={s.fulfillment} locale={l} city={s.city}/>{action&&<ButtonLink href={action} external>{t.open}</ButtonLink>}</aside>
  </section>
  <WenzeReviews locale={l} storeRef={s.public_ref}/>
 </div></WenzeBuyerProvider>;
}
export async function WenzeProductPage({l,id}:{l:Locale;id:string}){const t=copy[l];let p;try{p=await getWenzeProduct(id)}catch(e){if(e instanceof ShidaApiError&&e.kind==="not-found")notFound()}if(!p)return <MarketplaceState>{publicCopy[l].unavailable}</MarketplaceState>;const images=p.images.flatMap((i,n)=>{const url=safePublicImageUrl(i.url);return url?[{url,alt:`${p.name} - photo ${n+1}`}]:[]}),action=safePublicActionUrl(p.buy_url),price=wenzePrice(p.price,p.currency,l),storeLocation=p.store?cardLocation(p.store):"",capability=advertisedPriceCapability(p),directEligible=capability.canBuy&&p.available_stock!==0,proposal=proposalTerms(p);return <WenzeBuyerProvider locale={l}><div className={`wzp-product container product-${p.category||"other"}`}>
 <MarketplaceBreadcrumb label={({fr:"Fil d’Ariane",en:"Breadcrumb",ln:"Nzela ya lokasa",sw:"Njia ya ukurasa"})[l]} items={[{label:"Wenze",href:marketplacePath(l,"/shida/wenze")},...(p.store?[{label:p.store.name,href:storePath(l,p.store)}]:[]),{label:p.name}]}/>
 <div className="wzp-product-layout"><div className="wzp-product-gallery"><ImageGallery images={images} title={p.name} fallback={t.image} photosLabel={({fr:"Photos du produit",en:"Product photos",ln:"Bililingi ya eloko",sw:"Picha za bidhaa"})[l]} variant="portfolio" locale={l} sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1200px) 55vw, 650px" preload/></div>
 <div className="wzp-product-info"><header><p className="wzp-eyebrow">{label(p.category,l)||"WENZE"}</p><div className="wzp-product-title"><h1>{p.name}</h1>{p.store?.selling_mode!=="individual"&&<BusinessContact url={p.business_contact_url} l={l}/>}<WenzeRelation locale={l} kind="wenze_product" reference={p.public_ref} iconOnly/></div><WenzeProductSeller p={p} l={l} expanded/>{price&&<p className="wzp-product-price">{price}</p>}<div className="wzp-product-meta"><span>{p.price_negotiable?t.neg:t.fixed}</span>{!p.has_variants&&p.available_stock!=null&&<span>{p.available_stock===0?(({fr:"Épuisé",en:"Sold out",ln:"Esili",sw:"Imeisha"})[l]):`${p.available_stock} ${t.stockMany}`}</span>}</div></header>
 <WenzeProductFacts product={p} locale={l}/><div className="wzp-product-purchase">{p.has_variants?<WenzeVariantSelector variants={p.variants} type={p.variant_type} l={l} productReference={capability.variantCanBuy?p.public_ref:undefined} priceNegotiable={p.price_negotiable} allowAdvertisedPrice={p.price_negotiable&&capability.canBuy} directUnavailable={capability.explicitlyUnavailable} proposalTerms={proposal} storeReference={p.store?.public_ref}/>:proposal?<>{directEligible&&<WenzeCartActions locale={l} productReference={p.public_ref} storeReference={p.store?.public_ref} allowAdvertisedPrice/>}<WenzeProposalEntry terms={proposal} locale={l}/></>:p.price_negotiable&&action?<WenzeCartActions locale={l} productReference={p.public_ref} storeReference={p.store?.public_ref} negotiationUrl={action} allowAdvertisedPrice={directEligible}/>:directEligible?<WenzeCartActions locale={l} productReference={p.public_ref} storeReference={p.store?.public_ref}/>:action&&!capability.explicitlyUnavailable?<ButtonLink href={action} external>{t.open}</ButtonLink>:null} {p.store?.selling_mode==='individual'&&p.individual_inquiry_available===true&&<WenzeInquiryEntry key={p.public_ref} locale={l} product={p.public_ref}/>}</div>
 {p.store&&<WenzeBuyerSafety locale={l} shops={[{reference:p.store.public_ref,name:p.store.selling_mode==="individual"?sharedProfileCopy[l].seller:p.store.name}]}/>}{p.store?.selling_mode==="individual"&&p.seller_profile&&<PublicWenzeProfileReport locale={l} value={p.seller_profile} source={{kind:"wenze_product",reference:p.public_ref}}/>}<div className="wzp-product-details">{p.description&&<details open><summary>{{fr:"Description",en:"Description",ln:"Ndimbola",sw:"Maelezo"}[l]}</summary><p>{p.description}</p></details>}<details><summary>{t.fulfillment}</summary><WenzeFulfillmentInfo fulfillment={p.fulfillment} locale={l} city={p.store?.city??null} compact/><WenzeDeliveryAreas fulfillment={p.fulfillment} locale={l} city={p.store?.city??null}/></details>{p.store&&<details><summary>{p.store.selling_mode==="individual"?quickSellCopy[l].individual:(({fr:"La boutique",en:"About the boutique",ln:"Na ntina na butiki",sw:"Kuhusu duka"})[l])}</summary><Link href={storePath(l,p.store)}>{p.store.selling_mode==="individual"?quickSellCopy[l].individual:p.store.name} →</Link><p>{p.store.selling_mode==="individual"?quickSellCopy[l].individual:wenzeStoreTypeLabel(p.store.store_type,l)}</p>{storeLocation&&<p>{storeLocation}</p>}</details>}</div><WenzeFavourites locale={l}/>
 </div></div></div></WenzeBuyerProvider>}
export function wenzeMetadata(l:Locale,path="/shida/wenze",title="Wenze"):Metadata{return{title,description:copy[l].intro,alternates:{canonical:marketplacePath(l,path),languages:Object.fromEntries(["en","fr","ln","sw"].map(lang=>[lang,`${lang==="en"?"":`/${lang}`}${path}`]))},openGraph:{title,description:copy[l].intro,url:marketplacePath(l,path)}}}
export async function wenzeStoreMetadata(l:Locale,id:string):Promise<Metadata>{try{const s=await getWenzeStore(id),fallback=marketplacePath(l,`/shida/wenze/${encodeURIComponent(s.slug||s.public_ref)}`),canonical=safePublicWebsiteUrl(s.public_detail_url)??fallback,title=`${s.selling_mode==="individual"?quickSellCopy[l].individual:s.name} | Wenze by SHIDA`,description=s.description||copy[l].intro;return{title,description,alternates:{canonical},openGraph:{title,description,url:canonical}}}catch{return{title:"Wenze",robots:{index:false,follow:false}}}}
export async function wenzeProductMetadata(l:Locale,id:string):Promise<Metadata>{try{const p=await getWenzeProduct(id),fallback=marketplacePath(l,`/shida/wenze/${l==="fr"?"produits":"products"}/${encodeURIComponent(p.slug||p.public_ref)}`),canonical=safePublicWebsiteUrl(p.public_detail_url)??fallback,title=`${p.name}${p.store?` | ${p.store.selling_mode==="individual"?quickSellCopy[l].individual:p.store.name}`:""}`,description=p.description||copy[l].intro,image=p.images.map(i=>safePublicImageUrl(i.url)).find(Boolean);return{title,description,alternates:{canonical},openGraph:{title,description,url:canonical,images:image?[{url:image,alt:p.name}]:undefined}}}catch{return{title:"Wenze",robots:{index:false,follow:false}}}}
export async function WenzeSellerPage({l,id,cursor}:{l:Locale;id:string;cursor?:string|string[]}) {
  if(cursor!==undefined&&(typeof cursor!=="string"||!cursor||cursor.length>512))notFound();
  let seller;
  try { seller=await getWenzeSeller(id,cursor); }
  catch(error){if(error instanceof ShidaApiError&&error.kind==="not-found")notFound();}
  if(!seller)return <MarketplaceState>{publicCopy[l].unavailable}</MarketplaceState>;
  const {profile,items,next_cursor}=seller, t=sharedProfileCopy[l];
  const route=wenzeSellerPath(l,id);
  return <WenzeBuyerProvider locale={l}><div className="wenze-public wzp-boutique container">
    <p><Link href={marketplacePath(l,"/shida/wenze")}>{t.back}</Link></p>
    <header className="wzp-store-heading wzp-seller-heading">
      <div className="wzp-store-identity">
        <h1>{profile.display_name}</h1>
        <SharedProfileIdentity value={profile} locale={l} fallback={t.seller} expanded showName={false}/>
      </div>
      <PublicWenzeProfileReport locale={l} value={profile} source={{kind:"wenze_seller",reference:id}}/>
    </header>
    <section aria-labelledby="wenze-seller-articles">
      <h2 id="wenze-seller-articles">{t.available}</h2>
      {items.length?<div className="marketplace-grid wenze-product-grid">{items.map(item=><ProductCard key={item.public_ref} p={item} l={l}/>)}</div>:<p>{t.empty}</p>}
      {next_cursor&&<p><Link href={route+"?cursor="+encodeURIComponent(next_cursor)}>{t.next}</Link></p>}
    </section>
  </div></WenzeBuyerProvider>;
}

export {ProductCard};

import {ProfessionalShare} from "./professional-share";
import {Suspense} from "react";
import {wenzeDiscoveryQuery} from "../../lib/wenze-discovery";
import {getWenzeProducts} from "../../services/shida/public-client";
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
import {WenzeBuyerProvider,WenzeRelation,WenzeFavourites,WenzeReviews,WenzeStoreRating} from "./wenze-buyer";
import {WenzePublicProductShare} from "./wenze-public-product-share";
import {WenzePaymentSummary} from "./wenze-public-payment-summary";
import {WenzeStickyPurchase} from "./wenze-sticky-purchase";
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
    {expanded&&<span className="wzp-product-seller-avatar">{safePublicImageUrl(p.store.profile_image?.url)?<Image src={safePublicImageUrl(p.store.profile_image?.url)!} alt="" width={34} height={34}/>:<span aria-hidden="true">{p.store.name.trim().charAt(0).toUpperCase()}</span>}</span>}
    {expanded&&<span>{({fr:"Vendu par",en:"Sold by",ln:"Motɛki",sw:"Muuzaji"})[l]} </span>}{p.store.name}
  </Link>;
  const copy=sharedProfileCopy[l],profile=p.seller_profile;
  const identity=<SharedProfileIdentity value={profile} locale={l} fallback={copy.seller} expanded={expanded}/>;
  if(!profile)return <span className="wzp-product-seller">{identity}</span>;
  const href=wenzeSellerPath(l,profile.profile_ref);
  return expanded?<div className="wzp-product-seller">{identity} <Link href={href}>{copy.viewSeller}</Link></div>
    :<Link className="wzp-product-seller" href={href}>{identity}</Link>;
}

function ProductCard({p,l,store,detailOnly=false,ownStore=false}:{p:WenzeProduct;l:Locale;store?:WenzeStoreSummary;detailOnly?:boolean;ownStore?:boolean}){
  const t=copy[l], discovery=marketplaceDiscoveryCopy[l];
  const path=productPath(l,p), price=wenzePrice(p.price,p.currency,l);
  const image=p.images.map(i=>({alt:i.alt,url:safePublicImageUrl(i.url)})).find(i=>i.url);
  const action=detailOnly?null:safePublicActionUrl(p.buy_url), proposal=proposalTerms(p);
  const individual=(p.store??store)?.selling_mode==="individual";
  const directEligible=!detailOnly&&(!individual||p.advertised_price_checkout_available===true)&&
    advertisedPriceCapability(p).canBuy&&!p.has_variants&&p.available_stock!==0;
  const conditionLabels={new:discovery.new,like_new:discovery.like_new,used:discovery.used,other:discovery.other};
  const condition=Object.hasOwn(conditionLabels,p.condition??"")
    ?conditionLabels[p.condition as keyof typeof conditionLabels]:null;
  const priceType=p.price_negotiable?t.neg:price?t.fixed:null;
  const stock=p.available_stock;
  const availability=stock===0?discovery.sold_out
    :p.has_variants
      ?p.variants.some(variant=>variant.is_available)?discovery.available:null
      :stock!=null&&stock>0?`${stock} ${stock===1?t.stockOne:t.stockMany}`:null;
  return <article className={`marketplace-card wenze-product-card${detailOnly?" wenze-product-card-related":""}`}>
    <Link className="marketplace-card-image" aria-label={p.name} href={path}>
      <MarketplaceImage key={image?.url} src={image?.url??null} alt={image?.alt||p.name} fallback={t.image}
        sizes="(max-width: 300px) calc(100vw - 32px), (max-width: 760px) calc(50vw - 21px), (max-width: 1100px) calc(33vw - 25px), 284px"/>
    </Link>
    <div className="wzp-product-heart">
      <WenzeRelation locale={l} kind="wenze_product" reference={p.public_ref} iconOnly/>
    </div>
    <div className="marketplace-card-body">
      <h2><Link href={path}>{p.name}</Link></h2>
      {price&&<strong className="wenze-card-price">{price}</strong>}
      {!ownStore&&<WenzeProductSeller p={p.store||!store?p:{...p,store}} l={l}/>}
      {(condition||priceType||availability)&&<p className="wenze-card-meta">
        {[condition,priceType,availability].filter(Boolean).join(" · ")}
      </p>}
      {!detailOnly&&<div className="wzp-product-card-actions">
        {p.price_negotiable&&action&&!proposal
          ?<WenzeCartActions locale={l} productReference={p.public_ref} negotiationUrl={action} allowAdvertisedPrice={directEligible} compact/>
          :directEligible
            ?<WenzeCartActions locale={l} productReference={p.public_ref} allowAdvertisedPrice={!!proposal} compact/>
            :ownStore?null:<Link className="wzp-card-detail-link" href={path}>{t.viewProduct}</Link>}
      </div>}
    </div>
  </article>;
}
function StoreCard({s,l}:{s:WenzeStore;l:Locale}) {
 const t=copy[l],where=cardLocation(s),href=storePath(l,s),image=safePublicImageUrl(s.profile_image?.url);
 return <article className="marketplace-card wenze-store-card">
  <Link className="wzp-shop-mark" href={href} aria-label={`${t.details}: ${s.selling_mode==="individual"?quickSellCopy[l].individual:s.name}`}>{image?<Image src={image} alt={s.profile_image?.alt||s.name} width={88} height={88}/>:<span aria-hidden="true"><SpaceIcon name="shop"/></span>}<span className="wzp-shop-category">{label(s.category,l)||"Wenze"}</span></Link>
  <div className="marketplace-card-body"><p className="wenze-store-type">{s.selling_mode==="individual"?quickSellCopy[l].individual:wenzeStoreTypeLabel(s.store_type,l)}</p><h2><Link href={href}>{s.selling_mode==="individual"?quickSellCopy[l].individual:s.name}</Link></h2>{where&&<p className="marketplace-location">{where}</p>}{s.description&&<p className="marketplace-description">{s.description}</p>}<ButtonLink href={href}>{t.details}</ButtonLink></div>
 </article>;
}
const basePublicCopy={en:{discover:"Shops to discover",clear:"Clear filters",filters:"More filters",seller:"Seller area",browse:"Browse products",back:"Shops",unavailable:"This marketplace is temporarily unavailable.",shown:"shops shown",shownOne:"shop shown",shopInfo:"About this shop"},fr:{discover:"Boutiques à découvrir",clear:"Effacer les filtres",filters:"Plus de filtres",seller:"Espace vendeur",browse:"Voir les produits",back:"Boutiques",unavailable:"Ce marché est temporairement indisponible.",shown:"boutiques affichées",shownOne:"boutique affichée",shopInfo:"À propos de la boutique"}};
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
  <section className="wz-category-browser" aria-label={t.category}><nav className="mp-chips" aria-label={t.category}>{["","fashion_clothing","phones_electronics","home_equipment","beauty_cosmetics","food_drinks"].map(category=><Link key={category} href={categoryHref(category)} aria-current={(search.category||"")===category?"page":undefined}>{category?label(category,l):t.all}</Link>)}</nav><details><summary>{wenzeRefinementCopy[l].categories}</summary><div className="wz-all-categories">{Object.keys(categories).map(category=><Link key={category} href={categoryHref(category)}>{label(category,l)}</Link>)}</div></details></section>
  <section aria-labelledby="wenze-shops"><div className="wzp-section-title mp-results-heading"><h2 id="wenze-shops">{u.discover}</h2>{data&&<span>{data.items.length} {data.items.length===1?u.shownOne:u.shown}</span>}</div>{data&&data.items.length?<div className="marketplace-grid wenze-store-grid">{data.items.map(s=><StoreCard key={s.public_ref} s={s} l={l}/>)}</div>:welcome?<MarketplaceWelcome market="shops" locale={l}><WenzeSellingInvitations compact locale={l}/></MarketplaceWelcome>:<div className="wz-results-state" role={data?undefined:"alert"}><p>{data?t.empty:u.unavailable}</p>{data?<Link className="button button-secondary" href={marketplacePath(l,"/shida/wenze")+"?view=shops"}>{u.clear}</Link>:<RestaurantRetry label={({en:"Try again",fr:"Réessayer",ln:"Meka lisusu",sw:"Jaribu tena"})[l]}/>}</div>}</section>{data?.next_cursor&&<Link className="button button-secondary" href={`${categoryHref(search.category||"")}&cursor=${encodeURIComponent(data.next_cursor)}`}>{({en:"Next shops",fr:"Boutiques suivantes",ln:"Baboutique elandi",sw:"Maduka yanayofuata"})[l]} →</Link>}{search.cursor&&<Link className="button button-secondary" href={categoryHref(search.category||"")}>{marketplaceDiscoveryCopy[l].first}</Link>}

 </div></div></WenzeBuyerProvider>;
}
function BusinessContact({url,l}:{url?:string|null;l:Locale}){
 const href=safeWenzeBusinessContact(url);
 if(!href)return null;
 return <a href={href} target="_blank" rel="noreferrer">{{en:"Contact shop on WhatsApp",fr:"Contacter la boutique sur WhatsApp",ln:"Sololá na butiki na WhatsApp",sw:"Wasiliana na duka kwenye WhatsApp"}[l]}</a>;
}
const publicDetailCopy={
 en:{openingHours:"Opening hours",returnTerms:"Returns and exchanges",bread:"Breadcrumb",inShop:"In this boutique",about:"About",reviews:"Customer reviews",actions:"More actions",filter:"Filters",payment:"Payment methods accepted by this shop",deliveryLabel:"Delivery and pickup",description:"Description",photos:"Product photos",categoryLabel:"Category",locationLabel:"Location",typeLabel:"Shop type"},
 fr:{openingHours:"Horaires d’ouverture",returnTerms:"Retours et échanges",bread:"Fil d’Ariane",inShop:"Dans cette boutique",about:"À propos",reviews:"Avis clients",actions:"Plus d’actions",filter:"Filtres",payment:"Moyens de paiement acceptés par la boutique",deliveryLabel:"Livraison et retrait",description:"Description",photos:"Photos du produit",categoryLabel:"Catégorie",locationLabel:"Lieu",typeLabel:"Type de boutique"},
 ln:{openingHours:"Bangonga ya kofungola",returnTerms:"Kozongisa mpe kobongola biloko",bread:"Nzela ya lokasa",inShop:"Na butiki oyo",about:"Na ntina na",reviews:"Makanisi ya basombi",actions:"Misala mosusu",filter:"Baponami",payment:"Ndenge ya kofuta oyo butiki endimaka",deliveryLabel:"Komema mpe kozwa",description:"Ndimbola",photos:"Bililingi ya eloko",categoryLabel:"Lolenge",locationLabel:"Esika",typeLabel:"Lolenge ya butiki"},
 sw:{openingHours:"Saa za kufungua",returnTerms:"Marejesho na kubadilisha bidhaa",bread:"Njia ya ukurasa",inShop:"Katika duka hili",about:"Kuhusu",reviews:"Maoni ya wateja",actions:"Vitendo zaidi",filter:"Vichujio",payment:"Njia za malipo zinazokubaliwa na duka",deliveryLabel:"Uwasilishaji na kuchukua",description:"Maelezo",photos:"Picha za bidhaa",categoryLabel:"Aina",locationLabel:"Mahali",typeLabel:"Aina ya duka"},
} as const;

export async function WenzeStorePage({l,id}:{l:Locale;id:string}) {
  let s;
  try{s=await getWenzeStore(id);}
  catch(error){if(error instanceof ShidaApiError&&error.kind==="not-found")notFound();}
  const t=copy[l],u=publicCopy[l],detail=publicDetailCopy[l];
  if(!s)return <MarketplaceState>{u.unavailable}</MarketplaceState>;
  const individual=s.selling_mode==="individual";
  const name=individual?quickSellCopy[l].individual:s.name;
  const logo=safePublicImageUrl(s.profile_image?.url);
  const cover=safePublicImageUrl(s.cover_image?.url);
  const where=cardLocation(s)||s.city;
  const category=label(s.category,l),type=wenzeStoreTypeLabel(s.store_type,l);
  const kinshasa=s.city?.trim().toLowerCase()==="kinshasa";
  const action=safePublicActionUrl(s.order_url)||safePublicActionUrl(s.whatsapp_url);
  const hasLocation=hasPhysicalStore(s)&&Boolean(s.commune||s.quartier||s.area||s.address||s.landmark);
  const paymentMethods=s.fulfillment.accepted_payment_methods?.filter(method=>["cash","mobile_money","other"].includes(method))??[];
  const hasFulfillment=Boolean(s.fulfillment.methods.length||paymentMethods.length);
  const hours=!individual&&hasPhysicalStore(s)?s.opening_hours?.trim():null;
  const returnTerms=!individual?s.return_exchange_terms?.trim():null;
  const hasAbout=Boolean(category||where||type||s.description||hasLocation||hasFulfillment||hours||returnTerms);
  const count=s.products.length;
  const shown={
    en:count===1?"item shown":"items shown",fr:count===1?"article affiché":"articles affichés",
    ln:count===1?"eloko elakisami":"biloko elakisami",sw:count===1?"bidhaa imeonyeshwa":"bidhaa zimeonyeshwa",
  }[l];
  const catalog=marketplacePath(l,"/shida/wenze/catalog")+"?store="+encodeURIComponent(s.public_ref);

  return <WenzeBuyerProvider locale={l}><div className="wenze-public wzp-boutique container">
    <div className="wzp-topline">
      <Link href={marketplacePath(l,"/shida/wenze")+"?view=shops"}>← {u.back}</Link>
    </div>
    <header className="wzp-store-heading wzp-compact-store">
      {cover&&<div className="wzp-public-store-cover">
        <MarketplaceImage src={cover} alt={s.cover_image?.alt??""} fallback="" sizes="(max-width: 760px) calc(100vw - 32px), 1180px"/>
      </div>}
      <div className="wzp-store-monogram" aria-hidden="true">{logo?<Image src={logo} alt="" width={64} height={64} unoptimized={!logo.startsWith("https://res.cloudinary.com/")}/>:name.trim().slice(0,1).toUpperCase()}</div>
      <div className="wzp-store-identity">
        <h1>{name}</h1>
        <p className="wzp-store-location">{[category,where,individual?null:type].filter(Boolean).join(" · ")}</p>
        <WenzeStoreRating locale={l}/>
      </div>
      <div className="wzp-buyer-actions">
        <WenzeRelation locale={l} kind="wenze_store" reference={s.public_ref} iconOnly/>
        <ProfessionalShare locale={l} path={storePath(l,s)} name={name} iconOnly/>
        <details className="wzp-store-menu">
          <summary aria-label={detail.actions}><span aria-hidden="true">•••</span></summary>
          <div>{action?<a href={action} target="_blank" rel="noreferrer">{{en:"Contact shop on WhatsApp",fr:"Contacter la boutique sur WhatsApp",ln:"Sololá na butiki na WhatsApp",sw:"Wasiliana na duka kwenye WhatsApp"}[l]}</a>:<BusinessContact url={s.business_contact_url} l={l}/>}
            <WenzeShopReport locale={l} shop={{reference:s.public_ref,name:individual?sharedProfileCopy[l].seller:name}}/>
          </div>
        </details>
      </div>
    </header>
    <div className="wzp-shop-navigation">
      <nav aria-label={detail.inShop}>
        <a href="#products">{t.products}</a>
        {hasAbout&&<a href="#about">{detail.about}</a>}
        <a href="#reviews">{detail.reviews}</a>
      </nav>
    </div>
    <section id="products" aria-labelledby="wenze-products" className="wzp-catalog">
      <div className="wzp-section-title"><h2 id="wenze-products">{t.products}</h2>{count>0&&<span>{new Intl.NumberFormat(l).format(count)} {shown}</span>}{count>0&&<Link className="wzp-store-filter" href={catalog}>{detail.filter}</Link>}</div>
      {count>0?<>
        <div className="marketplace-grid wenze-product-grid">{s.products.map(p=><ProductCard key={p.public_ref} p={p} l={l} store={s} ownStore/>)}</div>
      </>:<div className="wenze-empty-products"><p>{t.noProducts}</p></div>}
    </section>
    {hasAbout&&<section id="about" className="wzp-about" aria-labelledby="wenze-about">
      <div className="wzp-about-story">
        <h2 id="wenze-about">{individual?quickSellCopy[l].individual:u.shopInfo}</h2>
        {s.description&&<p className="wzp-story-copy">{s.description}</p>}
        <dl className="marketplace-property-details">
          {category&&<div><dt>{detail.categoryLabel}</dt><dd>{category}</dd></div>}
          {where&&<div><dt>{detail.locationLabel}</dt><dd>{where}</dd></div>}
          {type&&<div><dt>{detail.typeLabel}</dt><dd>{type}</dd></div>}
        </dl>
        {hours&&<><h3>{detail.openingHours}</h3><p className="wzp-story-copy">{hours}</p></>}
        {returnTerms&&<><h3>{detail.returnTerms}</h3><p className="wzp-story-copy">{returnTerms}</p></>}
        {hasLocation&&<dl className="marketplace-property-details">
          {kinshasa&&s.commune&&<div><dt>{t.commune}</dt><dd>{s.commune}</dd></div>}
          {kinshasa&&s.quartier&&<div><dt>{t.quartier}</dt><dd>{s.quartier}</dd></div>}
          {!kinshasa&&s.area&&<div><dt>{t.area}</dt><dd>{s.area}</dd></div>}
          {s.address&&<div><dt>{t.address}</dt><dd>{s.address}</dd></div>}
          {s.landmark&&<div><dt>{t.landmark}</dt><dd>{s.landmark}</dd></div>}
        </dl>}
      </div>
      {hasFulfillment&&<aside className="wzp-shop-info">
        {s.fulfillment.methods.length>0&&<h2>{detail.deliveryLabel}</h2>}
        <WenzeFulfillmentInfo fulfillment={s.fulfillment} locale={l} city={s.city} compact/>
        <WenzeDeliveryAreas fulfillment={s.fulfillment} locale={l} city={s.city}/>
        {paymentMethods.length>0&&<WenzePaymentSummary locale={l} fulfillment={s.fulfillment} cashFlow={false} heading={detail.payment}/>}
      </aside>}
    </section>}
    <WenzeReviews locale={l} storeRef={s.public_ref}/>
  </div></WenzeBuyerProvider>;
}

export async function WenzeProductPage({l,id}:{l:Locale;id:string}){
  let p;
  try{p=await getWenzeProduct(id);}
  catch(error){if(error instanceof ShidaApiError&&error.kind==="not-found")notFound();}
  if(!p)return <MarketplaceState>{publicCopy[l].unavailable}</MarketplaceState>;
  const t=copy[l],detail=publicDetailCopy[l],discovery=marketplaceDiscoveryCopy[l];
  const {store}=p,individual=store?.selling_mode==="individual";
  const profile=individual?p.seller_profile:null;
  const sellerCrumb=profile?{label:profile.display_name,href:wenzeSellerPath(l,profile.profile_ref)}
    :store&&!individual?{label:store.name,href:storePath(l,store)}:null;
  const images=p.images.flatMap(image=>{
    const url=safePublicImageUrl(image.url);
    return url?[{url,alt:image.alt||p.name}]:[];
  });
  const action=safePublicActionUrl(p.buy_url),price=wenzePrice(p.price,p.currency,l);
  const capability=advertisedPriceCapability(p),directEligible=capability.canBuy&&p.available_stock!==0;
  const proposal=proposalTerms(p),stock=p.available_stock;
  const purchasableVariant=p.has_variants&&stock!==0&&p.variants.some(variant=>variant.is_available&&variant.available_stock!==0);
  const availability=stock===0?discovery.sold_out
    :!p.has_variants&&stock!=null&&stock>0?`${stock} ${stock===1?t.stockOne:t.stockMany}`:null;
  const priceType=p.price_negotiable?t.neg:price?t.fixed:null;

  return <WenzeBuyerProvider locale={l}><div className="wzp-product wzp-product-detail container">
    <MarketplaceBreadcrumb label={detail.bread} items={[{label:"Wenze",href:marketplacePath(l,"/shida/wenze")},...(sellerCrumb?[sellerCrumb]:[]),{label:p.name}]}/>
    <div className="wzp-product-layout">
      <div className="wzp-product-gallery" data-image-count={images.length}>
        <ImageGallery key={p.public_ref} images={images} title={p.name} fallback={t.image} photosLabel={detail.photos}
          variant="portfolio" locale={l} sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1200px) 55vw, 650px" preload/>
        <div className="wzp-gallery-actions"><WenzeRelation locale={l} kind="wenze_product" reference={p.public_ref} iconOnly/><WenzePublicProductShare locale={l} title={p.name}/></div>
      </div>
      <header className="wzp-product-intro">
        <div className="wzp-product-title">
          <h1>{p.name}</h1>
        </div>
        {store&&<div className="wzp-detail-seller"><WenzeProductSeller p={p} l={l} expanded/>{!individual&&(cardLocation(store)||store.city)&&<p>{cardLocation(store)||store.city}</p>}</div>}
        {price&&<p className="wzp-product-price">{price}</p>}
        {(priceType||availability)&&<p className="wzp-product-meta">{[priceType,availability].filter(Boolean).join(" · ")}</p>}
      </header>
      <div className="wzp-product-info">
        <div className="wzp-product-purchase" id="wenze-product-purchase">
          {p.has_variants?<WenzeVariantSelector key={p.public_ref} variants={p.variants} type={p.variant_type} l={l}
            productReference={capability.variantCanBuy?p.public_ref:undefined} priceNegotiable={p.price_negotiable}
            allowAdvertisedPrice={p.price_negotiable&&capability.canBuy} directUnavailable={capability.explicitlyUnavailable}
            proposalTerms={proposal} storeReference={store?.public_ref}/>
            :proposal?<>{directEligible&&<WenzeCartActions locale={l} productReference={p.public_ref} storeReference={store?.public_ref} allowAdvertisedPrice/>}
              <WenzeProposalEntry terms={proposal} locale={l}/></>
            :p.price_negotiable&&action?<WenzeCartActions locale={l} productReference={p.public_ref} storeReference={store?.public_ref} negotiationUrl={action} allowAdvertisedPrice={directEligible}/>
            :directEligible?<WenzeCartActions locale={l} productReference={p.public_ref} storeReference={store?.public_ref}/>
            :action&&!capability.explicitlyUnavailable?<ButtonLink href={action} external>{t.open}</ButtonLink>:null}
          {individual&&p.individual_inquiry_available===true&&<WenzeInquiryEntry key={p.public_ref} locale={l} product={p.public_ref}/>}
        </div>
        <WenzePaymentSummary locale={l} fulfillment={p.fulfillment} cashFlow={directEligible}/>
        {p.fulfillment.methods.length>0&&<div className="wzp-product-delivery"><strong>{t.fulfillment}</strong><WenzeFulfillmentInfo fulfillment={p.fulfillment} locale={l} city={store?.city??null} compact/><WenzeDeliveryAreas fulfillment={p.fulfillment} locale={l} city={store?.city??null}/></div>}
        <WenzeProductFacts product={p} locale={l}/>
        <div className="wzp-product-details">{p.description&&<details open><summary>{detail.description}</summary><p>{p.description}</p></details>}</div>
        {!individual&&<BusinessContact url={p.business_contact_url} l={l}/>}
        {store&&<WenzeBuyerSafety locale={l} shops={[{reference:store.public_ref,name:individual?sharedProfileCopy[l].seller:store.name}]} compact/>}
        {individual&&profile&&<PublicWenzeProfileReport locale={l} value={profile} source={{kind:"wenze_product",reference:p.public_ref}}/>}
        <WenzeFavourites locale={l}/>
      </div>
    </div>
    {(purchasableVariant||!p.has_variants&&(directEligible||p.price_negotiable&&action))&&<WenzeStickyPurchase locale={l} productReference={p.public_ref} storeReference={store?.public_ref} negotiationUrl={p.price_negotiable? action:null} allowAdvertisedPrice={p.price_negotiable&&directEligible} variant={p.has_variants||!!proposal}/>}
    {(p.category||store)&&<Suspense fallback={null}>
      <RelatedWenzeProducts l={l} product={p}/>
    </Suspense>}
  </div></WenzeBuyerProvider>;
}

async function RelatedWenzeProducts({l,product}:{l:Locale;product:WenzeProduct}) {
  const words={
    en:{related:"Related products",browse:"Browse this category",shop:"More from this shop",seller:"More from this seller",view:"View all products"},
    fr:{related:"Produits similaires",browse:"Voir cette catégorie",shop:"Autres produits de cette boutique",seller:"Autres articles de ce vendeur",view:"Voir tous les produits"},
    ln:{related:"Biloko ya ndenge moko",browse:"Tala lolenge oyo",shop:"Biloko mosusu ya butiki oyo",seller:"Biloko mosusu ya motɛki oyo",view:"Tala biloko nyonso"},
    sw:{related:"Bidhaa zinazofanana",browse:"Tazama aina hii",shop:"Bidhaa zaidi kutoka duka hili",seller:"Bidhaa zaidi kutoka kwa muuzaji huyu",view:"Tazama bidhaa zote"},
  } as const;
  const t=words[l],{store}=product;
  const category=product.category,search={category:category??undefined,city:store?.city??undefined};
  const catalogPath=marketplacePath(l,"/shida/wenze/catalog");
  const shopRef=store?.selling_mode==="shop"?store.public_ref:null;
  const sellerRef=store?.selling_mode==="individual"?product.seller_profile?.profile_ref:null;
  const [relatedPage,morePage]=await Promise.all([
    category?getWenzeProducts(search,5).catch(()=>null):null,
    shopRef?getWenzeProducts({store:shopRef},5).catch(()=>null)
      :sellerRef?getWenzeSeller(sellerRef).catch(()=>null):null,
  ]);
  const seen=new Set([product.public_ref]);
  function selectItems(items:WenzeProduct[],limit:number) {
    const selected:WenzeProduct[]=[];
    for(const item of items){
      if(seen.has(item.public_ref)||item.available_stock===0)continue;
      seen.add(item.public_ref);selected.push(item);
      if(selected.length===limit)break;
    }
    return selected;
  }
  const sameSeller=selectItems((morePage?.items??[]).filter(item=>!shopRef||item.store?.public_ref===shopRef),4);
  const related=selectItems(relatedPage?.items??[],4);
  const sourcePath=shopRef?catalogPath+"?"+wenzeDiscoveryQuery({store:shopRef})
    :sellerRef?wenzeSellerPath(l,sellerRef):null;
  const relatedPath=category?catalogPath+"?"+wenzeDiscoveryQuery(search):null;
  const browse=relatedPath&&<Link href={relatedPath}>{t.browse}</Link>;
  return <>
    {sameSeller.length>0&&sourcePath&&<section className="wenze-public wzp-related-products" aria-labelledby="wenze-more-seller">
      <header><h2 id="wenze-more-seller">{shopRef?t.shop:t.seller}</h2><Link href={sourcePath}>{t.view}</Link></header>
      <div className="marketplace-grid wenze-product-grid">{sameSeller.map(item=><ProductCard key={item.public_ref} p={item} l={l} detailOnly/>)}</div>
    </section>}
    {related.length>=2?<section className="wenze-public wzp-related-products" aria-labelledby="wenze-related">
      <header><h2 id="wenze-related">{t.related}</h2>{browse}</header>
      <div className="marketplace-grid wenze-product-grid">{related.map(item=><ProductCard key={item.public_ref} p={item} l={l} detailOnly/>)}</div>
    </section>:browse&&<p className="wzp-related-products">{browse}</p>}
  </>;
}
export function wenzeMetadata(l:Locale,path="/shida/wenze",title="Wenze"):Metadata{return{title,description:copy[l].intro,alternates:{canonical:marketplacePath(l,path),languages:Object.fromEntries(["en","fr","ln","sw"].map(lang=>[lang,`${lang==="en"?"":`/${lang}`}${path}`]))},openGraph:{title,description:copy[l].intro,url:marketplacePath(l,path)}}}
export async function wenzeStoreMetadata(l:Locale,id:string):Promise<Metadata>{
  try{
    const store=await getWenzeStore(id);
    const canonical=safePublicWebsiteUrl(store.public_detail_url)??storePath(l,store);
    const individual=store.selling_mode==="individual";
    const title=`${individual?quickSellCopy[l].individual:store.name} | Wenze by SHIDA`;
    const description=store.description||copy[l].intro;
    const image=!individual&&(safePublicImageUrl(store.cover_image?.url)||safePublicImageUrl(store.profile_image?.url));
    return {title,description,alternates:{canonical},openGraph:{title,description,url:canonical,
      images:image?[{url:image,alt:store.name}]:undefined}};
  }catch{return {title:"Wenze",robots:{index:false,follow:false}};}
}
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

export {ProductCard,StoreCard};

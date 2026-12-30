import {Schema,business,productOffer} from "./public-schema";
import {alternatives,genuine} from "../../lib/public-discovery";
import {testMarketplaceToken} from "../../services/shida/test-marketplace-server";
import { searchTitle, publicSummary } from "../../lib/marketplace-search";
import {copy,label,storePath,productPath,wenzeStoreTypeLabel,wenzePrice,cardLocation,hasPhysicalStore,proposalTerms} from "./wenze-card-data";
import {WenzeProductSeller,ProductCard,StoreCard} from "./wenze-cards";
import {WenzeStoresLoadMore} from "./wenze-stores-load-more";
import {WenzeShareAction} from "./wenze-share-action";
import {Suspense} from "react";
import {wenzeDiscoveryQuery} from "../../lib/wenze-discovery";
import {getWenzeProducts} from "../../services/shida/public-client";
import {SharedProfileIdentity} from "./shared-public-profile";
import {PublicWenzeProfileReport} from "./public-profile-report";
import {WenzeSellerActions} from "./wenze-seller-actions";
import {WenzeSellerArticles} from "./wenze-seller-articles";
import {wenzeSellerPath} from "../../lib/shared-public-profile";
import {sharedProfileCopy} from "../../lib/shared-public-profile-copy";
import {advertisedPriceCapability} from '../../lib/wenze-advertised-price';
import {MarketplaceSearchSubmit} from "./marketplace-search-submit";
import {RestaurantRetry} from "./restaurant-retry";
import {MarketplaceWelcome} from "./marketplace-welcome";
import {WenzeSellingInvitations} from "./wenze-selling-invitations";
import {WenzeBuyerSafety,WenzeShopReport} from "./wenze-shop-report";
import "./wenze-marketplace-refinement.css";
import {quickSellCopy} from "../../lib/quick-sell-copy";
import {marketplaceDiscoveryCopy} from "../../lib/marketplace-discovery-copy";
import { WenzeCatalog } from "./wenze-catalog";
import { WenzeProductFacts } from "./wenze-product-facts";
import Image from "next/image";
import "./wenze-public.css";
import {WenzeDiscoveryHero,WenzePublicTabs,wenzeRefinementCopy} from "./wenze-discovery-hero";
import Link from "next/link"; import type{Metadata}from"next"; import{notFound}from"next/navigation";
import type{ServiceLocale as Locale}from"../../lib/services-i18n"; import{safeWenzeBusinessContact,safePublicActionUrl,safePublicImageUrl}from"../../lib/safe-public-url"; import{getWenzeProduct,getWenzeSeller,getWenzeStore,getWenzeStores,ShidaApiError}from"../../services/shida/public-client"; import type{WenzeProduct,WenzeSearch}from"../../types/shida-public"; import{ButtonLink}from"../button-link"; import{ImageGallery}from"./image-gallery"; import{marketplacePath,MarketplaceState}from"./marketplace"; import{MarketplaceImage}from"./marketplace-image";
import{WenzeInquiryEntry}from"./wenze-inquiry-actions";
import{WenzeProposalEntry}from"./wenze-proposal-entry";
import{WenzeVariantSelector}from"./wenze-variant-selector";
import{WenzeDeliveryAreas,WenzeFulfillmentInfo}from"./wenze-fulfillment";
import{WenzeCartActions}from"./wenze-cart-actions";
import{MarketplaceBreadcrumb}from"./marketplace-primitives";
import {SpaceIcon} from './account-space-icon';
import {WenzeBuyerProvider,WenzeRelation,WenzeReviews,WenzeStoreRating} from "./wenze-buyer";
import {WenzePublicProductShare} from "./wenze-public-product-share";
import {WenzePaymentSummary} from "./wenze-public-payment-summary";
import {WenzeStickyPurchase} from "./wenze-sticky-purchase";
const categories={fashion_clothing:["Fashion & clothing","Mode & vêtements"],shoes_accessories:["Shoes & accessories","Chaussures & accessoires"],phones_electronics:["Phones & electronics","Téléphones & électronique"],beauty_cosmetics:["Beauty & cosmetics","Beauté & cosmétiques"],food_drinks:["Food & drinks","Alimentation & boissons"],home_equipment:["Home & equipment","Maison & équipement"],furniture_decor:["Furniture & decor","Meubles & décoration"],hardware_diy:["Hardware & DIY","Quincaillerie & bricolage"],auto_moto_parts:["Auto & motorbike parts","Pièces auto & moto"],baby_children:["Baby & children","Bébé & enfants"],books_school_office:["Books, school & office","Livres, école & bureau"],sports_leisure:["Sports & leisure","Sport & loisirs"],health_hygiene:["Health & hygiene","Santé & hygiène"],other:["Other","Autre"]}as const;
const basePublicCopy={en:{discover:"Shops to discover",clear:"Clear filters",filters:"Filters",seller:"Seller area",browse:"Browse products",back:"Shops",unavailable:"This marketplace is temporarily unavailable.",shown:"shops shown",shownOne:"shop shown",shopInfo:"About this shop"},fr:{discover:"Boutiques à découvrir",clear:"Effacer les filtres",filters:"Filtres",seller:"Espace vendeur",browse:"Voir les produits",back:"Boutiques",unavailable:"Ce marché est temporairement indisponible.",shown:"boutiques affichées",shownOne:"boutique affichée",shopInfo:"À propos de la boutique"}};
const publicCopy={...basePublicCopy,
 ln:{seller:"Esika ya motɛki",browse:"Tala biloko",shopInfo:"Na ntina na butiki",discover:"Baboutique ya kotala",clear:"Longola baponami",filters:"Baponami",back:"Baboutique",unavailable:"Wenze ezali kosala te. Meka lisusu.",shown:"baboutique elakisami",shownOne:"boutique elakisami"},
 sw:{seller:"Eneo la muuzaji",browse:"Tazama bidhaa",shopInfo:"Kuhusu duka hili",discover:"Gundua maduka",clear:"Ondoa vichujio",filters:"Vichujio",back:"Maduka",unavailable:"Wenze haipatikani. Jaribu tena.",shown:"maduka yameonyeshwa",shownOne:"duka limeonyeshwa"}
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
   <div className="wzp-filter-bottom"><details open={Boolean(search.area||search.category)||undefined}><summary><SpaceIcon name="filters"/>{u.filters}</summary><div className="marketplace-filter-grid"><label>{t.area}<input name="area" defaultValue={search.area}/></label><label>{t.category}<select name="category" defaultValue={search.category||""}><option value="">{t.all}</option>{Object.keys(categories).map(c=><option key={c} value={c}>{label(c,l)}</option>)}</select></label></div></details>{hasAppliedFilters&&<Link className="wzp-clear-filters" href={marketplacePath(l,"/shida/wenze")+"?view=shops"}>{u.clear}</Link>}</div>
  </form>
  <section className="wz-category-browser" aria-label={t.category}><nav className="mp-chips" aria-label={t.category}>{["","fashion_clothing","phones_electronics","home_equipment","beauty_cosmetics","food_drinks"].map(category=><Link key={category} href={categoryHref(category)} aria-current={(search.category||"")===category?"page":undefined}>{category?label(category,l):t.all}</Link>)}</nav><details><summary>{wenzeRefinementCopy[l].categories}</summary><div className="wz-all-categories">{Object.keys(categories).map(category=><Link key={category} href={categoryHref(category)}>{label(category,l)}</Link>)}</div></details></section>
  <section aria-labelledby="wenze-shops"><div className="wzp-section-title mp-results-heading"><h2 id="wenze-shops">{u.discover}</h2></div>{data&&data.items.length?<WenzeStoresLoadMore key={JSON.stringify(search)} initialItems={data.items} initialCursor={data.next_cursor} search={search} locale={l}/>:welcome?<MarketplaceWelcome market="shops" locale={l}><WenzeSellingInvitations compact locale={l}/></MarketplaceWelcome>:<div className="wz-results-state" role={data?undefined:"alert"}><p>{data?t.empty:u.unavailable}</p>{data?<Link className="button button-secondary" href={marketplacePath(l,"/shida/wenze")+"?view=shops"}>{u.clear}</Link>:<RestaurantRetry label={({en:"Try again",fr:"Réessayer",ln:"Meka lisusu",sw:"Jaribu tena"})[l]}/>}</div>}</section>
  {data&&data.items.length>0&&!hasAppliedFilters&&<WenzeSellingInvitations locale={l}/>}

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
  const boutique=!individual;
  const where=cardLocation(s)||s.city;
  const category=label(s.category,l),type=wenzeStoreTypeLabel(s.store_type,l);
  const kinshasa=s.city?.trim().toLowerCase()==="kinshasa";
  const hasLocation=hasPhysicalStore(s)&&Boolean((kinshasa?(s.commune||s.quartier):s.area)||s.address||s.landmark);
  const paymentMethods=s.fulfillment.accepted_payment_methods?.filter(method=>["cash","mobile_money","other"].includes(method))??[];
  const hasFulfillment=Boolean(s.fulfillment.methods.length||paymentMethods.length);
  const hours=!individual&&hasPhysicalStore(s)?s.opening_hours?.trim():null;
  const returnTerms=!individual?s.return_exchange_terms?.trim():null;
  const hasAbout=Boolean(category||where||type||s.description||hasLocation||hasFulfillment||hours||returnTerms);
  const count=s.products.length;
  const shown={
    en:count===1?"product":"products",fr:count===1?"produit":"produits",
    ln:count===1?"eloko":"biloko",sw:"bidhaa",
  }[l];
  const catalog=marketplacePath(l,"/shida/wenze/catalog")+"?store="+encodeURIComponent(s.public_ref);
  const contact=boutique?safeWenzeBusinessContact(s.business_contact_url):null;

  return <WenzeBuyerProvider locale={l}><div className="wenze-public wzp-boutique container" data-boutique={boutique||undefined} data-solo={boutique&&count===1||undefined}>
    {!individual&&!await testMarketplaceToken().catch(()=>true)&&<Schema data={business("Store",s,storePath(l,s),s.city)}/>}
    {!boutique&&<div className="wzp-topline">
      <Link href={marketplacePath(l,"/shida/wenze")+"?view=shops"}>← {u.back}</Link>
    </div>}
    <header className="wzp-store-heading wzp-compact-store">
      {cover&&<div className="wzp-public-store-cover">
        <MarketplaceImage key={cover} src={cover} alt={s.cover_image?.alt??""} fallback="" sizes="(max-width: 760px) calc(100vw - 32px), 1180px"/>
      </div>}
      <div className="wzp-store-monogram" aria-hidden="true">{logo?boutique?<MarketplaceImage key={logo} src={logo} alt="" fallback={name.trim().slice(0,1).toUpperCase()} sizes="(max-width:760px) 74px, 115px"/>:<Image src={logo} alt="" width={64} height={64} unoptimized={!logo.startsWith("https://res.cloudinary.com/")}/>:name.trim().slice(0,1).toUpperCase()}</div>
      <div className="wzp-store-identity">
        <h1>{name}</h1>
        {boutique&&category&&<p className="shop-category">{category}</p>}
        <p className="wzp-store-location">{boutique&&where&&<SpaceIcon name="pin"/>}{[individual?category:null,where,individual?null:type].filter(Boolean).join(" · ")}</p>
        <WenzeStoreRating locale={l}/>
      </div>
      <div className="wzp-buyer-actions">
        {boutique&&<WenzeRelation locale={l} kind="wenze_store" reference={s.public_ref} follow shopLabel/>}
        <WenzeRelation locale={l} kind="wenze_store" reference={s.public_ref} iconOnly shopLabel={boutique}/>
        {contact&&
          <a className="shop-contact" href={contact} target="_blank" rel="noreferrer" aria-label={{fr:"Contacter sur WhatsApp",en:"Contact via WhatsApp",ln:"Sololá na WhatsApp",sw:"Wasiliana kwa WhatsApp"}[l]}>
            <SpaceIcon name="messages"/><span>{{fr:"Contacter",en:"Contact",ln:"Sololá",sw:"Wasiliana"}[l]}</span>
          </a>}
        <WenzeShareAction locale={l} title={name} url={storePath(l,s)} iconOnly/>
        <details className="wzp-store-menu">
          <summary aria-label={detail.actions}><span aria-hidden="true">•••</span></summary>
          <div><WenzeShopReport locale={l} shop={{reference:s.public_ref,name:individual?sharedProfileCopy[l].seller:name}}/></div>
        </details>
      </div>
    </header>
    <div className="wzp-shop-navigation">
      <nav aria-label={detail.inShop}>
        <a href="#products" aria-label={boutique?`${new Intl.NumberFormat(l).format(count)} ${shown}`:undefined}>{t.products}{boutique&&<span className="shop-count">{new Intl.NumberFormat(l).format(count)}</span>}</a>
        {!boutique&&hasAbout&&<a href="#about">{detail.about}</a>}
        <a href="#reviews">{boutique&&l==="fr"?"Avis":detail.reviews}</a>
        {boutique&&hasAbout&&<a href="#about">{detail.about}</a>}
      </nav>
    </div>
    <section id="products" aria-label={t.products} className="wzp-catalog">
      {(!boutique||count>1)&&<div className="wzp-section-title">{boutique&&<form className="shop-query" role="search" action={marketplacePath(l,"/shida/wenze/catalog")}>
        <input type="hidden" name="store" value={s.public_ref}/>
        <button aria-label={t.search}><SpaceIcon name="search"/></button>
        <input type="search" name="query" maxLength={120} aria-label={detail.inShop} placeholder={detail.inShop}/>
      </form>}{!boutique&&count>0&&<span>{new Intl.NumberFormat(l).format(count)} {shown}</span>}{count>1&&<Link className="wzp-store-filter" href={catalog}><SpaceIcon name="filters"/>{detail.filter}</Link>}</div>}
      {count>0?<>
        <div className="marketplace-grid wenze-product-grid">{s.products.map(p=><ProductCard key={p.public_ref} p={p} l={l} store={s} ownStore solo={boutique&&count===1}/>)}</div>
      </>:<div className="wenze-empty-products"><p>{t.noProducts}</p></div>}
    </section>
    {hasAbout&&<section id="about" className="wzp-about" aria-labelledby="wenze-about">
      <div className="wzp-about-story">
        <h2 id="wenze-about">{individual?quickSellCopy[l].individual:u.shopInfo}</h2>
        {s.description&&<p className="wzp-story-copy">{s.description}</p>}
        <dl className="marketplace-property-details">
          {category&&<div><dt>{detail.categoryLabel}</dt><dd>{category}</dd></div>}
          {!hasLocation&&where&&<div><dt>{detail.locationLabel}</dt><dd>{where}</dd></div>}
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
        {paymentMethods.length>0&&<WenzePaymentSummary locale={l} fulfillment={s.fulfillment} cashFlow={false} heading={detail.payment} directNotice/>}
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
  const publicPage=genuine(p)&&(!p.store||genuine(p.store))&&!await testMarketplaceToken().catch(()=>true);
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
    {publicPage&&<Schema data={productOffer(p,productPath(l,p))}/>}
    <MarketplaceBreadcrumb structured={publicPage} label={detail.bread} items={[{label:"Wenze",href:marketplacePath(l,"/shida/wenze")},...(sellerCrumb?[sellerCrumb]:[]),{label:p.name}]}/>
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
        {p.fulfillment.methods.length>0&&<div className="wzp-product-delivery"><strong>{p.fulfillment.methods.includes('delivery')&& !p.fulfillment.methods.includes('pickup')?({en:'Delivery',fr:'Livraison',ln:'Komema',sw:'Uwasilishaji'})[l]:t.fulfillment}</strong><WenzeFulfillmentInfo fulfillment={p.fulfillment} locale={l} city={store?.city??null} compact/><WenzeDeliveryAreas fulfillment={p.fulfillment} locale={l} city={store?.city??null}/></div>}
        <WenzeProductFacts product={p} locale={l} showOptions={!p.has_variants}/>
        {p.description&&<div className="wzp-product-details"><details open><summary>{detail.description}</summary><p>{p.description}</p></details></div>}
        {!individual&&<BusinessContact url={p.business_contact_url} l={l}/>}
        {store&&<WenzeBuyerSafety locale={l} shops={[{reference:store.public_ref,name:individual?sharedProfileCopy[l].seller:store.name}]} compact directPayment={directEligible||Boolean(p.fulfillment.accepted_payment_methods?.length)}/>}
        {individual&&profile&&<PublicWenzeProfileReport locale={l} value={profile} source={{kind:"wenze_product",reference:p.public_ref}}/>}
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
export function wenzeMetadata(l:Locale,path="/shida/wenze",title:string=searchTitle(l,"wenze")):Metadata{return{title,description:copy[l].intro,alternates:alternatives(l,path),openGraph:{title,description:copy[l].intro,url:marketplacePath(l,path)}}}
export async function wenzeStoreMetadata(l:Locale,id:string):Promise<Metadata>{
  try{
    const store=await getWenzeStore(id);
    const canonical=storePath(l,store);
    const individual=store.selling_mode==="individual";
    const title=`${individual?quickSellCopy[l].individual:store.name} | Wenze by SHIDA`;
    const description=publicSummary(individual?quickSellCopy[l].individual:store.name,store.description||copy[l].intro);
    const image=!individual&&(safePublicImageUrl(store.cover_image?.url)||safePublicImageUrl(store.profile_image?.url));
    return {title,description,robots:{index:!individual&&genuine(store),follow:true},alternates:alternatives(l,canonical),openGraph:{title,description,url:canonical,
      images:image?[{url:image,alt:store.name}]:undefined}};
  }catch{return {title:"Wenze",robots:{index:false,follow:false}};}
}
export async function wenzeProductMetadata(l:Locale,id:string):Promise<Metadata>{try{const p=await getWenzeProduct(id),fallback=marketplacePath(l,`/shida/wenze/${l==="fr"?"produits":"products"}/${encodeURIComponent(p.slug||p.public_ref)}`),canonical=productPath(l,p)||fallback,title=`${p.name}${p.store?` | ${p.store.selling_mode==="individual"?quickSellCopy[l].individual:p.store.name}`:""}`,description=publicSummary(p.name,p.description||copy[l].intro),image=p.images.map(i=>safePublicImageUrl(i.url)).find(Boolean);return{title,description,robots:{index:genuine(p)&&(!p.store||genuine(p.store)),follow:true},alternates:alternatives(l,canonical),openGraph:{title,description,url:canonical,images:image?[{url:image,alt:p.name}]:undefined}}}catch{return{title:"Wenze",robots:{index:false,follow:false}}}}
export async function sellerMetadata(l:Locale,id:string,cursor?:string|string[]):Promise<Metadata>{
  if(cursor!==undefined)return {robots:{index:false,follow:true}};
  try {
    const {profile,items}=await getWenzeSeller(id,undefined);
    const path="/shida/wenze/sellers/"+encodeURIComponent(profile.profile_ref);
    const title=publicSummary(profile.display_name,sharedProfileCopy[l].seller,"Wenze");
    const description=publicSummary(title,items.slice(0,3).map(item=>item.name).join(", "));
    const base=wenzeMetadata(l,path,title);
    return {...base,description,openGraph:{...base.openGraph,description},
      robots:{index:items.length>0,follow:true}};
  }catch{return {robots:{index:false,follow:false}};}
}

export async function WenzeSellerPage({l,id,cursor}:{l:Locale;id:string;cursor?:string|string[]}) {
  if(cursor!==undefined&&(typeof cursor!=="string"||!cursor||cursor.length>512))notFound();
  let seller;
  try { seller=await getWenzeSeller(id,cursor); }
  catch(error){if(error instanceof ShidaApiError&&error.kind==="not-found")notFound();}
  if(!seller)return <MarketplaceState>{publicCopy[l].unavailable}</MarketplaceState>;
  const {profile,items,next_cursor}=seller, t=sharedProfileCopy[l];
  return <WenzeBuyerProvider locale={l}><div className="wenze-public wzp-boutique wzp-seller-page container">
    <p className="wzp-seller-back"><Link href={marketplacePath(l,"/shida/wenze")} aria-label={t.back}>← Wenze</Link></p>
    <header className="wzp-seller-heading">
      <div className="wzp-store-identity">
        <SharedProfileIdentity value={profile} locale={l} fallback={t.seller} expanded showName={false}/>
        <div><h1>{profile.display_name}</h1><p>{t.seller}</p></div>
      </div>
      <WenzeSellerActions locale={l} profile={profile}/>
    </header>
    <WenzeSellerArticles locale={l} profile={id} initialItems={items} initialCursor={next_cursor}/>
  </div></WenzeBuyerProvider>;
}

export {ProductCard,StoreCard,wenzePrice,wenzeStoreTypeLabel};

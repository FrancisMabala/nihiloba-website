"use client";

import {copy,label,productPath,storePath,wenzeStoreTypeLabel,wenzePrice,cardLocation,proposalTerms} from "./wenze-card-data";
import {SharedProfileIdentity} from './shared-public-profile';
import {wenzeSellerPath} from '../../lib/shared-public-profile';
import {sharedProfileCopy} from '../../lib/shared-public-profile-copy';
import {advertisedPriceCapability} from '../../lib/wenze-advertised-price';
import {quickSellCopy} from '../../lib/quick-sell-copy';
import {marketplaceDiscoveryCopy} from '../../lib/marketplace-discovery-copy';
import Image from 'next/image';
import {SpaceIcon} from './account-space-icon';
import Link from 'next/link';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import {safePublicActionUrl,safePublicImageUrl} from '../../lib/safe-public-url';
import type {WenzeProduct,WenzeStore,WenzeStoreSummary} from '../../types/shida-public';
import {MarketplaceImage} from './marketplace-image';
import {WenzeCartActions} from './wenze-cart-actions';
import {WenzeRelation} from './wenze-buyer';
export function WenzeProductSeller({p,l,expanded=false}:{p:WenzeProduct;l:Locale;expanded?:boolean}) {
  if(!p.store)return null;
  if(p.store.selling_mode!=="individual")return <Link className="wzp-product-seller" href={storePath(l,p.store)}>
    {expanded&&<span className="wzp-product-seller-avatar">{safePublicImageUrl(p.store.profile_image?.url)?<Image src={safePublicImageUrl(p.store.profile_image?.url)!} alt="" width={34} height={34}/>:<span aria-hidden="true">{p.store.name.trim().charAt(0).toUpperCase()}</span>}</span>}
    {expanded&&<span>{({fr:"Vendu par",en:"Sold by",ln:"Motɛki",sw:"Muuzaji"})[l]} </span>}{p.store.name}
  </Link>;
  const copy=sharedProfileCopy[l],profile=p.seller_profile;
  const identity=<SharedProfileIdentity value={profile} locale={l} fallback={copy.seller} expanded={expanded}/>;
  if(!profile)return <span className="wzp-product-seller">{identity}</span>;
  const href=wenzeSellerPath(l,profile.profile_ref);
  return <Link className={`wzp-product-seller${expanded?' wzp-seller-identity-link':''}`} href={href}
    aria-label={`${profile.display_name} · ${copy.viewSeller}`}>
    {identity}{expanded&&<span className="wzp-seller-chevron" aria-hidden="true">›</span>}
  </Link>;
}

export function ProductCard({p,l,store,detailOnly=false,ownStore=false}:{p:WenzeProduct;l:Locale;store?:WenzeStoreSummary;detailOnly?:boolean;ownStore?:boolean}){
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
            :null}
      </div>}
    </div>
  </article>;
}
export function StoreCard({s,l}:{s:WenzeStore;l:Locale}) {
 const t=copy[l],where=cardLocation(s),href=storePath(l,s),image=safePublicImageUrl(s.profile_image?.url);
 return <article className="marketplace-card wenze-store-card">
  <div className="wzp-store-heart"><WenzeRelation locale={l} kind="wenze_store" reference={s.public_ref} iconOnly/></div>
  <Link className="wzp-shop-mark" href={href} aria-label={`${t.details}: ${s.selling_mode==="individual"?quickSellCopy[l].individual:s.name}`}>{image?<Image src={image} alt={s.profile_image?.alt||s.name} width={88} height={88}/>:<span aria-hidden="true"><SpaceIcon name="shop"/></span>}<span className="wzp-shop-category">{label(s.category,l)||"Wenze"}</span></Link>
  <div className="marketplace-card-body"><p className="wenze-store-type">{s.selling_mode==="individual"?quickSellCopy[l].individual:wenzeStoreTypeLabel(s.store_type,l)}</p><h2><Link href={href}>{s.selling_mode==="individual"?quickSellCopy[l].individual:s.name}</Link></h2>{where&&<p className="marketplace-location">{where}</p>}</div>
 </article>;
}

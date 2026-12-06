import {compactMarketplaceCopy} from "../../lib/compact-marketplace-copy";
import {MarketplaceSearchSubmit} from "./marketplace-search-submit";
import {MarketplaceWelcome} from "./marketplace-welcome";
import {WenzeSellingInvitations} from "./wenze-selling-invitations";
import {ActiveSearchFilters} from './active-search-filters';
import {marketplaceDiscoveryCopy} from "../../lib/marketplace-discovery-copy";
import {WenzeDiscoveryHero,WenzePublicTabs,wenzeRefinementCopy} from "./wenze-discovery-hero";
import productCategories from "../../lib/wenze-product-categories.json";
import Link from "next/link";
import type {ReactNode} from "react";
import type { ServiceLocale as Locale } from "../../lib/services-i18n";
import { parseWenzeDiscovery, wenzeDiscoveryQuery } from "../../lib/wenze-discovery";
import { getWenzeDiscovery, getWenzeProducts } from "../../services/shida/public-client";
import { marketplacePath } from "./marketplace";
import { ProductCard, StoreCard } from "./wenze";
import { WenzeBuyerProvider } from "./wenze-buyer";
import {WenzeProductsLoadMore} from "./wenze-products-load-more";
import {WenzeCatalogForm} from './wenze-catalog-form';
import {WenzeOrganicRotation} from './wenze-organic-rotation';

const organicCopy={
  en:{nearby:"Near you",recent:"New arrivals",shops:"Shops to discover",discover:"Products to discover",all:"All products",browseShops:"All shops",sort:"Sort",newest:"New arrivals",rotation:"Discover",priceLow:"Price: low to high",priceHigh:"Price: high to low",chooseCurrency:"Choose a currency to sort by price"},
  fr:{nearby:"Près de chez vous",recent:"Nouveautés",shops:"Boutiques à découvrir",discover:"Produits à découvrir",all:"Tous les produits",browseShops:"Toutes les boutiques",sort:"Trier",newest:"Nouveautés",rotation:"À découvrir",priceLow:"Prix croissant",priceHigh:"Prix décroissant",chooseCurrency:"Choisissez une devise pour trier par prix"},
  ln:{nearby:"Pene na yo",recent:"Biloko ya sika",shops:"Baboutique ya kotala",discover:"Biloko ya kotala",all:"Biloko nyonso",browseShops:"Baboutique nyonso",sort:"Molɔngɔ",newest:"Biloko ya sika",rotation:"Tala biloko",priceLow:"Ntalo: moke liboso",priceHigh:"Ntalo: monene liboso",chooseCurrency:"Pona mbongo mpo na kotala ntalo"},
  sw:{nearby:"Karibu nawe",recent:"Bidhaa mpya",shops:"Gundua maduka",discover:"Bidhaa za kugundua",all:"Bidhaa zote",browseShops:"Maduka yote",sort:"Panga",newest:"Bidhaa mpya",rotation:"Gundua",priceLow:"Bei: chini kwanza",priceHigh:"Bei: juu kwanza",chooseCurrency:"Chagua sarafu kupanga kwa bei"},
} as const;
const sellerFilterCopy={
  en:{price:"Price type",fixed:"Fixed price",negotiable:"Negotiable",seller:"Seller type",individual:"Individual",shop:"Shop"},
  fr:{price:"Type de prix",fixed:"Prix fixe",negotiable:"Négociable",seller:"Type de vendeur",individual:"Particulier",shop:"Boutique"},
  ln:{price:"Lolenge ya ntalo",fixed:"Ntalo ekatami",negotiable:"Ntalo ya kosolola",seller:"Lolenge ya moteki",individual:"Moto moko",shop:"Boutique"},
  sw:{price:"Aina ya bei",fixed:"Bei maalumu",negotiable:"Inajadiliwa",seller:"Aina ya muuzaji",individual:"Mtu binafsi",shop:"Duka"},
} as const;

function DiscoverySection({id,title,href,linkLabel,children}:{
  id:string;title:string;href?:string;linkLabel?:string;children:ReactNode;
}) {
  return <section className="wz-organic-section" aria-labelledby={id}>
    <div className="wz-organic-heading">
      <h2 id={id} className="wz-products-heading">{title}</h2>
      {href&&linkLabel&&<Link href={href}>{linkLabel}</Link>}
    </div>
    {children}
  </section>;
}

export async function WenzeCatalog({locale,raw,landing=false}:{
  locale:Locale;raw:Record<string,string|string[]|undefined>;landing?:boolean;
}) {
  const t=marketplaceDiscoveryCopy[locale],r=wenzeRefinementCopy[locale],search=parseWenzeDiscovery(raw);
  const selected=productCategories.find(row=>row.code===search.category);
  const parent=selected?.parent||selected?.code;
  const roots=productCategories.filter(row=>!row.parent),children=productCategories.filter(row=>row.parent===parent);
  const categories=Object.fromEntries(productCategories.map(row=>[row.code,row.labels[locale]]));
  const root=marketplacePath(locale,landing?"/shida/wenze":"/shida/wenze/catalog");
  function categoryHref(category?:string) {
    const query=wenzeDiscoveryQuery({...search,category,rotation_window:undefined,rotation_ceiling:undefined},null);
    return query?`${root}?${query}`:root;
  }
  const query=wenzeDiscoveryQuery(search);
  const explicitSort=Boolean(search.sort&&!(search.sort==='discover'&&search.rotation_window&&search.rotation_ceiling));
  const filtered=Boolean(wenzeDiscoveryQuery({...search,sort:undefined,rotation_window:undefined,rotation_ceiling:undefined},null))||explicitSort||Boolean(search.cursor);
  const organic=!filtered?await getWenzeDiscovery().catch(()=>null):null;
  const newProducts=organic?.new_products.filter(product=>Boolean(product.published_at))??[];
  const recentRefs=new Set(newProducts.map(product=>product.public_ref));
  const discoverProducts=organic?.discover_products.filter(product=>!recentRefs.has(product.public_ref))??[];
  const shops=organic?.discover_stores??[];
  const hasOrganicContent=Boolean(newProducts.length||discoverProducts.length||shops.length);
  const discovery=organicCopy[locale];
  const sellerFilters=sellerFilterCopy[locale];
  const catalogPath=marketplacePath(locale,"/shida/wenze/catalog");
  const shopsPath=marketplacePath(locale,"/shida/wenze")+"?view=shops";
  const productSearch=!landing&&!filtered?{...search,sort:'discover'}:search;
  const data=landing&&hasOrganicContent?null:await getWenzeProducts(productSearch,!landing&&!filtered?8:20).catch(()=>null);
  const city=search.city?.normalize("NFC").toLowerCase();
  const nearby=city&&/\p{L}.*\p{L}/u.test(city)&&!wenzeDiscoveryQuery({...search,city:undefined})&&
    (data?.items.length??0)>=2&&data?.items.every(product=>product.store?.city?.trim().normalize("NFC").toLowerCase()===city);
  const welcome=!!data&&!data.items.length&&!query;
  const select=(name:keyof typeof search,title:string,options:Record<string,string>)=><label><span>{title}</span><select name={name} defaultValue={name==="availability"&&search.availability==="available"?"":search[name]||""}><option value="">{name==="availability"?t.available:t.all}</option>{Object.entries(options).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>;
  return <WenzeBuyerProvider locale={locale}><div className="marketplace-public"><div className="wenze-public container wzp-discovery">

    {!filtered&&<WenzeOrganicRotation/>}
    <WenzeDiscoveryHero locale={locale}/>
    <WenzePublicTabs locale={locale}/>
    <WenzeCatalogForm locale={locale}>
      {search.store&&<input type="hidden" name="store" value={search.store}/>}
      <div className="mp-search-primary">
        <label><span>{t.productSearch}</span><input name="query" type="search" placeholder={t.productSearch} defaultValue={search.query}/></label>
        <label><span>{t.city}</span><input name="city" placeholder={t.city} defaultValue={search.city}/></label>
        <MarketplaceSearchSubmit label={t.search}/>
      </div>
      {search.category&&<input type="hidden" name="category" value={search.category}/>}
      <details>
        <summary>{compactMarketplaceCopy[locale].filters}</summary>
        <div className="marketplace-filter-grid">
        {select("condition",t.condition,{new:t.new,like_new:t.like_new,used:t.used,other:t.other})}

          {select("price_type",sellerFilters.price,{fixed:sellerFilters.fixed,negotiable:sellerFilters.negotiable})}
          {select("seller_type",sellerFilters.seller,{individual:sellerFilters.individual,shop:sellerFilters.shop})}
          {select("availability",t.availability,{in_stock:t.in_stock,sold_out:t.sold_out})}
          <label><span>{t.area}</span><input name="area" defaultValue={search.area}/></label>
        </div>
        <details className="wzp-variant-filters" open={Boolean(search.variant_type||search.variant_option)}>
          <summary>{t.variant}</summary>
          <div className="marketplace-filter-grid">
            {select("variant_type",t.variant,{size:t.size,shoe_size:t.shoe_size,storage:t.storage,volume:t.volume,option:t.other})}
            <label><span>{t.option}</span><input name="variant_option" maxLength={80} placeholder="M, 42, 128 GB…" defaultValue={search.variant_option}/></label>
          </div>
        </details>
        <details className="wzp-price-filters" open={Boolean(search.currency||search.min_price||search.max_price||explicitSort)}>
          <summary>{discovery.sort}</summary>
          <div className="marketplace-filter-grid">
            <label><span>{discovery.sort}</span><select name="sort" defaultValue={search.sort||""}>
              <option value="">{discovery.rotation}</option><option value="newest">{discovery.newest}</option>
              <option value="price_asc">{discovery.priceLow}</option><option value="price_desc">{discovery.priceHigh}</option>
            </select></label>
            {select("currency",t.currency,{CDF:"CDF",USD:"USD"})}
            <label><span>{t.min}</span><input name="min_price" type="number" min="0" step="0.01" defaultValue={search.min_price}/></label>
            <label><span>{t.max}</span><input name="max_price" type="number" min="0" step="0.01" defaultValue={search.max_price}/></label>
          </div>
        </details>
        <button className="button button-secondary" type="submit">{t.search}</button>
      </details>
    </WenzeCatalogForm>
    <ActiveSearchFilters locale={locale} path={root} query={query} labels={{query:t.productSearch,city:t.city,category:t.category,condition:t.condition,currency:t.currency,min_price:t.min,max_price:t.max,price_type:sellerFilters.price,seller_type:sellerFilters.seller,availability:t.availability,variant_type:t.variant,variant_option:t.option,area:t.area}} values={{category:categories,condition:{new:t.new,like_new:t.like_new,used:t.used,other:t.other},price_type:{fixed:sellerFilters.fixed,negotiable:sellerFilters.negotiable},seller_type:{individual:sellerFilters.individual,shop:sellerFilters.shop},availability:{available:t.available,in_stock:t.in_stock,sold_out:t.sold_out},variant_type:{size:t.size,shoe_size:t.shoe_size,storage:t.storage,volume:t.volume,option:t.other}}}/>
    <section className="wz-category-browser" aria-label={t.category}>
      <nav className="mp-chips" aria-label={t.category}>
        <Link href={categoryHref()} aria-current={!search.category?"page":undefined}>{t.all}</Link>
        {roots.slice(0,7).map(row=><Link key={row.code} href={categoryHref(row.code)}
          aria-current={parent===row.code?"page":undefined}>{row.labels[locale]}</Link>)}
      </nav>
      <details>
        <summary>{r.categories}</summary>
        <div className="wz-all-categories">{roots.map(row=><div key={row.code}>
          <Link href={categoryHref(row.code)}>{row.labels[locale]}</Link>
          {productCategories.filter(child=>child.parent===row.code).map(child=><Link key={child.code}
            href={categoryHref(child.code)}>{child.labels[locale]}</Link>)}
        </div>)}</div>
      </details>
      {children.length>0&&<nav className="mp-chips wz-subcategories" aria-label={selected?.labels[locale]}>
        {children.map(row=><Link key={row.code} href={categoryHref(row.code)}
          aria-current={search.category===row.code?"page":undefined}>{row.labels[locale]}</Link>)}
      </nav>}
    </section>
    {newProducts.length>0&&<DiscoverySection id="wenze-new-products" title={discovery.recent} href={catalogPath} linkLabel={landing?discovery.all:undefined}>
      <div className="marketplace-grid wenze-product-grid">{newProducts.map(p=><ProductCard key={p.public_ref} p={p} l={locale} detailOnly/>)}</div>
    </DiscoverySection>}
    {landing&&shops.length>0&&<DiscoverySection id="wenze-discover-shops" title={discovery.shops} href={shopsPath} linkLabel={discovery.browseShops}>
      <div className="marketplace-grid wenze-store-grid">{shops.map(s=><StoreCard key={s.public_ref} s={s} l={locale}/>)}</div>
    </DiscoverySection>}
    {landing&&!newProducts.length&&!shops.length&&discoverProducts.length>0&&<DiscoverySection id="wenze-discover-products" title={discovery.discover} href={catalogPath} linkLabel={discovery.all}>
      <div className="marketplace-grid wenze-product-grid">{discoverProducts.map(p=><ProductCard key={p.public_ref} p={p} l={locale} detailOnly/>)}</div>
    </DiscoverySection>}
    {!landing&&!filtered&&Boolean(discoverProducts.length||data?.items.length)&&<DiscoverySection id="wenze-discover-products" title={discovery.discover}>
      {data?<WenzeProductsLoadMore key={query} initialItems={[...discoverProducts,...data.items].filter((product,index,items)=>!recentRefs.has(product.public_ref)&&items.findIndex(other=>other.public_ref===product.public_ref)===index)} initialCursor={data.next_cursor} search={productSearch} locale={locale}
        rotationWindow={data.rotation_window} rotationCeiling={data.rotation_ceiling} excludeRefs={[...recentRefs]}/>
        :<div className="marketplace-grid wenze-product-grid">{discoverProducts.map(p=><ProductCard key={p.public_ref} p={p} l={locale} detailOnly/>)}</div>}
    </DiscoverySection>}
    {(filtered||landing&&!hasOrganicContent)&&data&&data.items.length>0?<section aria-labelledby="wenze-catalog-products">
      <h2 id="wenze-catalog-products" className="wz-products-heading">{!landing?discovery.all:nearby?`${discovery.nearby} · ${search.city}`:filtered?t.products:r.discover}</h2>
      <WenzeProductsLoadMore key={query} initialItems={data.items} initialCursor={data.next_cursor} search={productSearch} locale={locale}
        rotationWindow={data.rotation_window} rotationCeiling={data.rotation_ceiling}/>
    </section>:!data&&!hasOrganicContent?<div role="alert" className="wz-results-state">
      <p>{t.failed}</p><Link className="button button-secondary" href={query?`${root}?${query}`:root}>{t.retry}</Link>
    </div>:welcome?<MarketplaceWelcome locale={locale} market="wenze"><WenzeSellingInvitations compact locale={locale}/></MarketplaceWelcome>
      :data?<div className="wz-results-state"><p>{t.empty}</p><Link href={root}>{t.clear}</Link></div>:null}
    {(hasOrganicContent||Boolean(data?.items.length))&&!filtered&&!search.cursor&&<WenzeSellingInvitations locale={locale}/>}
  </div></div></WenzeBuyerProvider>;
}

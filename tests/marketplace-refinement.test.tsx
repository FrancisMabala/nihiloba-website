import {afterEach,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {WenzeCatalog} from '../app/components/shida/wenze-catalog';
import {ProductCard} from '../app/components/shida/wenze';
import {MarketplaceBreadcrumb,MarketplaceSectionBreadcrumb} from '../app/components/shida/marketplace-primitives';
import categories from '../app/lib/wenze-product-categories.json';
import type {WenzeProduct,WenzeStoreSummary} from '../app/types/shida-public';
vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn()})}));
afterEach(()=>vi.unstubAllGlobals());
it('suppresses landing breadcrumbs while preserving contextual detail links',()=>{
 expect(renderToStaticMarkup(<MarketplaceSectionBreadcrumb locale="fr" current="Services"/>)).toBe('');
 const items=[{label:'Wenze',href:'/fr/shida/wenze'},{label:'Product'}];
 expect(renderToStaticMarkup(<MarketplaceBreadcrumb context="landing" label="Navigation" items={items}/>)).toBe('');
 expect(renderToStaticMarkup(<MarketplaceBreadcrumb label="Navigation" items={items}/>)).toContain('href="/fr/shida/wenze"');
});
it('uses accurate discovery wording and keeps child categories inside the collapsed category browser',async()=>{
 vi.stubGlobal('fetch',vi.fn(async(input:string)=>new Response(JSON.stringify(new URL(input).pathname.endsWith('/discovery')
  ?{new_products:[],discover_stores:[]}
  :{items:[],count:0,has_more:false,next_cursor:null}))));
 const html=renderToStaticMarkup(await WenzeCatalog({locale:'fr',raw:{},landing:true}));
 expect(html).toContain('Teka, somba, solola prix, nyonso na Wenze!');expect(html).toContain('Bienvenue sur Wenze !');expect(html).not.toContain('Produits populaires');expect(html).not.toContain('marketplace-breadcrumb');
 expect(html).toContain('Achetez, vendez et discutez des prix sur Wenze.');
 expect(html).not.toContain('id="saved-articles"');
 expect(html.match(/Disponible à commander/g)).toHaveLength(1);
 const categorySection=html.slice(html.indexOf('class="wz-category-browser"'));
 const primary=categorySection.slice(0,categorySection.indexOf('<details>'));
 for(const child of categories.filter(row=>row.parent))expect(primary).not.toContain(`category=${encodeURIComponent(child.code)}`);
 expect(categorySection).toContain('<summary>Catégories</summary>');
});

const product:WenzeProduct={
 public_ref:'WNP_CARD',slug:null,name:'Handmade coat',description:null,category:'fashion_clothing',
 condition:'used',price:'25',currency:'USD',price_negotiable:false,available_stock:0,
 has_variants:false,variant_type:null,variants:[],images:[],store:null,
 public_detail_url:'https://nihiloba.com/shida/wenze/products/WNP_CARD',buy_url:null,
 fulfillment:{methods:[],delivery:null},
};
const store:WenzeStoreSummary={
 public_ref:'WNZ_CARD',slug:null,name:'Atelier Fixture',description:null,category:null,
 country_code:null,city:null,area:null,commune:null,quartier:null,address:null,landmark:null,
 selling_mode:'shop',store_type:null,profile_image:null,business_contact_url:null,
 public_detail_url:'https://nihiloba.com/shida/wenze/WNZ_CARD',whatsapp_url:null,order_url:null,
 fulfillment:product.fulfillment,
};

it.each([
 ['en','Products'],
 ['fr','Produits'],
 ['ln','Biloko'],
 ['sw','Bidhaa'],
] as const)('keeps filtered results clear in %s',async(locale,heading)=>{
 const fetchProducts=vi.fn().mockResolvedValue(new Response(JSON.stringify({
   items:[product],count:1,has_more:false,next_cursor:null,
 })));
 vi.stubGlobal('fetch',fetchProducts);
 const html=renderToStaticMarkup(await WenzeCatalog({locale,raw:{query:'coat',availability:'sold_out'},landing:true}));
 expect(html).toContain(`class="wz-products-heading">${heading}</h2>`);
 expect(html).toContain('Handmade coat');
 expect(html).not.toContain('class="wzp-selling"');
 expect(fetchProducts).toHaveBeenCalledTimes(1);
});

it('uses only the organic feed for new products and boutiques and links to the complete catalogue',async()=>{
 const fetchFeed=vi.fn(async(input:string)=>{
   expect(new URL(input).pathname).toBe('/api/public/shida/wenze/discovery');
   return new Response(JSON.stringify({
   new_products:[{...product,store:{...store,selling_mode:'individual'},available_stock:null,published_at:'2026-11-25T10:00:00Z'}],
   discover_stores:[store],
   }));
 });
 vi.stubGlobal('fetch',fetchFeed);
 const html=renderToStaticMarkup(await WenzeCatalog({locale:'fr',raw:{},landing:true}));
 expect(html).toContain('Nouveautés');
 expect(html).toContain('aria-label="Handmade coat"');
 expect(html).not.toContain('Ajouter au panier');
 expect(html).toContain('Boutiques à découvrir');
 expect(html).toContain('Atelier Fixture');
 expect(html).toContain('href="/fr/shida/wenze/catalog">Tous les produits</a>');
 expect(html.match(/<article class="marketplace-card wenze-product-card[^\"]*">/g)).toHaveLength(1);
 expect(fetchFeed).toHaveBeenCalledTimes(1);
});

it('uses rotating organic discovery and a distinct progressive catalogue without duplicates',async()=>{
 const fresh={...product,public_ref:'WNP_FRESH',published_at:'2026-12-05T10:00:00Z'};
 const older={...product,public_ref:'WNP_OLDER',published_at:'2026-11-15T10:00:00Z'};
 const broader={...product,public_ref:'WNP_BROADER'};
 const calls:string[]=[];
 vi.stubGlobal('fetch',vi.fn(async(input:string)=>{
  const url=new URL(input);calls.push(url.pathname+url.search);
  return new Response(JSON.stringify(url.pathname.endsWith('/discovery')
   ?{new_products:[fresh],discover_products:[older],discover_stores:[store]}
   :{items:[fresh,older,broader],count:3,has_more:false,next_cursor:null,rotation_window:42,rotation_ceiling:'WNP_BROADER'}));
 }));
 const html=renderToStaticMarkup(await WenzeCatalog({locale:'fr',raw:{},landing:false}));
 expect(html).toContain('id="wenze-new-products"');
 expect(html).toContain('id="wenze-discover-products"');
 expect(html).not.toContain('id="wenze-discover-shops"');
 expect(html.match(/<article class="marketplace-card wenze-product-card[^"]*">/g)).toHaveLength(3);
 expect(calls[1]).toContain('sort=discover');
 expect(html).not.toContain('class="wzp-sort"');
});

it('shows older-only discovery once without a duplicate fallback catalogue',async()=>{
 const fetchFeed=vi.fn(async()=>new Response(JSON.stringify({new_products:[],discover_stores:[],
   discover_products:[{...product,published_at:'2026-11-25T10:00:00Z'}]})));
 vi.stubGlobal('fetch',fetchFeed);
 const html=renderToStaticMarkup(await WenzeCatalog({locale:'fr',raw:{},landing:true}));
 expect(html).toContain('Produits à découvrir');
 expect(html.match(/<article class="marketplace-card wenze-product-card[^\"]*">/g)).toHaveLength(1);
 expect(html).not.toContain('role="alert"');
 expect(fetchFeed).toHaveBeenCalledTimes(1);
});

it('falls back to the catalogue when the organic endpoint is unavailable',async()=>{
 const fetchCatalog=vi.fn(async(input:string)=>new URL(input).pathname.endsWith('/discovery')
   ?new Response(null,{status:404})
   :new Response(JSON.stringify({items:[product],count:1,has_more:false,next_cursor:null})));
 vi.stubGlobal('fetch',fetchCatalog);
 const html=renderToStaticMarkup(await WenzeCatalog({locale:'fr',raw:{},landing:true}));
 expect(html).toContain('Handmade coat');
 expect(html).not.toContain('id="wenze-new-products"');
 expect(html).not.toContain('id="wenze-discover-shops"');
 expect(fetchCatalog.mock.calls.map(([url])=>new URL(url).pathname)).toEqual([
   '/api/public/shida/wenze/discovery','/api/public/shida/wenze/products',
 ]);
});

it('shows confirmed stock, condition and boutique identity without repeating the category',()=>{
 const html=renderToStaticMarkup(<ProductCard p={product} l="en" store={store}/>);
 expect(html).toContain('25 USD');
 expect(html).toContain('Used · Fixed price · Sold out');
 expect(html).toContain('Atelier Fixture');
 expect(html).toContain('Image unavailable');
 expect(html).not.toContain('Fashion &amp; clothing');
 expect(html).not.toContain('Add to cart');
});

it('uses the public seller name and never substitutes the individual store label',()=>{
 const profileRef='PPR_'+'a'.repeat(32);
 const individual:WenzeProduct={...product,store:{...store,selling_mode:'individual',name:'Private fixture'},
  seller_profile:{profile_ref:profileRef,display_name:'Public fixture',avatar:null,public_city:null,
   introduction:null,member_since:null,verification:{}},
  available_stock:null,price_negotiable:true,individual_proposal_available:true,
 };
 const html=renderToStaticMarkup(<ProductCard p={individual} l="fr"/>);
 expect(html).toContain('Public fixture');
 expect(html).toContain('href="/fr/shida/wenze/sellers/'+profileRef+'"');
 expect(html).toContain('Prix négociable');
 expect(html).not.toContain('Private fixture');
 expect(html).not.toContain('Épuisé');
});
it('shows only the selected family of subcategories and retains search context',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[],count:0,has_more:false,next_cursor:null}))));
 const child=categories.find(row=>row.parent==='fashion_clothing')!;
 const html=renderToStaticMarkup(await WenzeCatalog({locale:'en',raw:{category:child.code,city:'Kinshasa',query:'shirt'},landing:true}));
 const sub=html.slice(html.indexOf('class="mp-chips wz-subcategories"')).split('</nav>')[0];
 expect(sub).toContain(`category=${encodeURIComponent(child.code)}`);expect(sub).toContain('city=Kinshasa');expect(sub).toContain('query=shirt');
 for(const other of categories.filter(row=>row.parent&&row.parent!=='fashion_clothing'))expect(sub).not.toContain(`category=${encodeURIComponent(other.code)}`);
});


it.each([undefined,false] as const)('requires explicit individual checkout eligibility (%s) on fixed-price cards',flag=>{
 const html=renderToStaticMarkup(<ProductCard p={{
   ...product,available_stock:2,store:{...store,selling_mode:'individual'},advertised_price_checkout_available:flag,
 }} l="en"/>);
 expect(html).toContain('aria-label="Handmade coat"');
 expect(html).not.toContain('Add to cart');
});

it.each([
 [{city:'Goma'},'Goma',true],
 [{city:'Goma',query:'coat'},'Goma',false],
 [{city:'Goma'},'Kinshasa',false],
] as const)('uses the nearby heading only for confirmed city-only results',async(raw,city,showNearby)=>{
 const fetchProducts=vi.fn().mockResolvedValue(new Response(JSON.stringify({
  items:[{...product,available_stock:1,store:{...store,city}},{...product,public_ref:'WNP_SECOND',available_stock:1,store:{...store,city}}],
  count:2,has_more:false,next_cursor:null,
 })));
 vi.stubGlobal('fetch',fetchProducts);
 const html=renderToStaticMarkup(await WenzeCatalog({locale:'fr',raw,landing:true}));
 expect(html.includes('Près de chez vous · Goma')).toBe(showNearby);
 expect(fetchProducts).toHaveBeenCalledTimes(1);
});

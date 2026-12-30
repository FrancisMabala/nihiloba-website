import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApartmentCard, ApartmentDetail, HotelCard, HotelDetail, HotelRoomCard } from "../app/components/shida/marketplace";
import { ApartmentFilters, ApartmentOwnerProfile, ApartmentPagination } from "../app/components/shida/apartment-marketplace";
import { resolveHotelRoomImages } from "../app/components/shida/hotel-room-images";
import { availabilityLabel, MarketplaceSectionBreadcrumb } from "../app/components/shida/marketplace-primitives";
import type { ApartmentCollection, ApartmentListing, HotelListing, PublicApartmentOwnerProfile, WenzeFulfillment, WenzeProduct } from "../app/types/shida-public";
import { ProductCard, WenzeCollection, WenzeProductPage, WenzeStorePage, wenzePrice, wenzeStoreMetadata } from "../app/components/shida/wenze";
import { WenzeDeliveryAreas, WenzeFulfillmentInfo } from "../app/components/shida/wenze-fulfillment";
import { variantPurchaseUrl, WENZE_VARIANT_CHIP_LIMIT, WenzeVariantSelector } from "../app/components/shida/wenze-variant-selector";
import WenzeStoreRoute from "../app/(default)/shida/wenze/[store]/page";
import WenzeProductRoute from "../app/(default)/shida/wenze/products/[product]/page";

const apartment: ApartmentListing = {
  public_ref: "APT-1", slug: "bright-flat", title: "Bright flat", city: "Kinshasa", area: null, commune: "Gombe",
  quartier: "Centre", rent: 500, currency: "USD", number_of_rooms: 2, description: "A public description",
  property_type: "apartment", availability_state: "available", images: [], owner: null, public_detail_url: "https://nihiloba.com/shida/appartements/bright-flat",
  visit_url: "https://wa.me/46769709059?text=visit",
};
const hotel: HotelListing = {
  public_ref: "HOT-1", slug: "hotel-one", name: "Hotel One", description: "A hotel", country_code: "CD", city: "Kinshasa",
  area: null, commune: "Gombe", quartier: null, address_line: "Public avenue", landmark: "Central square",
  room_types: [{ name: "Standard", price: 80, currency: "USD", rental_period: "night", capacity: 2, total_rooms: 4, image_reference: null, image_references: [], description: "Quiet room" }],
  public_detail_url: "https://nihiloba.com/shida/hotels/hotel-one", booking_url: "https://wa.me/46769709059?text=book",
};

it("loads separate bounded shop and category sections without repeating products",async()=>{
  const product={
    public_ref:"WNP-RELATED-SOURCE",name:"Fixture anchor",category:"fashion_clothing",
    price:"25",currency:"USD",price_negotiable:false,available_stock:1,variants:[],images:[],
    public_detail_url:"https://nihiloba.com/shida/wenze/products/WNP-RELATED-SOURCE",
    store:{public_ref:"WNZ-RELATED",name:"Fixture boutique",city:"Goma",public_detail_url:"https://nihiloba.com/shida/wenze/WNZ-RELATED"},
  };
  const item=(ref:string,name:string,stock=1)=>({...product,public_ref:ref,name,available_stock:stock,
    public_detail_url:"https://nihiloba.com/shida/wenze/products/"+ref});
  const fetchMock=vi.fn(async(input:string)=>{
    const url=new URL(input);
    if(!url.pathname.endsWith("/products"))return new Response(JSON.stringify(product));
    expect(url.searchParams.get("page_size")).toBe("5");
    if(url.searchParams.get("store")==="WNZ-RELATED")return new Response(JSON.stringify({
      items:[product,item("WNP-SAME","Same-shop fixture")],count:2,has_more:false,next_cursor:null,
    }));
    expect(url.searchParams.get("category")).toBe("fashion_clothing");
    expect(url.searchParams.get("city")).toBe("Goma");
    return new Response(JSON.stringify({items:[item("WNP-SAME","Same-shop fixture"),item("WNP-SECOND","Fixture jacket"),
      item("WNP-THIRD","Fixture sweater"),item("WNP-SECOND","Duplicate fixture"),item("WNP-FOURTH","Sold-out fixture",0)],
      count:5,has_more:false,next_cursor:null}));
  });
  vi.stubGlobal("fetch",fetchMock);
  const stream=await renderToReadableStream(await WenzeProductPage({l:"en",id:product.public_ref}));
  await stream.allReady;
  const html=await new Response(stream).text();
  expect(html).toContain("Fixture anchor");
  expect(fetchMock.mock.calls.map(([url])=>url)).toEqual([
    expect.stringContaining("/products/WNP-RELATED-SOURCE"),
    expect.stringContaining("category=fashion_clothing"),
    expect.stringContaining("store=WNZ-RELATED"),
  ]);
  expect(html).toContain('More from this shop');
  const sameSeller=html.slice(html.indexOf('aria-labelledby="wenze-more-seller"'),html.indexOf('aria-labelledby="wenze-related"'));
  expect(sameSeller).toContain('href="/shida/wenze/products/WNP-SAME"');
  expect(sameSeller).not.toContain('Add to cart');
  const related=html.slice(html.indexOf('aria-labelledby="wenze-related"'));
  expect(related).not.toContain("Same-shop fixture");
  expect(related).toContain("Related products");
  expect(related).toContain("Fixture jacket");
  expect(related).toContain("Fixture sweater");
  expect(related).not.toContain("Fixture anchor");
  expect(related).not.toContain("Duplicate fixture");
  expect(related).not.toContain("Sold-out fixture");
  expect(related).toContain('href="/shida/wenze/products/WNP-SECOND"');
  expect(related).not.toContain('Add to cart');
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it("renders only an approved boutique cover and leaves uncovered and individual headers compact",async()=>{
  const store={
    public_ref:"WNZ_COVER_FIXTURE",name:"Cover fixture",selling_mode:"shop",
    public_detail_url:"https://nihiloba.com/shida/wenze/WNZ_COVER_FIXTURE",
  };
  const approved={url:"https://res.cloudinary.com/dbrxpvmzp/image/upload/wenze/cover-fixture.jpg",alt:"Fixture product display"};
  const item={public_ref:"PRD_FIXTURE",name:"Article",price:"20",price_negotiable:false,currency:"USD",available_stock:10,images:[],store,public_detail_url:"https://nihiloba.com/shida/wenze/products/PRD_FIXTURE"};
  const mocked=vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,products:[item]})))
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,cover_image:approved})))
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,cover_image:{url:"https://invalid.example/private-cover.jpg",alt:"Unsafe cover"}})))
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,selling_mode:"individual",cover_image:approved})));
  vi.stubGlobal("fetch",mocked);
  const solo=renderToStaticMarkup(await WenzeStorePage({l:"fr",id:"solo-store-fixture"}));
  expect(solo).toContain('data-solo="true"');
  expect(solo).toContain('class="shop-count">1</span>');
  expect(solo).not.toContain('class="shop-query"');
  const covered=renderToStaticMarkup(await WenzeStorePage({l:"fr",id:"covered-store-fixture"}));
  expect(covered).toContain('class="wzp-public-store-cover"');
  expect(covered).toContain('alt="Fixture product display"');
  expect(covered).toContain('Suivre');
  expect(covered).toContain('Favoris');
  expect(covered).not.toContain('class="shop-query"');
  expect(covered).toContain('data-boutique="true"');
  for(const id of ["unsafe-cover-fixture","individual-cover-fixture"]){
    const markup=renderToStaticMarkup(await WenzeStorePage({l:"fr",id}));
    expect(markup).toContain("wzp-compact-store");
    if(id.startsWith("unsafe")){
      expect(markup).toContain('data-boutique="true"');
      expect(markup.indexOf('href="#reviews"')).toBeLessThan(markup.indexOf('href="#about"'));
    }else expect(markup).not.toContain('data-boutique');
    expect(markup).not.toContain("wzp-public-store-cover");
  }
});

it("uses the exact public individual seller endpoint for more articles",async()=>{
  const profile={profile_ref:"PPR_"+"a".repeat(32),display_name:"Public artist"};
  const product={public_ref:"WNP_OWN_CURRENT",name:"Current item",price_negotiable:false,images:[],
    public_detail_url:"https://nihiloba.com/shida/wenze/products/WNP_OWN_CURRENT",seller_profile:profile,
    store:{public_ref:"WNZ_PRIVATE_ALIAS",selling_mode:"individual",public_detail_url:"https://nihiloba.com/shida/wenze/WNZ_PRIVATE_ALIAS"},
  };
  const fetchMock=vi.fn(async(input:string)=>{
    const url=new URL(input);
    if(url.pathname.endsWith("/products/WNP_OWN_CURRENT"))return new Response(JSON.stringify(product));
    expect(url.pathname).toBe("/api/public/shida/wenze/sellers/"+profile.profile_ref);
    expect(url.searchParams.get("page_size")).toBe("20");
    return new Response(JSON.stringify({profile,items:[product,{...product,public_ref:"WNP_OTHER_ARTICLE",name:"Other article",
      public_detail_url:"https://nihiloba.com/shida/wenze/products/WNP_OTHER_ARTICLE"}],next_cursor:null}));
  });
  vi.stubGlobal("fetch",fetchMock);
  const stream=await renderToReadableStream(await WenzeProductPage({l:"en",id:product.public_ref}));
  await stream.allReady;
  const html=await new Response(stream).text();
  const more=html.slice(html.indexOf('aria-labelledby="wenze-more-seller"'));
  expect(more).toContain("More from this seller");
  expect(more).toContain("Other article");
  expect(more).not.toContain("Current item");
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
it("uses approved public cover and logo for sharing, omitting private and individual media",async()=>{
  const store={public_ref:"WNZ_OG",name:"OG fixture",public_detail_url:"https://nihiloba.com/shida/wenze/WNZ_OG"};
  const cover={url:"https://res.cloudinary.com/dbrxpvmzp/image/upload/wenze/cover.jpg",alt:null};
  const logo={url:"https://res.cloudinary.com/dbrxpvmzp/image/upload/wenze/logo.jpg",alt:null};
  vi.stubGlobal("fetch",vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,cover_image:cover,profile_image:logo})))
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,cover_image:{...cover,url:"https://bad.example/cover.jpg"},profile_image:logo})))
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,selling_mode:"individual",cover_image:cover,profile_image:logo})))
    .mockResolvedValueOnce(new Response(null,{status:404})));
  expect((await wenzeStoreMetadata("en","og-cover")).openGraph?.images).toEqual([{url:cover.url,alt:store.name}]);
  expect((await wenzeStoreMetadata("en","og-logo")).openGraph?.images).toEqual([{url:logo.url,alt:store.name}]);
  expect((await wenzeStoreMetadata("en","og-individual")).openGraph?.images).toBeUndefined();
  expect((await wenzeStoreMetadata("en","og-private")).robots).toEqual({index:false,follow:false});
});

it.each([["ln","Komema:"],["sw","Uwasilishaji:"]] as const)("localizes the fixed delivery fee in %s",(locale,label)=>{
  const html=renderToStaticMarkup(<WenzeFulfillmentInfo locale={locale} city={null} fulfillment={{
    methods:["delivery"],delivery:{fee_type:"fixed",fee:"12",currency:"USD",areas:[]},
  }}/>);
  expect(html).toContain(label+" 12 USD");
});

it("renders public opening hours only for physical boutiques and escapes optional policy text",async()=>{
  const store={public_ref:"WNZ_HOURS",name:"Hours fixture",
    public_detail_url:"https://nihiloba.com/shida/wenze/WNZ_HOURS",opening_hours:"  Mardi 09 h – 16 h\nJeudi 10 h – 15 h  ",
    return_exchange_terms:"  Apportez un reçu <original>.  ",store_type:"online_and_physical"};
  vi.stubGlobal("fetch",vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(store)))
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,store_type:"online_only"})))
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,selling_mode:"individual"})))
    .mockResolvedValueOnce(new Response(JSON.stringify({...store,opening_hours:" ",return_exchange_terms:null}))));
  const physical=renderToStaticMarkup(await WenzeStorePage({l:"fr",id:"shop-hours-physical"}));
  expect(physical).toContain("Horaires d’ouverture");
  expect(physical).toContain("Mardi 09 h – 16 h\nJeudi 10 h – 15 h");
  expect(physical).toContain("Retours et échanges");
  expect(physical).toContain("Apportez un reçu &lt;original&gt;.");
  const online=renderToStaticMarkup(await WenzeStorePage({l:"fr",id:"shop-hours-online"}));
  expect(online).not.toContain("Mardi 09 h");
  expect(online).toContain("Retours et échanges");
  for(const id of ["shop-hours-individual","shop-hours-blank"]){
    const html=renderToStaticMarkup(await WenzeStorePage({l:"fr",id}));
    expect(html).not.toContain("Horaires d’ouverture");
    expect(html).not.toContain("Retours et échanges");
  }
});

const owner = {
  public_ref: "AOP-1", slug: "bright-agency", public_name: "Bright Agency", city: "Kinshasa", area: "Gombe",
  active_listing_count: 2, public_detail_url: "https://nihiloba.com/shida/appartements/proprietaires/bright-agency",
};

afterEach(() => vi.unstubAllGlobals());

describe("marketplace presentation", () => {
  it("retains a distinct title and separates total rooms from bedrooms and locality",()=>{
    const card=renderToStaticMarkup(<ApartmentCard listing={{...apartment,number_of_rooms:1,area:"Conflicting area"}} locale="fr"/>);
    expect(card).toContain("Bright flat");
    expect(card).toContain("1 pièce");
    expect(card).not.toContain("1 chambre");
    expect(card).not.toContain("Conflicting area");
    expect(card.match(/500 USD/g)).toHaveLength(1);
  });

  it("keeps bedroom counts distinct, omits invented amenities and suppresses unavailable visits",()=>{
    const actual={...apartment,bedroom_count:1,number_of_rooms:2,amenities:{water:true,electricity:false},size_sqm:65};
    const html=renderToStaticMarkup(<ApartmentDetail listing={actual} locale="en"/>);
    expect(html).toContain('1 bedroom');expect(html).toContain('Total rooms : 2');
    expect(html).toContain('Water available');expect(html).not.toContain('Electricity');
    expect(html).toContain('to be confirmed');expect(html).not.toContain('verified owner');
    const unavailable=renderToStaticMarkup(<ApartmentDetail listing={{...actual,availability_state:'rented'}} locale="en"/>);
    expect(unavailable).not.toContain(apartment.visit_url!);
    const card=renderToStaticMarkup(<ApartmentCard listing={actual} locale="en"/>);
    expect(card).not.toContain(actual.description!);expect(card).toContain('1 bedroom');
  });

  it("omits redundant landing breadcrumbs in every locale",()=>{for(const locale of ["en","fr","ln","sw"] as const)expect(renderToStaticMarkup(<MarketplaceSectionBreadcrumb locale={locale} current="Wenze"/>)).toBe("");});
  it("normalizes embedded Wenze currency without duplicating it",()=>{expect(wenzePrice("150USD","USD")).toBe("150 USD");expect(wenzePrice("25","USD")).toBe("25 USD");expect(wenzePrice("30 USD","CDF")).toBe("30 USD")});
  it("localizes Wenze pickup, delivery fees, and served areas",()=>{const fulfillment:WenzeFulfillment={methods:["pickup","delivery"],delivery:{fee_type:"fixed",fee:"5000",currency:"CDF",areas:["Gombe","Lingwala"]}};const fr=renderToStaticMarkup(<WenzeFulfillmentInfo fulfillment={fulfillment} locale="fr" city="Kinshasa"/>),free=renderToStaticMarkup(<WenzeFulfillmentInfo fulfillment={{methods:["delivery"],delivery:{fee_type:"free",fee:"0",currency:"USD",areas:[]}}} locale="en" city="Goma"/>);expect(fr).toContain("Retrait en boutique");expect(fr).toContain("Livraison :");expect(fr).toContain("5");expect(fr).toContain("000 CDF");expect(fr).toContain("Communes desservies");expect(fr).toContain("Gombe");expect(free).toContain("Free delivery");expect(free).not.toContain("0 USD")});
  it("renders pickup-only and delivery-only fulfillment independently",()=>{const pickup=renderToStaticMarkup(<WenzeFulfillmentInfo fulfillment={{methods:["pickup"],delivery:null}} locale="en" city="Kinshasa"/>),delivery=renderToStaticMarkup(<WenzeFulfillmentInfo fulfillment={{methods:["delivery"],delivery:{fee_type:"fixed",fee:"12.5",currency:"USD",areas:["Centre"]}}} locale="en" city="Goma"/>);expect(pickup).toContain("Pickup available");expect(pickup).not.toContain("Delivery available");expect(delivery).toContain("Delivery: 12.5 USD");expect(delivery).not.toContain("Pickup available");expect(delivery).toContain("Delivery areas")});
  it("collapses a long delivery-area list with its actual count",()=>{const areas=Array.from({length:24},(_,index)=>`Zone ${index+1}`);const html=renderToStaticMarkup(<WenzeDeliveryAreas fulfillment={{methods:["delivery"],delivery:{fee_type:"free",fee:"0",currency:"CDF",areas}}} locale="fr" city="Kinshasa"/>);expect(html).toContain("24 communes desservies");expect(html).toContain("Voir les communes");expect(html).toContain("Zone 24")});
  it("selects the sole purchasable variant and requires a choice from multiple valid variants",()=>{
    const available={public_ref:"V1",label:"40",variant_type:"shoe_size",stock_quantity:2,available_stock:2,is_available:true,buy_url:"https://wa.me/variant-40"};
    const sold={...available,public_ref:"V2",label:"41",stock_quantity:0,available_stock:0,is_available:false,buy_url:"https://wa.me/variant-41"};
    const single=renderToStaticMarkup(<WenzeVariantSelector variants={[available,sold]} type="shoe_size" l="fr"/>);
    expect(single).toContain('aria-pressed="true">40');
    expect(single).toContain("https://wa.me/variant-40");
    expect(single).toContain("Épuisé");
    expect(single).not.toContain("Choisissez d’abord");
    const multiple=renderToStaticMarkup(<WenzeVariantSelector variants={[available,{...available,public_ref:"V3"}]} type="shoe_size" l="fr"/>);
    expect(multiple).not.toContain('aria-pressed="true"');
    expect(multiple).toContain("Choisissez d’abord");
    const unavailable=renderToStaticMarkup(<WenzeVariantSelector variants={[sold]} type="shoe_size" l="fr"/>);
    expect(unavailable).not.toContain("Choisissez d’abord");
    expect(unavailable).not.toContain("variant-41");
    expect(variantPurchaseUrl(sold)).toBeNull();
    expect(variantPurchaseUrl({...available,buy_url:"javascript:alert(1)"})).toBeNull();
    expect(WENZE_VARIANT_CHIP_LIMIT).toBe(8);
  });
  it("labels an actual colour choice without changing generic options",()=>{const variant={public_ref:'C1',label:'Noir',variant_type:'option',stock_quantity:1,available_stock:1,is_available:true,buy_url:null};const html=renderToStaticMarkup(<WenzeVariantSelector variants={[variant,{...variant,public_ref:'C2',label:'Bleu'}]} type="option" l="fr"/>);expect(html).toContain('<legend>Couleur</legend>');expect(renderToStaticMarkup(<WenzeVariantSelector variants={[{...variant,label:'XL'}]} type="option" l="fr"/>)).toContain('<legend>Option</legend>')});
  it("routes fixed-price cards through the shared cart and variant products through selection",()=>{const product:WenzeProduct={public_ref:"P1",slug:"shoe",name:"Shoe",description:null,category:"shoes_accessories",price:"20",currency:"USD",price_negotiable:false,available_stock:2,has_variants:false,variant_type:null,variants:[],images:[],public_detail_url:"https://nihiloba.com/shida/wenze/products/shoe",buy_url:"https://wa.me/simple-product",store:null,fulfillment:{methods:["pickup"],delivery:null}};const simple=renderToStaticMarkup(<ProductCard p={product} l="en"/>),variant=renderToStaticMarkup(<ProductCard p={{...product,has_variants:true,variant_type:"shoe_size",variants:[{public_ref:"V1",label:"42",variant_type:"shoe_size",stock_quantity:1,available_stock:1,is_available:true,buy_url:"https://wa.me/variant-42"}]}} l="fr"/>);expect(simple).toContain("Add to cart");expect(simple).not.toContain("Buy now");expect(simple).not.toContain("https://wa.me/simple-product");expect(variant).toContain("Shoe");expect(variant).toContain('href="/fr/shida/wenze/produits/shoe"');expect(variant).not.toContain("simple-product");expect(variant).not.toContain("variant-42")});
  it("renders multiline product descriptions alongside variants without leaking private fields",async()=>{const product={public_ref:"WNP-DESCRIPTION",slug:"described-dress",name:"Described dress",description:"Cotton fabric\nLimited edition",category:"fashion_clothing",price:"25",currency:"USD",price_negotiable:false,available_stock:3,has_variants:true,variant_type:"size",variants:[{public_ref:"WNV-M",label:"M",variant_type:"size",stock_quantity:2,available_stock:2,is_available:true,buy_url:"https://wa.me/variant-m"}],images:[],public_detail_url:"https://nihiloba.com/shida/wenze/products/described-dress",buy_url:null,fulfillment:{methods:["pickup"],delivery:null},store:{public_ref:"WNZ-MADO",slug:"mado",name:"Mado",description:null,category:"fashion_clothing",country_code:"CD",city:"Kinshasa",area:null,commune:"Lemba",quartier:null,address:null,landmark:null,public_detail_url:"https://nihiloba.com/shida/wenze/mado",whatsapp_url:null,fulfillment:{methods:["pickup"],delivery:null},seller_phone:"SENSITIVE_FIXTURE_NOT_PUBLIC",internal_id:42},buyer_address:"SENSITIVE_FIXTURE_NOT_PUBLIC"};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(product))));const html=renderToStaticMarkup(await WenzeProductPage({l:"en",id:"described-dress-render-test"}));expect(html).toContain("Cotton fabric\nLimited edition");expect(html).toContain("Size");expect(html).toContain("Sold by");expect(html).toContain("Mado");expect(html).not.toContain("seller_phone");expect(html).not.toContain("buyer_address");expect(html).not.toContain("SENSITIVE_FIXTURE_NOT_PUBLIC")});
  it("requires an independent explicit proposal flag and preserves the advertised-price option",async()=>{
    const product={public_ref:"WNP_proposal",name:"Negotiable item",slug:"negotiable-item",price:"40",currency:"USD",price_negotiable:true,available_stock:1,has_variants:false,variants:[],images:[],public_detail_url:"https://nihiloba.com/shida/wenze/products/negotiable-item",buy_url:"https://wa.me/legacy-proposal",fulfillment:{methods:["pickup"],delivery:null},store:{public_ref:"WNZ_proposal",name:"Synthetic seller",public_detail_url:"https://nihiloba.com/shida/wenze/synthetic-seller",selling_mode:"individual",fulfillment:{methods:["pickup"],delivery:null}}};
    const values=[
      {...product,advertised_price_checkout_available:true,individual_proposal_available:true},
      {...product,advertised_price_checkout_available:true},
      {...product,advertised_price_checkout_available:false,individual_proposal_available:true},
      {...product,advertised_price_checkout_available:true,individual_proposal_available:"true"},
      {...product,individual_proposal_available:true,store:{...product.store,selling_mode:"shop"}},
    ];
    const fetcher=vi.fn();
    for(const value of values)fetcher.mockResolvedValueOnce(new Response(JSON.stringify(value)));
    vi.stubGlobal("fetch",fetcher);
    const results=[];
    for(let index=0;index<values.length;index++)results.push(renderToStaticMarkup(await WenzeProductPage({l:"en",id:"synthetic-proposal-"+index})));
    expect(results[0]).toContain("Make an offer");
    expect(results[0]).toContain("Buy at the listed price");
    expect(results[0]).not.toContain("legacy-proposal");
    expect(results[1]).toContain("legacy-proposal");
    expect(results[1]).not.toContain("Make an offer");
    expect(results[2]).toContain("Make an offer");
    expect(results[2]).not.toContain("Buy at the listed price");
    expect(results[3]).not.toContain("Make an offer");
    expect(results[4]).not.toContain("Make an offer");
    expect(results[4]).toContain("legacy-proposal");
  });
  it("uses independent explicit article-inquiry capability without offering boutique chat",async()=>{
    const product={public_ref:"WNP_question",name:"Fixed-price item",slug:"fixed-question",price:"40",currency:"USD",price_negotiable:false,available_stock:1,has_variants:false,variants:[],images:[],public_detail_url:"https://nihiloba.com/shida/wenze/products/fixed-question",buy_url:null,fulfillment:{methods:["pickup"],delivery:null},store:{public_ref:"WNZ_question",name:"Synthetic seller",public_detail_url:"https://nihiloba.com/shida/wenze/synthetic-seller",selling_mode:"individual",fulfillment:{methods:["pickup"],delivery:null}}};
    const fetcher=vi.fn();
    for(const item of [{...product,individual_inquiry_available:true},{...product,individual_inquiry_available:"true"},{...product,individual_inquiry_available:true,store:{...product.store,selling_mode:"shop"}}])fetcher.mockResolvedValueOnce(new Response(JSON.stringify(item)));
    vi.stubGlobal("fetch",fetcher);
    const eligible=renderToStaticMarkup(await WenzeProductPage({l:"en",id:"inquiry-capability-eligible"}));
    expect(eligible).toContain("Ask a question");
    expect(eligible).toContain("Buy now");
    expect(eligible).not.toContain("Make an offer");
    expect(renderToStaticMarkup(await WenzeProductPage({l:"en",id:"inquiry-capability-skew"}))).not.toContain("Ask a question");
    expect(renderToStaticMarkup(await WenzeProductPage({l:"en",id:"inquiry-capability-boutique"}))).not.toContain("Ask a question");
  });
  it("omits an empty product description and never dumps it on a product card",async()=>{const product:WenzeProduct={public_ref:"WNP-NO-DESCRIPTION",slug:"plain-item",name:"Plain item",description:null,category:null,price:"10",currency:"USD",price_negotiable:false,available_stock:null,has_variants:false,variant_type:null,variants:[],images:[],public_detail_url:"https://nihiloba.com/shida/wenze/products/plain-item",buy_url:"https://wa.me/plain",fulfillment:{methods:["pickup"],delivery:null},store:null};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(product))));const detail=renderToStaticMarkup(await WenzeProductPage({l:"en",id:"plain-item-render-test"})),card=renderToStaticMarkup(<ProductCard p={{...product,description:"A very long seller description that belongs only on detail."}} l="en"/>);expect(detail).not.toContain("<h2>Description</h2>");expect(card).not.toContain("A very long seller description")});
  it("uses structured public locations for online-and-physical stores",async()=>{const base={public_ref:"WNZ-LOCATION",slug:"location-shop",name:"Location shop",description:"Public store",category:null,store_type:"online_and_physical",country_code:"CD",city:"Kinshasa",area:"Generic Zone",commune:"Lemba",quartier:"Mbanza",address:"Avenue 1",landmark:"Market",products:[],public_detail_url:"https://nihiloba.com/shida/wenze/location-shop",whatsapp_url:null,fulfillment:{methods:["pickup"],delivery:null},seller_phone:"PRIVATE_SELLER_PHONE_FIXTURE"};vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(base))).mockResolvedValueOnce(new Response(JSON.stringify({...base,public_ref:"WNZ-GOMA",slug:"goma-shop",city:"Goma",area:"Centre",commune:null,quartier:null,address:null,landmark:null}))));const kinshasa=renderToStaticMarkup(await WenzeStorePage({l:"fr",id:"kinshasa-location-render-test"})),goma=renderToStaticMarkup(await WenzeStorePage({l:"en",id:"goma-location-render-test"}));expect(kinshasa).toContain("Boutique en ligne et physique");expect(kinshasa).toContain("Lemba, Kinshasa");expect(kinshasa).toContain("Mbanza");expect(kinshasa).toContain("Avenue 1");expect(kinshasa).toContain("Market");expect(kinshasa).not.toContain("Generic Zone");expect(goma).toContain("Centre, Goma");expect(goma).toContain("Area");expect(goma).not.toContain("PRIVATE_SELLER_PHONE_FIXTURE")});
  it("puts an image-first product grid before detailed store information",async()=>{const product={public_ref:"WNP-SHOE",slug:"brown-shoe",name:"Brown moccasin",description:"A long product description that must stay off the store card.",category:"shoes_accessories",price:"200",currency:"USD",price_negotiable:false,available_stock:1,has_variants:false,variant_type:null,variants:[],images:[{url:"https://res.cloudinary.com/dbrxpvmzp/image/upload/wenze/shoe.jpg",alt:"Brown moccasin",display_order:1}],public_detail_url:"https://nihiloba.com/shida/wenze/products/brown-shoe",buy_url:"https://wa.me/exact-product",fulfillment:{methods:["pickup","delivery"],delivery:{fee_type:"fixed",fee:"5000",currency:"CDF",areas:["Limete","Lemba"]}}};const store={public_ref:"WNZ-SHOP",slug:"sapologie",name:"SAPOLOGIE",description:"Quality shoes for everyday wear.",category:"shoes_accessories",store_type:"online_and_physical",country_code:"CD",city:"Kinshasa",area:"Generic Zone",commune:"Lemba",quartier:"Mbanza",address:"Avenue 1",landmark:"Market",products:[product,{...product,public_ref:"WNP-SHOE-2",slug:"black-shoe",name:"Black moccasin",images:[],buy_url:"https://wa.me/exact-product-2"}],public_detail_url:"https://nihiloba.com/shida/wenze/sapologie",whatsapp_url:"https://wa.me/exact-store",fulfillment:{...product.fulfillment,accepted_payment_methods:["cash","mobile_money"]},seller_phone:"PRIVATE_SELLER_PHONE_FIXTURE",internal_id:77};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(store))));const html=renderToStaticMarkup(await WenzeStorePage({l:"en",id:"sapologie-commerce-layout-test"}));expect(html).toContain("SAPOLOGIE");expect(html).toContain("Online and physical shop");expect(html).toContain("Shoes &amp; accessories");expect(html).toContain("Lemba, Kinshasa");expect(html).toContain("Pickup available");expect(html).toContain("Delivery: 5,000 CDF");expect(html).toContain("Payment methods accepted by this shop");expect(html).toContain("Cash</li>");expect(html).toContain("Mobile Money</li>");expect(html).toContain('aria-label="Products"');expect(html).toContain('2 products');expect(html).not.toContain("marketplace-detail-hero");expect(html).toContain("Brown moccasin");expect(html).toContain("200 USD");expect(html).toContain("Fixed price");expect(html).toContain("1 available");expect(html).toContain("Add to cart");expect(html).not.toContain("https://wa.me/exact-product");expect(html).toContain("Image unavailable");expect(html).not.toContain("A long product description");expect(html).not.toContain("seller_phone");expect(html).not.toContain("internal_id");expect(html).not.toContain("PRIVATE_SELLER_PHONE_FIXTURE");expect(html.indexOf("Brown moccasin")).toBeLessThan(html.indexOf('id="about"'));expect(html.indexOf("Brown moccasin")).toBeLessThan(html.indexOf("Communes served"));expect(html).toContain("Limete");expect(html).not.toContain("https://wa.me/exact-store")});

  it("labels online-only stores and never presents their fields as a physical address",async()=>{const store={public_ref:"WNZ-ONLINE",slug:"online-shop",name:"Boutique Web",description:null,category:null,store_type:"online_only",country_code:"CD",city:"Kinshasa",area:"PRIVATE AREA",commune:"PRIVATE COMMUNE",quartier:"PRIVATE QUARTIER",address:"PRIVATE ADDRESS",landmark:"PRIVATE LANDMARK",products:[],public_detail_url:"https://nihiloba.com/shida/wenze/online-shop",whatsapp_url:"https://wa.me/123",order_url:"https://api.nihiloba.com/go/online-order",fulfillment:{methods:["delivery"],delivery:{fee_type:"free",fee:null,currency:null,areas:["Gombe"]}},owner_phone:"PRIVATE PHONE",owner_id:99};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(store))));const html=renderToStaticMarkup(await WenzeStorePage({l:"fr",id:"online-only-render-test"}));expect(html).toContain("Boutique en ligne");expect(html).toContain("Livraison gratuite");expect(html).toContain("Gombe");expect(html).not.toContain("https://api.nihiloba.com/go/online-order");for(const hidden of ["PRIVATE AREA","PRIVATE COMMUNE","PRIVATE QUARTIER","PRIVATE ADDRESS","PRIVATE LANDMARK","PRIVATE PHONE","owner_id","Carte","Itinéraire","Retrait"])expect(html).not.toContain(hidden)});

  it("presents online-only browse cards without physical-location wording",async()=>{const store={public_ref:"WNZ-ONLINE-CARD",slug:"online-card",name:"Online card",description:"Public description",category:null,store_type:"online_only",country_code:"CD",city:"Kinshasa",area:"Hidden area",commune:"Hidden commune",quartier:null,address:"Hidden address",landmark:null,public_detail_url:"https://nihiloba.com/shida/wenze/online-card",whatsapp_url:null,fulfillment:{methods:["delivery"],delivery:{fee_type:"free",fee:null,currency:null,areas:["Gombe"]}},owner_phone:"PRIVATE"};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[store],count:1}))));const html=renderToStaticMarkup(await WenzeCollection({l:"en",search:{view:"shops"}}));expect(html).toContain("Online shop");expect(html).toContain('href="/shida/wenze/online-card"');expect(html).not.toContain("Hidden area");expect(html).not.toContain("Hidden commune");expect(html).not.toContain("Hidden address");expect(html).not.toContain("PRIVATE")});

  it("uses a neutral label and hides address assumptions for legacy stores",async()=>{const store={public_ref:"WNZ-LEGACY-UI",slug:"legacy-ui",name:"Legacy shop",description:null,category:null,country_code:"CD",city:"Kinshasa",area:"Legacy area",commune:"Legacy commune",quartier:null,address:"Legacy address",landmark:null,products:[],public_detail_url:"https://nihiloba.com/shida/wenze/legacy-ui",whatsapp_url:null};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(store))));const html=renderToStaticMarkup(await WenzeStorePage({l:"en",id:"legacy-neutral-render-test"}));expect(html).toMatch(/<p class="wzp-store-location">.*Kinshasa · Shop<\/p>/);expect(html).not.toContain("Legacy area");expect(html).not.toContain("Legacy commune");expect(html).not.toContain("Legacy address");expect(html).not.toContain("Pickup available")});

  it("supports Wenze store and product route entry points with public references",async()=>{const store={public_ref:"WNZ_DIRECT_1",slug:"direct-store",name:"Direct store",description:null,category:null,store_type:"online_only",country_code:null,city:null,area:null,commune:null,quartier:null,address:null,landmark:null,products:[],public_detail_url:"https://nihiloba.com/shida/wenze/direct-store",whatsapp_url:null,fulfillment:{methods:[],delivery:null}};const product={public_ref:"WNP_DIRECT_1",slug:"direct-product",name:"Direct product",description:null,category:null,price:null,currency:null,price_negotiable:false,available_stock:null,has_variants:false,variant_type:null,variants:[],images:[],public_detail_url:"https://nihiloba.com/shida/wenze/products/direct-product",buy_url:null,store:null,fulfillment:{methods:[],delivery:null}};const fetchMock=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(store))).mockResolvedValueOnce(new Response(JSON.stringify(product)));vi.stubGlobal("fetch",fetchMock);const storeEntry=await WenzeStoreRoute({params:Promise.resolve({store:"WNZ_DIRECT_1"})}),productEntry=await WenzeProductRoute({params:Promise.resolve({product:"WNP_DIRECT_1"})});expect(storeEntry.props).toMatchObject({l:"en",id:"WNZ_DIRECT_1"});expect(productEntry.props).toMatchObject({l:"en",id:"WNP_DIRECT_1"});const storeHtml=renderToStaticMarkup(await WenzeStorePage({l:"en",id:"WNZ_DIRECT_1"})),productHtml=renderToStaticMarkup(await WenzeProductPage({l:"en",id:"WNP_DIRECT_1"}));expect(storeHtml).toContain("Direct store");expect(productHtml).toContain("Direct product");expect(fetchMock.mock.calls[0][0]).toContain("/wenze/stores/WNZ_DIRECT_1");expect(fetchMock.mock.calls[1][0]).toContain("/wenze/products/WNP_DIRECT_1")});
  it("shows long store descriptions in About and localizes an empty French shop",async()=>{const longDescription="Une description publique assez longue. ".repeat(12);const store={public_ref:"WNZ-EMPTY",slug:"boutique-vide",name:"Boutique vide",description:longDescription,category:"fashion_clothing",country_code:"CD",city:"Kinshasa",area:null,commune:"Gombe",quartier:null,address:null,landmark:null,products:[],public_detail_url:"https://nihiloba.com/fr/shida/wenze/boutique-vide",whatsapp_url:null,fulfillment:{methods:["pickup"],delivery:null}};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(store))));const html=renderToStaticMarkup(await WenzeStorePage({l:"fr",id:"empty-store-layout-test"}));expect(html).toContain("wzp-story-copy");expect(html).toContain("Une description publique assez longue.");expect(html).toContain("Produits");expect(html).toContain("Cette boutique n’a pas encore de produits disponibles.");expect(html).not.toContain("wenze-product-grid")});
  it("renders public apartment fields and canonical local detail link", () => {
    const html = renderToStaticMarkup(<ApartmentCard listing={apartment} locale="en"/>);
    expect(html).toContain("Bright flat");
    expect(html).toContain("Centre, Gombe, Kinshasa");
    expect(html).toContain("/shida/appartements/bright-flat");
    expect(html).toContain("marketplace-card");
    expect(html).toContain("Available");
  });

  it("localizes backend availability values without exposing raw status codes", () => {
    const html = renderToStaticMarkup(<ApartmentCard listing={{ ...apartment, availability_state: "AVAILABLE" }} locale="fr"/>);
    expect(availabilityLabel("AVAILABLE", "fr")).toBe("Disponible");
    expect(availabilityLabel("RENTED", "fr")).toBe("Loué");
    expect(availabilityLabel("INACTIVE", "en")).toBe("Unavailable");
    expect(html).toContain("Disponible");
    expect(html).not.toContain(">AVAILABLE<");
    expect(html).toContain("/fr/shida/appartements/bright-flat");
  });

  it("uses backend action URLs unchanged with safe external-link attributes", () => {
    const html = renderToStaticMarkup(<ApartmentDetail listing={apartment} locale="en"/>);
    expect(html).toContain("https://wa.me/46769709059?text=visit");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Request a visit with SHIDA");
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain("Home");
    expect(html).toContain("Image unavailable");
  });

  it("links safe owner summaries from apartment cards and details without breaking legacy listings", () => {
    const owned = { ...apartment, owner };
    const card = renderToStaticMarkup(<ApartmentCard listing={owned} locale="fr"/>);
    const detail = renderToStaticMarkup(<ApartmentDetail listing={owned} locale="en"/>);
    const legacy = renderToStaticMarkup(<ApartmentDetail listing={apartment} locale="en"/>);
    expect(card).toContain("Publié par");
    expect(card).toContain("/fr/shida/appartements/proprietaires/bright-agency");
    expect(detail).toContain("View all homes from");
    expect(detail).toContain("/shida/appartements/proprietaires/bright-agency");
    expect(legacy).not.toContain("Published by");
  });

  it("renders URL-driven filters and preserves them in pagination links", () => {
    const filters = renderToStaticMarkup(<ApartmentFilters locale="en" search={{ query: "Gombe", city: "Kinshasa", bedrooms: 2 }} propertyTypes={["apartment", "studio"]}/>);
    const collection: ApartmentCollection = { items: [apartment], count: 1, total: 25, page: 2, page_size: 12, filters: { property_types: ["apartment", "studio"] } };
    const pagination = renderToStaticMarkup(<ApartmentPagination locale="en" search={{ query: "Gombe", city: "Kinshasa", bedrooms: 2 }} collection={collection}/>);
    expect(filters).toContain('name="query"');
    expect(filters).toContain('value="Gombe"');
    expect(filters).toContain('name="property_type"');
    expect(filters).toContain("Apartment");
    expect(pagination).toContain("query=Gombe&amp;city=Kinshasa&amp;bedrooms=2");
    expect(pagination).toContain("page=3");
  });

  it("renders a public owner profile and only its reusable apartment cards", () => {
    const profile: PublicApartmentOwnerProfile = {
      public_ref: owner.public_ref, slug: owner.slug, public_name: owner.public_name, city: owner.city, area: owner.area,
      description: "A trusted public agency", active_apartment_count: 2,
      apartments: [{ ...apartment, owner }, { ...apartment, public_ref: "APT-2", slug: "second-flat", title: "Second flat", owner }],
      public_detail_url: owner.public_detail_url,
    };
    const html = renderToStaticMarkup(<ApartmentOwnerProfile locale="en" profile={profile}/>);
    expect(html).toContain("Bright Agency");
    expect(html).toContain("Kinshasa");
    expect(html).toContain("2 available homes");
    expect(html).toContain("Bright flat");
    expect(html).toContain("Second flat");
    for (const privateLabel of ["phone", "email", "business ID", "WhatsApp identifier", "private address"]) expect(html).not.toContain(privateLabel);
  });

  it("renders a valid owner with zero listings as an empty profile, not a missing profile", () => {
    const profile: PublicApartmentOwnerProfile = {
      public_ref: owner.public_ref, slug: owner.slug, public_name: owner.public_name, city: null, area: null,
      description: null, active_apartment_count: 0, apartments: [], public_detail_url: owner.public_detail_url,
    };
    const html = renderToStaticMarkup(<ApartmentOwnerProfile locale="fr" profile={profile}/>);
    expect(html).toContain("Aucun logement n’est actuellement disponible pour ce profil.");
    expect(html).not.toContain("introuvable");
  });

  it("renders a lightweight multi-image gallery with an image count", () => {
    const images = [1, 2, 3].map((number) => ({
      url: `https://res.cloudinary.com/dbrxpvmzp/image/upload/v1/shida/apartments/${number}.jpg`,
      alt: `Apartment view ${number}`,
    }));
    const html = renderToStaticMarkup(<ApartmentDetail listing={{ ...apartment, images }} locale="fr"/>);
    expect(html).toContain("1 / 3");
    expect(html).toContain('aria-label="Photos de l’appartement"');
    expect(html).toContain("Demander une visite avec SHIDA");
    expect(html).toContain('aria-label="Fil d’Ariane"');
  });

  it("renders hotel room data and suppresses an unsafe booking URL", () => {
    const html = renderToStaticMarkup(<HotelDetail listing={{ ...hotel, booking_url: "javascript:alert(1)" }} locale="en"/>);
    expect(html).toContain("Standard");
    expect(html).toContain("Quiet room");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("temporarily unavailable");
  });

  it("renders a zero-image room with its useful content and fallback", () => {
    const html = renderToStaticMarkup(<HotelRoomCard room={hotel.room_types[0]} hotelName={hotel.name} locale="en"/>);
    expect(html).toContain("Image unavailable");
    expect(html).toContain("Standard");
    expect(html).toContain("Quiet room");
    expect(html).toContain("$80.00");
    expect(html).not.toContain("marketplace-thumbnails");
  });

  it("renders one room image without unnecessary gallery controls", () => {
    const room = { ...hotel.room_types[0], image_references: ["https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/hotels/one.jpg"] };
    const html = renderToStaticMarkup(<HotelRoomCard room={room} hotelName={hotel.name} locale="en"/>);
    expect(html).toContain("Standard - Hotel One - photo 1");
    expect(html).not.toContain("marketplace-thumbnails");
    expect(html).not.toContain("1 / 1");
  });

  it("renders multiple images while keeping two room galleries isolated", () => {
    const standard = { ...hotel.room_types[0], image_references: [
      "https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/hotels/standard-a.jpg",
      "https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/hotels/standard-b.jpg",
    ] };
    const suite = { ...hotel.room_types[0], name: "Suite", description: null, image_references: [
      "https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/hotels/suite-a.jpg",
      "https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/hotels/suite-b.jpg",
      "https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/hotels/suite-c.jpg",
    ] };
    const html = renderToStaticMarkup(<HotelDetail listing={{ ...hotel, room_types: [standard, suite] }} locale="fr"/>);
    const standardImages = resolveHotelRoomImages(standard, hotel.name);
    const suiteImages = resolveHotelRoomImages(suite, hotel.name);
    expect(standardImages.map((image) => image.url)).toEqual(standard.image_references);
    expect(suiteImages.map((image) => image.url)).toEqual(suite.image_references);
    expect(standardImages[1].alt).toBe("Standard - Hotel One - photo 2");
    expect(suiteImages[2].alt).toBe("Suite - Hotel One - photo 3");
    expect(html).toContain("1 / 2");
    expect(html).toContain("1 / 3");
    expect(html).toContain("standard-b.jpg");
    expect(html).toContain("suite-c.jpg");
    expect(html).not.toContain(">null<");
    expect((html.match(/Réserver cette chambre sur SHIDA/g) ?? [])).toHaveLength(2);
  });

  it("rejects unsupported room image URLs and keeps the collection fallback safe", () => {
    const unsafeRoom = { ...hotel.room_types[0], image_references: ["javascript:alert(1)", "https://historical.example/room.jpg"] };
    expect(resolveHotelRoomImages(unsafeRoom, hotel.name)).toEqual([]);
    const html = renderToStaticMarkup(<HotelCard listing={{ ...hotel, room_types: [unsafeRoom] }} locale="en"/>);
    expect(html).toContain("Image unavailable");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("historical.example");
  });

  it("preserves localized Hotel routes and the exact booking URL", () => {
    const english = renderToStaticMarkup(<HotelDetail listing={hotel} locale="en"/>);
    const french = renderToStaticMarkup(<HotelDetail listing={hotel} locale="fr"/>);
    expect(english).toContain("/shida/hotels");
    expect(french).toContain("/fr/shida/hotels");
    expect(english).toContain("https://wa.me/46769709059?text=book");
    expect(french).toContain("https://wa.me/46769709059?text=book");
    expect((english.match(/Book this room on SHIDA/g) ?? [])).toHaveLength(1);
    expect(english).toContain("rooms offered");
    expect(english).not.toContain("rooms available");
  });
});


it("keeps Wenze search context in category links and removes the hero",async()=>{
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({items:[],count:0}))));
 const html=renderToStaticMarkup(await WenzeCollection({l:"en",search:{view:"shops",query:"local",city:"Kinshasa",area:"Gombe",category:"fashion_clothing"}}));
 expect(html).not.toContain("marketplace-heading");expect(html).toContain("Shops to discover");expect(html).toContain("query=local&amp;city=Kinshasa&amp;area=Gombe&amp;category=phones_electronics");expect(html).toContain("Clear filters");expect(html).toContain("No Wenze shops");
});

// Seller invitations use the App Router when a visitor chooses an entry path.
vi.mock("next/navigation",async importOriginal=>({
  ...await importOriginal<typeof import("next/navigation")>(),
  useRouter:()=>({push:vi.fn()}),
}));

// Isolated public records, never written to a backend.
const original = global.fetch;
const fulfillment={methods:['pickup','delivery'],delivery:{fee_type:'fixed',fee:'1000',currency:'CDF',areas:['Lemba']}};
const shop={public_ref:'WNZ_FIXTURE',slug:null,name:'Controlled Boutique',description:'Isolated review shop.',category:'fashion_clothing',store_type:'online_and_physical',country_code:'CD',city:'Kinshasa',area:'Lemba',commune:'Lemba',quartier:null,address:null,landmark:null,public_detail_url:'https://nihiloba.com/shida/wenze/WNZ_FIXTURE',whatsapp_url:null,order_url:null,profile_image:null,fulfillment};
const products=[['WNP_SHIRT','Cotton shirt','fashion_clothing','15000'],['WNP_PHONE','Refurbished phone','phones_electronics','350000'],['WNP_BAG','Everyday bag','fashion_clothing','25000'],['WNP_AUDIO','Wireless audio','phones_electronics','45000']].map(([public_ref,name,category,price])=>({public_ref,name,category,price,slug:null,description:'Controlled product description.',condition:'like_new',currency:'CDF',price_negotiable:false,available_stock:3,has_variants:false,variant_type:null,variants:[],images:[],public_detail_url:`https://nihiloba.com/shida/wenze/products/${public_ref}`,buy_url:null,store:shop,fulfillment}));
const extra={...products[0],public_ref:'WNP_EXTRA',name:'Additional shirt',public_detail_url:'https://nihiloba.com/shida/wenze/products/WNP_EXTRA'};
const sellerRef='PPR_'+'a'.repeat(32);
const emptySellerRef='PPR_'+'b'.repeat(32);
const sellerProfile={profile_ref:sellerRef,display_name:'Amina Seller With a Long Public Name',introduction:null,public_city:'Kinshasa',avatar:null,member_since:'2026-07',verification:{phone_verified:true},private_address:'PRIVATE_TEST_ADDRESS'};
const sellerProducts=products.slice(0,2).map(p=>({...p,store:{...shop,selling_mode:'individual',name:'Individual seller'},seller_profile:sellerProfile}));
// Public DTO corresponding to the private saved-seller journey.
const shared={...products[0],public_ref:'WNP_saved',name:'Chemise élégante à manches longues',available_stock:20,
 public_detail_url:'https://www.nihiloba.com/shida/wenze/products/WNP_saved/',store:{...shop,name:'Boutique Mwinda'},
 has_variants:true,variant_type:'option',variants:['XS','S','M','L','XL'].map((size,i)=>({public_ref:'WNV_SIZE'+i,label:size+' / Vert',available_stock:4,is_available:true}))};
global.fetch=async(input,init)=>{const url=new URL(typeof input==='string'?input:input.url||String(input));if(url.hostname==='wenze-public.fixture.invalid'){
 let data;if(url.pathname==='/api/public/shida/wenze/discovery')data={new_products:[{...products[0],published_at:'2026-12-01T10:00:00Z'}],discover_products:[{...products[1],published_at:'2026-11-25T10:00:00Z'}],discover_stores:[{...shop,products:[]}]};
 else if(url.pathname==='/api/public/shida/wenze/products'){
  const all=url.searchParams.get('query')==='missing'?[]:products.filter(p=>!url.searchParams.get('category')||p.category===url.searchParams.get('category'));
  const sorted=url.searchParams.get('sort')==='price_asc'?[...all].sort((a,b)=>Number(a.price)-Number(b.price)):url.searchParams.get('sort')==='price_desc'?[...all].sort((a,b)=>Number(b.price)-Number(a.price)):all;
  const later=url.searchParams.has('cursor');
  const items=later?[extra]:sorted;
  const has_more=!later&&sorted.length>0;
  data={items,count:items.length,has_more,next_cursor:has_more?'fixture-next':null,rotation_window:url.searchParams.get('sort')==='discover'?123:null,rotation_ceiling:url.searchParams.get('sort')==='discover'?'WNP_AUDIO':null};
 }
 else if(url.pathname==='/api/public/shida/wenze/stores'){
  const later=url.searchParams.has('cursor');
  data={items:later?[{...shop,public_ref:'WNZ_EXTRA',name:'Additional Boutique',public_detail_url:'https://nihiloba.com/shida/wenze/WNZ_EXTRA'}]:[shop],count:1,has_more:!later,next_cursor:later?null:'fixture-shops-next'};
 }
 else if(url.pathname==='/api/public/shida/wenze/stores/WNZ_FIXTURE')data={...shop,products};
 else if(url.pathname==='/api/public/shida/wenze/stores/WNZ_EXTRA')data={...shop,public_ref:'WNZ_EXTRA',name:'Additional Boutique',products};
 else if(url.pathname==='/api/public/shida/wenze/stores/WNZ_PAY')data={...shop,public_ref:'WNZ_PAY',name:'Controlled Boutique with a longer name for narrow screens',cover_image:{url:'https://api.nihiloba.com/api/apartments/photos/APF_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',alt:''},fulfillment:{...fulfillment,accepted_payment_methods:['cash','mobile_money']},products};
 else if(url.pathname==='/api/public/shida/wenze/stores/WNZ_SINGLE')data={...shop,public_ref:'WNZ_SINGLE',name:'One product boutique',products:products.slice(0,1)};
 else if(url.pathname===`/api/public/shida/wenze/sellers/${sellerRef}`)data={profile:sellerProfile,items:url.searchParams.has('cursor')?[sellerProducts[1]]:[sellerProducts[0]],next_cursor:url.searchParams.has('cursor')?null:'fixture-seller-next'};
 else if(url.pathname===`/api/public/shida/wenze/sellers/${emptySellerRef}`)data={profile:{...sellerProfile,profile_ref:emptySellerRef,display_name:'New Seller',public_city:null,member_since:null,verification:{}},items:[],next_cursor:null};
 else if(url.pathname.endsWith('/WNP_OUT'))data={...products[0],public_ref:'WNP_OUT',name:'Unavailable shirt',available_stock:0};
 else if(url.pathname.endsWith('/WNP_NEG'))data={...products[0],public_ref:'WNP_NEG',name:'Negotiable shirt',price_negotiable:true,buy_url:'https://wa.me/243812345678'};
 else if(url.pathname.endsWith('/WNP_COVERAGE'))data={...products[0],public_ref:'WNP_COVERAGE',name:'Delivery coverage shirt',fulfillment:{...fulfillment,delivery:{...fulfillment.delivery,areas:['Bandalungwa','Barumbu','Gombe','Kalamu','Kasa-Vubu','Kinshasa','Kintambo','Lemba','Limete','Lingwala','Mont-Ngafula','Ngiri-Ngiri','Masina','Matete']}}};
 else if(url.pathname.startsWith('/api/public/shida/wenze/products/'))data=[...products,shared,extra].find(p=>url.pathname.endsWith(p.public_ref));
 return new Response(JSON.stringify(data??{}),{status:data?200:404,headers:{'Content-Type':'application/json'}});
}return original(input,init);};

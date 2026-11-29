import {test,expect,type Page} from '@playwright/test';
import labels from '../fixtures/wenze-scan-labels.json' with {type:'json'};
import {cameraCopy} from '../../app/lib/wenze-camera-copy';
import {posText} from '../../app/lib/wenze-pos-copy';
import {transactionScannerCopy} from '../../app/lib/wenze-transaction-scanner-copy';
const business=false;
type Locale='en'|'fr'|'ln'|'sw';
async function fixture(page:Page,{online=false,retry=false,locale='fr' as Locale}={}){
 const shop={public_ref:'WNZ_fixture',name:'Boutique du Fleuve',store_type:online?'online_only':'online_and_physical',city:'Kinshasa',category:'fashion_clothing',revision:1,status:'active',visible:'true',catalog_ready:true,order_ready:true};
 const items=[{product_ref:'WNP_shirt',variant_ref:'WNV_medium',barcode:'WNV_medium',name:'Chemise blanche',variant:'Blanc / M',price:'15000',currency:'CDF',available:3,image_url:'/images/wenze-boutique-market.webp',category:'fashion_clothing'},{product_ref:'WNP_shirt',variant_ref:'WNV_large',barcode:'WNV_large',name:'Chemise blanche',variant:'Blanc / L',price:'15000',currency:'CDF',available:3,image_url:null,category:'fashion_clothing'},{product_ref:'WNP_phone',variant_ref:null,barcode:'WNP_phone',name:'Téléphone 128 Go',variant:null,price:'350000',currency:'CDF',available:5,image_url:null,category:'phones_electronics'},{product_ref:'WNP_soap',variant_ref:null,barcode:'WNP_soap',name:'Savon doux',variant:null,price:'5.50',currency:'USD',available:8,image_url:null,category:'other'}];
 const receipt={store_ref:shop.public_ref,receipt_ref:'WRC_fixture',shop_name:shop.name,city:'Kinshasa',source:'basket',sold_at:'2026-10-21T12:30:00Z',payment:'seller_recorded_cash',has_reversals:false,totals:[{currency:'CDF',amount:'30000'}],lines:[{name:'Chemise blanche · Blanc / M',quantity:2,unit_price:'15000',total:'30000',currency:'CDF',reversed:false}],payment_details:{received:{CDF:'50000.00'},change:{CDF:'20000.00'}}};
 const writes:{key:string;body:Record<string,unknown>}[]=[];const errors:string[]=[];page.on('pageerror',e=>{errors.push(e.message);console.error('BROWSER ERROR:',e.message);});
 await page.addInitScript(l=>localStorage.setItem('shida-wenze-language',l),locale);
 await page.route('**/api/**',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname.replace(/\/$/,'');const reply=(json:unknown,status=200)=>route.fulfill({json,status});
  if(path.endsWith('/employment/session'))return reply({binding:'a'.repeat(64),user:{display_name:'Demo seller'}});
  if(path.endsWith('/me'))return reply({user:{account_type:'both',display_name:'Demo seller'},businesses:[]});
  if(path.endsWith('/contexts'))return reply({contexts:[{type:'organization',public_ref:'BUS_fixture',name:shop.name,role:'owner',restricted:false,onboarding_status:'complete',operational_state:'operational'}]});
  if(path.endsWith('/stores'))return reply({stores:[shop],categories:['fashion_clothing','phones_electronics','other'].map((code,i)=>({code,labels:{en:['Clothing','Electronics','Other'][i],fr:['Vêtements','Électronique','Autres'][i],ln:code,sw:code}})),currencies:['CDF','USD']});
  if(path.endsWith('/WNZ_fixture'))return reply(shop);
  if(path.endsWith('/products'))return reply({products:[],total:0});
  if(path.endsWith('/plan'))return reply({plan:'pro',source:'personal_pilot'});
  if(path.endsWith('/today'))return reply({date:'2026-10-21',timezone:'Africa/Kinshasa',followers:0,new_followers:0,orders_today:0,reviews:{count:0},financial_access:true,currency_summaries:[],sold_items:[]});
  if(path.endsWith('/catalog-imports/options'))return reply({stores:[shop],categories:[],currencies:['CDF','USD'],issues:{},support_url:null});
  if(path.endsWith('/orders'))return reply({orders:[],stores:[shop],counts:{},total:0});
  if(path.endsWith('/inventory/summary'))return reply({low_stock_items:0,untracked_items:0});
  if(path.endsWith('/inventory/stock'))return reply({items:[]});
  if(path.endsWith('/physical-sales/priced'))return reply({sales:[]});
  if(path.endsWith('/pos/catalog')){const category=url.searchParams.get('category'),found=items.filter(i=>!category||i.category===category);return reply({items:found,categories:['fashion_clothing','phones_electronics','other'],total:new Set(found.map(i=>i.product_ref)).size});}
  if(path.includes('/pos/lookup/'))return reply(items.find(i=>path.endsWith(i.barcode)));
  if(path.endsWith('/pos/checkout')){writes.push({key:req.headers()['idempotency-key'],body:req.postDataJSON()});return retry&&writes.length===1?reply({detail:'temporarily unavailable'},503):reply({...receipt,payment:req.postDataJSON().payment});}
  if(path.endsWith('/pos/receipts/WRC_fixture'))return reply(receipt);
  if(path.endsWith('/pos/receipts'))return reply({receipts:[receipt],total:1});
  if(path.endsWith('/pdf'))return route.fulfill({body:'%PDF-1.4\nfixture',contentType:'application/pdf',headers:{'Content-Disposition':'attachment; filename="receipt.pdf"'}});
  return reply({});
 });
 const url=business?'/wenze?context=BUS_fixture&store=WNZ_fixture':`${locale==='en'?'':'/'+locale}/shida/seller/wenze/?store=WNZ_fixture`;
 return {writes,errors,url};
}

async function camera(page:Page,code:'WNP_phone'|'WNV_medium',native=false){
 await page.addInitScript(({label,code,native})=>{
  const state={stopped:0,requests:0};Object.assign(window,{scanState:state});
  Object.defineProperty(window,'BarcodeDetector',{configurable:true,value:native?class{static async getSupportedFormats(){return ['code_128'];}async detect(){return [{rawValue:code},{rawValue:code}];}}:undefined});
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{
   state.requests++;const canvas=document.createElement('canvas');canvas.width=label.width*3;canvas.height=360;const context=canvas.getContext('2d')!;
   const draw=()=>{context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height);context.fillStyle='black';for(const [x,w] of label.bars)context.fillRect(x*3,30,w*3,300);};
   draw();const stream=canvas.captureStream(10),timer=setInterval(draw,100);for(const track of stream.getTracks()){const original=track.stop.bind(track);track.stop=()=>{state.stopped++;clearInterval(timer);original();};}return stream;
  }});
 },{label:labels[code],code,native});
}
for(const code of ['WNP_phone','WNV_medium'] as const)test(`fallback decodes actual SHIDA label ${code}`,async({page})=>{
 const locale='fr';await page.setViewportSize({width:390,height:900});const {url,errors}=await fixture(page,{locale});await camera(page,code);
 let lookups=0;page.on('request',request=>{if(request.url().includes('/pos/lookup/'))lookups++;});
 await page.goto(url+"&view=sales");await page.getByRole('button',{name:posText(locale,'camera'),exact:true}).click();
 await expect.poll(()=>lookups).toBe(1);await expect(page.locator('.wz-camera')).toBeHidden();
 await expect.poll(()=>page.evaluate(()=>(window as unknown as {scanState:{stopped:number}}).scanState.stopped)).toBeGreaterThan(0);
 expect(errors).toEqual([]);
});
test('native repeated detection adds one item and releases the camera',async({page})=>{
 const {url}=await fixture(page);await camera(page,'WNP_phone',true);let lookups=0;page.on('request',r=>{if(r.url().includes('/pos/lookup/'))lookups++;});await page.goto(url+"&view=sales");await page.getByRole('button',{name:posText('fr','camera'),exact:true}).click();await expect.poll(()=>lookups).toBe(1);await expect(page.locator('.wz-camera')).toBeHidden();
});
test('camera denial retains manual entry and clear localized guidance',async({page})=>{
 const {url}=await fixture(page);await page.addInitScript(()=>{Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{throw new DOMException('Denied','NotAllowedError');}});});await page.goto(url+"&view=sales");await page.getByRole('button',{name:posText('fr','camera'),exact:true}).click();await expect(page.getByText(cameraCopy.fr.denied,{exact:true})).toBeVisible();await expect(page.locator('.wz-checkout-search input')).toBeEnabled();
});

test('transaction QR scanner opens the authenticated order locator once',async({page,baseURL})=>{
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use a loopback Website');
 const reference='SH-SO-0123456789',qr=`${baseURL}/fr/shida/wenze/transaction/?ref=${reference}`;
 let stopped=0;await page.exposeFunction('recordTransactionScanStop',()=>{stopped++;});
 await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
 await page.route('**/api/**',route=>route.fulfill({status:404,json:{}}));
 await page.addInitScript(value=>{
  Object.defineProperty(window,'BarcodeDetector',{configurable:true,value:class{
   static async getSupportedFormats(){return ['qr_code'];}
   async detect(){return [{rawValue:value}];}
  }});
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{
   const canvas=document.createElement('canvas');canvas.width=80;canvas.height=80;
   const context=canvas.getContext('2d')!;
   const draw=()=>{context.fillStyle='white';context.fillRect(0,0,80,80);};
   draw();const timer=setInterval(draw,100);
   const stream=canvas.captureStream(10);
   for(const track of stream.getTracks()){const stop=track.stop.bind(track);track.stop=()=>{void (window as unknown as {recordTransactionScanStop:()=>void}).recordTransactionScanStop();clearInterval(timer);stop();};}
   return stream;
  }});
 },qr);
 await page.goto(`/fr/shida/wenze/transaction/scan/?ref=${reference}`);
 await page.getByRole('button',{name:posText('fr','camera'),exact:true}).click();
 await expect(page).toHaveURL(new RegExp(`/fr/shida/wenze/transaction/\\?ref=${reference}$`));
 await expect.poll(()=>stopped).toBeGreaterThan(0);
});

test('transaction scanner stays usable across phone and desktop widths',async({page,baseURL})=>{
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use a loopback Website');
 await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
 await page.route('**/api/**',route=>route.fulfill({status:404,json:{}}));
 for(const width of [320,360,390,430,768,1280]){
  await page.setViewportSize({width,height:900});
  await page.goto('/ln/shida/wenze/transaction/scan/');
  await expect(page.getByRole('heading',{name:transactionScannerCopy.ln.title})).toBeVisible();
  await expect(page.getByRole('textbox')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const box=await page.getByRole('button',{name:posText('ln','camera'),exact:true}).boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
 }
});

test('transaction camera denial keeps manual order access',async({page,baseURL})=>{
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use a loopback Website');
 await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
 await page.route('**/api/**',route=>route.fulfill({status:404,json:{}}));
 await page.addInitScript(()=>{Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{throw new DOMException('Denied','NotAllowedError');}});});
 await page.goto('/sw/shida/wenze/transaction/scan/');
 await page.getByRole('button',{name:posText('sw','camera'),exact:true}).click();
 await expect(page.getByText(transactionScannerCopy.sw.denied,{exact:true})).toBeVisible();
 const input=page.getByRole('textbox');await expect(input).toBeEnabled();
 await input.fill('SH-SO-0123456789');
 await page.getByRole('button',{name:'Fungua agizo'}).click();
 await expect(page).toHaveURL(/\/sw\/shida\/wenze\/transaction\/\?ref=SH-SO-0123456789$/);
});

test('leaving scanner through shared navigation restores camera-disabled document',async({page,baseURL})=>{
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use a loopback Website');
 await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
 await page.route('**/api/**',route=>route.fulfill({status:404,json:{}}));
 const response=await page.goto('/fr/shida/wenze/transaction/scan/');
 expect(response?.headers()['permissions-policy']).toContain('camera=(self)');
 const target=page.getByRole('navigation',{name:'Marchés'}).getByRole('link',{name:'Wenze'});
 await expect(target).toBeVisible();
 const [next]=await Promise.all([
  page.waitForResponse(item=>item.request().resourceType()==='document'&&new URL(item.url()).pathname==='/fr/shida/wenze/'),
  target.click(),
 ]);
 expect(next.headers()['permissions-policy']).toContain('camera=()');
});

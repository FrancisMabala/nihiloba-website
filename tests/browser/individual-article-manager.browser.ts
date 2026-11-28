import {expect,test,type Page} from '@playwright/test';
import {articleManagerCopy} from '../../app/lib/individual-article-manager-copy';
import {r6Text} from '../../app/lib/wenze-r6-copy';
import {articleListingCopy} from '../../app/lib/wenze-listings-copy';

const product='WNP_SYNTHETIC_ARTICLE',store='WNZ_SYNTHETIC_STORE',reference='SH-SO-SYNTHETIC',proposal='WNR_SYNTHETIC';
const at='2026-11-20T20:00:00Z';
const articlePath='/shida/space/?view=listings&tab=article&item='+product;
const item={public_ref:product,revision:3,status:'active',visible:'true',quick_sell_state:'pending',name:'Article synthétique',price:'40.00',currency:'USD',condition:'used',category:'other',price_negotiable:'yes',available_stock:1,committed_quantity:0,photos:[],individual_terms:{city:'Kinshasa',commune:'Gombe',fulfillment_mode:'pickup_and_delivery',payment_methods:['cash']}};
const counts={orders:22,orders_in_progress:1,orders_action_required:1,price_proposals:1,price_proposals_open:1,price_proposals_action_required:1};
const overview={section:'overview',product_ref:product,counts,attention:[{kind:'order',reference,status_label:'Pending',activity_at:at}]};
const entry={status:'confirmed',status_label:'Pending',created_at:at,updated_at:null,buyer_public_name:null};
const order={...entry,reference,source:'fixed',fulfillment_method:'pickup',article_quantity:1,article_amount:{amount:'40.00',currency:'USD'},article_amount_basis:'matching_lines',seller_order_total:{amount:'70.00',currency:'USD'}};
const inquiry={...entry,reference:proposal,source:'negotiable',inquiry_type:'price_proposal',advertised_amount:{amount:'40.00',currency:'USD'},buyer_proposed_amount:{amount:'35.00',currency:'USD'},seller_counter_amount:null};

async function fixture(page:Page,baseURL:string|undefined,productAllowed=true){
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use the approved loopback Website');
 const reads:string[]=[],writes:string[]=[];
 let article={...item};
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=url.pathname.replace(/\/$/,'');
  const answer=(json:unknown,status=200)=>route.fulfill({json,status});
  if(url.origin!==new URL(baseURL).origin)return route.abort();
  if(!path.startsWith('/api/'))return route.continue();
  if(path.endsWith('/employment/session'))return answer({binding:'a'.repeat(64),user:{display_name:'Synthetic owner'}});
  if(path.endsWith('/security/navigation'))return answer({markets:['wenze'],organization_management:false});
  reads.push(path+url.search);
  if(path.endsWith('/quick-sell'))return answer({store:{public_ref:store,selling_mode:'individual',city:'Kinshasa'}});
  if(path.endsWith('/products/'+product))return productAllowed?answer(article):answer({detail:'wenze_unavailable'},404);
  if(path.endsWith('/products/'+product+'/lifecycle/hide')){
   writes.push(path);article={...article,visible:'false',revision:4};return answer(article);
  }
  if(path.endsWith('/products/'+product+'/activity')){
   const section=url.searchParams.get('section'),offset=Number(url.searchParams.get('offset'));
   if(section==='overview')return answer(overview);
   if(section==='orders')return answer({section,product_ref:product,items:offset===20?[order,{...order,reference:"SH-SO-TAIL"}]:Array.from({length:20},(_,index)=>({...order,reference:"SH-SO-PAGE-"+index})),total:22,offset,limit:20,next_offset:offset===0?20:null});
   if(section==='inquiries')return answer({section,product_ref:product,items:[inquiry],total:1,offset,limit:20,next_offset:null});
  }
  if(path.endsWith('/orders/'+reference)||path.endsWith('/orders/'+proposal)){
   const selected=path.endsWith(reference)?reference:proposal;
   return answer({reference:selected,shop_reference:store,source:'fixed',shop_name:'Personal listings',buyer_name:'Private fixture name',status_label:'Pending',total:'70.00',currency:'USD',fulfillment_method:'pickup',payment_verified:false,bucket:'action_required',created_at:at,updated_at:at,delivery_details:null,allowed_actions:[],action_revision:'1',items:[]});
  }
  if(path.endsWith('/updates'))return answer({updates:[]});
  if(path.endsWith('/updates/read'))return answer({});
  return answer({},404);
 });
 return {reads,writes};
}

for(const locale of ['en','fr','ln','sw'] as const)for(const width of [320,360,390,430,820,1440])test(`article manager ${locale} ${width}`,async({page,baseURL},info)=>{
 const {reads}=await fixture(page,baseURL);
 const t=articleManagerCopy[locale],prefix=locale==='en'?'':'/'+locale;
 await page.setViewportSize({width,height:844});
 await page.goto(prefix+articlePath);
 const manager=page.locator('.iam');
 await expect(manager.getByRole('heading',{name:item.name})).toBeVisible();
 await expect(manager.getByText(t.attention,{exact:true})).toBeVisible();
 await expect(page.locator('.listing-filters')).toHaveCount(0);
 await expect(manager.getByText(t.visible,{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath(`article-${locale}-${width}.png`)});
 await manager.getByRole('link',{name:new RegExp('^'+t.orders)}).click();
 await expect(manager.getByRole('heading',{name:t.orders})).toBeVisible();
 await manager.getByRole('button',{name:t.next,exact:true}).click();
 const intendedOrder=manager.locator('.iam-records li').filter({has:page.getByRole('link',{name:t.viewOrder+' · '+reference,exact:true})});
 await expect(intendedOrder.getByText('40.00 USD',{exact:true})).toBeVisible();
 await expect(intendedOrder.getByText('70.00 USD',{exact:true})).toBeVisible();
 await manager.getByRole('link',{name:`${t.viewOrder} · ${reference}`,exact:true}).click();
 await expect(page.locator('.wo-detail-heading')).toContainText(reference);
 await expect(page.getByText('Private fixture name',{exact:true})).toHaveCount(0);
 await expect(page.locator('.wo-list')).toHaveCount(0);
 await page.reload();
 await expect(page.locator('.wo-detail-heading')).toContainText(reference);
 await page.locator('.wo-back').click();
 await expect(page).toHaveURL(/article_offset=20/);
 await expect(manager.getByRole('heading',{name:t.orders})).toBeVisible();
 expect(reads.some(path=>path.includes('/orders?'))).toBe(false);
 expect(reads.some(path=>path.includes('catalog-imports/options'))).toBe(false);
});

test('hiding preserves article activity and unowned articles do not load activity',async({page,baseURL})=>{
 const {reads,writes}=await fixture(page,baseURL);
 const t=articleManagerCopy.fr,a=articleListingCopy.fr;
 await page.goto('/fr'+articlePath);
 await page.locator('.iam-visibility').getByRole('button',{name:a.hide}).click();
 await page.getByRole('dialog').getByRole('button',{name:a.hide}).click();
 await expect(page.locator('.iam-visibility')).toContainText(t.hidden);
 await expect(page.getByText(reference,{exact:false}).first()).toBeVisible();
 expect(writes).toHaveLength(1);
 await page.goto('/fr'+articlePath.replace(product,'WNP_OTHER'));
 await expect(page.locator('.iam').getByRole('alert')).toHaveText(t.unavailable);
 expect(reads.some(path=>path.includes('WNP_OTHER/activity'))).toBe(false);
});

test('an order reference outside the authorized page is never requested',async({page,baseURL})=>{
 const {reads}=await fixture(page,baseURL);
 await page.goto(articlePath+'&article_section=orders&article_order=SH-SO-OTHER');
 await expect(page.locator('.iam').getByRole('alert')).toContainText(articleManagerCopy.en.unavailable);
 expect(reads.some(path=>path.includes('/orders/SH-SO-OTHER'))).toBe(false);
});

async function orderActionFixture(page:Page,baseURL:string|undefined,mode:'success'|'bad-action'|'bad-conflict'){
 await fixture(page,baseURL);
 let reads=0,detailReads=0,written=false;
 const detail={reference,shop_reference:store,source:'fixed',shop_name:'Personal listings',buyer_name:'Private fixture name',status_label:'Pending',total:'70.00',currency:'USD',fulfillment_method:'pickup',payment_verified:false,bucket:'action_required',created_at:at,updated_at:at,delivery_details:null,allowed_actions:['ready'],action_revision:'1',items:[]};
 await page.route('**/api/shida/personal/wenze/**',route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  if(path.endsWith('/products/'+product+'/activity')){
   reads++;
   return route.fulfill({json:{section:'orders',product_ref:product,items:[written&&mode==='success'?{...order,status:'ready',status_label:'Ready for pickup'}:order],total:1,offset:0,limit:20,next_offset:null}});
  }
  if(path.endsWith('/orders/'+reference+'/actions')){
   written=true;
   if(mode==='bad-conflict')return route.fulfill({status:409,json:{detail:'stale'}});
   return route.fulfill({json:{...detail,reference:mode==='bad-action'?'SH-SO-OTHER':reference,status_label:'Ready for pickup',allowed_actions:[]}});
  }
  if(path.endsWith('/orders/'+reference)){
   detailReads++;
   return route.fulfill({json:mode==='bad-conflict'&&written?{...detail,shop_reference:'WNZ_OTHER'}:detail});
  }
  return route.fallback();
 });
 return {reads:()=>reads,detailReads:()=>detailReads};
}

async function confirmReady(page:Page){
 const t=articleManagerCopy.en;
 await page.setViewportSize({width:1440,height:900});
 await page.goto(articlePath+'&article_section=orders');
 await page.getByRole('link',{name:`${t.viewOrder} · ${reference}`,exact:true}).click();
 await page.locator('.wo-desktop-actions').getByRole('button',{name:r6Text('en','ready'),exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:`${r6Text('en','confirm')} · ${r6Text('en','ready')}`,exact:true}).click();
}

test('leaving a changed detail through the active Orders tab at offset zero refreshes activity',async({page,baseURL})=>{
 const counters=await orderActionFixture(page,baseURL,'success');
 await confirmReady(page);
 await expect(page.locator('.wo-detail-heading')).toContainText('Ready for pickup');
 const beforeReturn=counters.reads();
 await page.locator('.iam-tabs').getByRole('link',{name:/^Orders/}).click();
 await expect(page.locator('.iam-records')).toContainText('Ready for pickup');
 expect(counters.reads()).toBe(beforeReturn+1);
});

for(const mode of ['bad-action','bad-conflict'] as const)test(`fails closed on mismatched ${mode} order responses`,async({page,baseURL})=>{
 const counters=await orderActionFixture(page,baseURL,mode);
 await confirmReady(page);
 await expect(page.locator('.wz-r6').getByRole('alert')).toHaveText(r6Text('en','unavailable'));
 await expect(page.locator('.wo-detail-heading,.wo-list')).toHaveCount(0);
 expect(counters.detailReads()).toBe(mode==='bad-conflict'?2:1);
});

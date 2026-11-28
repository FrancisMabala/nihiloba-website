import {expect,test,type Page} from '@playwright/test';
import {r6Text} from '../../app/lib/wenze-r6-copy';
import {ordersText} from '../../app/lib/wenze-orders-copy';

const reference='SH-SO-SYNTHETIC',store='WNZ_SYNTHETIC',date='2026-11-20T12:00:00Z';
const buyerPath='/shida/space/?view=transactions&role=customer&order_ref='+reference;
const sellerPath='/shida/space/?view=transactions&role=seller&store_ref='+store+'&order_ref='+reference;

async function fixture(page:Page,baseURL:string|undefined,{guest=false,denial=false,mismatch=false,malformed=false}={}){
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use an approved loopback Website');
 let signedIn=!guest;
 const requests:string[]=[],writes:unknown[]=[];
 const cartItem={reference:'CI_synthetic',product_reference:'WNP_synthetic',name:'Synthetic negotiable item',variant:null,quantity:1,unit_price:'45.00',line_total:'45.00',currency:'USD',image:null,product_url:null};
 const cart={reference:'C_synthetic',status:'active',currency:'USD',version:1,item_count:1,seller_count:1,product_subtotal:'45.00',delivery_total:'0',grand_total:'45.00',expires_at:'2099-01-01',seller_groups:[{store_reference:store,store_name:'Synthetic seller',subtotal:'45.00',currency:'USD',payment_method:'cash',fulfillment_method:null as string|null,available_methods:['pickup'],delivery_fee:null,delivery_fee_status:null,items:[cartItem]}]};
 const detail={reference:mismatch?'SH-SO-OTHER':reference,shop_reference:store,store_reference:store,source:'fixed',shop_name:'Synthetic seller',store_name:'Synthetic seller',buyer_name:'private fixture',status_label:'Confirmed',created_at:date,updated_at:date,bucket:'action_required',action_revision:'1',allowed_actions:[],total:'45.00',currency:'USD',payment_method:'cash',payment_verified:false,fulfillment_method:'pickup',delivery_details:null,items:[cartItem],timeline:{current:'confirmed',steps:['confirmed','ready','completed']}};
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),path=url.pathname.replace(/\/$/,'');
  const answer=(json:unknown,status=200)=>route.fulfill({json,status});
  if(url.origin!==new URL(baseURL).origin)return route.abort();
  if(!path.startsWith('/api/'))return route.continue();
  requests.push(path);
  if(path.endsWith('/employment/session'))return signedIn?answer({binding:'b'.repeat(64),user:{display_name:'Synthetic participant'}}):answer({},401);
  if(path.endsWith('/security/navigation'))return answer({markets:['wenze'],organization_management:false});
  if(path.endsWith('/cart'))return answer({cart});
  if(path.endsWith('/cart/fulfillment')){cart.seller_groups[0].fulfillment_method='pickup';cart.version++;return answer({cart});}
  if(path.endsWith('/cart/confirm')){
   expect(route.request().headers()['x-shida-session']).toBe('b'.repeat(64));
   writes.push(route.request().postDataJSON());
   return answer({reference:'SH-ORDER-SYNTHETIC',seller_references:[reference],created:true,whatsapp_url:null});
  }
  if(path.endsWith('/orders/'+reference))return denial?answer({detail:'wenze_unavailable'},404):answer(malformed?{reference,shop_reference:store,store_name:detail.store_name}:detail);
  if(path.endsWith('/updates'))return answer({updates:[],unread_count:0});
  if(path.endsWith('/updates/read'))return answer({});
  return answer({},404);
 });
 return {requests,writes,signIn:()=>{signedIn=true;}};
}

test('an individual cash checkout retains guest review and creates a private buyer tracking link',async({page,baseURL})=>{
 const {signIn,writes,requests}=await fixture(page,baseURL,{guest:true});
 await page.goto('/shida/wenze/cart/');
 await expect(page.getByText('Synthetic negotiable item',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Sign in to place your order'})).toBeEnabled();
 expect(writes).toHaveLength(0);
 signIn();await page.evaluate(()=>window.dispatchEvent(new Event('shida-personal-session-changed')));
 const checkout=page.locator('.wenze-web-checkout');
 await expect(checkout.getByText('Cash',{exact:true})).toBeVisible();
 await checkout.getByRole('combobox').selectOption('pickup');
 await checkout.getByRole('button',{name:'Save choice'}).click();
 await checkout.getByRole('button',{name:'Place order'}).click();
 await expect(page.getByRole('heading',{name:'Order placed'})).toBeVisible();
 expect(writes).toEqual([{idempotency_key:expect.any(String)}]);
 await expect(page.getByRole('link',{name:'Track my orders'})).toHaveAttribute('href',buyerPath);
 await page.getByRole('link',{name:'Track my orders'}).click();
 await expect(page.locator('.shida-order-banner')).toContainText(reference);
 expect(requests.some(path=>path.endsWith('/wenze-buyer/orders')||path.endsWith('/personal/transactions'))).toBe(false);
});

test('seller detail refresh loads the exact order without a list lookup or an approval stage',async({page,baseURL})=>{
 const {requests}=await fixture(page,baseURL);
 await page.goto(sellerPath);
 await expect(page.locator('.wo-detail-heading')).toContainText(reference);
 const detailReads=()=>requests.filter(path=>path.endsWith('/orders/'+reference)).length;
 const prior=detailReads();
 await page.reload();
 await expect(page.locator('.wo-detail-heading')).toContainText(reference);
 await expect.poll(detailReads).toBeGreaterThan(prior);
 await expect(page.getByRole('button',{name:/^(Accept|Decline|Reject)$/})).toHaveCount(0);
 await expect(page.getByText('Cash',{exact:true})).toBeVisible();
 expect(requests.some(path=>path.endsWith('/orders')||path.includes('/catalog-imports/options')||path.endsWith('/personal/transactions'))).toBe(false);
});

for(const role of ['buyer','seller'] as const)test(`a ${role} denied or mismatched order never exposes another record`,async({page,baseURL})=>{
 await fixture(page,baseURL,role==='buyer'?{denial:true}:{mismatch:true});
 await page.goto(role==='buyer'?buyerPath:sellerPath);
 const error=role==='buyer'?'We couldn’t load your orders. Please try again.':r6Text('en','unavailable');
 const scope=page.locator(role==='buyer'?'.space-content':'.wz-r6');
 await expect(scope.getByRole('alert').filter({hasText:error})).toBeVisible();
 await expect(page.locator('.wo-detail-heading,.shida-order-banner,.wo-list')).toHaveCount(0);
});

for(const role of ['buyer','seller'] as const)test(`a malformed same-reference ${role} response offers a retry without rendering detail`,async({page,baseURL})=>{
 const {requests}=await fixture(page,baseURL,{malformed:true});
 await page.goto(role==='buyer'?buyerPath:sellerPath);
 const scope=page.locator(role==='buyer'?'.space-content':'.wz-r6');
 const error=role==='buyer'?'We couldn’t load your orders. Please try again.':r6Text('en','error');
 await expect(scope.getByRole('alert').filter({hasText:error})).toBeVisible();
 const detailReads=()=>requests.filter(path=>path.endsWith('/orders/'+reference)).length;
 const prior=detailReads();
 await scope.getByRole('button',{name:role==='buyer'?'Refresh':ordersText('en','retry'),exact:true}).click();
 await expect.poll(detailReads).toBeGreaterThan(prior);
 await expect(scope.getByRole('alert').filter({hasText:error})).toBeVisible();
 await expect(page.locator('.wo-detail-heading,.shida-order-banner,.wo-list')).toHaveCount(0);
 expect(requests.some(path=>path.endsWith('/updates')||path.endsWith('/orders')||path.includes('/catalog-imports/options')||path.endsWith('/personal/transactions'))).toBe(false);
});

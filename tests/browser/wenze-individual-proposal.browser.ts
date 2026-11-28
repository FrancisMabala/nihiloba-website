import {expect,test,type Page} from '@playwright/test';
import {proposalCopy} from '../../app/lib/wenze-individual-proposal-copy';
import {articleManagerCopy} from '../../app/lib/individual-article-manager-copy';

const product='WNP_SYNTHETIC_PROPOSAL',store='WNZ_SYNTHETIC_PROPOSAL',reference='WNR_SYNTHETIC_PROPOSAL',order='SH-SO-SYNTHETIC';
const advertised={amount:'40.00',currency:'USD'},offered={amount:'35.00',currency:'USD'};
const at='2026-11-28T10:00:00Z',thread='MSG_SYNTHETIC';
const buyerUrl='/shida/space/?view=transactions&role=customer&proposal_ref='+reference;
const sellerUrl='/fr/shida/space/?view=listings&tab=article&item='+product+'&article_section=inquiries&article_offset=20&article_proposal='+reference;
const sellerBase='/api/shida/personal/wenze/stores/'+store+'/products/'+product;
const buyerBase='/api/shida/personal/wenze-buyer/proposals/'+reference;

async function fixture(page:Page,baseURL:string|undefined,role:'buyer'|'seller',denied=false,failFirstConvertedRead=false){
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use the approved loopback Website');
 const reads:string[]=[],writes:{path:string;body:Record<string,unknown>}[]=[];
 let accepted=false,converted=false,revision=1,decision:'countered'|'proposed'='proposed';
 const article={public_ref:product,revision:3,status:'active',visible:'true',quick_sell_state:'pending',name:'Article synthétique',price:'40.00',currency:'USD',condition:'used',category:'other',price_negotiable:'yes',available_stock:1,committed_quantity:0,photos:[],individual_terms:{city:'Kinshasa',commune:'Gombe',fulfillment_mode:'pickup_and_delivery',payment_methods:['cash']}};
 const detail=()=>{
  const state=converted?'converted':accepted?'accepted_unreserved':decision==='countered'?'counter_offered':'pending';
  const event=converted?'converted':accepted?'accepted':decision;
  const pendingBy=accepted?null:decision==='countered'?'seller':role==='buyer'?'seller':'buyer';
  return {reference,product_ref:product,store_ref:store,thread_ref:thread,variant_ref:null,viewer_role:role,revision,
   status:state,status_label:state,pending_offer_by:pendingBy,current_event_ref:'WNE_'+revision,
   advertised_amount:advertised,current_amount:offered,agreed_amount:accepted?offered:null,order_ref:converted?order:null,
   available_fulfillment_methods:['pickup','delivery'],allowed_actions:converted?[]:accepted?['finalize']:pendingBy===role?[]:['accept','decline','counter'],
   created_at:at,updated_at:at,next_before_revision:null,
   events:[{reference:'WNE_'+revision,revision,kind:event,actor:pendingBy??'buyer',source_channel:'web',advertised_amount:advertised,current_amount:offered,agreed_amount:accepted?offered:null,note:null,created_at:at}]};
 };
 await page.route('**/*',route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname.replace(/\/$/,'');
  const respond=(json:unknown,status=200)=>route.fulfill({json,status});
  if(url.origin!==new URL(baseURL).origin)return route.abort();
  if(!path.startsWith('/api/'))return route.continue();
  if(path.endsWith('/employment/session'))return respond({binding:'a'.repeat(64),user:{display_name:'Synthetic participant'}});
  if(path.endsWith('/security/navigation'))return respond({markets:['wenze'],organization_management:false});
  if(path.endsWith('/quick-sell'))return respond({store:{public_ref:store,selling_mode:'individual',city:'Kinshasa'}});
  if(path===sellerBase)return respond(article);
  if(path===sellerBase+'/activity'){
   reads.push(path+url.search);
   return respond({section:'inquiries',product_ref:product,items:[],total:0,offset:20,limit:20,next_offset:null});
  }
  const exact=role==='seller'?sellerBase+'/proposals/'+reference:buyerBase;
  if(path===exact){
   reads.push(path+url.search);
   if(denied)return respond({detail:'wenze_unavailable'},404);
   if(converted&&failFirstConvertedRead){failFirstConvertedRead=false;return respond({},503);}
   return respond(detail());
  }
  if(path===exact+'/actions'){
   const body=request.postDataJSON();writes.push({path,body});revision++;
   if(body.action==='accept')accepted=true;
   if(body.action==='counter')decision='countered';
   return respond({replayed:false,event_reference:'WNE_'+revision,event_revision:revision,proposal:detail()});
  }
  if(path===exact+'/checkout-review'){
   writes.push({path,body:request.postDataJSON()});
   return respond({review_ref:'WOR_SYNTHETIC',proposal_reference:reference,proposal_revision:revision,fulfillment_method:'pickup',payment_method:'cash',
    item_amount:offered,delivery_fee_status:'known',delivery_fee:{amount:'0.00',currency:'USD'},total:offered});
  }
  if(path===exact+'/finalize'){
   writes.push({path,body:request.postDataJSON()});revision++;converted=true;
   return respond({created:true,proposal_reference:reference,thread_ref:thread,order_ref:order,master_reference:'SH-ORD-SYNTHETIC',status:'confirmed'},201);
  }
  if(path.includes('/orders'))reads.push(path);
  return respond({},404);
 });
 return {reads,writes};
}

for(const failHistory of [false,true])test('buyer finalization retains the protected order link (history failure='+failHistory+')',async({page,baseURL})=>{
 const {writes}=await fixture(page,baseURL,'buyer',false,failHistory),t=proposalCopy.en;
 await page.setViewportSize({width:390,height:844});
 await page.goto(buyerUrl);
 const proposal=page.locator('.wenze-proposal');
 await proposal.getByRole('button',{name:t.accept,exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:t.accept,exact:true}).click();
 await expect(proposal.getByText(t.unreserved)).toBeVisible();
 expect(writes.map(write=>write.body.action)).toEqual(['accept']);
 await proposal.getByRole('button',{name:t.review,exact:true}).click();
 const dialog=page.getByRole('dialog');
 await dialog.getByLabel(t.method).selectOption('pickup');
 await dialog.getByRole('button',{name:t.review,exact:true}).click();
 await expect(dialog.getByText('35.00 USD',{exact:true}).first()).toBeVisible();
 await dialog.getByRole('button',{name:t.finalize,exact:true}).click();
 await expect(proposal.getByRole('link',{name:t.viewOrder})).toHaveAttribute('href','/shida/space/?view=transactions&role=customer&order_ref='+order);
 if(failHistory){
  const error=proposal.getByRole('alert');
  await expect(error.getByText(t.failed)).toBeVisible();
  await expect(proposal.getByRole('link',{name:t.viewOrder})).toBeVisible();
  await error.getByRole('button',{name:t.retry}).click();
  await expect(proposal.getByRole('heading',{name:t.history})).toBeVisible();
  await expect(error).toHaveCount(0);
 }
 expect(writes.filter(write=>write.path.endsWith('/finalize'))).toHaveLength(1);
 expect(writes[1].body).toEqual({expected_revision:2,fulfillment_method:'pickup'});
 expect(writes[2].body).toEqual({expected_revision:2,review_ref:'WOR_SYNTHETIC',idempotency_key:expect.any(String)});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('seller opens an off-page proposal directly and returns to the same article request page',async({page,baseURL})=>{
 const {reads,writes}=await fixture(page,baseURL,'seller'),t=proposalCopy.fr;
 await page.setViewportSize({width:320,height:844});
 await page.goto(sellerUrl);
 const proposal=page.locator('.wenze-proposal');
 await expect(proposal.getByRole('heading',{name:t.title})).toBeVisible();
 expect(reads.some(path=>path.includes('/activity'))).toBe(false);
 await proposal.getByRole('button',{name:t.counter,exact:true}).click();
 const dialog=page.getByRole('dialog');
 await dialog.getByLabel(t.amount+' (USD)').fill('36,50');
 await dialog.getByRole('button',{name:t.counter,exact:true}).click();
 await expect(proposal.getByRole('button',{name:t.counter,exact:true})).toHaveCount(0);
 expect(writes[0].body).toEqual({action:'counter',amount:'36.50',expected_revision:1,idempotency_key:expect.any(String)});
 await page.reload();
 await expect(proposal.getByRole('heading',{name:t.title})).toBeVisible();
 await page.getByRole('link',{name:new RegExp(articleManagerCopy.fr.backToSection)}).click();
 await expect(page).toHaveURL(/article_offset=20$/);
 await expect(page.locator('.iam-records')).toBeVisible();
 expect(reads.some(path=>path.includes('/orders/'))).toBe(false);
});

test('foreign proposal errors never load the legacy order or activity list',async({page,baseURL})=>{
 const {reads,writes}=await fixture(page,baseURL,'seller',true);
 await page.goto(sellerUrl);
 await expect(page.locator('.wenze-proposal').getByText(proposalCopy.fr.unavailable)).toBeVisible();
 expect(reads.length).toBeGreaterThan(0);
 expect([...new Set(reads)]).toEqual([sellerBase+'/proposals/'+reference+'?language=fr']);
 expect(writes).toEqual([]);
});

import {expect,test,type Page} from '@playwright/test';
import {inquiryContextHash} from '../../app/lib/wenze-conversation';
import {wenzeConversationCopy} from '../../app/lib/wenze-conversation-copy';
import {transactionCopy} from '../../app/lib/wenze-individual-transaction-copy';

const product='WNP_THREAD_FIXTURE',store='WNZ_THREAD_FIXTURE',thread='MSG_THREAD_FIXTURE',inquiry='WNI_THREAD_FIXTURE',order='SH-SO-THREAD-FIXTURE';
const secondThread='MSG_OTHER_FIXTURE';
const backend='/api/shida/personal/wenze-conversations/',at='2026-11-28T10:00:00Z',earlier='2026-11-28T09:00:00Z',later='2026-11-28T11:00:00Z';
const buyer='/shida/space/?view=transactions&role=customer&category=requests&thread_ref='+thread;
const seller='/fr/shida/space/?view=listings&tab=article&item='+product+'&article_section=inquiries&article_offset=20&article_bucket=pending&article_thread='+thread;
const article={public_ref:product,revision:3,status:'active',visible:'true',quick_sell_state:'available',name:'Article synthétique',price:'40.00',currency:'USD',condition:'used',category:'other',price_negotiable:'yes',available_stock:1,committed_quantity:0,photos:[],individual_terms:{city:'Kinshasa',commune:'Gombe',fulfillment_mode:'pickup_and_delivery',payment_methods:['cash']}};

const receiptOrder='SH-SO-012345ABCD';
type ReceiptFixture='order'|'inquiry'|'negotiation'|'tampered';

async function receiptFixture(page:Page,baseURL:string|undefined,kind:ReceiptFixture,olderStatus?:()=>number|Promise<number>){
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use the approved loopback Website');
 const requests:{query:URLSearchParams;binding:string|undefined}[]=[];
 const paid=kind==='order';
 const summary={thread_ref:thread,role:'buyer',kind:kind==='tampered'?'inquiry':kind,product_ref:product,product_title:article.name,store_ref:store,
  inquiry_ref:inquiry,proposal_ref:kind==='negotiation'?'WNR_RECEIPT_FIXTURE':null,order_ref:paid||kind==='tampered'?receiptOrder:null,
  status:paid?'confirmed':kind==='negotiation'?'pending':'open',can_send:false,last_activity_at:at,preview:null,unread_count:0,
  current_amount:kind==='negotiation'?{amount:'40.00',currency:'USD'}:null};
 const amount={amount:'40.00',currency:'USD'};
 const receipt={reference:'WRC_'+receiptOrder,type:'order_event',actor_role:'seller',created_at:at,body:null,event:'payment_confirmed',amount};
 const registered={...receipt,reference:receiptOrder,actor_role:'system',created_at:earlier,event:'registered'};
 const old={reference:'WMS_OLD',type:'message',actor_role:'seller',created_at:earlier,body:'Earlier message',event:null,amount:null};
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname.replace(/\/$/,'')+'/';
  if(url.origin!==new URL(baseURL).origin)return route.abort();
  if(!path.startsWith('/api/'))return route.continue();
  if(path.endsWith('/employment/session/'))return route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Synthetic buyer'}}});
  if(path.endsWith('/security/navigation/'))return route.fulfill({json:{markets:['wenze'],organization_management:false}});
  if(path===backend+thread+'/'){
   expect(request.method()).toBe('GET');
   requests.push({query:url.searchParams,binding:request.headers()['x-shida-session']});
   const before=url.searchParams.get('before');
   const optedIn=url.searchParams.get('include_payment_events')==='true';
   if(before&&paid&&!optedIn)return route.fulfill({status:422,json:{}});
   if(before&&olderStatus){
    const status=await olderStatus();
    if(status!==200)return route.fulfill({status,json:{detail:'wenze_conversation_unavailable'}}).catch(()=>{});
   }
   return route.fulfill({json:{...summary,timeline:before?[old]:paid?(optedIn?[receipt]:[registered]):[],
    next_cursor:before?null:optedIn?'opaque.receipt':'opaque.legacy',read_through:before?old.reference:null}});
  }
  if(path===backend+secondThread+'/')return route.fulfill({json:{...summary,thread_ref:secondThread,kind:'inquiry',
   order_ref:null,status:'open',timeline:[{...old,body:'New thread only'}],next_cursor:null,read_through:old.reference}});
  if(path.endsWith('/wenze-buyer/transactions/'+receiptOrder+'/')){
   expect(request.method()).toBe('GET');
   expect(request.headers()['x-shida-session']).toBe('a'.repeat(64));
   return route.fulfill({json:{order_reference:receiptOrder,role:'buyer',articles:[],...amount,status:'confirmed',
    payment_status:'confirmed',fulfillment_status:'pending',allowed_actions:['confirm_article'],qr_url:null,
    payment_receipt:{receipt_ref:receipt.reference},transaction_summary:null}});
  }
  return route.fulfill({status:404,json:{}});
 });
 return requests;
}

for(const status of [401,403,404,503] as const)test('receipt older-page access '+status,async({page,baseURL})=>{
 let calls=0;
 const queries=await receiptFixture(page,baseURL,'order',()=>calls++===0?status:200),t=wenzeConversationCopy.en;
 await page.goto(buyer);
 const chat=page.locator('.wzc-detail'),older=chat.getByRole('button',{name:t.older});
 const event=chat.getByText(t.cashReceived),amount=chat.getByText('40.00 USD'),link=chat.getByRole('link',{name:t.paymentReceipt});
 await expect(event).toBeVisible();
 await older.click();
 if(status===503){
  await expect(chat.getByRole('alert')).toHaveText(t.failed);
  await expect(event).toBeVisible();
  await expect(amount).toBeVisible();
  await expect(link).toBeVisible();
  await older.click();
  await expect(chat.getByText('Earlier message')).toBeVisible();
 }else{
  await expect(chat.getByRole('alert')).toContainText(t.unavailable);
  for(const locator of [event,amount,link,older])await expect(locator).toHaveCount(0);
 }
 expect(queries.find(item=>item.query.get('before')==='opaque.receipt')).toMatchObject({binding:'a'.repeat(64)});
 expect(queries.filter(item=>item.query.has('before')).every(item=>item.query.get('include_payment_events')==='true')).toBe(true);
});

test('receipt older-page access ignores a denial after switching threads',async({page,baseURL})=>{
 let release=()=>{},started=()=>{};
 const pending=new Promise<number>(resolve=>{release=()=>resolve(403);});
 const requested=new Promise<void>(resolve=>{started=resolve;});
 await receiptFixture(page,baseURL,'order',()=>{started();return pending;});
 const t=wenzeConversationCopy.en,chat=page.locator('.wzc-detail');
 await page.goto(buyer);
 await chat.getByRole('button',{name:t.older}).click();
 await requested;
 try{
  await page.evaluate(url=>history.pushState(null,'',url),buyer.replace(thread,secondThread));
  await expect(chat.getByText('New thread only')).toBeVisible();
 }finally{release();}
 await expect(chat.getByText('New thread only')).toBeVisible();
 await expect(chat.getByRole('alert')).toHaveCount(0);
 await expect(chat.getByText(t.cashReceived)).toHaveCount(0);
});

for(const locale of ['en','fr','ln','sw'] as const)test('receipt timeline and destination on a narrow screen '+locale,async({page,baseURL})=>{
 const queries=await receiptFixture(page,baseURL,'order');
 const prefix=locale==='en'?'':'/'+locale,t=wenzeConversationCopy[locale];
 await page.setViewportSize({width:320,height:720});
 await page.goto(prefix+buyer);
 const chat=page.locator('.wzc-detail');
 const event=chat.getByRole('listitem').filter({hasText:t.cashReceived});
 await expect(event.getByText(t.cashReceived)).toBeVisible();
 await expect(event.getByText(locale==='en'||locale==='sw'?'40.00 USD':'40,00 USD')).toBeVisible();
 expect(queries.slice(0,2).map(item=>item.query.get('include_payment_events'))).toEqual([null,'true']);
 await chat.getByRole('button',{name:t.older}).click();
 await expect(chat.getByText('Earlier message')).toBeVisible();
 expect(queries.some(item=>item.query.get('before')==='opaque.receipt'&&item.query.get('include_payment_events')==='true')).toBe(true);
 expect(queries.every(item=>item.binding==='a'.repeat(64))).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const receiptLink=event.getByRole('link',{name:t.paymentReceipt});
 await expect(receiptLink).toHaveAttribute('href',new RegExp(`^${prefix}/shida/wenze/transaction/?\\?ref=${receiptOrder}#payment-receipt$`));
 expect((await receiptLink.boundingBox())?.height).toBeGreaterThanOrEqual(44);
 await receiptLink.focus();
 await receiptLink.press('Enter');
 const target=page.getByRole('region',{name:transactionCopy[locale].receipt});
 await expect(target).toHaveAttribute('id','payment-receipt');
 await expect(target).toBeFocused();
 await expect(target.getByRole('button',{name:transactionCopy[locale].preparePdf+': '+transactionCopy[locale].receipt})).toBeVisible();
});

for(const kind of ['inquiry','negotiation','tampered'] as const)test('legacy receipt mode stays off for '+kind,async({page,baseURL})=>{
 const queries=await receiptFixture(page,baseURL,kind);
 const t=wenzeConversationCopy.en;
 await page.goto(buyer);
 const chat=page.locator('.wzc-detail');
 if(kind==='tampered'){
  await expect(chat.getByRole('alert')).toContainText(t.failed);
 }else{
  await chat.getByRole('button',{name:t.older}).click();
  await expect(chat.getByText('Earlier message')).toBeVisible();
  expect(queries[1].query.get('before')).toBe('opaque.legacy');
 }
 expect(queries.length).toBeGreaterThan(0);
 expect(queries.every(item=>!item.query.has('include_payment_events'))).toBe(true);
});

async function fixture(page:Page,baseURL:string|undefined,role:'buyer'|'seller',foreign=false,holdSend=false,holdRead=false,handoff?:{hold?:boolean}){
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use the approved loopback Website');
 const query:string[]=[],commands:Record<string,unknown>[]=[],readCursors:string[]=[],actorReads:string[]=[];
 const counterpart=role==='buyer'?'seller':'buyer';
 const old={reference:'WMS_OLD',type:'message',actor_role:counterpart,created_at:earlier,body:'Earlier message',event:null,amount:null};
 const initial={reference:'WMS_RECEIVED',type:'message',actor_role:counterpart,created_at:at,body:'Question about collection',event:null,amount:null};
 const evt={reference:order,type:'order_event',actor_role:'system',created_at:earlier,body:null,event:'registered',amount:null};
 let unread=1,sent=false,promoted=false,changedActor=false,release=()=>{},releaseRead=()=>{},newMessage=false;
 const pending=new Promise<void>(resolve=>{release=resolve;});
 const pendingRead=new Promise<void>(resolve=>{releaseRead=resolve;});
 let releaseHandoff=()=>{},handoffRequests=0,handoffSettled=0;
 const pendingHandoff=new Promise<void>(resolve=>{releaseHandoff=resolve;});
 let releaseSession=()=>{};
 const pendingSession=new Promise<void>(resolve=>{releaseSession=resolve;});
 const tied={...initial,reference:'WMS_TIED',body:'Tied timestamp sibling'};
 const incoming={...initial,reference:'WMS_NEW',created_at:later,body:'New unread message'};
 let mine={...initial,reference:'WMS_REPLY',actor_role:role,created_at:later,body:'I can collect tomorrow'};
 const other={...initial,reference:'WMS_OTHER',body:'Other thread only'};
 const summary=()=>({thread_ref:thread,role,kind:promoted?'order':'inquiry',product_ref:product,product_title:article.name,store_ref:store,
  inquiry_ref:inquiry,proposal_ref:null,order_ref:promoted?order:null,status:promoted?'confirmed':'open',can_send:true,can_handoff:!!handoff,last_activity_at:sent?later:at,preview:sent?mine.body:initial.body,unread_count:unread,current_amount:null});
 const alternate=()=>({...summary(),thread_ref:secondThread,inquiry_ref:'WNI_OTHER_FIXTURE',preview:other.body,unread_count:0});
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname.endsWith('/')?url.pathname:url.pathname+'/';
  const respond=(json:unknown,status=200)=>route.fulfill({json,status});
  if(url.origin!==new URL(baseURL).origin)return route.abort();
  if(!path.startsWith('/api/'))return route.continue();
  if(path.endsWith('/employment/session/')){
   if(changedActor&&handoff?.hold)await pendingSession;
   return respond({binding:(changedActor?'b':'a').repeat(64),user:{display_name:'Synthetic participant'}}).catch(()=>{});
  }
  if(path.endsWith('/security/navigation/'))return respond({markets:['wenze'],organization_management:false});
  if(path.endsWith('/quick-sell/'))return respond({store:{public_ref:store,selling_mode:'individual',city:'Kinshasa'}});
  if(path.endsWith('/products/'+product+'/'))return respond(article);
  if(path.endsWith('/products/'+product+'/activity/'))return respond({section:'inquiries',product_ref:product,items:[],total:0,offset:20,limit:20,next_offset:null});
  if(path===backend){
   query.push(path+url.search);return respond({items:role==='seller'||url.searchParams.get('section')!=='orders'?[...(changedActor?[alternate()]:[summary(),alternate()])]:[],next_cursor:null});
  }
  if(path===backend+'open-order/'){
   const body=request.postDataJSON();
   if(body.order_ref!==order)return respond({},404);
   promoted=true;return respond(summary());
  }
  if(path===backend+secondThread+'/'){
   actorReads.push(request.headers()['x-shida-session']);
   return respond({...alternate(),timeline:[other],next_cursor:null,read_through:other.reference});
  }
  if(path===backend+thread+'/'){
   query.push(path+url.search);
   if(foreign||changedActor)return respond({detail:'wenze_conversation_unavailable'},404);
   if(url.searchParams.has('before'))return respond({...summary(),timeline:[old],next_cursor:null,read_through:old.reference});
   return respond({...summary(),timeline:[...(promoted?[evt]:[]),initial,...(sent?[mine]:[]),...(holdRead&&!newMessage?[tied]:[]),...(newMessage?[incoming]:[])],next_cursor:'opaque.earlier',read_through:newMessage?incoming.reference:sent?mine.reference:initial.reference});
  }
  if(path===backend+thread+'/read/'){
   const body=request.postDataJSON();readCursors.push(body.through);
   if(holdRead&&body.through===initial.reference){await pendingRead;return respond({unread_count:0}).catch(()=>{});}
   unread=0;return respond({unread_count:0});
  }
  if(path===backend+thread+'/whatsapp/'){
   expect(request.method()).toBe('POST');
   expect(request.postData()).toBeNull();
   expect(url.search).toBe('');
   handoffRequests++;
   if(handoff?.hold)await pendingHandoff;
   else if(handoffRequests===1)return respond({detail:'wenze_whatsapp_unavailable'},503);
   return respond({whatsapp_url:'https://wa.me/15550102030?text=SHIDA+WENZE+WCH_'+'s'.repeat(32),
    expires_at:new Date(Date.now()+90000).toISOString()}).catch(()=>{}).finally(()=>{handoffSettled++;});
  }
  if(path===backend+thread+'/messages/'){
   const body=request.postDataJSON();commands.push(body);
   if(holdSend){await pending;return respond({created:true,message:mine,unread_count:unread,thread_ref:thread,idempotency_key:body.idempotency_key},201).catch(()=>{});}
   if(!sent){sent=true;return respond({},503);}
   if(body.body!==mine.body)mine={...mine,body:body.body};
   return respond({created:false,message:mine,unread_count:unread,thread_ref:thread,idempotency_key:body.idempotency_key});
  }
  if(path.endsWith('/transactions/'))return respond({counts:{all:0,orders:0,requests:0,documents:0},items:[],documents:[],page:1,page_size:10,has_more:false});
  return respond({},404);
 });
 return {query,commands,readCursors,actorReads,release,releaseRead,releaseHandoff,releaseSession,
  handoffCount:()=>handoffRequests,settledHandoffs:()=>handoffSettled,receive:()=>{newMessage=true;unread=1;},switchActor:()=>{changedActor=true;}};
}

test('WhatsApp retry opens only the official scoped link and preserves the draft on a narrow screen',async({page,context,baseURL})=>{
 const seen=await fixture(page,baseURL,'seller',false,false,false,{}),t=wenzeConversationCopy.fr;
 let navigations=0,referrer:string|undefined;
 await context.route('https://wa.me/**',async route=>{
  navigations++;referrer=route.request().headers()['referer'];
  await route.fulfill({body:'Isolated WhatsApp destination'});
 });
 await page.setViewportSize({width:320,height:760});
 await page.goto(seller);
 const chat=page.locator('.wzc-detail'),action=chat.getByRole('button',{name:t.whatsappContinue});
 const draft=chat.getByRole('textbox',{name:t.message,exact:true});
 await draft.fill('Brouillon à conserver');
 expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(44);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await action.focus();
 await action.press('Enter');
 await expect(chat.getByRole('alert')).toContainText(t.whatsappFailed);
 await expect(action).toBeFocused();
 expect(navigations).toBe(0);
 await expect(draft).toHaveValue('Brouillon à conserver');
 await expect.poll(()=>context.pages().length).toBe(1);
 await action.click();
 await expect.poll(()=>navigations).toBe(1);
 expect(referrer).toBeUndefined();
 expect(seen.handoffCount()).toBe(2);
 await expect(draft).toHaveValue('Brouillon à conserver');
 await expect(page).toHaveURL(/article_offset=20.*article_thread=MSG_THREAD_FIXTURE/);
});

for(const change of ['thread','actor','login','storage'] as const)test('WhatsApp ignores a delayed link after changing '+change,async({page,context,baseURL})=>{
 const seen=await fixture(page,baseURL,'buyer',false,false,false,{hold:true}),t=wenzeConversationCopy.en;
 let navigations=0;
 await context.route('https://wa.me/**',async route=>{navigations++;await route.abort();});
 await page.addInitScript(()=>{
  const nativeFetch=window.fetch;
  window.fetch=(input,init)=>{
   if(typeof input==='string'&&input.endsWith('/whatsapp/')&&init?.signal){
    Object.assign(window,{pendingWhatsAppSignal:init.signal});
   }
   return nativeFetch(input,init);
  };
 });
 await page.setViewportSize({width:1440,height:900});
 await page.goto(buyer+'&conversation_list=1');
 const chat=page.locator('.wzc-detail');
 const popupReady=page.waitForEvent('popup');
 await chat.getByRole('button',{name:t.whatsappContinue}).click();
 const popup=await popupReady;
 await expect.poll(seen.handoffCount).toBe(1);
 await page.bringToFront();
 if(change==='thread'){
  await page.locator('.wzc-list').getByRole('link').filter({hasText:'Other thread only'}).click();
  await expect(chat.getByText('Other thread only',{exact:true})).toBeVisible();
 }else{
  seen.switchActor();
  const signals=await page.evaluate(change=>{
   const signal=(window as Window&{pendingWhatsAppSignal?:AbortSignal}).pendingWhatsAppSignal;
   if(!signal)throw Error('Missing pending synthetic WhatsApp signal');
   const before=signal.aborted;
   if(change==='storage')window.dispatchEvent(new StorageEvent('storage',{key:'shida-personal-login-unconfirmed'}));
   else window.dispatchEvent(new Event(change==='login'?'shida-personal-login-attempt':'shida-personal-session-changed'));
   return {before,after:signal.aborted};
  },change);
  expect(signals).toEqual({before:false,after:true});
 }
 seen.releaseHandoff();
 await expect.poll(seen.settledHandoffs).toBe(1);
 await expect.poll(()=>popup.isClosed()).toBe(true);
 expect(navigations).toBe(0);
 if(change!=='thread'){
  seen.releaseSession();
  await expect(chat.getByRole('alert')).toContainText(t.unavailable);
 }
});

for(const origin of ['same','cross'] as const)test('WhatsApp leaves a repurposed '+origin+'-origin tab alone',async({page,context,baseURL})=>{
 const seen=await fixture(page,baseURL,'buyer',false,false,false,{hold:true}),t=wenzeConversationCopy.en;
 const replacement=new URL('/synthetic-handoff-repurposed',origin==='same'?baseURL:'https://replacement.test').href;
 let navigations=0;
 await context.route(replacement,route=>route.fulfill({body:'Repurposed synthetic tab'}));
 await context.route('https://wa.me/**',async route=>{navigations++;await route.abort();});
 await page.goto(buyer);
 const chat=page.locator('.wzc-detail'),draft=chat.getByRole('textbox',{name:t.message,exact:true});
 await draft.fill('Preserve this draft');
 const popupReady=page.waitForEvent('popup');
 await chat.getByRole('button',{name:t.whatsappContinue}).click();
 const popup=await popupReady;
 await expect.poll(seen.handoffCount).toBe(1);
 await popup.goto(replacement);
 seen.releaseHandoff();
 await expect.poll(seen.settledHandoffs).toBe(1);
 await expect(chat.getByRole('alert')).toContainText(t.whatsappFailed);
 await expect(draft).toHaveValue('Preserve this draft');
 await expect(popup).toHaveURL(replacement);
 await expect(popup.getByText('Repurposed synthetic tab')).toBeVisible();
 expect(navigations).toBe(0);
});

test('buyer history stays chronological and ambiguous retry reuses the same command',async({page,baseURL})=>{
 const seen=await fixture(page,baseURL,'buyer'),t=wenzeConversationCopy.en;
 await page.setViewportSize({width:390,height:844});
 await page.goto(buyer);
 const chat=page.locator('.wzc-detail');
 await chat.getByRole('button',{name:t.older,exact:true}).click();
 await expect(chat.locator('.wzc-timeline li').first()).toContainText('Earlier message');
 await chat.getByLabel(t.message,{exact:true}).fill('I can collect tomorrow');
 await chat.getByRole('button',{name:t.send,exact:true}).click();
 await expect(chat.getByRole('alert')).toContainText(t.sendFailed);
 await chat.getByRole('button',{name:t.retry,exact:true}).click();
 await expect(chat.getByText('I can collect tomorrow',{exact:true})).toHaveCount(1);
 expect(seen.commands).toHaveLength(2);
 expect(seen.commands[0]).toEqual(seen.commands[1]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const width of [320,1440])test('off-page seller thread and exact article return at '+width,async({page,baseURL})=>{
 const seen=await fixture(page,baseURL,'seller'),t=wenzeConversationCopy.fr;
 await page.setViewportSize({width,height:900});
 await page.goto(seller);
 await page.bringToFront();
 const chat=page.locator('.wzc-detail');
 await expect(chat.getByText('Question about collection',{exact:true})).toBeVisible();
 await chat.getByText('Question about collection',{exact:true}).scrollIntoViewIfNeeded();
 await expect.poll(()=>seen.readCursors.includes('WMS_RECEIVED')).toBe(true);
 const list=page.locator('.wzc-list');
 if(width===320)await expect(list).toBeHidden();else await expect(list).toBeVisible();
 expect(seen.query.some(path=>path.includes('/'+thread+'/?product_ref='+product))).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await chat.getByRole('link',{name:t.back}).click();
 await expect(page).toHaveURL(/article_offset=20&article_bucket=pending$/);
 await expect(list).toBeVisible();
});

test('exact order opens the same earlier inquiry thread and unauthorized links reveal no composer',async({page,baseURL})=>{
 const seen=await fixture(page,baseURL,'buyer');
 await page.goto('/shida/space/?view=transactions&role=customer&category=orders&conversation_order='+order);
 const chat=page.locator('.wzc-detail');
 await expect(chat.getByText('Question about collection',{exact:true})).toBeVisible();
 expect(seen.query.some(path=>path.includes('/'+thread+'/'))).toBe(true);
 await page.unroute('**/*');
 await fixture(page,baseURL,'buyer',true);
 await page.goto(buyer);
 await expect(chat.getByRole('alert')).toContainText(wenzeConversationCopy.en.unavailable);
 await expect(chat.getByRole('textbox')).toHaveCount(0);
});


test('editing an ambiguous draft gets a new key and focus does not replace earlier history',async({page,baseURL})=>{
 const seen=await fixture(page,baseURL,'buyer'),t=wenzeConversationCopy.en;
 await page.goto(buyer);
 const chat=page.locator('.wzc-detail'),draft=chat.getByRole('textbox',{name:t.message,exact:true});
 await chat.getByRole('button',{name:t.older,exact:true}).click();
 await expect(chat.getByText('Earlier message',{exact:true})).toBeVisible();
 await draft.fill('I can collect tomorrow');
 await chat.getByRole('button',{name:t.send,exact:true}).click();
 await expect(chat.getByRole('alert')).toContainText(t.sendFailed);
 await expect(draft).toHaveValue('I can collect tomorrow');
 await draft.fill('I can collect later');
 await draft.focus();
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(draft).toBeFocused();
 await expect(chat.getByText('Earlier message',{exact:true})).toBeVisible();
 await chat.getByRole('button',{name:t.send,exact:true}).click();
 await expect(chat.getByText('I can collect later',{exact:true})).toBeVisible();
 expect(seen.commands[0].idempotency_key).not.toBe(seen.commands[1].idempotency_key);
});

test('a delayed old-thread send cannot reach a new thread or a different bound actor',async({page,baseURL})=>{
 const seen=await fixture(page,baseURL,'buyer',false,true),t=wenzeConversationCopy.en;
 await page.setViewportSize({width:1440,height:900});
 await page.goto(buyer+'&conversation_list=1');
 const chat=page.locator('.wzc-detail');
 await chat.getByLabel(t.message,{exact:true}).fill('I can collect tomorrow');
 await chat.getByRole('button',{name:t.send,exact:true}).click();
 await expect.poll(()=>seen.commands.length).toBe(1);
 await page.locator('.wzc-list').getByRole('link').filter({hasText:'Other thread only'}).click();
 await expect(chat.getByText('Other thread only',{exact:true})).toBeVisible();
 expect(seen.readCursors).not.toContain('WMS_OTHER');
 seen.switchActor();
 await page.evaluate(()=>window.dispatchEvent(new Event('shida-personal-session-changed')));
 await expect.poll(()=>seen.actorReads.includes('b'.repeat(64))).toBe(true);
 await expect(chat.getByText('Other thread only',{exact:true})).toBeVisible();
 seen.release();
 await expect(chat.getByText('I can collect tomorrow',{exact:true})).toHaveCount(0);
 await expect(chat.getByLabel(t.message,{exact:true})).toHaveValue('');
 expect(seen.commands).toHaveLength(1);
});


test('a stale read cannot clear a newer cursor or strand its read request',async({page,baseURL})=>{
 const seen=await fixture(page,baseURL,'buyer',false,false,true),t=wenzeConversationCopy.en;
 await page.addInitScript(()=>{
  const seen:string[]=[];
  Object.assign(window,{observedMessages:seen});
  const Native=window.IntersectionObserver;
  window.IntersectionObserver=class extends Native{
   observe(target:Element){if(target.closest('.wzc-timeline'))seen.push(target.textContent??'');super.observe(target);}
  };
 });
 await page.goto(buyer);
 await page.bringToFront();
 const chat=page.locator('.wzc-detail');
 await chat.getByText('Question about collection',{exact:true}).scrollIntoViewIfNeeded();
 await expect.poll(()=>seen.readCursors).toEqual(['WMS_RECEIVED']);
 const observed=await page.evaluate(()=>Object.getOwnPropertyDescriptor(window,'observedMessages')?.value as string[]);
 expect(observed.some(label=>label.includes('Question about collection'))).toBe(true);
 expect(observed.some(label=>label.includes('Tied timestamp sibling'))).toBe(false);
 seen.receive();
 await chat.getByRole('button',{name:t.refresh,exact:true}).click();
 await chat.getByText('New unread message',{exact:true}).scrollIntoViewIfNeeded();
 seen.releaseRead();
 await expect.poll(()=>seen.readCursors).toEqual(['WMS_RECEIVED','WMS_NEW']);
});

async function checkoutFixture(page:Page,baseURL:string|undefined,linked:boolean,requiresReview=false){
 if(!baseURL||!['127.0.0.1','localhost','[::1]'].includes(new URL(baseURL).hostname))throw Error('Use the approved loopback Website');
 let release=()=>{};
 const pending=new Promise<void>(resolve=>{release=resolve;});
 const writes:Record<string,unknown>[]=[],verified:string[]=[];
 const priceChange={code:'price_changed',item_reference:'CI_THREAD',current_value:'42.00'};
 let accepted=false;
 const item={reference:'CI_THREAD',product_reference:product,name:'Checkout item',variant:null,quantity:1,unit_price:'40.00',line_total:'40.00',currency:'USD',image:null,product_url:null};
 const cart={reference:'C_THREAD',status:'active',currency:'USD',version:8,item_count:1,seller_count:1,product_subtotal:'40.00',delivery_total:'0.00',grand_total:'40.00',expires_at:'2099-01-01',seller_groups:[{store_reference:store,store_name:'Synthetic seller',subtotal:'40.00',currency:'USD',payment_method:'cash',fulfillment_method:'pickup',available_methods:['pickup'],delivery_fee:'0.00',delivery_fee_status:'known',items:[item]}]};
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname.replace(/\/$/,'');
  const respond=(json:unknown,status=200)=>route.fulfill({json,status});
  if(url.origin!==new URL(baseURL).origin)return route.abort();
  if(!path.startsWith('/api/'))return route.continue();
  if(path.endsWith('/employment/session'))return respond({binding:'a'.repeat(64),user:{display_name:'Synthetic participant'}});
  if(path.endsWith('/security/navigation'))return respond({markets:['wenze'],organization_management:false});
  if(path.endsWith('/cart'))return respond({cart});
  if(path.endsWith('/cart/fulfillment'))return respond({cart});
  if(path.endsWith('/cart/validate'))return respond({cart,valid:!requiresReview||accepted,conflicts:requiresReview&&!accepted?[priceChange]:[]});
  if(path.endsWith('/cart/accept-price-changes')){
   accepted=true;cart.version=9;cart.product_subtotal=cart.grand_total='42.00';
   item.unit_price=item.line_total='42.00';return respond({cart});
  }
  if(path.endsWith('/'+thread)||path.endsWith('/'+secondThread)){verified.push(path);return respond({
   thread_ref:path.endsWith(thread)?thread:secondThread,role:'buyer',kind:'inquiry',product_ref:product,product_title:item.name,store_ref:store,
   inquiry_ref:inquiry,proposal_ref:null,order_ref:null,status:'open',can_send:true,last_activity_at:at,preview:null,unread_count:0,current_amount:null});}
  if(path.endsWith('/cart/confirm')){
   writes.push(req.postDataJSON());
   if(writes.length===1){
    if(requiresReview)return respond({error:{code:'cart_conflict',conflicts:[priceChange]}},409);
    await pending;if(!linked)return respond({},503);
   }
   return respond({reference:'SH-ORDER-SYNTHETIC',seller_references:[order],created:true,whatsapp_url:null},201);
  }
  return respond({},404);
 });
 return {writes,verified,release};
}
for(const linked of [false,true])test('checkout freezes original context and ignores a delayed success after a fragment change ('+linked+')',async({page,baseURL})=>{
 const original=linked?inquiryContextHash(thread,product):'',newHash=inquiryContextHash(secondThread,product);
 const {writes,release}=await checkoutFixture(page,baseURL,linked);
 await page.goto('/shida/wenze/cart/'+original);
 const checkout=page.locator('.wenze-web-checkout');
 await checkout.getByRole('combobox').selectOption('pickup');
 await checkout.getByRole('button',{name:'Save choice',exact:true}).click();
 await checkout.getByRole('button',{name:'Place order',exact:true}).click();
 await expect.poll(()=>writes.length).toBe(1);
 await page.evaluate(value=>{window.location.hash=value;},newHash);
 await expect(checkout.getByText(wenzeConversationCopy.en.checkoutChanged,{exact:true})).toBeVisible();
 release();
 await expect(checkout.getByRole('button',{name:'Place order',exact:true})).toBeDisabled();
 await expect(page).toHaveURL(/MSG_OTHER_FIXTURE/);
 await checkout.getByRole('button',{name:wenzeConversationCopy.en.restoreCheckout}).click();
 await checkout.getByRole('button',{name:'Place order',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Order placed',exact:true})).toBeVisible();
 expect(writes).toHaveLength(2);
 expect(writes[1]).toEqual(writes[0]);
 if(linked)expect(writes[0]).toMatchObject({inquiry_thread_ref:thread,inquiry_cart_version:8});
 else expect(Object.keys(writes[0])).toEqual(['idempotency_key']);
});

for(const linked of [false,true])test('a definite price conflict permits explicit re-review with a fresh key ('+linked+')',async({page,baseURL})=>{
 const {writes,verified}=await checkoutFixture(page,baseURL,linked,true);
 await page.goto('/shida/wenze/cart/'+(linked?inquiryContextHash(thread,product):''));
 const checkout=page.locator('.wenze-web-checkout');
 await checkout.getByRole('combobox').selectOption('pickup');
 await checkout.getByRole('button',{name:'Save choice',exact:true}).click();
 await checkout.getByRole('button',{name:'Place order',exact:true}).click();
 const review=checkout.getByRole('button',{name:wenzeConversationCopy.en.reviewCheckoutAgain});
 await expect(review).toBeDisabled();
 await page.getByRole('button',{name:/Accept.*price/i}).click();
 await expect(review).toBeEnabled();
 await expect(checkout.getByRole('button',{name:'Place order',exact:true})).toBeDisabled();
 const checksBefore=verified.length;
 await review.click();
 await checkout.getByRole('button',{name:'Place order',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Order placed',exact:true})).toBeVisible();
 expect(writes).toHaveLength(2);
 expect(writes[1].idempotency_key).not.toBe(writes[0].idempotency_key);
 if(linked){
  expect(verified.length).toBeGreaterThan(checksBefore);
  expect(writes[0]).toMatchObject({inquiry_thread_ref:thread,inquiry_cart_version:8});
  expect(writes[1]).toMatchObject({inquiry_thread_ref:thread,inquiry_cart_version:9});
 }
});

import {test,expect,type BrowserContext,type Page} from '@playwright/test';
const evidence='C:/NIHILOBA/release-evidence/mes-commandes-demandes-20261207/screenshots';
const binding='a'.repeat(64);
const activity=[
 {id:'wenze:SH-SO-123456789A',kind:'wenze',module:'wenze',destination_kind:'wenze_transaction',role:'customer',category:'orders',reference:'SH-SO-123456789A',related_reference:null,title:'White shoes',merchant_name:null,status:'processing',date:'2026-11-29T10:00:00Z',amount:'45.00',currency:'USD',thumbnail_url:'https://images.example.test/order.jpg',details:{}},
 {id:'meda_proposal:MEQ_demo',kind:'meda_proposal',module:'meda',destination_kind:'meda_proposal',role:'customer',category:'requests',reference:'MEQ_demo',related_reference:null,title:'Cargo to Matadi',merchant_name:null,status:'proposed',date:'2026-11-28T12:00:00Z',amount:null,currency:null,details:{}},
 {id:'inquiry:MSG_demo',kind:'inquiry',module:'wenze',destination_kind:'wenze_inquiry',role:'customer',category:'requests',reference:'MSG_demo',related_reference:'WNI_demo',title:'',merchant_name:null,status:'open',date:'2026-11-27T12:00:00Z',amount:null,currency:null,details:{}}
];
const finance=[
 {id:'payments:wenze:1',kind:'wenze',module:'wenze',destination_kind:'wenze_transaction',role:'customer',category:'documents',reference:'SH-SO-123456789A',related_reference:null,title:'White shoes',status:'confirmed',date:'2026-11-29T11:00:00Z',amount:'45.00',currency:'USD',details:{},section:'payments',payment_method:'cash',document_kind:'payment-receipt',document_url:'/api/dashboard/personal/wenze-buyer/transactions/SH-SO-123456789A/documents/payment-receipt?language=fr'},
 {id:'payments:food:1',kind:'food',module:'restaurants',destination_kind:'food',role:'customer',category:'documents',reference:'ROD_DEMO',related_reference:null,title:'Family meal',status:'confirmed',date:'2026-11-28T11:00:00Z',amount:'20000.00',currency:'CDF',details:{},section:'payments',payment_method:'external_mobile_money',document_kind:'order-receipt',document_url:'/api/dashboard/personal/restaurant-orders/ROD_DEMO/receipt'}
];
async function fixture(page:Page,context:BrowserContext){
 await context.addCookies([{name:'nihiloba_personal_session',value:'batch5-acceptance-session',domain:'127.0.0.1',path:'/'}]);
 await page.route('https://images.example.test/order.jpg',route=>route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==','base64')}));
 await page.route('**/api/**',route=>{
  const url=new URL(route.request().url()),path=url.pathname.replace(/\/$/,'');
  const reply=(json:unknown,status=200)=>route.fulfill({status,json});
  if(path.endsWith('/api/shida/cart'))return reply({items:[],count:0});
  if(path.endsWith('/employment/session'))return reply({binding,user:{display_name:'Customer Test'}});
  if(path.endsWith('/transactions/activity')){
   const rows=activity.filter(row=>(!url.searchParams.has('module')||url.searchParams.get('module')==='all'||row.module===url.searchParams.get('module'))&&(!url.searchParams.has('type')||url.searchParams.get('type')==='all'||row.category===url.searchParams.get('type'))&&(!url.searchParams.has('status')||url.searchParams.get('status')==='all'||url.searchParams.get('status')==='ongoing'));
   return reply({items:rows,page:1,page_size:10,total:rows.length,has_more:false,statuses:['processing','proposed']});
  }
  if(path.endsWith('/transactions/financial-history'))return reply({items:finance,page:1,page_size:10,total:finance.length,has_more:false});
  if(path.endsWith('/transactions/summary'))return reply({orders:1,requests:2,total:3});
  if(path.endsWith('/personal/transactions'))return reply({role:url.searchParams.get('role')??'customer',counts:{all:0,orders:0,requests:0,documents:0},items:[],documents:[],page:1,page_size:10,has_more:false});
  if(path.endsWith('/security/navigation'))return reply({can_manage:false,markets:[],organization_management:false,activity_counts:{listings:0},travel_profiles:[]});
  if(path.endsWith('/wenze/stores'))return reply({stores:[]});
  if(path.endsWith('/personal/restaurants'))return reply({items:[],total:0,actions:[]});
  if(path.endsWith('/personal/services'))return reply({profiles:[]});
  if(path.endsWith('/services/capabilities'))return reply({capabilities:['profile']});
  if(path.endsWith('/apartments/manage'))return reply({items:[],has_more:false});
  if(path.includes('/notifications'))return reply({items:[],next_cursor:null,unread_count:0});
  return reply({},404);
 });
}
const paths=['customer-activity','transactions','overview'] as const;
for(const locale of ['fr','en','ln','sw'] as const)test(`financial history presentation ${locale}`,async({page,context})=>{
 await fixture(page,context);await page.setViewportSize({width:390,height:900});
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=transactions`);
 const reject=page.getByRole('button',{name:locale==='fr'?'Tout refuser':locale==='en'?'Reject all':locale==='ln'?'Boya nyonso':'Kataa zote'});
 if(await reject.isVisible().catch(()=>false))await reject.click();
 await expect(page.locator('.customer-financial-tabs button')).toHaveCount(4);
 await expect(page.locator('.is-financial .customer-activity-card')).toHaveCount(2);
 await expect(page.locator('.customer-activity-payment-warning')).toHaveCount(1);
 await expect(page.locator('.customer-financial-info summary')).toHaveText(locale==='fr'?'À propos des montants':locale==='en'?'About these amounts':locale==='ln'?'Mpo na mbongo oyo':'Kuhusu kiasi hiki');
 await expect(page.locator('.is-financial .customer-activity-row-link')).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('financial filters and disclosure retain their behavior',async({page,context})=>{
 const queries:string[]=[];page.on('request',request=>{if(request.url().includes('/transactions/financial-history/'))queries.push(request.url());});
 await fixture(page,context);await page.setViewportSize({width:390,height:900});
 await page.goto('/fr/shida/space?view=transactions');
 const reject=page.getByRole('button',{name:'Tout refuser'});if(await reject.isVisible().catch(()=>false))await reject.click();
 const filter=page.locator('.is-financial .customer-activity-filter-trigger');await filter.click();
 const dialog=page.getByRole('dialog',{name:'Filtres'});await expect(dialog.getByRole('group',{name:'Statut'})).toHaveCount(0);
 await dialog.getByRole('button',{name:'Meda'}).click();await dialog.getByRole('button',{name:'Plus anciennes'}).click();
 await dialog.getByRole('button',{name:'Afficher les résultats'}).click();
 await expect(page.locator('.is-financial .customer-activity-active-filters')).toContainText('Marché: Meda · Trier par: Plus anciennes');
 await expect.poll(()=>queries.some(query=>{const params=new URL(query).searchParams;return params.get('module')==='meda'&&params.get('sort')==='oldest'&&params.get('section')==='all'&&!params.has('status');})).toBe(true);
 await expect(page.locator('.customer-financial-info p')).not.toBeVisible();
 await page.locator('.customer-financial-info summary').click();
 await expect(page.locator('.customer-financial-info p')).toContainText('devises d’origine');
});
for(const width of [320,1440])test(`financial responsive layout ${width}`,async({page,context})=>{
 await fixture(page,context);await page.setViewportSize({width,height:900});await page.goto('/fr/shida/space?view=transactions');
 const reject=page.getByRole('button',{name:'Tout refuser'});await reject.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await reject.isVisible().catch(()=>false))await reject.click();
 await expect(page.locator('.customer-financial-tabs button[aria-current=page]')).toHaveCount(1);
 await expect(page.locator('.is-financial .customer-activity-card')).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`test-results/account-transactions-20261207/financial-${width}.png`,fullPage:true});
});
for(const width of [320,1440])test(`confirmed Meda rows keep their layout at ${width}`,async({page,context})=>{
 await fixture(page,context);await page.route('**/api/shida/personal/meda/enquiries/?*',route=>route.fulfill({json:{page:1,has_more:false,items:[{reference:'MEQ_fixture',listing:{title:'Paris to Kinshasa'},agreement_mutual:true,transaction:{status:'reserved',role:'sender',actions:[],recovery:null}}]}}));
 await page.setViewportSize({width,height:900});await page.goto('/fr/shida/space?view=transactions');
 const row=page.locator('.customer-activity-meda-confirmed .customer-activity-card');await expect(row).toHaveCount(1);
 expect(await row.evaluate(element=>getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(width===320?1:2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('empty financial history uses the shared wallet state',async({page,context})=>{
 await fixture(page,context);await page.route('**/api/shida/personal/transactions/financial-history/?*',route=>route.fulfill({json:{items:[],page:1,page_size:10,total:0,has_more:false}}));
 await page.setViewportSize({width:390,height:900});await page.goto('/fr/shida/space?view=transactions');
 await expect(page.locator('.is-financial .shida-compact-empty')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Aucune transaction'})).toBeVisible();
 await expect(page.locator('.is-financial .shida-compact-empty a')).toHaveAttribute('href','/fr/shida');
});
for(const width of [390,1440])test(`listings heading avoids mobile repetition at ${width}`,async({page,context})=>{
 await fixture(page,context);
 await page.route('**/api/shida/personal/job-offer/?kind=catalogue',route=>route.fulfill({json:{rows:[],version:'fixture',values:{},profile:null}}));
 await page.route('**/api/shida/personal/meda/listings/?*',route=>route.fulfill({json:{items:[],has_more:false,total:0,all_total:0}}));
 await page.setViewportSize({width,height:900});await page.goto('/fr/shida/space?view=listings');
 await expect(page.locator('.my-listings h1.space-page-title')).toHaveCSS('position',width===390?'absolute':'static');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
for(const locale of ['fr','en','ln','sw'] as const)test(`Batch 5 pages ${locale}`,async({page,context})=>{
 await fixture(page,context);
 for(const width of locale==='fr'?[320,360,390,430,820,1440]:[320,390,1440]){
  await page.setViewportSize({width,height:900});
  for(const view of paths){
   await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=${view}`);
   const reject=page.getByRole('button',{name:locale==='fr'?'Tout refuser':locale==='en'?'Reject all':locale==='ln'?'Boya nyonso':'Kataa zote'});
   if(await reject.isVisible().catch(()=>false))await reject.click();
   if(view==='customer-activity')await expect(page.locator('.customer-activity-card')).toHaveCount(3);
   if(view==='transactions')await expect(page.locator('.customer-activity-card')).toHaveCount(2);
   if(view==='overview')await expect(page.locator('.overview-follow-up a').first()).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${locale} ${view} ${width} overflow`).toBe(true);
   if(locale==='fr'&&(width===390||width===1440))await page.screenshot({path:`${evidence}/${view}-${width}.png`,fullPage:true});
  }
 }
});
test('legacy transaction bookmarks still open their operational history',async({page,context})=>{
 await fixture(page,context);
 for(const role of ['customer','seller']){
  await page.goto(`/shida/space?view=transactions&role=${role}`);
  await expect(page.locator('.tx-overview')).toBeVisible();
  await expect(page.locator('.customer-activity-space')).toHaveCount(0);
 }
});
test('unified filters compose and survive return navigation from 320 to 1440 pixels',async({page,context})=>{
 await fixture(page,context);
 for(const width of [320,375,390,430,768,1024,1280,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto('/fr/shida/space?view=customer-activity');
  const reject=page.getByRole('button',{name:'Tout refuser'});
  if(await reject.isVisible().catch(()=>false))await reject.click();
  await page.getByRole('button',{name:'Demandes',exact:true}).click();
  await page.getByRole('button',{name:'Filtres'}).click();
  const filters=page.getByRole('dialog',{name:'Filtres'});
  await filters.getByRole('button',{name:'Meda'}).click();
  await filters.getByRole('button',{name:'Afficher les résultats'}).click();
  await expect(page.locator('.customer-activity-card')).toHaveCount(1);
  await expect(page.locator('.customer-activity-active-filters')).toContainText('Marché: Meda');
  const filtered=page.url();
  expect(filtered).toContain('module=meda');
  expect(filtered).toContain('type=requests');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow at ${width}`).toBe(true);
  await page.goto('/fr/shida');
  await page.goto(filtered);
  await expect(page.locator('.customer-activity-active-filters')).toContainText('Marché: Meda');
  await expect(page.locator('.customer-activity-card')).toHaveCount(1);
 }
});
for(const width of [390,1440])test(`activity filters apply, reset and dismiss at ${width}`,async({page,context})=>{
 await fixture(page,context);await page.setViewportSize({width,height:900});await page.goto('/fr/shida/space?view=customer-activity');
 const reject=page.getByRole('button',{name:'Tout refuser'});if(await reject.isVisible().catch(()=>false))await reject.click();
 const trigger=page.locator('.customer-activity-filter-trigger');await trigger.click();
 const dialog=page.getByRole('dialog',{name:'Filtres'});await expect(dialog).toBeVisible();
 await expect(dialog).toHaveAttribute('data-mobile',width===390?'true':'false');
 if(width===1440){const anchor=await trigger.boundingBox(),panel=await dialog.boundingBox();expect(anchor&&panel&&Math.abs(anchor.x+anchor.width-panel.x-panel.width)).toBeLessThan(3);}
 await dialog.getByRole('button',{name:'Meda'}).click();
 await expect(dialog.getByRole('button',{name:'Meda'})).toHaveAttribute('aria-pressed','true');
 expect(page.url()).not.toContain('module=meda');
 await page.screenshot({path:`${evidence}/filters-${width}.png`,fullPage:true});
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(trigger).toBeFocused();
 await trigger.click();await dialog.getByRole('button',{name:'Meda'}).click();
 await dialog.getByRole('button',{name:'Afficher les résultats'}).click();
 await expect(page.locator('.customer-activity-active-filters')).toContainText('Marché: Meda');
 expect(page.url()).toContain('module=meda');
 await page.getByRole('button',{name:'Filtres (1)'}).click();
 await dialog.getByRole('button',{name:'Réinitialiser'}).click();
 await dialog.getByRole('button',{name:'Afficher les résultats'}).click();
 await expect(page.locator('.customer-activity-active-filters')).toHaveCount(0);
 expect(page.url()).not.toContain('module=meda');
});
test('order row opens its existing detail route with compact amount',async({page,context})=>{
 await fixture(page,context);await page.setViewportSize({width:390,height:900});await page.goto('/fr/shida/space?view=customer-activity');
 const row=page.locator('.customer-activity-space.is-orders .customer-activity-card').first();
 await expect(row.locator('.customer-activity-amount')).not.toContainText('.00');
 await expect(row.locator('.customer-activity-icon img')).toHaveAttribute('src','https://images.example.test/order.jpg');
 const route=await row.locator('.customer-activity-row-link').getAttribute('href');
 expect(route).toContain('/shida/wenze/transaction?ref=SH-SO-123456789A');
 await row.locator('.customer-activity-row-link').click();
 await expect(page).toHaveURL(/\/shida\/wenze\/transaction\/?\?ref=SH-SO-123456789A/);
});
test('customer-only overview uses bounded activity reads',async({page,context})=>{
 const reads:string[]=[];
 page.on('request',request=>{if(request.url().includes('/api/shida/personal/'))reads.push(request.url());});
 await fixture(page,context);
 await page.goto('/fr/shida/space?view=overview');
 await expect(page.locator('.overview-welcome')).toBeVisible();
 await expect(page.locator('.overview-welcome-links a')).toHaveCount(5);
 expect(reads.filter(url=>url.includes('/restaurants/?page='))).toHaveLength(1);
 expect(reads.filter(url=>url.includes('/apartments/manage/?page='))).toHaveLength(1);
 expect(reads.some(url=>url.includes('job-offer/?kind=catalogue'))).toBe(false);
});

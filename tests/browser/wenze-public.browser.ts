import {test,expect,type Page} from '@playwright/test';
async function fixture(page:Page){const state={signed:true,status:200,writes:[] as unknown[]};await page.route('**/api/**',async route=>{const r=route.request(),p=new URL(r.url()).pathname;const json=(body:unknown,status=200)=>route.fulfill({json:body,status});
if(p.includes('/employment/session'))return json({binding:'a'.repeat(64),user:{display_name:'Test buyer'}},state.signed?200:401);
if(p.includes('/wenze-buyer/relations/products/states'))return json({saved:[]});
if(p.includes('/support/shop-report')){state.writes.push(r.postDataJSON());return json({reference:'SCT_CONTROLLED',status:'persisted'},state.status);}
if(p.includes('/wenze-reviews/'))return json({items:[],total:0,summary:{count:0,average:null}});
if(p.includes('review-eligibility'))return json({eligible:false,existing_review:null});
if(p.includes('/cart'))return json({cart:{reference:'CRT_test',version:1,status:'active',currency:'CDF',item_count:0,seller_count:0,product_subtotal:'0',seller_groups:[]}});
return json({saved:false,following:false});});return state;}
for(const width of [360,390,768,1024,1440])test(`public layouts and reporting at ${width}`,async({page})=>{await fixture(page);await page.setViewportSize({width,height:900});
for(const path of ['/shida/wenze/','/shida/wenze/products/WNP_SHIRT/','/shida/wenze/products/WNP_PHONE/','/shida/wenze/WNZ_FIXTURE/']){await page.goto(path);await expect(page.locator('main h1:visible').first()).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`docs/evidence/wenze-public/${width}-${path.split('/').filter(Boolean).at(-1)}.png`,fullPage:true});}
await expect(page.getByText('No reviews yet',{exact:true})).toBeVisible();await page.locator('.wzp-store-menu summary').click();await page.getByRole('button',{name:'Report shop',exact:true}).click();const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();await expect(dialog).toContainText('Controlled Boutique');await dialog.getByLabel('Description',{exact:true}).fill('Controlled suspected counterfeit listing');await page.screenshot({path:`docs/evidence/wenze-public/${width}-report.png`,fullPage:true});await dialog.getByRole('button',{name:'Submit report'}).click();await expect(dialog).toContainText('SCT_CONTROLLED');await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();});
test('report errors, exact target, no order, sign-out and guest gate',async({page})=>{const state=await fixture(page);await page.goto('/shida/wenze/products/WNP_PHONE/');await expect(page.locator('.wzp-safety')).toHaveCount(1);await page.getByRole('button',{name:'Report a problem',exact:true}).click();const dialog=page.getByRole('dialog');await dialog.getByLabel('Description',{exact:true}).fill('Controlled report');state.status=429;await dialog.getByRole('button',{name:'Submit report'}).click();await expect(dialog.getByRole('alert')).toContainText('Too many');state.status=200;await dialog.getByRole('button',{name:'Submit report'}).click();await expect(dialog).toContainText('SCT_CONTROLLED');expect(state.writes[1]).toMatchObject({shop_ref:'WNZ_FIXTURE',order_reference:null,message:'Controlled report'});state.signed=false;await page.evaluate(()=>window.dispatchEvent(new Event('shida-personal-session-changed')));await expect(dialog).toHaveCount(0);await page.getByRole('button',{name:'Report a problem',exact:true}).click();await expect(page.getByRole('region',{name:'Sign in',exact:true})).toBeVisible();});
test('category filtering and empty search remain real query controls',async({page})=>{await fixture(page);await page.goto('/shida/wenze/?category=phones_electronics');await expect(page.locator('.wenze-product-card')).toHaveCount(2);await page.goto('/shida/wenze/?query=missing');await expect(page.locator('.wenze-product-card')).toHaveCount(0);});

test('signed-in marketplace bounds favourite background requests',async({page})=>{
 await fixture(page);
 let reads=0,batches=0,references:string[]=[];
 await page.route('**/wenze-buyer/relations/products/states/',route=>{references=route.request().postDataJSON().references;batches++;return route.fulfill({json:{saved:['WNP_SHIRT']}});});
 page.on('request',request=>{if(request.method()==='GET'&&request.url().includes('/wenze-buyer/relations/wenze_product/'))reads++;});
 await page.goto('/fr/shida/wenze/');
 await expect(page.locator('.wenze-product-card').first()).toBeVisible();
 await expect.poll(()=>batches).toBe(1);
 expect(references).toEqual(['WNP_SHIRT','WNP_PHONE','WNP_BAG','WNP_AUDIO']);
 await expect(page.locator('.wenze-product-card').filter({hasText:'Cotton shirt'}).first().locator('.wzp-product-heart button')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.wenze-product-card').filter({hasText:'Refurbished phone'}).first().locator('.wzp-product-heart button')).toHaveAttribute('aria-pressed','false');
 expect(reads).toBe(0);
});

test('a failed background favourite check stays quiet and the next click saves',async({page})=>{
 await fixture(page);
 let reads=0,writes=0,batches=0;
 await page.route('**/wenze-buyer/relations/products/states/',route=>{batches++;return route.fulfill({status:503,json:{}});});
 await page.route('**/wenze-buyer/relations/wenze_product/WNP_SHIRT/',route=>{
  if(route.request().method()==='GET'){reads++;return route.fulfill({json:{saved:false}});}
  writes++;return route.fulfill({json:{enabled:true}});
 });
 await page.goto('/fr/shida/wenze/');
 const card=page.locator('.wenze-product-card').filter({hasText:'Cotton shirt'}).first();
 await expect.poll(()=>batches).toBe(1);
 await expect(card.getByRole('alert')).toHaveCount(0);
 await expect(card.locator('.wzp-product-heart button')).toBeEnabled();
 await card.locator('.wzp-product-heart button').click();
 await expect.poll(()=>reads).toBe(1);
 await expect.poll(()=>writes).toBe(1);
 await expect(card.locator('.wzp-product-heart button')).toHaveAttribute('aria-pressed','true');
});

test('a late background favourite response cannot undo a successful save',async({page})=>{
 await fixture(page);
 let reads=0,writes=0,batches=0,releaseBackground:()=>void=()=>{};
 const background=new Promise<void>(resolve=>{releaseBackground=resolve;});
 await page.route('**/wenze-buyer/relations/products/states/',async route=>{batches++;await background;return route.fulfill({json:{saved:[]}});});
 await page.route('**/wenze-buyer/relations/wenze_product/WNP_SHIRT/',async route=>{
  if(route.request().method()==='GET'){reads++;return route.fulfill({json:{saved:false}});}
  writes++;expect(route.request().postDataJSON()).toMatchObject({relation:'saved',enabled:true});
  return route.fulfill({json:{enabled:true}});
 });
 await page.goto('/fr/shida/wenze/');
 const button=page.locator('.wenze-product-card').filter({hasText:'Cotton shirt'}).first().locator('.wzp-product-heart button');
 await expect.poll(()=>batches).toBe(1);
 await expect(button).toBeEnabled();
 await button.click();
 await expect.poll(()=>writes).toBe(1);
 await expect(button).toHaveAttribute('aria-pressed','true');
 const lateResponse=page.waitForResponse(response=>response.request().method()==='POST'&&response.url().includes('/wenze-buyer/relations/products/states/'));
 releaseBackground();
 await lateResponse;
 await expect.poll(()=>reads).toBe(1);
 await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 await expect(button).toHaveAttribute('aria-pressed','true');
});

test('customer opening the shared product sees the sale price without management pricing',async({page})=>{
 const state=await fixture(page);state.signed=false;const privateCalls:string[]=[];page.on('request',r=>{if(r.url().includes('private-cost'))privateCalls.push(r.url());});
 await page.goto('/shida/wenze/products/WNP_saved/');await expect(page.getByRole('heading',{name:'Chemise élégante à manches longues'}).first()).toBeVisible();await expect(page.locator('main')).toContainText(/15[,\s.]?000/);await expect(page.locator('main')).not.toContainText(/purchase cost|before other expenses|10[,\s.]?000 CDF/i);expect(privateCalls).toEqual([]);
});

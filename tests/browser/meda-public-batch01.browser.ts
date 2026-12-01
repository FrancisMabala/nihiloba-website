import {test,expect,type Page} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const out='C:/NIHILOBA/release-evidence/meda-batch01-20261201/screenshots';
const row={reference:'MED_preview',title:'Space for a parcel',category:'luggage',side:'offer',
 origin_city:'Paris',origin_country:'FR',destination_city:'Kinshasa',destination_country:'CD',
 departure_at:'2026-12-10',desired_date:null,capacity:5,unit:'kg',weight_kg:null,
 price:15,currency:'EUR',price_basis:'kg',publisher_profile:{display_name:'Amina M.',avatar:null}};

async function fixture(page:Page,authenticated=false,sessionDelayMs=0){
 let signedIn=authenticated;
 const publicQueries:string[]=[];
 await page.route('**/api/shida/employment/session/**',async route=>{
  if(sessionDelayMs)await new Promise(resolve=>setTimeout(resolve,sessionDelayMs));
  await route.fulfill(signedIn
   ?{json:{binding:'a'.repeat(64),user:{display_name:'Meda test'}}}:{status:401,json:{}});
 });
 await page.route('**/api/shida/meda/listings**',route=>{publicQueries.push(route.request().url());return route.fulfill({json:{items:[row],page:1,has_more:false}});});
 await page.route('**/api/shida/personal/meda/discovery/**',route=>route.fulfill({status:422,json:{detail:'Use the public civil-date preview route'}}));
 await page.route('**/api/shida/personal/meda/discovery/MED_preview/**',route=>route.fulfill({json:{...row,status:'published',description:'Private detail',details:{}}}));
 await page.route('**/api/shida/personal/meda/identity/**',route=>route.fulfill({json:{eligible:true,first_name:'Meda',family_name:'Test',phone_verified:true,photo:{url:'/api/assets/PAV_test'},missing:[],revision:'rev_test'}}));
 await page.route('**/api/shida/registration-reference/**',route=>route.fulfill({json:{items:[]}}));
 return {publicQueries,signIn:async()=>{signedIn=true;await page.evaluate(()=>window.dispatchEvent(new Event('shida-personal-session-changed')));}};
}
async function dismissConsent(page:Page){
 const notice=page.locator('.website-statistics-notice');
 await notice.waitFor({state:'visible',timeout:2000}).catch(()=>{});
 if(await notice.isVisible())await notice.locator('.website-statistics-actions button').nth(1).click();
}

for(const width of [320,360,390,430,1440])test(`public preview fits ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});await fixture(page);await page.goto('/fr/shida/meda/');await dismissConsent(page);
 await expect(page.locator('.meda-public-card')).toHaveCount(1);
 await expect(page.locator('.meda-public-card')).toContainText('Amina M.');
 await expect(page.locator('.meda-public-card')).not.toContainText('Private detail');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 mkdirSync(out,{recursive:true});await page.screenshot({path:join(out,`public-${width}.png`),fullPage:true});
});

test('guest filters and exact listing survive sign-in',async({page})=>{
 const session=await fixture(page);await page.goto('/fr/shida/meda/?origin=Paris&side=offer&after=2026-12-01');await dismissConsent(page);
 await expect(page.locator('.meda-public-card')).toHaveCount(1);
 await page.locator('.meda-public-card button').click();
 await expect(page).toHaveURL(/view=detail.*ref=MED_preview/);
 expect(new URL(page.url()).searchParams.get('origin')).toBe('Paris');
 expect(new URL(page.url()).searchParams.get('after')).toBe('2026-12-01');
 await session.signIn();
 await expect(page.locator('.meda-detail')).toContainText('Private detail');
 expect(new URL(page.url()).searchParams.get('ref')).toBe('MED_preview');
});

test('signed-in route search uses the civil-day public preview API',async({page})=>{
 const session=await fixture(page,true);
 await page.goto('/fr/shida/meda/?origin=Paris&after=2026-12-01');
 await expect.poll(()=>session.publicQueries.length).toBeGreaterThan(0);
 await expect(page.locator('.meda-public-card')).toHaveCount(1);
 expect(session.publicQueries.some(value=>new URL(value).searchParams.get('after')==='2026-12-01')).toBe(true);
});

test('direct creation intent stays in account space while session restores',async({page})=>{
 await fixture(page,true,600);
 await page.goto('/fr/shida/space/?view=listings&tab=meda&meda_view=create&intent=request');
 await expect(page).toHaveURL(/meda_view=create&intent=request/);
 await page.waitForTimeout(100);
 await expect(page).toHaveURL(/meda_view=create&intent=request/);
 await expect(page.locator('.meda-form')).toBeVisible();
 expect(new URL(page.url()).searchParams.get('intent')).toBe('request');
});

for(const intent of ['request','offer'])test(`visitor ${intent} creation resumes after sign-in`,async({page})=>{
 const session=await fixture(page);
 await page.goto('/fr/shida/meda/');await dismissConsent(page);
 await page.locator(`.meda-entry-actions a[href*="intent=${intent}"]`).click();
 await expect(page).toHaveURL(new RegExp(`meda_view=create&intent=${intent}`));
 await session.signIn();
 await expect(page.locator('.meda-form')).toBeVisible();
 expect(new URL(page.url()).searchParams.get('intent')).toBe(intent);
});

test('existing static imagery remains optimizable while private media cannot be cached',async({request})=>{
 for(const path of ['/home/wenze.png','/about/about-hero-kinshasa.png','/NIHILOBA_logo.png','/shida-logo.png','/founder-francis-mabala.jpeg']){
  const response=await request.get(`/_next/image?url=${encodeURIComponent(path)}&w=256&q=75`);
  expect(response.status(),path).toBe(200);
  expect(response.headers()['content-type'],path).toMatch(/^image\//);
 }
 const privateImage=await request.get('/_next/image?url=%2Fapi%2Fshida%2Fmeda%2Flistings%2Fanything%2Favatar%2F&w=256&q=75');
 expect(privateImage.status()).toBe(400);
});

import {test,expect,type Page} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {medaCopy,type MedaLocale} from '../../app/lib/meda-copy';
import {medaIntentionCopy} from '../../app/lib/meda-intention-copy';
import {medaSenderCopy} from '../../app/lib/meda-sender-copy';
import {medaReviewCopy} from '../../app/lib/meda-review-copy';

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
for(const locale of ['fr','en','ln','sw'] as const)test(`compact Meda discovery ${locale}`,async({page})=>{
 await page.setViewportSize({width:320,height:900});await fixture(page);
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/meda/`);await dismissConsent(page);
 await expect(page.locator('.meda-public-card')).toHaveCount(1);
 await expect(page.locator('.meda-entry-actions a')).toHaveCount(2);
 await expect(page.locator('.meda-filter-details')).not.toHaveAttribute('open','');
 await page.locator('.meda-filter-details summary').click();
 await expect(page.locator('.meda-categories button')).toHaveCount(4);
 await expect(page.locator('.meda-sides button')).toHaveCount(3);
 await expect(page.locator('.meda-public-card .meda-public-media img')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(locale==='fr'){await page.locator('.meda-filter-details summary').click();await page.screenshot({path:'test-results/meda-compact-fr-320.png',fullPage:true});}
});
for(const width of [320,390,1440])test(`flat Meda listing detail ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await fixture(page,true);
 await page.goto('/fr/shida/meda/');await dismissConsent(page);
 await page.locator('.meda-public-card>button').click();
 const detail=page.locator('.meda-detail-open .meda-detail');await expect(detail).toBeVisible();
 await expect(detail.locator('h2:visible',{hasText:'Space for a parcel'})).toHaveCount(1);
 await expect(detail.locator('.meda-detail-mobile-price')).toContainText('15');
 await expect(detail.locator('.meda-route:visible')).toHaveCount(1);
 await expect(detail.locator('.meda-panel').first()).toHaveCSS('border-top-width','0px');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(width===390)await page.screenshot({path:'test-results/meda-detail-flat-390.png',fullPage:true});
});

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

async function senderFixture(page:Page){
 await page.route(/.*/,route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.fallback():route.abort());
 await fixture(page,true);
 await page.route('**/api/shida/registration-reference/**',route=>{
  const q=new URL(route.request().url()).searchParams.get('q');
  const code=q==='FR'?'FR':'CD';
  return route.fulfill({json:{matched_code:code,items:[{code,name:code==='FR'?'France':'République démocratique du Congo'}]}});
 });
 await page.route('**/api/shida/personal/meda/airports/**',route=>route.fulfill({
  json:{items:[{code:'CDG',name:'Paris Charles de Gaulle',city:'Paris',country:'FR',timezone:'Europe/Paris'}]},
 }));
}

async function enterSenderRoute(page:Page,locale:MedaLocale,category:'luggage'|'airport'|'container'){
 const t=medaCopy[locale],s=medaSenderCopy[locale],form=page.locator('.meda-form');
 await page.goto(`${locale==='en'?'':'/'+locale}/shida/space/?view=listings&tab=meda&meda_view=create&intent=request`);
 await dismissConsent(page);
 await expect(form.getByRole('heading',{name:s.title})).toBeVisible();
 const categoryChoice=form.getByRole('radio',{name:s[category],exact:true});
 await expect(categoryChoice).not.toBeChecked();
 await categoryChoice.check();
 for(const [id,code,country] of [
  ['meda-from-country','FR','France'],
  ['meda-to-country','CD','République démocratique du Congo'],
 ]){
  await form.locator(`#${id}`).fill(code);
  await expect(form.locator(`#${id}`)).toHaveValue(country);
 }
 await form.locator('[name=origin_city]').fill('Paris');
 await form.locator('[name=destination_city]').fill('Kinshasa');
 await expect(form.locator('[name=title]')).toBeHidden();
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await expect(form.locator('[data-step="1"]')).toBeVisible();
 return form;
}

const senderWidths=[
 {width:320,locale:'fr',category:'luggage'},
 {width:360,locale:'ln',category:'airport'},
 {width:390,locale:'sw',category:'container'},
 {width:430,locale:'en',category:'luggage'},
 {width:1440,locale:'fr',category:'container'},
] as const;

for(const {width,locale,category} of senderWidths)test(`sender Batch 02 ${locale} ${width}px ${category}`,async({page},info)=>{
 await page.setViewportSize({width,height:900});
 await senderFixture(page);
 const form=await enterSenderRoute(page,locale,category),s=medaSenderCopy[locale],t=medaCopy[locale],c=medaIntentionCopy[locale];
 await expect(form.locator('.meda-sender-route-summary')).toContainText('Paris, France → Kinshasa');
 if(category==='container')await expect(form.locator('.meda-sender-warning:visible')).toHaveCount(0);
 else await expect(form.locator('.meda-sender-warning:visible')).toContainText(s.warning);
 await form.locator('[name=title]').fill('Books');
 await form.locator('[name=contents]').fill('Books for school');
 await form.locator('[name=packages]').fill('2');
 if(category==='container'){
  await expect(form.locator('[name=weight_kg]')).not.toHaveAttribute('required');
  await form.locator('[name=volume_m3]').fill('0.12');
 }else{
  await form.locator('[name=weight_kg]').fill('3');
  await expect(form.locator('[name=volume_m3]')).toBeHidden();
 }
 if(category==='airport'){
  await form.locator('[name=departure_airport_code]').selectOption('CDG');
  await form.locator('[name=departure_local]').fill('2027-02-20T14:00');
  await expect(form.locator('[name=flight]')).toHaveCount(0);
 }else{
  await form.getByRole('checkbox',{name:c.flexible}).check();
  await expect(form.locator('[name=departure_local]')).toHaveCount(0);
 }
 await form.getByRole('button',{name:s.editRoute}).click();
 await expect(form.locator('[name=origin_city]')).toHaveValue('Paris');
 await page.screenshot({path:info.outputPath('route.png'),fullPage:true});
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await expect(form.locator('[name=title]')).toHaveValue('Books');
 await expect(form.locator('[name=contents]')).toHaveValue('Books for school');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('parcel.png'),fullPage:true});
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await expect(form.locator('[data-step="2"]')).toContainText(s.discuss);
 await expect(form.getByRole('button',{name:t.publish,exact:true})).toBeDisabled();
 await expect(form.getByRole('button',{name:medaReviewCopy[locale].saveDraft,exact:true})).toBeEnabled();
 await expect(form.getByRole('checkbox',{name:medaReviewCopy[locale].declaration})).not.toBeChecked();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('review.png'),fullPage:true});
});

test('sender Batch 02 retries, replaces and submits photo evidence with an unchanged route',async({page})=>{
 await senderFixture(page);
 const uploads:{operation_key:string;data:string}[]=[];
 let written:unknown;
 const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/OtQAAAAASUVORK5CYII=','base64');
 await page.route('**/api/shida/personal/meda/photos/**',route=>{
  if(route.request().method()==='GET')return route.fulfill({body:image,contentType:'image/png'});
  uploads.push(route.request().postDataJSON());
  if(uploads.length===1)return route.fulfill({status:503,json:{detail:'unavailable'}});
  return route.fulfill({json:{reference:`MPH_fixture_${uploads.length}`}});
 });
 await page.route('**/api/shida/personal/meda/listings/**',route=>{
  if(route.request().method()==='GET')return route.fulfill({json:{items:[],page:1,has_more:false}});
  const {values}=route.request().postDataJSON();
  if(values){
   written=values;
   return route.fulfill({json:{...values,reference:'MED_sender',status:'draft',revision:1}});
  }
  return route.fulfill({json:{...(written as object),reference:'MED_sender',status:'published',revision:2}});
 });
 const form=await enterSenderRoute(page,'en','container'),s=medaSenderCopy.en,t=medaCopy.en;
 await form.locator('[name=title]').fill('Books');
 await form.locator('[name=contents]').fill('Books for school');
 await form.locator('[name=packages]').fill('2');
 for(const [name,value] of [['length_cm','20'],['width_cm','30'],['height_cm','40']])await form.locator(`[name=${name}]`).fill(value);
 await form.getByRole('checkbox',{name:medaIntentionCopy.en.flexible}).check();
 const gallery=form.getByLabel(s.gallery,{exact:true});
 await gallery.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')});
 await expect(form.getByText(s.invalidPhoto)).toBeVisible();
 expect(uploads).toHaveLength(0);
 await gallery.setInputFiles({name:'parcel.png',mimeType:'image/png',buffer:image});
 await form.getByRole('button',{name:t.retry,exact:true}).click();
 await expect(form.locator('.meda-sender-photo img')).toHaveCount(1);
 expect(uploads[0]).toEqual(uploads[1]);
 const confirmed=form.getByRole('checkbox',{name:s.confirmation});
 await confirmed.check();
 await form.getByLabel(`${s.replace} 1`,{exact:true}).setInputFiles({name:'replacement.png',mimeType:'image/png',buffer:image});
 await expect(confirmed).not.toBeChecked();
 await confirmed.check();
 await form.getByRole('button',{name:s.editRoute}).click();
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await expect(confirmed).toBeChecked();
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await form.getByRole('checkbox',{name:medaReviewCopy.en.declaration}).check();
 await form.getByRole('button',{name:t.publish,exact:true}).click();
 await expect.poll(()=>written).toMatchObject({
  origin_country:'FR',destination_country:'CD',category:'container',
  price:null,price_basis:'discuss',details:{objects:{
   photos:['MPH_fixture_3'],actual_contents_confirmed:true,packages:2,
   dimensions:{length_cm:'20',width_cm:'30',height_cm:'40'},
  }},
 });
});

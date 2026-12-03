import {test,expect,type BrowserContext,type Locator,type Page} from '@playwright/test';
import {medaCopy} from '../../app/lib/meda-copy';
import {medaIntentionCopy} from '../../app/lib/meda-intention-copy';
import {medaReviewCopy} from '../../app/lib/meda-review-copy';
import {medaOfferCopy} from '../../app/lib/meda-offer-copy';
import {medaProviderReviewCopy} from '../../app/lib/meda-provider-review-copy';
import {medaContainerCopy} from '../../app/lib/meda-container-copy';
import {medaLuggageCopy} from '../../app/lib/meda-luggage-copy';
import {medaManagementCopy} from '../../app/lib/meda-management-copy';
import {draftUX} from '../../app/lib/draft-ux-copy';
import {medaParticipationCopy} from '../../app/lib/meda-participation-copy';
import {medaInitiationCopy} from '../../app/lib/meda-initiation-copy';
const t=medaCopy.en,x=medaParticipationCopy.en;
const luggagePhoto=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAN0lEQVR4nO3RMQ0AMAzEQLf8OacQ3CWbD8BHcg4Mm+7qOh340A9UiVSJVIlUiVSJVIlUiVSJMA+hxgE/8m7SpQAAAABJRU5ErkJggg==','base64');
async function identity(context:BrowserContext,kind:string){await context.addCookies([{name:'nihiloba_personal_session',value:`meda-acceptance-${kind}-session`,domain:'127.0.0.1',path:'/'}]);}
async function origin(page:Page){
 await page.route('**/api/shida/**',async route=>{
  if(route.request().method()!=='POST')return route.fallback();
  const response=await route.fetch({headers:{...route.request().headers(),origin:'https://nihiloba.com','sec-fetch-site':'same-origin'}});
  await route.fulfill({response});
 });
}
async function api(page:Page,path:string,body?:object){return page.evaluate(async({path,body})=>{const session=await fetch('/api/shida/employment/session/').then(r=>r.json());const response=await fetch('/api/shida/personal/meda/'+path,{method:body?'POST':'GET',headers:{'x-shida-session':session.binding,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});return {status:response.status,data:await response.json()}},{path,body})}
test('real Batch 06 owner filters, management tabs, privacy and mobile widths',async({browser},info)=>{
 const context=await browser.newContext({viewport:{width:390,height:844}});await identity(context,'owner');const page=await context.newPage();
 let ownerListReads=0;page.on('request',request=>{if(request.url().includes('/api/shida/personal/meda/listings/'))ownerListReads++;});
 const coldStart=Date.now();await page.goto('/shida/space/?view=listings&tab=job');await page.locator('.my-listings').waitFor();const coldMs=Date.now()-coldStart;expect(ownerListReads).toBe(0);
 await page.goto('/shida/space/?view=listings&tab=meda');await page.locator('.meda-listing-row').first().waitFor();const initialMedaReads=ownerListReads;
 const privacy=page.getByRole('button',{name:'Reject all',exact:true});if(await privacy.isVisible())await privacy.click();
 const listing=await api(page,'listings/');expect(listing.status).toBe(200);const row=listing.data.items.find((item:{title:string})=>item.title==='Paris to Kinshasa');expect(row).toBeDefined();
 const filters=page.locator('.meda-owner-filters');await filters.locator('select').first().selectOption('published');await filters.locator('select').last().selectOption('offer');
 await expect(page.locator('.meda-listing-row').filter({has:page.getByRole('heading',{name:row.title,exact:true})})).toBeVisible();
 await page.setViewportSize({width:390,height:400});
 await page.evaluate(()=>window.scrollTo(0,250));
 const listingScrollY=await page.evaluate(()=>window.scrollY);expect(listingScrollY).toBeGreaterThan(0);
 const manageStart=Date.now();await page.locator('.meda-listing-row').filter({has:page.getByRole('heading',{name:row.title,exact:true})}).locator('.listing-controls a').click();
 await expect(page.getByRole('heading',{name:medaManagementCopy.en.heading})).toBeVisible();
 const manageMs=Date.now()-manageStart;
 await page.locator('.meda-owner-actions a').click();
 await expect(page.locator('.meda-detail')).toBeVisible();
 await expect(page.getByRole('link',{name:medaInitiationCopy.en.manage})).toBeVisible();
 await expect(page.locator('.meda-detail').getByText('Report')).toHaveCount(0);
 await page.getByRole('link',{name:medaInitiationCopy.en.manage}).click();
 await expect(page.getByRole('heading',{name:medaManagementCopy.en.heading})).toBeVisible();
 await expect(page.getByRole('navigation',{name:medaManagementCopy.en.heading}).getByRole('button',{name:medaManagementCopy.en.requests})).toHaveAttribute('aria-current','page');
 await expect(page.getByText(medaManagementCopy.en.noRequests)).toBeVisible();
 await page.getByRole('button',{name:medaManagementCopy.en.details,exact:true}).click();await expect(page.getByRole('region',{name:medaManagementCopy.en.details}).getByText('Paris, FR → Kinshasa, CD')).toBeVisible();
 await page.getByRole('button',{name:medaManagementCopy.en.history}).click();await expect(page.getByText(medaManagementCopy.en.created,{exact:false})).toBeVisible();
 await expect(page.locator('.meda-owner-manage').getByText('Report')).toHaveCount(0);
 for(const width of [320,360,390,430]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow at ${width}px`).toBe(true);await page.screenshot({path:info.outputPath(`owner-${width}.png`),fullPage:true});}
 await page.setViewportSize({width:390,height:400});
 const returnStart=Date.now();await page.locator('.meda-owner-back').click();await expect(filters.locator('select').first()).toHaveValue('published');await expect(filters.locator('select').last()).toHaveValue('offer');await expect(page.locator('.meda-listing-row').filter({has:page.getByRole('heading',{name:row.title,exact:true})})).toBeVisible();await expect.poll(async()=>page.evaluate(()=>window.scrollY)).toBeGreaterThanOrEqual(listingScrollY-10);const returnMs=Date.now()-returnStart;
 await page.goto('/shida/space/?view=listings&meda_status=published&meda_side=offer');
 const allRow=page.locator('.meda-listing-row').filter({has:page.getByRole('heading',{name:row.title,exact:true})});await allRow.waitFor();
 await page.evaluate(()=>window.scrollTo(0,250));const allScrollY=await page.evaluate(()=>window.scrollY);expect(allScrollY).toBeGreaterThan(0);
 await allRow.locator('.listing-controls a').click();await expect(page.getByRole('heading',{name:medaManagementCopy.en.heading})).toBeVisible();
 await page.locator('.meda-owner-back').click();await allRow.waitFor();const allParams=new URL(page.url()).searchParams;expect(allParams.has('tab')).toBe(false);expect(allParams.get('meda_status')).toBe('published');expect(allParams.get('meda_side')).toBe('offer');await expect.poll(async()=>page.evaluate(()=>window.scrollY)).toBeGreaterThanOrEqual(allScrollY-10);
 const apiMs=await page.evaluate(async()=>{const binding=(await fetch('/api/shida/employment/session/').then(r=>r.json())).binding;const durations:number[]=[];for(let i=0;i<5;i++){const start=performance.now();const result=await fetch('/api/shida/personal/meda/listings/?page=1&status=published&side=offer',{headers:{'x-shida-session':binding},cache:'no-store'});if(!result.ok)throw Error('owner list failed');durations.push(Math.round(performance.now()-start));}return durations;});
 console.log('BATCH06_PERFORMANCE '+JSON.stringify({coldMs,manageMs,returnMs,initialMedaReads,apiMs}));
 await context.close();
});
test('real anonymous gateway serves previews and protects full listing details',async({page})=>{
 await page.goto('/shida/meda/');
 const previews=await page.request.get('/api/shida/meda/listings/');
 expect(previews.status()).toBe(200);
 const {items}=await previews.json();
 expect(items.length).toBeGreaterThan(0);
 for(const item of items){
  expect(item).not.toHaveProperty('details');
  expect(item).not.toHaveProperty('carrier_message');
 }
 expect((await page.request.get(`/api/shida/personal/meda/discovery/${items[0].reference}/`)).status()).toBe(401);
});

async function acknowledge(page:Page){await page.getByRole('checkbox',{name:x.acknowledge}).check();await page.getByRole('button',{name:x.acknowledge,exact:true}).click();await page.getByRole('button',{name:x.confirm,exact:true}).click();}
test('real two-user photos, agreement, intake closure, privacy and account switching',async({browser},info)=>{
 const owner=await browser.newContext({viewport:{width:390,height:844}}),sender=await browser.newContext({viewport:{width:390,height:844}});
 await identity(owner,'owner');await identity(sender,'sender');const a=await owner.newPage(),b=await sender.newPage();await origin(a);await origin(b);
 const title='Paris to Kinshasa';
 await b.goto('/shida/meda/');
 await b.getByRole('button',{name:'Reject all',exact:true}).click();
 await b.locator('.meda-public-card').filter({has:b.getByRole('heading',{name:title,exact:true})})
  .getByRole('button',{name:t.details,exact:true}).click();
 await expect(b.locator('.meda-detail .meda-eyebrow')).toContainText(t.luggage);
 await b.getByRole('button',{name:medaInitiationCopy.en.request,exact:true}).click();
 const shipment=b.locator('.meda-initiation-form');
 await expect(shipment.getByRole('button',{name:medaInitiationCopy.en.request,exact:true})).toBeDisabled();
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAN0lEQVR4nO3RMQ0AMAzEQLf8OacQ3CWbD8BHcg4Mm+7qOh340A9UiVSJVIlUiVSJVIlUiVSJMA+hxgE/8m7SpQAAAABJRU5ErkJggg==','base64');
 const uploaded=b.waitForResponse(r=>r.url().endsWith('/meda/photos/')&&r.request().method()==='POST');
 await shipment.locator('input[type=file]').setInputFiles({name:'books.png',mimeType:'image/png',buffer:png});
 const photoResponse=await uploaded;expect(photoResponse.status(),JSON.stringify(await photoResponse.json())).toBe(200);
 await shipment.getByLabel(medaInitiationCopy.en.name,{exact:true}).fill('Printed books');
 await shipment.getByLabel(x.contents,{exact:true}).fill('Printed books shown in the photo');await shipment.getByLabel(x.weight,{exact:true}).fill('2');await shipment.getByLabel(x.packages,{exact:true}).fill('1');
 await shipment.getByRole('checkbox',{name:medaInitiationCopy.en.declaration}).check();
 await shipment.getByRole('button',{name:medaInitiationCopy.en.request,exact:true}).click();await expect(b.locator('.meda-conversation')).toBeVisible();await expect(b).toHaveURL(/view=messages.*market=meda.*meda_view=conversation/);const enquiry=new URL(b.url()).searchParams.get('ref')!;await expect(b.locator('.meda-hero')).toHaveCount(0);
 await a.goto('/shida/meda/');
 await a.getByRole('button',{name:'Reject all',exact:true}).click();
 const mine=await api(a,'listings/');expect(mine.status).toBe(200);
 const listing=mine.data.items.find((row:{title:string;category:string})=>row.title===title&&row.category==='luggage');
 expect(listing).toBeDefined();
 const ownerReview=`/shida/space/?view=listings&tab=meda&meda_view=review&ref=${listing.reference}`;
 await a.goto(ownerReview);
 await expect(a.getByRole('heading',{name:medaManagementCopy.en.heading})).toBeVisible();
 await expect(a.getByRole('button',{name:x.send,exact:true})).toHaveCount(0);
 await a.goto('/shida/meda/?view=conversation&ref='+enquiry);await expect(a.getByText('Printed books shown in the photo').first()).toBeVisible();
 await a.getByRole('button',{name:x.propose,exact:true}).click();await a.locator('input[name=price]').fill('12');await a.locator('textarea[name=collection]').fill('Collect at the station');await a.locator('textarea[name=destination]').fill('Collect on arrival');await a.locator('textarea[name=conditions]').fill('Inspect the contents together');await a.locator('.meda-agreement form').getByRole('button',{name:x.propose,exact:true}).click();
 await acknowledge(a);await b.reload();await acknowledge(b);await expect(b.getByText(x.mutual,{exact:true})).toBeVisible();
 await b.goto('/shida/space/?view=transactions');
 const confirmed=b.locator('.customer-activity-meda-confirmed');
 await expect(confirmed.getByRole('heading',{name:'Confirmed Meda transports'})).toBeVisible();
 await expect(confirmed.getByText(title,{exact:true})).toBeVisible();
 await expect(confirmed.getByRole('link',{name:'View conversation'})).toHaveAttribute('href',new RegExp(enquiry));
 await b.goto('/shida/meda/?view=conversation&ref='+enquiry);
 await a.goto(ownerReview);await a.reload();
 await expect(a.getByRole('heading',{name:medaManagementCopy.en.heading})).toBeVisible();
 expect((await api(a,`listings/${listing.reference}/`,{action:'close',revision:listing.revision})).status).toBe(200);
 await b.reload();await b.getByLabel(t.message,{exact:true}).fill('We can still coordinate arrival');await b.getByRole('button',{name:t.reply,exact:true}).click();await expect(b.getByText('We can still coordinate arrival',{exact:true})).toBeVisible();
 expect(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await b.screenshot({path:info.outputPath('two-user-mobile.png'),fullPage:true});
 const detail=await api(b,`enquiries/${enquiry}/`);const photo=detail.data.agreement.values.objects.photos[0];await identity(sender,'stranger');await b.reload();await expect(b.locator('.meda-conversation')).toHaveCount(0);expect((await api(b,`enquiries/${enquiry}/`)).status).toBe(404);
 const unauthorizedPhoto=await b.evaluate(async(ref)=>{const session=await fetch('/api/shida/employment/session/').then(r=>r.json());return (await fetch('/api/shida/personal/meda/photos/'+ref+'/',{headers:{'x-shida-session':session.binding}})).status},photo);expect(unauthorizedPhoto).toBe(404);
 await owner.close();await sender.close();
});
const offerCopy=medaOfferCopy.en,intentionCopy=medaIntentionCopy.en;
const containerCopy=medaContainerCopy.en,providerCopy=medaProviderReviewCopy.en;
const legacyCosts='Storage at the depot can be arranged with the carrier. '.repeat(12).trim();
const createOffer='/shida/space/?view=listings&tab=meda&meda_view=create&intent=offer';

async function containerRoute(page:Page){
 const privacy=page.getByRole('button',{name:'Reject all',exact:true});
 await privacy.click();
 await expect(privacy).toBeHidden();
 const form=page.locator('.meda-form');
 await form.locator('[name=transport][value=container]').check();
 await form.locator('[name=collection_mode]').selectOption('both');
 for(const [name,value] of [['origin_city','Paris'],['destination_city','Kinshasa'],['container_dropoff','Paris central collection area'],['container_pickup','Paris West'],['collection_from','2027-02-16'],['collection_to','2027-02-19'],['journey_date','2027-02-20'],['arrival_from','2027-03-03'],['arrival_to','2027-03-05']])await form.locator(`[name=${name}]`).fill(value);
 await page.getByLabel(t.fromCountry,{exact:true}).fill('FR');await expect(page.getByLabel(t.fromCountry,{exact:true})).toHaveValue('France');
 await page.getByLabel(t.toCountry,{exact:true}).fill('CD');await expect(page.getByLabel(t.toCountry,{exact:true})).toHaveValue(/Congo/);
 return form;
}

async function fillContainerTerms(form:Locator){
 await form.locator('[name=container_goods][value=clothes]').check();
 await form.locator('[name=destination_mode]').selectOption('both');
 await form.locator('[name=container_delivery_area]').fill('Kinshasa centre');
 await form.locator('[name=container_fee]').selectOption('extra');
 await form.locator('[name=container_fee_amount]').fill('4.25');
 await form.locator('[name=container_fee_currency]').selectOption('EUR');
 await form.locator('[name=container_timing]').selectOption('deposit_balance');
 await form.locator('[name=payment_methods][value=cash]').check();
}

async function fillCarton(dialog:Locator,name:string,price:string){
 for(const [label,value] of [[containerCopy.cartonName,name],[intentionCopy.length,'60'],[intentionCopy.width,'40'],[intentionCopy.height,'50'],[intentionCopy.cartonPrice,price]])await dialog.getByLabel(label,{exact:true}).fill(value);
 await dialog.getByRole('combobox',{name:containerCopy.packagingSupplier,exact:true}).selectOption('provider');
 await dialog.getByLabel(containerCopy.packagingCharge,{exact:true}).fill('2');
 await dialog.getByRole('button',{name:containerCopy.saveCarton,exact:true}).click();
 await expect(dialog).toBeHidden();
}

test('real Mes annonces container draft, back navigation and explicit publication',async({page,context},info)=>{
 await identity(context,'owner');await origin(page);await page.goto(createOffer);
 const form=await containerRoute(page);
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await fillContainerTerms(form);
 for(const [name,price] of [['Large carton','30'],['Second carton','35']]){
  await form.getByRole('button',{name:intentionCopy.addCarton,exact:true}).click();
  await fillCarton(form.getByRole('dialog',{name:intentionCopy.addCarton}),name,price);
 }
 await form.locator('.meda-container-carton-card').nth(1).getByRole('button',{name:containerCopy.editCarton}).click();
 await fillCarton(form.getByRole('dialog',{name:containerCopy.editCarton}),'Updated carton','34.50');
 await form.getByRole('button',{name:t.previous,exact:true}).click();await expect(form.locator('[name=origin_city]')).toHaveValue('Paris');
 await form.getByRole('button',{name:t.next,exact:true}).click();await expect(form.getByText('34.50 USD',{exact:true})).toBeVisible();
 await form.getByRole('button',{name:t.next,exact:true}).click();await form.getByLabel(offerCopy.reviewTitle,{exact:true}).fill('Container Paris to Kinshasa');
 await form.locator('[name=declaration]').check(); await form.getByRole('button',{name:t.publish,exact:true}).click();
 await expect(page.locator('.meda-owner-manage').getByText(medaManagementCopy.en.published,{exact:true})).toBeVisible();await page.reload();
 await expect(page.locator('.meda-owner-manage').getByText(medaManagementCopy.en.published,{exact:true})).toBeVisible();
 await page.locator('.meda-owner-actions a').click();
 await expect(page.locator('.meda-detail').getByText(t.published,{exact:true})).toBeVisible();
 const facts=page.locator('.meda-detail');
 await expect(facts.getByText('Updated carton',{exact:true})).toBeVisible();
 await expect(facts.getByText('Kinshasa centre',{exact:true})).toHaveCount(0);
 await expect(facts.getByText('Paris West',{exact:true})).toHaveCount(0);
 await expect(facts.getByText('Extra charge · 4.25 EUR',{exact:true})).toBeVisible();
 const reference=new URL(page.url()).searchParams.get('ref');
 expect(reference).toMatch(/^MED_/);
 const saved=await api(page,`listings/${reference}/`);
 expect(saved.status).toBe(200);
 expect(saved.data.details).toMatchObject({
  collection_mode:'both',
  container_terms:{dropoff_area:'Paris central collection area',pickup_area:'Paris West',
   destination_delivery_area:'Kinshasa centre',accepted_goods:['clothes'],payment_timing:'deposit_balance'},
  cartons:[{name:'Large carton',packaging_supplier:'provider'},{name:'Updated carton',packaging_supplier:'provider'}],
 });
 await page.getByRole('link',{name:medaInitiationCopy.en.manage}).click();
 await page.getByRole('button',{name:medaManagementCopy.en.details,exact:true}).click();
 await expect(page.getByRole('region',{name:medaManagementCopy.en.details}).getByText('Kinshasa centre',{exact:true})).toBeVisible();
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:info.outputPath('container-mobile.png'),fullPage:true});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('real Batch 05C quotation-only publication protects container collection details',async({page,context,browser})=>{
 await identity(context,'owner');await origin(page);await page.goto(createOffer);
 const form=await containerRoute(page);
 const next=form.getByRole('button',{name:t.next,exact:true});
 await next.click();
 await fillContainerTerms(form);
 await form.locator('[name=container_arrangements]').fill('Confirm the pickup timetable with the carrier');
 await form.getByRole('checkbox',{name:containerCopy.quote,exact:true}).check();
 await next.click();
 const message='Please agree on the handover in Meda.';
 await form.getByLabel(providerCopy.message,{exact:true}).fill(message);
 const title='Quotation container Paris to Kinshasa';
 await form.getByLabel(offerCopy.reviewTitle,{exact:true}).fill(title);
 await form.locator('[name=declaration]').check(); await form.getByRole('button',{name:t.publish,exact:true}).click();
 await expect(page.locator('.meda-detail').getByText(t.published,{exact:true})).toBeVisible();
 const reference=new URL(page.url()).searchParams.get('ref');
 expect(reference).toMatch(/^MED_/);
 const owner=await api(page,`listings/${reference}/`);
 expect(owner.status).toBe(200);
 expect(owner.data).toMatchObject({reference,status:'published',price:null,price_basis:'discuss',sender_message:message,details:{
  cartons:[],bulky:{basis:'quote'},container_terms:{destination_delivery_area:'Kinshasa centre',
   destination_arrangements:'Confirm the pickup timetable with the carrier'},
 }});
 const visitor=await browser.newContext();
 try{
  const previews=await visitor.request.get('/api/shida/meda/listings/?category=container&side=offer&origin=Paris&destination=Kinshasa');
  expect(previews.status()).toBe(200);
  const {items}=await previews.json();
  const preview=items.find((item:{reference:string})=>item.reference===reference);
  expect(preview).toMatchObject({reference,title,price:null,price_basis:'discuss'});
  expect(preview).not.toHaveProperty('details');
  expect(preview).not.toHaveProperty('delivery_route');
  expect(preview).not.toHaveProperty('sender_message');
  expect((await visitor.request.get(`/api/shida/personal/meda/discovery/${reference}/`)).status()).toBe(401);
  await identity(visitor,'sender');
  const memberPage=await visitor.newPage();await memberPage.goto('/shida/meda/');
  const member=await api(memberPage,`discovery/${reference}/`);
  expect(member.status).toBe(200);
  expect(member.data).toMatchObject({reference,sender_message:message,delivery_route:{country:'CD'},details:{destination_mode:'both',
   container_terms:{delivery_fee:{mode:'extra',currency:'EUR'}},cartons:[],bulky:{basis:'quote'},
  }});
  for(const field of ['dropoff_area','pickup_area','destination_delivery_area','destination_arrangements']){
   expect(member.data.details.container_terms).not.toHaveProperty(field);
  }
 }finally{await visitor.close();}
});

const existing={reference:'MED_original',revision:4,status:'published',title:'Paris to Kinshasa',side:'offer',category:'luggage',origin_city:'Paris',origin_country:'FR',destination_city:'Kinshasa',destination_country:'CD',departure_at:'2027-02-20T23:59:59Z',deadline_at:'2027-02-20T23:59:59Z',capacity:null,price:null,price_basis:'discuss',currency:null,unit:'kg',description:'Space for books',details:{journey_date:'2027-02-20',timezone:'America/Montreal'}};
async function offerFixture(page:Page,status:'published'|'paused'='published'){
 const original={...existing,status};
 const writes:{path:string;body:Record<string,unknown>}[]=[];
 let fail=false,expireOnPublish=false,draft:Record<string,unknown>|null=null;
 let loseContainerPublish=false,legacyContainerSaved:Record<string,unknown>|null=null;
 await page.route('**/api/shida/**',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname.replace(/\/$/,'');
  if(path==='/api/shida/employment/session')return route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Isolated Meda fixture'}}});
  if(path==='/api/shida/registration-reference'){
   const code=url.searchParams.get('q')==='FR'?'FR':'CD';
   return route.fulfill({json:{matched_code:code,items:[{code,name:code==='FR'?'France':'Congo'}]}});
  }
  if(path.endsWith('/meda/airports'))return route.fulfill({json:{items:[{code:'CDG',name:'Paris Charles de Gaulle',city:'Paris',country:'FR',timezone:'Europe/Paris'},{code:'FIH',name:'N’djili',city:'Kinshasa',country:'CD',timezone:'Africa/Kinshasa'}]}});
  if(path.endsWith('/meda/identity'))return route.fulfill({json:{eligible:true,first_name:'Meda',family_name:'Fixture',phone_verified:true,missing:[],revision:'1'}});
  if(path.endsWith('/meda/photos')&&request.method()==='POST')return route.fulfill({json:{reference:'MED_luggage_photo'}});
  if(path.endsWith('/meda/photos/MED_luggage_photo'))return route.fulfill({contentType:'image/png',body:luggagePhoto});
  if(path.endsWith('/meda/listings')&&request.method()==='POST'){
   const body=request.postDataJSON();writes.push({path,body});
   if(fail)return route.fulfill({status:422,json:{detail:'meda_invalid'}});
   draft={...body.values,reference:'MED_private',revision:1,status:'draft',photo_remediation_required:body.values.side==='request'};
   return route.fulfill({json:draft});
  }
  if(path.endsWith('/meda/listings/MED_private')){
   if(expireOnPublish&&request.method()==='POST'&&request.postDataJSON().action==='publish'){
    writes.push({path,body:request.postDataJSON()});
    return route.fulfill({status:422,json:{detail:'meda_expired'}});
   }
   return route.fulfill(draft?{json:draft}:{status:404,json:{}});
  }
  if(path.endsWith('/meda/listings/MED_luggage_deadline')){
   const luggage={...original,reference:'MED_luggage_deadline',status:'draft',capacity:'4',price_basis:null,description:'',
    details:{timezone:'Europe/Paris',journey_date:'2027-11-02',pricing_mode:'free',accepted_objects:['books'],
     handover_modes:['before_departure'],luggage_handover_local:'2027-10-31T01:10:37'}};
   if(request.method()==='POST'){
    const body=request.postDataJSON();writes.push({path,body});
    if(writes.length===1)return route.fulfill({status:422,json:{detail:'meda_airport_time_ambiguous'}});
    return route.fulfill({json:{...luggage,...body.values,revision:luggage.revision+1}});
   }
   return route.fulfill({json:luggage});
  }
  if(path.endsWith('/meda/listings/MED_sender_original'))return route.fulfill({json:{...original,reference:'MED_sender_original',side:'request',details:{objects:{contents:'Printed books',photos:['MED_photo_attached'],actual_contents_confirmed:true,weight_kg:'3',packages:1,dimensions_cm:''}}}});
  if(path.endsWith('/meda/listings/MED_legacy'))return route.fulfill({json:{...existing,reference:'MED_legacy',category:'airport',details:{departure_airport_code:'CDG',departure_airport:'Paris Charles de Gaulle',arrival_airport:'N’djili',timezone:'Europe/Paris',departure_local:'2027-10-31T02:10',handover_local:'2027-10-31T02:50',departure_fold:1,handover_fold:0,final_destination_city:'Matadi',final_destination_country:'CD'}}});
  if(path.endsWith('/meda/listings/MED_legacy_container')){
   const legacy={...original,reference:'MED_legacy_container',category:'container',unit:'m3',status:'draft',
    departure_at:'2027-03-04T04:30:00Z',deadline_at:'2027-03-04T04:00:00Z',
    details:{timezone:'America/Montreal',collection_from:'2027-03-01',collection_to:'2027-03-03',
     collection_area:'Central depot',collection_mode:'dropoff',arrival_from:'2027-03-09T03:30:00Z',arrival_to:'2027-03-10',
     accepted_goods:'Books and clothing',destination_mode:'collection',destination_charges:'Included at the depot',
     payment_methods:['cash'],payment_timing:'At collection',included_costs:legacyCosts,excluded_costs:'Delivery',
     cartons:[{length_cm:60,width_cm:40,height_cm:50,price:0,currency:'EUR',supplied:false,max_weight_kg:null}],
    },
   };
   if(request.method()==='POST'){
    const body=request.postDataJSON();writes.push({path,body});
    if(loseContainerPublish){
     if(body.action==='save')legacyContainerSaved={...legacy,...body.values,revision:legacy.revision+1};
     else if(body.action==='publish'&&body.revision===legacy.revision+1&&legacyContainerSaved){
      if(legacyContainerSaved.status==='published')return route.fulfill({json:legacyContainerSaved});
      legacyContainerSaved={...legacyContainerSaved,status:'published',revision:body.revision+1,deadline_at:'2027-03-04T03:59:59.999999Z'};
      return route.abort('connectionreset');
     }
    }
    return route.fulfill({json:{...legacy,...body.values,revision:legacy.revision+1}});
   }
   return route.fulfill({json:legacyContainerSaved??legacy});
  }
  if(path.endsWith('/meda/listings/MED_legacy_luggage')){
   const legacy={...original,reference:'MED_legacy_luggage',departure_at:'2027-03-04T04:30:00Z',deadline_at:'2027-03-04T04:00:00Z',capacity:'8',price:'12',currency:'USD',price_basis:'kg',details:{timezone:'America/Montreal',accepted_goods:'Books and clothing',payment_methods:['cash'],payment_timing:'Before shipment'}};
   if(request.method()==='POST'){
    const body=request.postDataJSON();writes.push({path,body});
    return route.fulfill({json:{...legacy,...body.values,revision:legacy.revision+1}});
   }
   return route.fulfill({json:legacy});
  }
  if(path.endsWith('/meda/listings/MED_original')){
   if(request.method()==='POST'){writes.push({path,body:request.postDataJSON()});return route.fulfill({status:500,json:{}});}
   return route.fulfill({json:original});
  }
  if(path.endsWith('/meda/listings'))return route.fulfill({json:{items:[original],total:1,page:1,has_more:false}});
  return route.fulfill({status:404,json:{}});
 });
 return {writes,fail:(value:boolean)=>{fail=value;},expireOnPublish:()=>{expireOnPublish=true;},
  loseContainerPublish:()=>{loseContainerPublish=true;}};
}

for(const width of [320,360,390,430,1440])test(`Batch 05A luggage terms fit and round-trip at ${width}px`,async({page},info)=>{
 const fixture=await offerFixture(page),l=medaLuggageCopy.en;
 await page.setViewportSize({width,height:844});
 await page.goto(createOffer);
 await page.getByRole('button',{name:'Reject all',exact:true}).click();
 const form=page.locator('.meda-form');
 await form.locator('[name=transport][value=luggage]').check();
 await form.locator('[name=origin_city]').fill('Paris');
 await form.locator('[name=destination_city]').fill('Kinshasa');
 await form.locator('#meda-from-country').fill('FR');
 await expect(form.locator('#meda-from-country')).toHaveValue('France');
 await form.locator('#meda-to-country').fill('CD');
 await expect(form.locator('#meda-to-country')).toHaveValue('Congo');
 await form.locator('[name=journey_date]').fill('2027-03-03');
 await form.locator('[name=journey_time]').fill('15:00');
 await form.getByRole('button',{name:t.next,exact:true}).click();
 const terms=form.locator('[data-step="1"]'),next=form.getByRole('button',{name:l.next,exact:true});
 await expect(terms.locator('.meda-sender-route-summary')).toContainText('Paris, France → Kinshasa, Congo');
 await expect(terms.locator('[name=accepted_objects]:checked')).toHaveCount(0);
 await expect(terms.locator('[name=size_width_cm]')).toBeHidden();
 await terms.locator('summary').click();
 await terms.locator('[name=size_width_cm]').fill('29.5');
 await terms.locator('[name=capacity]').fill('2.25');
 await terms.locator('[name=accepted_objects][value=documents]').check();
 await terms.locator('[name=handover_modes][value=before_departure]').check();
 await terms.locator('[name=luggage_handover_local]').fill('2027-03-03T15:00');
 await terms.locator('[name=price]').fill('12');
 await terms.locator('[name=luggage_price_basis]').selectOption('package');
 await terms.locator('[name=payment_methods][value=cash]').check();
 await terms.locator('[name=payment_timing]').selectOption('handover');
 await terms.locator('[name=pricing_mode][value=negotiable]').check();
 await expect(terms.locator('[name=price]')).toBeHidden();
 await expect(terms.locator('[name=payment_timing]')).toHaveValue('handover');
 await terms.locator('[name=pricing_mode][value=free]').check();
 await expect(terms.locator('[name=payment_methods]')).toHaveCount(0);
 await terms.locator('[name=pricing_mode][value=paid]').check();
 await expect(terms.locator('[name=price]')).toHaveValue('');
 await expect(terms.locator('[name=payment_methods]:checked')).toHaveCount(0);
 await expect(terms.locator('[name=payment_timing]')).toHaveValue('');
 await terms.locator('[name=price]').fill('5');
 await terms.locator('[name=pricing_mode][value=free]').check();
 await terms.locator('[name=pricing_mode][value=paid]').check();
 await expect(terms.locator('[name=price]')).toHaveValue('');
 await terms.locator('[name=pricing_mode][value=free]').check();
 await next.click();
 await expect(form.getByRole('alert')).toHaveText(l.deadlineOrder);
 await terms.locator('[name=luggage_handover_local]').fill('2027-03-03T14:30');
 if(width===390){
  await terms.locator('input[type=file]').first().setInputFiles({name:'luggage.png',mimeType:'image/png',buffer:luggagePhoto});
  await expect(terms.locator('.meda-sender-photo img')).toBeVisible();
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('luggage-terms.png'),fullPage:true});
 await next.click();
 await expect(form.locator('[data-step="2"]')).toContainText(intentionCopy.free);
 await form.getByRole('button',{name:t.save,exact:true}).click();
 await expect(page.locator('.meda-detail')).toContainText(intentionCopy.free);
 expect(fixture.writes).toHaveLength(1);
 expect(fixture.writes[0].body).toMatchObject({values:{
  capacity:'2.25',price:null,currency:null,price_basis:null,description:'',
  details:{pricing_mode:'free',accepted_objects:['documents'],size_dimensions:{width_cm:'29.5'},objects:{photos:width===390?['MED_luggage_photo']:[]},
   payment_methods:[],payment_timing:'',handover_modes:['before_departure'],luggage_handover_local:'2027-03-03T14:30'},
 }});
});

for(const width of [320,360,390,430,1440])test(`Batch 05B airport terms fit and round-trip at ${width}px`,async({page},info)=>{
 const fixture=await offerFixture(page),l=medaLuggageCopy.en;
 await page.clock.setFixedTime(new Date('2027-03-03T11:00:00Z'));
 await page.setViewportSize({width,height:844});
 await page.goto(createOffer);
 await page.getByRole('button',{name:'Reject all',exact:true}).click();
 const form=page.locator('.meda-form');
 await form.locator('[name=transport][value=airport]').check();
 const airports=form.locator('.meda-airport-picker select');
 await airports.nth(0).selectOption('CDG');await airports.nth(1).selectOption('FIH');
 await form.locator('[name=departure_local]').fill('2027-03-03T15:00');
 await form.locator('[name=handover_local]').fill('2027-03-03T13:00');
 const next=form.getByRole('button',{name:t.next,exact:true});
 await next.click();
 const terms=form.locator('[data-step="1"]'),review=form.locator('[data-step="2"]');
 const reviewButton=form.getByRole('button',{name:l.next,exact:true});
 const started=performance.now();
 await expect(terms.locator('.meda-airport-route-card')).toContainText('CDG · Paris Charles de Gaulle');
 await expect(terms.locator('.meda-airport-route-card')).toContainText('FIH · N’djili');
 await expect(terms.locator('.meda-airport-deadline').last()).toContainText('13:00 · Europe/Paris');
 await expect(terms.getByText(offerCopy.airportDeadlineSoon,{exact:true})).toBeVisible();
 await expect(terms.locator('.meda-warning')).toContainText(offerCopy.airWarning);
 await expect(terms.locator('[name=accepted_objects]:checked')).toHaveCount(0);
 await expect(terms.locator('[name=size_width_cm]')).toBeHidden();
 await terms.locator('[name=capacity]').fill('2.25');
 await terms.locator('[name=accepted_objects][value=documents]').check();
 const mode=width===320?'paid':width===360?'negotiable':'free';
 await terms.locator(`[name=pricing_mode][value=${mode}]`).check();
 if(mode!=='free'){
  await terms.locator('[name=payment_methods][value=cash]').check();
  await terms.locator('[name=payment_timing]').selectOption('handover');
 }
 if(mode==='paid'){
  await terms.locator('[name=price]').fill('12');
  await terms.locator('[name=luggage_price_basis]').selectOption('package');
 }
 await reviewButton.click();
 await expect(review).toBeVisible();
 console.log(`Airport Step 2 scripted duration at ${width}px: ${Math.round(performance.now()-started)} ms`);
 await review.getByRole('button',{name:medaReviewCopy.en.editRoute,exact:true}).click();
 await next.click();
 await expect(terms.locator('[name=capacity]')).toHaveValue('2.25');
 await expect(terms.locator('[name=accepted_objects][value=documents]')).toBeChecked();
 if(width===390){
  await terms.locator('input[type=file]').first().setInputFiles({name:'luggage.png',mimeType:'image/png',buffer:luggagePhoto});
  await expect(terms.locator('.meda-sender-photo img')).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-03-03T12:00:00Z'));
  await reviewButton.click();
  await expect(form.getByRole('alert')).toHaveText(offerCopy.airportExpired);
  await expect(form.locator('[data-step="0"]')).toBeVisible();
  await form.locator('[name=handover_local]').fill('2027-03-03T13:30');
  await next.click();
  await expect(terms.locator('.meda-sender-photo img')).toBeVisible();
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('airport-terms.png'),fullPage:true});
 await reviewButton.click();
 await expect(review.locator('.meda-airport-deadline').last()).toContainText(width===390?'13:30':'13:00');
 if(width===390){
  await page.clock.setFixedTime(new Date('2027-03-03T12:30:00Z'));
  await review.locator('[name=declaration]').check();  await review.getByRole('button',{name:t.publish,exact:true}).click();
  await expect(form.getByRole('alert')).toHaveText(offerCopy.airportExpired);
  expect(fixture.writes).toHaveLength(0);
  await form.locator('[name=handover_local]').fill('2027-03-03T13:45');
  await next.click();await reviewButton.click();
 }
 await review.getByRole('button',{name:t.save,exact:true}).click();
 await expect.poll(()=>fixture.writes.length).toBe(1);
 expect(fixture.writes[0].body).toMatchObject({values:{
  capacity:'2.25',price:mode==='paid'?'12':null,currency:mode==='paid'?'USD':null,price_basis:mode==='paid'?'package':mode==='negotiable'?'discuss':null,
  details:{pricing_mode:mode,accepted_objects:['documents'],handover_modes:['before_departure'],
   payment_methods:mode==='free'?[]:['cash'],payment_timing:mode==='free'?'':'handover',
   departure_airport_code:'CDG',arrival_airport_code:'FIH',timezone:'Europe/Paris',
   departure_local:'2027-03-03T15:00',handover_local:width===390?'2027-03-03T13:45':'2027-03-03T13:00',
   objects:{photos:width===390?['MED_luggage_photo']:[]}},
 }});
 const submitted=fixture.writes[0].body.values as {details:Record<string,unknown>};
 expect(submitted.details).not.toHaveProperty('luggage_handover_local');
});

test('Batch 05B recovers when the server clock expires an airport offer during publication',async({page})=>{
 const fixture=await offerFixture(page);
 fixture.expireOnPublish();
 await page.clock.setFixedTime(new Date('2027-03-01T11:00:00Z'));
 await page.goto(createOffer);
 await page.getByRole('button',{name:'Reject all',exact:true}).click();
 const form=page.locator('.meda-form');
 await form.locator('[name=transport][value=airport]').check();
 const airports=form.locator('.meda-airport-picker select');
 await airports.nth(0).selectOption('CDG');await airports.nth(1).selectOption('FIH');
 await form.locator('[name=departure_local]').fill('2027-03-03T15:00');
 await form.locator('[name=handover_local]').fill('2027-03-03T13:00');
 const next=form.getByRole('button',{name:t.next,exact:true});
 await next.click();
 const terms=form.locator('[data-step="1"]');
 await expect(terms.getByText(offerCopy.airportDeadlineSoon,{exact:true})).toHaveCount(0);
 await terms.locator('[name=capacity]').fill('2');
 await terms.locator('[name=accepted_objects][value=documents]').check();
 await terms.locator('[name=pricing_mode][value=free]').check();
 await form.getByRole('button',{name:medaLuggageCopy.en.next,exact:true}).click();
 await form.locator('[name=declaration]').check(); await form.getByRole('button',{name:t.publish,exact:true}).click();
 await expect(form.locator('[data-step="0"]')).toBeVisible();
 await expect(form.getByRole('alert')).toHaveText(offerCopy.airportExpired);
 await expect.poll(()=>fixture.writes.length).toBe(2);
 await form.locator('[name=handover_local]').fill('2027-03-03T13:30');
 await next.click();
 await expect(terms.locator('[name=capacity]')).toHaveValue('2');
 await expect(terms.locator('[name=accepted_objects][value=documents]')).toBeChecked();
});

test('Batch 05A rejects DST gaps and folds at 320px and keeps saved seconds',async({page},info)=>{
 const fixture=await offerFixture(page),l=medaLuggageCopy.en;
 await page.setViewportSize({width:320,height:844});
 await page.goto(createOffer+'&ref=MED_luggage_deadline');
 await page.getByRole('button',{name:'Reject all',exact:true}).click();
 const form=page.locator('.meda-form');
 await form.getByRole('button',{name:t.next,exact:true}).click();
 const deadline=form.locator('[name=luggage_handover_local]');
 await expect(deadline).toHaveValue('2027-10-31T01:10');
 await expect(deadline).not.toHaveAttribute('step');
 const next=form.getByRole('button',{name:l.next,exact:true});
 for(const local of ['2027-03-28T02:10','2027-10-31T02:10']){
  await deadline.fill(local);
  await next.click();
  await expect(form.getByRole('alert')).toHaveText(l.deadlineClockChange);
  await expect(deadline).toBeFocused();
  await expect(form.locator('[name=handover_fold]')).toHaveCount(0);
 }
 await deadline.fill('2027-10-31T01:10');
 await page.screenshot({path:info.outputPath('luggage-deadline-minute.png'),fullPage:true});
 await next.click();
 const save=form.getByRole('button',{name:t.save,exact:true});
 await save.click();
 await expect(page.locator('.meda-error')).toContainText(l.deadlineClockChange);
 await save.click();
 await expect(page.locator('.meda-detail')).toBeVisible();
 expect(fixture.writes).toHaveLength(2);
 expect(fixture.writes[1].body).toMatchObject({values:{details:{luggage_handover_local:'2027-10-31T01:10:37'}}});
});

for(const width of [320,360,390,430,1440])test(`Batch 05C offer form and carton dialog at ${width}px`,async({page},info)=>{
 await offerFixture(page);await page.setViewportSize({width,height:844});await page.goto(createOffer);
 const form=await containerRoute(page);
 await expect(form.locator('[data-step="0"]')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('offer-route.png')});
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await fillContainerTerms(form);
 await expect(form.locator('[data-step="1"]').getByText(containerCopy.safety,{exact:true})).toBeVisible();
 await page.screenshot({path:info.outputPath('container-terms.png')});
 await form.getByRole('button',{name:intentionCopy.addCarton,exact:true}).click();
 const editor=form.getByRole('dialog',{name:intentionCopy.addCarton});
 await expect(editor).toBeVisible();
 expect(await editor.evaluate(element=>{const box=element.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight&&element.scrollWidth<=element.clientWidth;})).toBe(true);
 if(width<=480){
  expect(await editor.evaluate(element=>Math.abs(element.getBoundingClientRect().width-innerWidth)<1)).toBe(true);
  const supplier=editor.getByRole('combobox',{name:containerCopy.packagingSupplier,exact:true});
  expect(await supplier.evaluate(element=>element.getBoundingClientRect().width>=240)).toBe(true);
 }
 await page.screenshot({path:info.outputPath('carton-editor.png')});
 await fillCarton(editor,'Large carton','30');
 if(width===390){
  await form.getByRole('button',{name:intentionCopy.addCarton,exact:true}).click();
  await fillCarton(editor,'Second carton','35');
  const second=form.locator('.meda-container-carton-card').nth(1);
  await second.getByRole('button',{name:containerCopy.editCarton,exact:true}).click();
  await fillCarton(form.getByRole('dialog',{name:containerCopy.editCarton,exact:true}),'Revised carton','36');
  await expect(second.getByText('Revised carton',{exact:true})).toBeVisible();
 }
 await form.getByRole('button',{name:t.next,exact:true}).click();
 const title=form.getByLabel(offerCopy.reviewTitle,{exact:true});
 await expect(title).toHaveValue(/Container.*Paris.*Kinshasa.*2027.*60 × 40 × 50 cm/i);
 expect((await title.inputValue()).length).toBeLessThanOrEqual(120);
 await title.fill('Edited title');
 const message=form.getByLabel(providerCopy.message,{exact:true});
 await message.fill('Contact me in Meda about handover.');
 await expect(form.locator('.meda-review-message small')).toContainText('34 / 500');
 const publish=form.getByRole('button',{name:t.publish,exact:true});
 await expect(publish).toBeDisabled();
 await form.locator('[name=declaration]').check();
 await expect(publish).toBeEnabled();
 if(width===390){
  await form.getByRole('button',{name:providerCopy.editTerms,exact:true}).click();
  await expect(form.locator('.meda-container-carton-card').nth(1)).toContainText('Revised carton');
  await form.getByRole('button',{name:t.next,exact:true}).click();
  await expect(title).toHaveValue('Edited title');
  await expect(message).toHaveValue('Contact me in Meda about handover.');
  await expect(publish).toBeDisabled();
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('provider-recap.png'),fullPage:true});
 await form.getByRole('button',{name:t.cancel,exact:true}).click();
 const modal=page.getByRole('dialog',{name:offerCopy.leave});
 await expect(modal).toBeVisible();
 expect(await modal.evaluate(dialog=>{const r=dialog.getBoundingClientRect();return Math.abs(r.x+r.width/2-innerWidth/2)<2&&Math.abs(r.y+r.height/2-innerHeight/2)<2;})).toBe(true);
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).overflowY)).toBe('hidden');
 await expect(modal.getByRole('radio',{name:draftUX.en.keep,exact:true})).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('offer-exit.png')});
 await modal.getByRole('button',{name:draftUX.en.continue,exact:true}).click();
 await expect(modal).toBeHidden();await expect(title).toHaveValue('Edited title');
});

test('Batch 04 preserves the published original and keeps failed private saves on the form',async({page})=>{
 const fixture=await offerFixture(page);await page.goto(createOffer+'&ref=MED_original');
 const input=page.locator('.meda-form [name=origin_city]');
 await input.fill('Lyons');
 await page.locator('.meda-private-heading a').first().click();
 const modal=page.getByRole('dialog',{name:offerCopy.leave});
 await expect(modal).toBeVisible();await modal.getByRole('radio',{name:draftUX.en.save,exact:true}).check();
 fixture.fail(true);await modal.getByRole('button',{name:draftUX.en.continue,exact:true}).click();
 await expect(modal.getByRole('alert')).toHaveText(draftUX.en.failed);
 await page.keyboard.press('Escape');await expect(input).toHaveValue('Lyons');await expect(input).toBeFocused();
 fixture.fail(false);await page.locator('.meda-private-heading a').first().click();
 await modal.getByRole('radio',{name:draftUX.en.save,exact:true}).check();await modal.getByRole('button',{name:draftUX.en.continue,exact:true}).click();
 await expect(page.locator('.meda-form')).toHaveCount(0);
 expect(fixture.writes).toHaveLength(2);expect(fixture.writes[0].body).toEqual(fixture.writes[1].body);
 expect(fixture.writes[1]).toMatchObject({path:'/api/shida/personal/meda/listings',body:{values:{capacity:null,price:null,origin_city:'Lyons'}}});
});

test('Batch 04 saves edits to a paused offer as a separate draft',async({page})=>{
 const fixture=await offerFixture(page,'paused');await page.goto(createOffer+'&ref=MED_original');
 await page.locator('.meda-form [name=origin_city]').fill('Lyons');
 await page.locator('.meda-private-heading a').first().click();
 const modal=page.getByRole('dialog',{name:offerCopy.leave});
 await modal.getByRole('radio',{name:draftUX.en.save,exact:true}).check();
 await modal.getByRole('button',{name:draftUX.en.continue,exact:true}).click();
 await expect(page.locator('.meda-form')).toHaveCount(0);
 expect(fixture.writes).toHaveLength(1);
 expect(fixture.writes[0]).toMatchObject({path:'/api/shida/personal/meda/listings',body:{values:{origin_city:'Lyons'}}});
});

test('Batch 04 parent navigation discards unsaved edits without writing',async({page})=>{
 const fixture=await offerFixture(page);await page.goto(createOffer+'&ref=MED_original');
 await page.locator('.meda-form [name=origin_city]').fill('Lyons');
 await page.getByRole('link',{name:'All',exact:true}).click();
 const modal=page.getByRole('dialog',{name:offerCopy.leave});
 await modal.getByRole('radio',{name:new RegExp(draftUX.en.discard)}).check();
 await modal.getByRole('button',{name:draftUX.en.continue,exact:true}).click();
 await expect(page.locator('.meda-form')).toHaveCount(0);
 expect(fixture.writes).toEqual([]);
});

test('Batch 05C saves a quotation-only container draft privately',async({page})=>{
 const fixture=await offerFixture(page);await page.goto(createOffer);
 const form=await containerRoute(page);await form.getByRole('button',{name:t.next,exact:true}).click();
 await fillContainerTerms(form);
 await form.getByRole('checkbox',{name:containerCopy.quote,exact:true}).check();
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await expect(form.locator('[data-step="2"]')).toBeVisible();
 await form.getByRole('button',{name:t.cancel,exact:true}).click();
 const modal=page.getByRole('dialog',{name:offerCopy.leave});
 await modal.getByRole('radio',{name:draftUX.en.save,exact:true}).check();await modal.getByRole('button',{name:draftUX.en.continue,exact:true}).click();
 await expect(form).toHaveCount(0);
 expect(fixture.writes).toHaveLength(1);
 expect(fixture.writes[0].body).toMatchObject({values:{price:null,price_basis:'discuss',details:{
  cartons:[],bulky:{basis:'quote',price:null},container_terms:{accepted_goods:['clothes'],dropoff_area:'Paris central collection area',
   pickup_area:'Paris West',destination_delivery_area:'Kinshasa centre',delivery_fee:{mode:'extra',amount:'4.25',currency:'EUR'}},
 }}});
});

test('Batch 04 history exit can keep editing and discard to the original page',async({page})=>{
 await offerFixture(page);await page.goto('/shida/meda/?side=offer');
 const original=new URL(page.url());
 await page.goto(createOffer);
 const form=page.locator('.meda-form');
 await form.locator('[name=transport][value=luggage]').check();
 const input=form.locator('[name=origin_city]');await input.fill('Paris');
 await page.goBack();
 const modal=page.getByRole('dialog',{name:offerCopy.leave});
 await expect(modal).toBeVisible();await page.keyboard.press('Escape');
 await expect(input).toHaveValue('Paris');await expect(input).toBeFocused();
 await page.goBack();await modal.getByRole('radio',{name:new RegExp(draftUX.en.discard)}).check();
 await modal.getByRole('button',{name:draftUX.en.continue,exact:true}).click();
 await expect(page).toHaveURL(original.toString());
});

test('Batch 04 accepts a valid fold pair whose wall times sort in reverse',async({page})=>{
 await page.clock.setFixedTime(new Date('2027-01-01T10:00:00Z'));
 await offerFixture(page);await page.goto(createOffer);
 const form=page.locator('.meda-form');await form.locator('[name=transport][value=airport]').check();
 const airports=form.locator('.meda-airport-picker select');
 await airports.nth(0).selectOption('CDG');await airports.nth(1).selectOption('FIH');
 await form.locator('[name=departure_local]').fill('2027-10-31T02:10');
 await form.locator('[name=handover_local]').fill('2027-10-31T02:50');
 await form.locator('[name=departure_fold]').selectOption('1');
 await form.locator('[name=handover_fold]').selectOption('0');
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await expect(form.locator('[data-step="1"]')).toBeVisible();
});

test('Batch 04 resolves an existing free-text arrival airport without erasing its route',async({page})=>{
 await page.clock.setFixedTime(new Date('2027-01-01T10:00:00Z'));
 await offerFixture(page);await page.goto(createOffer+'&ref=MED_legacy');
 const form=page.locator('.meda-form');
 await expect(form.locator('.meda-airport-picker select').nth(1)).toHaveValue('FIH');
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await expect(form.locator('[data-step="1"]')).toBeVisible();
});

test('Batch 04 prompts before refreshing a dirty offer and keeps the inputs if cancelled',async({page})=>{
 await offerFixture(page);await page.goto(createOffer);
 const form=page.locator('.meda-form');await form.locator('[name=transport][value=luggage]').check();
 const city=form.locator('[name=origin_city]');await city.fill('Paris');
 const confirmation=page.waitForEvent('dialog',{timeout:10000}).then(async dialog=>{const type=dialog.type();await dialog.dismiss();return type;});
 await page.evaluate(()=>{window.setTimeout(()=>location.reload(),0);});
 expect(await confirmation).toBe('beforeunload');
 await expect(city).toHaveValue('Paris');
});

test('Batch 04 rejects a container arrival end date with no start date',async({page})=>{
 await offerFixture(page);await page.goto(createOffer);
 const form=await containerRoute(page);const start=form.locator('[name=arrival_from]');
 await start.fill('');await form.getByRole('button',{name:t.next,exact:true}).click();
 await expect(form.getByRole('alert')).toHaveText(offerCopy.arrivalStartRequired);
 await expect(start).toBeFocused();
 await expect(form.locator('[data-step="0"]')).toBeVisible();
});

test('Batch 04 displays fold choices only for repeated airport times',async({page})=>{
 await offerFixture(page);await page.goto(createOffer);
 const form=page.locator('.meda-form');await form.locator('[name=transport][value=airport]').check();
 await form.locator('.meda-airport-picker select').nth(0).selectOption('CDG');
 const time=form.locator('[name=departure_local]'),fold=form.locator('[name=departure_fold]');
 await time.fill('2027-10-31T03:10');await expect(fold).toHaveCount(0);
 await time.fill('2027-10-31T02:10');await expect(fold).toBeVisible();
 await fold.selectOption('1');
 await time.fill('2027-03-28T02:10');await expect(fold).toHaveCount(0);
});

test('Batch 04 shows an optional final destination in recap and signed-in details',async({page})=>{
 await page.clock.setFixedTime(new Date('2027-01-01T10:00:00Z'));
 await offerFixture(page);await page.goto(createOffer+'&ref=MED_legacy');
 const form=page.locator('.meda-form');
 await expect(form.locator('.meda-airport-picker select').nth(1)).toHaveValue('FIH');
 await form.getByRole('button',{name:t.next,exact:true}).click();
 await form.locator('[name=capacity]').fill('8');
 await form.locator('[name=accepted_objects][value=books]').check();
 await form.locator('[name=pricing_mode][value=free]').check();
 await form.getByRole('button',{name:medaLuggageCopy.en.next,exact:true}).click();
 await expect(form.locator('dt').filter({hasText:offerCopy.finalDestinationFact})).toBeVisible();
 await expect(form.locator('dd').filter({hasText:'Matadi, CD'})).toBeVisible();
 const detail=await page.context().newPage();
 await offerFixture(detail);
 await detail.goto('/shida/space/?view=listings&tab=meda&meda_view=review&ref=MED_legacy');
 await detail.getByRole('button',{name:medaManagementCopy.en.details,exact:true}).click();
 await expect(detail.locator('.meda-owner-manage dt').filter({hasText:offerCopy.finalDestinationFact})).toBeVisible();
 await expect(detail.locator('.meda-owner-manage dd').filter({hasText:'Matadi, CD'})).toBeVisible();
});

test('Batch 04 explains how to restore attached photos on the private sender copy',async({page})=>{
 const fixture=await offerFixture(page);await page.goto(createOffer+'&ref=MED_sender_original');
 await page.locator('.meda-form [name=origin_city]').fill('Lyons');
 await expect(page.getByText(offerCopy.copyPhotoNotice,{exact:true})).toBeVisible();
 await page.locator('.meda-private-heading a').first().click();
 const modal=page.getByRole('dialog',{name:draftUX.en.leave});
 await modal.getByRole('radio',{name:draftUX.en.save,exact:true}).check();
 await modal.getByRole('button',{name:draftUX.en.continue,exact:true}).click();
 await expect(page.locator('.meda-form')).toHaveCount(0);
 expect(fixture.writes).toHaveLength(1);
 expect(fixture.writes[0].body).toMatchObject({values:{details:{objects:{photos:[],actual_contents_confirmed:false}}}});
 await page.goto('/shida/space/?view=listings&tab=meda&meda_view=review&ref=MED_private');
 await page.getByRole('button',{name:medaManagementCopy.en.details,exact:true}).click();
 await expect(page.getByText(offerCopy.draftPhotoNotice,{exact:true})).toBeVisible();
});

for(const editedTime of [false,true])test(`Batch 04 preserves the legacy luggage timezone when ${editedTime?'editing travel time':'editing an unrelated term'}`,async({browser})=>{
 const context=await browser.newContext({timezoneId:'Pacific/Auckland'});
 try{
  const page=await context.newPage(),fixture=await offerFixture(page);
  await page.goto(createOffer+'&ref=MED_legacy_luggage');
  const form=page.locator('.meda-form');
  await expect(form.locator('[name=journey_date]')).toHaveValue('2027-03-03');
  const time=form.locator('[name=journey_time]');
  await expect(time).toHaveValue('23:30');
  if(editedTime)await time.fill('22:45');
  await form.getByRole('button',{name:t.next,exact:true}).click();
  await form.locator('[name=payment_timing]').fill('Before pickup');
  await form.getByRole('button',{name:t.next,exact:true}).click();
  await form.locator('[name=declaration]').check();
  await form.getByRole('button',{name:providerCopy.saveChanges,exact:true}).click();
  await expect(page.locator('.meda-owner-manage')).toBeVisible();
  expect(fixture.writes).toHaveLength(1);
  expect(fixture.writes[0].body).toMatchObject({values:editedTime?{
   departure_at:null,deadline_at:null,details:{timezone:'America/Montreal',journey_date:'2027-03-03',journey_time:'22:45'},
  }:{
   departure_at:'2027-03-04T04:30:00Z',deadline_at:'2027-03-04T04:00:00Z',details:{timezone:'America/Montreal',journey_date:null,journey_time:null},
  }});
 }finally{await context.close();}
});

test('Batch 05C legacy container edit preserves long terms and zero-price cartons',async({page})=>{
 const fixture=await offerFixture(page);
 await page.goto(createOffer+'&ref=MED_legacy_container');
 const form=page.locator('.meda-form');
 const next=form.getByRole('button',{name:t.next,exact:true});
 await expect(form.locator('[name=collection_area]')).toHaveValue('Central depot');
 await next.click();
 await expect(form.locator('[name=included_costs]')).toHaveValue(legacyCosts);
 await expect(form.locator('[name=container_timing]')).toHaveCount(0);
 await form.locator('[name=payment_timing]').fill('Before pickup');
 await next.click();
 await form.getByRole('button',{name:t.save,exact:true}).click();
 await expect.poll(()=>fixture.writes.length).toBe(1);
 const values=fixture.writes[0].body.values;
 expect(values).not.toHaveProperty('details.container_terms');
 expect(values).toMatchObject({details:{included_costs:legacyCosts,payment_timing:'Before pickup',cartons:[{price:0,currency:'EUR'}]}});
});

test('Batch 05C recovers a lost container publish response with a clamped collection cutoff',async({page})=>{
 const fixture=await offerFixture(page);
 fixture.loseContainerPublish();
 await page.goto(createOffer+'&ref=MED_legacy_container');
 const form=page.locator('.meda-form');
 const next=form.getByRole('button',{name:t.next,exact:true});
 await next.click();
 await next.click();
 await form.locator('[name=declaration]').check(); await form.getByRole('button',{name:t.publish,exact:true}).click();
 await expect(page.locator('.meda-owner-manage').getByText(medaManagementCopy.en.published,{exact:true})).toBeVisible();
 expect(fixture.writes).toHaveLength(3);
 expect(fixture.writes[1].body).toEqual({action:'publish',revision:5,declaration:{accepted:true,version:1,category:'container'}});
 expect(fixture.writes[2]).toEqual(fixture.writes[1]);
});

test('Batch 04 opens legacy container arrivals as saved-zone dates and keeps untouched timing',async({browser})=>{
 const context=await browser.newContext({timezoneId:'Pacific/Auckland'});
 try{
  const page=await context.newPage(),fixture=await offerFixture(page);
  await page.goto(createOffer+'&ref=MED_legacy_container');
  const form=page.locator('.meda-form');
  await expect(form.locator('[name=journey_date]')).toHaveValue('2027-03-03');
  await expect(form.locator('[name=arrival_from]')).toHaveValue('2027-03-08');
  await expect(form.locator('[name=arrival_to]')).toHaveValue('2027-03-10');
  await form.locator('[name=origin_city]').fill('Lyons');
  await page.locator('.meda-private-heading a').first().click();
  const modal=page.getByRole('dialog',{name:offerCopy.leave});
  await modal.getByRole('radio',{name:draftUX.en.save,exact:true}).check();
  await modal.getByRole('button',{name:draftUX.en.continue,exact:true}).click();
  await expect(form).toHaveCount(0);
  expect(fixture.writes).toHaveLength(1);
  expect(fixture.writes[0].body).toMatchObject({values:{
   departure_at:'2027-03-04T04:30:00Z',deadline_at:'2027-03-04T04:00:00Z',
   details:{timezone:'America/Montreal',journey_date:null,arrival_from:'2027-03-09T03:30:00Z',arrival_to:'2027-03-10'},
  }});
 }finally{await context.close();}
});

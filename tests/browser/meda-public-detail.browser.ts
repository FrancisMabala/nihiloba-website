import {test,expect,type Page} from '@playwright/test';
import {readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {medaDetailCopy} from '../../app/lib/meda-detail-copy';
import type {MedaListing} from '../../app/components/shida/meda-listing-form';

const binding='a'.repeat(64);
const cases=[
 {id:'luggage-request',category:'luggage',side:'request',title:'Ordinateur portable HP',price:40,price_basis:'total',details:{desired_date:null,flexible:true,objects:{photos:['front','side'],contents:'Ordinateur portable HP avec chargeur. Le contenu peut être vérifié avant le départ.',weight_kg:2.5,packages:1,dimensions_cm:'36 × 25 × 5'}}},
 {id:'luggage-offer',category:'luggage',side:'offer',title:'Place pour bagages',price:5,price_basis:'kg',capacity:20,details:{objects:{photos:['front','side'],contents:'',weight_kg:null,packages:null,dimensions_cm:''}}},
 {id:'container-request',category:'container',side:'request',title:'Je cherche une place en conteneur',price:120,price_basis:'total',details:{desired_date:'2027-02-20',objects:{photos:['front','side'],contents:'Cartons de vêtements et effets personnels.',weight_kg:12,packages:3,dimensions_cm:'80 × 50 × 50'}}},
 {id:'container-offer',category:'container',side:'offer',title:'Conteneur Anvers → Kinshasa',price:null,price_basis:'discuss',capacity:null,unit:'m3',details:{objects:{photos:['front','side'],contents:'',weight_kg:null,packages:null,dimensions_cm:''},cartons:[{name:'Grand carton',length_cm:80,width_cm:50,height_cm:50,price:120,currency:'USD',max_weight_kg:null,supplied:false}]}}
] as const;
const photoAsset=(category:string,index:number)=>readFileSync(join(process.cwd(),'public','images','meda',category==='container'?'cartons':'bagages',category==='container'?(index?'large.svg':'medium.svg'):(index?'travel-bag.svg':'suitcase.svg')));
const avatar=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAN0lEQVR4nO3RMQ0AMAzEQLf8OacQ3CWbD8BHcg4Mm+7qOh340A9UiVSJVIlUiVSJMA+hxgE/8m7SpQAAAABJRU5ErkJggg==','base64');

function listing(sample:(typeof cases)[number],owner=false):MedaListing{
 return {reference:sample.id,revision:2,status:'published',title:sample.title,side:sample.side,category:sample.category,origin_city:'Paris',origin_country:'FR',destination_city:'Kinshasa',destination_country:'CD',departure_at:sample.side==='offer'?'2027-02-20T12:00:00Z':null,deadline_at:null,capacity:'capacity'in sample?sample.capacity:null,unit:'unit'in sample?sample.unit:'kg',description:'Description originale.\n\nRemise à convenir avec le voyageur.',price:sample.price,currency:'USD',price_basis:sample.price_basis,details:sample.details as unknown as MedaListing['details'],publisher_profile:{profile_ref:'PFL_demo',display_name:'Samuel K.',introduction:null,public_city:'Paris',avatar:{url:`/api/meda/listings/${sample.id}/avatar/`},member_since:null,verification:{}},can_manage:owner} as MedaListing;
}
async function fixture(page:Page,sample:(typeof cases)[number],owner=false){
 const row=listing(sample,owner);
 await page.route('**/api/shida/**',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path.includes('/personal/meda/photos/'))return route.fulfill({status:200,body:photoAsset(sample.category,path.includes('side')?1:0),contentType:'image/svg+xml'});
  if(path.includes('/meda/listings/')&&path.includes('/avatar/'))return route.fulfill({status:200,body:avatar,contentType:'image/png'});
  if(path.includes('/public-trust/meda/'))return route.fulfill({json:{average:null,count:0,items:[],page:1,page_size:10}});
  if(path.includes('/employment/session'))return route.fulfill({json:{binding,user:{display_name:'Meda member'}}});
  if(path.includes('/personal/meda/discovery/'))return route.fulfill({json:row});
  if(path.includes('/personal/meda/identity/'))return route.fulfill({json:{eligible:true,revision:1,first_name:'Meda',family_name:'Member'}});
  if(path.includes('/meda/listings/'))return route.fulfill({json:{items:[row],page:1,has_more:false}});
  return route.fulfill({status:404,json:{}});
 });
}
for(const sample of cases)for(const width of [390,1440])test(`${sample.id} ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await fixture(page,sample);
 await page.goto(`/fr/shida/meda/?view=detail&ref=${sample.id}`);
 const cookie=page.locator('.website-statistics-notice');
 await cookie.waitFor({state:'visible',timeout:2000}).catch(()=>{});
 if(await cookie.isVisible())await cookie.locator('.website-statistics-actions button').nth(1).click();
 const detail=page.locator('.meda-public-detail');await expect(detail).toBeVisible();
 await expect(detail.getByRole('heading',{name:sample.title})).toBeVisible();
 await expect(detail.locator('.meda-panel')).toHaveCount(0);
 await expect(detail.locator('.meda-public-route')).toContainText('France');
 await expect(detail.locator('.meda-public-advertiser')).toContainText('Samuel K.');
 await expect(detail.locator('.meda-public-price')).toContainText(`${sample.category==='container'&&sample.side==='offer'?120:sample.price} USD`);
 await expect(detail.locator('.meda-public-price>small')).toHaveText(sample.category==='container'&&sample.side==='offer'?'Par carton':sample.price_basis==='kg'?'Par kilogramme':'Prix total');
 await expect(detail.locator('.meda-public-description')).toContainText('Description originale.');
 await expect(detail.getByRole('link',{name:'Gérer mon annonce'})).toHaveCount(0);
 await expect(detail.locator('.meda-gallery-main img')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(width===390){
  await expect.poll(async()=>{const action=await detail.locator('.meda-detail-mobile-action').boundingBox(),nav=await page.locator('.shida-navigation').boundingBox();return Boolean(action&&nav&&action.y+action.height<=nav.y+2);}).toBe(true);
  await detail.locator('.meda-gallery-main').evaluate(element=>{
   element.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[new Touch({identifier:1,target:element,clientX:270})]}));
   element.dispatchEvent(new TouchEvent('touchend',{bubbles:true,changedTouches:[new Touch({identifier:1,target:element,clientX:90})]}));
  });
  await expect(detail.locator('.meda-gallery-thumbnails button').last()).toHaveAttribute('aria-pressed','true');
 }
 if(width===1440){await detail.locator('.meda-gallery-thumbnails button').last().click();await expect(detail.locator('.meda-gallery-thumbnails button').last()).toHaveAttribute('aria-pressed','true');await detail.locator('.meda-gallery-main').click();await expect(detail.locator('.meda-gallery-dialog')).toBeVisible();await detail.locator('.meda-gallery-dialog button').first().click();}
 const target=process.env.MEDA_DETAIL_EVIDENCE_DIR;
 if(target){mkdirSync(target,{recursive:true});await page.evaluate(()=>(document.activeElement as HTMLElement)?.blur());await page.screenshot({path:join(target,`${sample.id}-${width}.png`),fullPage:true});}
});
for(const locale of ['fr','en','ln','sw'] as const)test(`localized narrow detail ${locale}`,async({page})=>{
 await page.setViewportSize({width:320,height:780});await fixture(page,cases[0]);
 await page.goto(`${locale==='en'?'':'/'+locale}/shida/meda/?view=detail&ref=luggage-request`);
 const detail=page.locator('.meda-public-detail');await expect(detail).toBeVisible();
 await expect(detail.locator('.meda-public-price')).toContainText(medaDetailCopy[locale].budget);
 await expect(detail.locator('.meda-public-facts')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('owner sees management action without transport proposal',async({page})=>{
 await page.setViewportSize({width:390,height:900});await fixture(page,cases[0],true);
 await page.goto('/fr/shida/meda/?view=detail&ref=luggage-request');
 const detail=page.locator('.meda-public-detail');await expect(detail.getByRole('link',{name:'Gérer mon annonce'})).toBeVisible();
 await expect(detail.getByRole('button',{name:'Proposer un transport'})).toHaveCount(0);
});

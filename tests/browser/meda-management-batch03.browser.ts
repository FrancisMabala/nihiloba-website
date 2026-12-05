import {test,expect} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

function screenshot(name:string){const directory=process.env.MEDA_MANAGEMENT_SCREENSHOT_DIR;if(!directory)return test.info().outputPath(name);mkdirSync(directory,{recursive:true});return join(directory,name);}

const listing={reference:'MED_test',revision:3,status:'withdrawn',title:'5 kg disponibles vers Kinshasa',side:'offer',category:'luggage',origin_city:'Stockholm',origin_country:'SE',destination_city:'Kinshasa',destination_country:'CD',departure_at:'2026-12-05T12:00:00Z',deadline_at:null,capacity:'5',unit:'kg',description:'Annonce de démonstration',price:'15',currency:'EUR',price_basis:'kg',created_at:'2026-12-01T10:00:00Z',enquiry_count:0,details:{objects:{photos:[]}}};

for(const width of [390,1440])test(`withdrawn Meda management at ${width}px`,async({page,context})=>{
 await context.addCookies([{name:'nihiloba_personal_session',value:'meda-management-batch03',domain:'127.0.0.1',path:'/'}]);
 await page.setViewportSize({width,height:900});
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Meda test'}}}));
 await page.route('**/api/shida/personal/meda/listings/MED_test/**',route=>route.fulfill({json:listing}));
 await page.route('**/api/shida/personal/meda/enquiries/**',route=>route.fulfill({json:{items:[],page:1,has_more:false}}));
 await page.goto('/fr/shida/space/?view=listings&tab=meda&meda_view=review&ref=MED_test');
 await page.getByRole('button',{name:'Tout refuser'}).click();
 await expect(page.getByRole('heading',{name:'Mon annonce Meda'})).toBeVisible();
 await expect(page.locator('.meda-owner-summary img')).toHaveAttribute('src','/images/meda/categories/luggage.svg');
 await expect(page.getByText('Cette annonce a été retirée.')).toBeVisible();
 await expect(page.getByText('Cette annonce ne reçoit plus de nouvelles demandes.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Supprimer de Mes annonces'})).toHaveCount(0);
 await page.getByRole('button',{name:'Actions de l’annonce'}).click();
 await expect(page.getByRole('button',{name:'Supprimer de Mes annonces'})).toBeVisible();
 await page.getByRole('button',{name:'Actions de l’annonce'}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:screenshot(`meda-management-${width}.png`),fullPage:true});
});

for(const width of [390,1440])test(`Meda cards in My Listings at ${width}px`,async({page,context})=>{
 await context.addCookies([{name:'nihiloba_personal_session',value:'meda-management-batch03',domain:'127.0.0.1',path:'/'}]);
 await page.setViewportSize({width,height:900});
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Meda test'}}}));
 await page.route('**/api/shida/personal/job-offer/**',route=>route.fulfill({json:{rows:[],version:'fixture',values:{},profile:null}}));
 await page.route('**/api/shida/personal/meda/listings/**',route=>route.fulfill({json:{items:[listing,{...listing,reference:'MED_draft',category:'container',status:'draft',title:'Anvers → Kinshasa'}],total:2,all_total:2,page:1,has_more:false}}));
 await page.goto('/fr/shida/space/?view=listings&tab=meda');
 await page.getByRole('button',{name:'Tout refuser'}).click();
 await expect(page.locator('.meda-listing-row')).toHaveCount(2);
 await expect(page.locator('.meda-listing-row img')).toHaveCount(2);
 await expect(page.locator('.meda-listing-row').nth(1).getByRole('link',{name:'Continuer le brouillon'})).toBeVisible();
 await expect(page.locator('.meda-listing-row').nth(1)).not.toContainText('0 demandes');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:screenshot(`meda-listings-${width}.png`),fullPage:true});
});

test('container owner summary shows collection window and carton tariff',async({page,context})=>{
 await context.addCookies([{name:'nihiloba_personal_session',value:'meda-management-batch03',domain:'127.0.0.1',path:'/'}]);
 await page.setViewportSize({width:390,height:900});
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Meda test'}}}));
 await page.route('**/api/shida/personal/meda/listings/MED_test/**',route=>route.fulfill({json:{...listing,category:'container',title:'Anvers → Kinshasa',capacity:null,price:null,details:{objects:{photos:[]},collection_from:'2026-12-10',collection_to:'2026-12-25',journey_date:'2026-12-28',cartons:[{name:'Moyen',length_cm:60,width_cm:40,height_cm:40,price:'80',currency:'USD'}]}}}));
 await page.route('**/api/shida/personal/meda/enquiries/**',route=>route.fulfill({json:{items:[],page:1,has_more:false}}));
 await page.goto('/fr/shida/space/?view=listings&tab=meda&meda_view=review&ref=MED_test');
 await page.getByRole('button',{name:'Tout refuser'}).click();
 const facts=page.locator('.meda-owner-facts');
 await expect(facts).toContainText('Collecte à partir du');
 await expect(facts).toContainText('Moyen');
 await expect(facts).toContainText('80 USD');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

import {test,expect,type BrowserContext} from '@playwright/test';

async function signIn(context:BrowserContext){await context.addCookies([{name:'nihiloba_personal_session',value:'activities-acceptance-listings-session',domain:'127.0.0.1',path:'/'}]);}

for(const width of [320,390,1536])test(`compact listings ${width}`,async({page,context})=>{
 await signIn(context);await page.setViewportSize({width,height:width===1536?960:844});
 await page.goto('/fr/shida/space/?view=listings');
 await page.getByRole('button',{name:'Tout refuser'}).click();
 const list=page.locator('.my-listings');
 await expect(list.locator('.personal-listing')).toHaveCount(5);
 await expect(list.locator('h1.space-page-title')).toHaveCSS('position',width===1536?'static':'absolute');
 await expect(list.getByRole('button',{name:'Créer une annonce'})).toBeVisible();
 await expect(list.locator('nav.listing-filters button[aria-current=page]')).toHaveCount(1);
 await expect(list.locator('.personal-listing .listing-status-dot')).toHaveCount(5);
 await expect(page.getByRole('button',{name:'Gérer mes cookies'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(await list.locator('nav.listing-filters').evaluate(el=>getComputedStyle(el).flexWrap)).toBe('nowrap');
 const row=list.locator('.personal-listing').first();
 await expect(row.locator('.listing-controls a')).not.toContainText('›');
 if(width===390)await page.screenshot({path:'test-results/mes-annonces-redesign/mobile-390.png',fullPage:true});
 if(width===1536)await page.screenshot({path:'test-results/mes-annonces-redesign/desktop-1536.png',fullPage:true});
});

for(const locale of ['en','ln','sw'])test(`localized listing filters ${locale}`,async({page,context})=>{
 await signIn(context);await page.setViewportSize({width:390,height:844});
 await page.goto(`${locale==='en'?'':'/'+locale}/shida/space/?view=listings`);
 const nav=page.locator('.my-listings nav.listing-filters');
 await expect(nav.getByRole('button')).toHaveCount(5);
 await nav.getByRole('button').nth(2).click();
 await expect(page.locator('.my-listings nav.listing-filters button[aria-current=page]')).toHaveAttribute('data-key','job');
 await expect(page.locator('.my-listings .personal-listing')).toHaveCount(2);
});

for(const [locale,routePending] of [['fr','Trajet à préciser'],['en','Route to be added'],['ln','Nzela ekoyebana'],['sw','Njia itaongezwa']] as const)test(`Meda drafts and illustrations ${locale}`,async({page,context})=>{
 await signIn(context);await page.setViewportSize({width:320,height:844});
 await page.route('**/api/shida/personal/meda/listings/?*',route=>route.fulfill({json:{items:[
  {reference:'MDA_draft_airport',status:'draft',title:'',side:'request',category:'airport',origin_country:'',origin_city:'',destination_country:'',destination_city:'',departure_at:null,deadline_at:null,capacity:null,unit:'kg',description:'',price:null,currency:null,price_basis:null,enquiry_count:0},
  {reference:'MDA_container_offer',status:'published',title:'',side:'offer',category:'container',origin_country:'CD',origin_city:'Kinshasa',destination_country:'FR',destination_city:'Paris',departure_at:null,deadline_at:null,capacity:2,unit:'kg',description:'',price:null,currency:null,price_basis:null,enquiry_count:1},
 ],has_more:false,all_total:2,total:2}}));
 await page.goto(`${locale==='en'?'':'/'+locale}/shida/space/?view=listings&tab=meda`);
 const rows=page.locator('.my-listings .meda-listing-row');await expect(rows).toHaveCount(2);
 await expect(rows.first().getByRole('heading',{name:routePending})).toBeVisible();
 await expect(rows.first().locator('.listing-identity small').last()).toHaveText(routePending);
 await expect(rows.first().locator('img[src*="airport"]')).toBeVisible();
 await expect(rows.last().getByRole('heading',{name:'Kinshasa → Paris'})).toBeVisible();
 await expect(rows.last().locator('.listing-meta span')).toContainText('2 kg');
 await expect(rows.last().locator('img[src*="container"]')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

import {test,expect} from '@playwright/test';
for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,375,390,393,430,820,1440])test(`Services ${locale} ${width}`,async({page})=>{
 let row={public_ref:'SVC_personal',provider_ref:'SVI_personal',name:'Solo provider',service_name:'Home repair',category:'repair_maintenance',description:'Careful repairs',service_duration_minutes:60,commune:'Gombe',service_location_type:'private_home',home_service_available:'yes',booking_mode:'flexible',availability:'Weekdays',publication_origin:'unclassified',visible_to_customers:false,requests_enabled:false,is_active:'yes',revision:1,missing_fields:[],packages:[],rating:{average:null,count:0}};
 const writes:{path:string;body:Record<string,unknown>}[]=[];
 await page.route('**/api/shida/**',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname.replace(/\/$/,"");
  if(path.endsWith('/employment/session'))return route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Solo provider'}}});
  if(path.endsWith('/services/capabilities'))return route.fulfill({json:{bundle:'personal_pro',access_policy:'pilot',purchase_required:false,capabilities:['profile','packages','reservations','messages','structured_availability','basic_totals']}});
  if(path==='/api/shida/personal/services'){
   if(request.method()==='GET')return route.fulfill({json:{profiles:[row]}});
   return route.fulfill({status:403,json:{detail:'service_profile_access_denied'}});
  }
  if(path.endsWith('/onboarding'))return route.fulfill({json:{progress:[],remaining_capacity:4,professional_profile:{public_ref:row.provider_ref,revision:1,name:row.name,primary_category:null}}});
  if(path.endsWith('/today'))return route.fulfill({json:{date:'2026-12-06',timezone:'Africa/Kinshasa',requests:{items:[],has_more:false},pending:{items:[],has_more:false},upcoming:{items:[],has_more:false},messages:{items:[],has_more:false}}});
  if(path.endsWith('/calendar'))return route.fulfill({json:{items:[],more:false}});
  if(path.includes('/transactions/finance'))return route.fulfill({status:503,json:{detail:'test_unavailable'}});
  if(path.includes('/transactions/'))return route.fulfill({json:{requests:[],reservations:[],threads:[],has_more:false}});
  if(path.endsWith('/reviews'))return route.fulfill({json:{reviews:[]}});
  if(path.endsWith('/pilot-review')&&request.method()==='PATCH'){
   const body=request.postDataJSON() as Record<string,unknown>;writes.push({path,body});
   if(body.expected_revision!==row.revision)return route.fulfill({status:409,json:{detail:{code:'service_profile_stale'}}});
   row={...row,publication_origin:'pilot',visible_to_customers:true,revision:row.revision+1};return route.fulfill({json:row});
  }
  return route.fulfill({status:404,json:{detail:'unavailable'}});
 });

 await page.setViewportSize({width,height:900});await page.goto(`${locale==='en'?'':`/${locale}`}/shida/seller/services?offering=SVC_personal`);
 const cookieNotice=page.locator('.website-statistics-notice');await expect(cookieNotice).toBeVisible();await cookieNotice.locator('.website-statistics-actions button').nth(1).click();await expect(cookieNotice).toBeHidden();
 const nav=page.locator('.management-mobile-nav');await expect(nav).toHaveCount(1);
 if(width<1024){await expect(nav).toBeVisible();const more=nav.locator('button').last();await more.click();
  await expect(page.locator('.svc-plus')).toBeVisible();
  await expect(more).toHaveAttribute('aria-current','page');
  await expect(page.locator('.management-title')).toHaveCount(1);
  await expect(page.locator('.management-title')).toHaveCSS('font-size','22px');
  await expect(page.locator('.management-title')).toHaveCSS('font-weight','700');
  await expect(page.locator('.svc-view-heading')).toHaveCSS('border-bottom-width','0px');
  if(locale==='fr'&&width===390)await page.screenshot({path:`${process.env.SHIDA_MOBILE_EVIDENCE_DIR||'test-results/management-mobile/evidence'}/web-services-more-390.png`});
  for(const index of Array.from({length:await nav.locator('button:not([aria-haspopup])').count()},(_,i)=>i)){await nav.locator('button').nth(index).click();await expect(nav.locator('button').nth(index)).toHaveAttribute('aria-current','page');}
 } else await expect(nav).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(writes).toEqual([]);
 if(locale==='fr')await page.screenshot({path:`${process.env.SHIDA_MOBILE_EVIDENCE_DIR||'test-results/management-mobile/evidence'}/web-services-${width}.png`,fullPage:true});
 if(locale==='fr'&&[390,1440].includes(width)){
  await page.goto(`/fr/shida/seller/services?offering=SVC_personal&view=overview`);
  await expect(page.locator('.svc-daily-date .management-date-location')).toBeVisible();
  await expect(page.locator('.svc-daily-kpis .management-summary-card').first()).toBeVisible();
  await page.screenshot({path:`${process.env.SHIDA_MOBILE_EVIDENCE_DIR||'test-results/management-mobile/evidence'}/web-services-today-${width}.png`,fullPage:true});
  if(width===1440){await page.goto('/fr/shida/seller/services?offering=SVC_personal&view=available');await expect(page.locator('.svc-heading-actions .business-fullscreen')).toBeVisible();}
 }
});

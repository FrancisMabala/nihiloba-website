import {expect,test} from '@playwright/test';
import {marketplaceAccountCopy} from '../../app/components/shida/marketplace-account-copy';
import {activitiesDesignCopy} from '../../app/lib/activities-design-copy';

for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,390,1440])test(`Mon espace navigation and rows ${locale} ${width}`,async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/api/**',route=>{
  const url=new URL(route.request().url()),path=url.pathname.replace(/\/$/,'');
  const reply=(json:unknown,status=200)=>route.fulfill({json,status});
  if(path.endsWith('/employment/session'))return reply({binding:'a'.repeat(64),user:{display_name:'Workspace Test'}});
  if(path.endsWith('/security/navigation'))return reply({can_manage:true,markets:['wenze'],organization_management:false,travel_profiles:[],has_candidate_profile:false,activity_counts:{wenze:2}});
  if(path.endsWith('/wenze/stores'))return reply({stores:url.searchParams.get('archived')==='true'?[]:[{public_ref:'WNZ_one',name:'Boutique Kivu',status:'active',visible:'true',catalog_ready:true,city:'Kinshasa'},{public_ref:'WNZ_two',name:'Boutique Mwinda',status:'active',visible:'true',catalog_ready:true,city:'Kinshasa'}]});
  if(path.endsWith('/personal/restaurants'))return reply({items:[],total:0,actions:[]});
  if(path.endsWith('/personal/services'))return reply({profiles:[]});
  if(path.endsWith('/services/capabilities'))return reply({capabilities:['profile']});
  if(path.endsWith('/apartments/manage'))return reply({items:[],has_more:false});
  if(path.endsWith('/job-offer'))return reply({rows:[]});
  if(path.endsWith('/notifications/count'))return reply({unread_count:0});
  if(path.endsWith('/transactions/summary'))return reply({orders:0,requests:0,total:0});
  return reply({},404);
 });
 const prefix=locale==='en'?'':`/${locale}`,mobile=width<=700;
 await page.setViewportSize({width,height:844});
 await page.goto(`${prefix}/shida/space?view=overview`);
 const space=page.locator('.account-space');
 await expect(space.locator('.space-sidebar>h2')).toHaveText(marketplaceAccountCopy[locale].space);
 const tabs=space.locator('.space-mobile-sections');
 if(mobile){
  await expect(tabs).toBeVisible();
  await expect(tabs.locator('button')).toHaveCount(11);
  await expect(tabs.locator('[data-key=overview]')).toHaveAttribute('aria-current','page');
  await expect(page.locator('.shida-navigation')).toBeVisible();
  expect(await tabs.evaluate(el=>getComputedStyle(el).overflowX)).toBe('auto');
 }else await expect(tabs).toBeHidden();
 const panel=space.locator('.activity-overview');
 await expect(panel.locator('button[data-kind=shop]')).toHaveAttribute('aria-expanded','false');
 await panel.locator('button[data-kind=shop]').click();
 await expect(panel.locator('#overview-shop a')).toHaveCount(2);
 await expect(panel.locator('#overview-shop a').first()).toContainText(activitiesDesignCopy[locale].manage);
 await expect(panel.locator('footer h3')).toHaveText(activitiesDesignCopy[locale].discover);
 const help=panel.locator('.space-legacy-help');
 await expect(help).not.toHaveAttribute('open','');
 await help.locator('summary').click();
 await expect(help).toHaveAttribute('open','');
 if(locale==='fr')await page.screenshot({path:`test-results/mon-espace/overview-${width}.png`,fullPage:true,animations:'disabled'});
 if(mobile){
  await tabs.locator('[data-key=management]').click();
  await expect(page).toHaveURL(/view=management/);
  await expect(tabs.locator('[data-key=management]')).toHaveAttribute('aria-current','page');
  await page.goBack();
  await expect(tabs.locator('[data-key=overview]')).toHaveAttribute('aria-current','page');
  if(locale==='fr'&&width===390){
   for(const key of ['profiles','listings','customer-activity','favourites','job-search','transactions','messages','settings','support']){
    await tabs.locator(`[data-key=${key}]`).click();
    await expect(page).toHaveURL(new RegExp(`view=${key}`));
    await expect(tabs.locator(`[data-key=${key}]`)).toHaveAttribute('aria-current','page');
    await page.goBack();
    await expect(tabs.locator('[data-key=overview]')).toHaveAttribute('aria-current','page');
   }
   await tabs.locator('[data-key=overview]').focus();
   await page.keyboard.press('End');
   await expect(tabs.locator('[data-key=support]')).toBeFocused();
  }
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 expect(errors).toEqual([]);
});

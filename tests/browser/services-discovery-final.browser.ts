import {assertSearchLayout} from './shared-search-layout';
import {test,expect} from '@playwright/test';
for(const locale of ['en','fr','ln','sw'])for(const width of [320,360,390,768,1024,1440])test(`combined discovery ${locale} ${width}`,async({page})=>{
 await page.setViewportSize({width,height:920});
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/services/`);
 if(locale==='fr'){
  const reject=page.getByRole('button',{name:'Tout refuser'});
  await reject.waitFor({state:'visible',timeout:3000}).catch(()=>{});
  if(await reject.isVisible())await reject.click();
 }
 await expect(page.locator('.svc-brand-slogan:visible')).toHaveText('Mosala na yo, na maboko ya bato ya mayele!');
 await expect(page.locator('.svc-brand-slogan:visible')).toHaveAttribute('lang','ln');
 await expect(page.locator('.service-card:visible')).toHaveCount(3);
 await expect(page.locator('.svc-professional-card:visible')).toHaveCount(1);
 await expect(page.locator('.svc-directory-modes')).toHaveCount(0);
 await expect(page.locator('.illustrated-services a')).toHaveCount(0);
 await expect(page.locator('.svc-discovery-invitations a:visible')).toHaveCount(2);
 await expect(page.locator('#discover-professionals .svc-results-heading>a')).toHaveText(({en:'View all',fr:'Tout voir',ln:'Tala nyonso',sw:'Tazama yote'} as const)[locale as 'en'|'fr'|'ln'|'sw']);
 const filter=page.locator('.svc-public-filters summary:visible');
 await expect(filter.locator('svg')).toHaveCount(1);
 expect(await filter.evaluate(el=>getComputedStyle(el,'::after').display)).toBe('none');
 await expect(page.locator('.service-card:visible').first()).not.toContainText('Verified');
 if(width<700){
  const image=await page.locator('.service-card:visible .service-card-image').first().boundingBox();
  expect(image!.height).toBeLessThanOrEqual(80);
 }
 await assertSearchLayout(page,width);
 const overflow=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,items:[...document.querySelectorAll('body *')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>({tag:e.tagName,cls:e.className,client:e.clientWidth,scroll:e.scrollWidth})).filter(e=>typeof e.cls==='string').slice(0,20)}));
 expect(overflow.page,JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.viewport);
 await page.screenshot({path:`test-results/services-final/${locale}-${width}.png`,fullPage:true});
});
test('combined filters preserve location and partial failure preserves services',async({page})=>{
 await page.goto('/fr/shida/services/?city=Kinshasa');
 await page.locator('.svc-public-categories:visible').getByRole('link',{name:'Nettoyage',exact:true}).click();
 await expect(page).toHaveURL(/city=Kinshasa.*category=cleaning/);
 await expect(page.locator('.service-card:visible')).toHaveCount(1);
 await expect(page.locator('.svc-professional-card:visible')).toHaveCount(1);
 await page.goto('/shida/services/?query=partial');
 await expect(page.locator('.service-card:visible')).toHaveCount(3);
 await expect(page.locator('#discover-professionals:visible')).toContainText('Professionals are temporarily unavailable');
 await page.goto('/shida/services/?query=empty');
 await expect(page.locator('.service-card:visible')).toHaveCount(0);
 await expect(page.locator('.svc-professional-card:visible')).toHaveCount(0);
 await expect(page.locator('.svc-discovery-invitations a:visible').first()).toHaveAttribute('href',/service-requests\/?\?new=1/);
 await expect(page.locator('.svc-discovery-invitations a:visible').last()).toHaveAttribute('href',/seller\/services/);
});

import {test,expect} from '@playwright/test';
import {resolve} from 'node:path';
test.beforeEach(async({page})=>{await page.route('**/_next/image**',route=>route.fulfill({path:resolve('public/shida/shida-services-braiding.png'),contentType:'image/png'}));});
for(const width of [360,390,768,1024,1440])test(`discovery and shared storefront at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:960});await page.goto('/shida/services');
 await expect(page.getByRole('heading',{name:'Services',exact:true})).toBeVisible();
 await expect(page.locator('.service-card')).toHaveCount(3);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:`test-results/marketplace-discovery-${width}.png`,fullPage:true});
 await page.getByRole('link',{name:'View all professionals',exact:true}).click();await expect(page.locator('.svc-professional-card')).toHaveCount(1);
 await page.locator('.svc-professional-card h2 a').first().click();await expect(page.locator('#professional-services .professional-service-row')).toHaveCount(3);
 await page.getByRole('link',{name:'About',exact:true}).click();await expect(page.locator('#professional-about')).toBeVisible();
 await page.screenshot({path:`test-results/marketplace-professional-${width}.png`,fullPage:true});
 await page.goto('/shida/services/home-repair');await expect(page.locator('#booking')).toBeVisible();
 await expect(page.locator('.service-identity-provider')).toHaveCount(1);
 await expect(page.locator('.service-professional-card')).toHaveCount(0);
 await expect(page.locator('.service-quotation').getByRole('link',{name:'Send a request',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:`test-results/marketplace-detail-${width}.png`,fullPage:true});
});
for(const lang of ['fr','ln','sw'])test(`localized discovery ${lang}`,async({page})=>{await page.goto(`/${lang}/shida/services?mode=professionals`);await expect(page.locator('.svc-professional-card')).toHaveCount(1);await expect(page.locator('.illustrated-services .svc-brand-slogan:visible')).toHaveText('Mosala na yo, na maboko ya bato ya mayele!');});
for(const lang of ['en','fr','ln','sw'] as const)test(`compact service detail ${lang}`,async({page})=>{
 for(const width of lang==='fr'?[320,390,1440]:[390]){
  await page.setViewportSize({width,height:900});
  await page.goto(`${lang==='en'?'':`/${lang}`}/shida/services/home-repair`);
  await expect(page.locator('.service-identity h1')).toHaveText('Home repair');
  await expect(page.locator('.service-identity-provider')).toHaveCount(1);
  await expect(page.locator('.service-professional-card')).toHaveCount(0);
  await expect(page.locator('.svc-presentation-facts')).toContainText('25 USD');
  await expect(page.locator('#booking')).toBeVisible();
  await expect(page.locator('#reviews')).toBeVisible();
  await expect(page.locator('.service-related .service-card')).toHaveCount(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
for(const lang of ['en','fr','ln','sw'] as const)test(`shared commune coverage and profession art ${lang}`,async({page})=>{
 await page.setViewportSize({width:320,height:900});
 for(const [slug,art] of [['architect-coverage','architect'],['tax-lawyer-coverage','tax-lawyer'],['teacher-coverage','teacher']] as const){
  await page.goto(`${lang==='en'?'':`/${lang}`}/shida/services/${slug}`);
  await expect(page.locator('.service-identity-photo .professional-art')).toHaveAttribute('data-illustration',art);
  const coverage=page.locator('.svc-presentation-locations .shida-coverage-disclosure');
  await expect(coverage).toBeVisible();
  await coverage.locator('summary').click();
  await expect(coverage.locator('.shida-coverage-list li')).toHaveCount(6);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='fr'&&slug==='architect-coverage')await page.screenshot({path:'test-results/services-coverage-architect-320.png',fullPage:true});
 }
});
test('empty and error are distinct',async({page})=>{await page.goto('/shida/services?mode=professionals&query=empty');await expect(page.getByText('No professionals match your search.')).toBeVisible();await page.goto('/shida/services?query=failure');await expect(page.getByText('Services are temporarily unavailable. Please try again shortly.')).toBeVisible();});

test('public appointment selection creates one WhatsApp handoff and handles a stale time',async({page})=>{
 const calls:string[]=[];
 await page.route('**/api/shida/services/booking-link?**',route=>{calls.push(route.request().url());return calls.length===1?route.fulfill({status:409,json:{detail:'time_unavailable'}}):route.fulfill({json:{booking_url:'https://wa.me/243812345678?text=START%20opaque'}});});
 await page.goto('/shida/services/appointments');
 // A cold streamed response may retain a hidden server panel during hydration.
 const panel=page.locator('.service-availability:visible');await expect(panel).toHaveCount(1);await expect(panel.getByText('Kinshasa time')).toBeVisible();expect(calls).toHaveLength(0);await expect(panel.locator('.service-date-grid button')).toHaveCount(1);
 await panel.locator('.service-date-grid button:not([disabled])').first().click();await panel.getByRole('button',{name:'09:00–09:30',exact:true}).click();
 await expect(panel.getByRole('status')).toContainText('no longer available');await expect(panel.getByRole('link',{name:'Continue on WhatsApp'})).toHaveCount(0);
 await panel.getByRole('button',{name:'09:30–10:00',exact:true}).click();await expect(panel.getByRole('link',{name:'Continue on WhatsApp'})).toHaveAttribute('href',/START%20opaque/);expect(calls).toHaveLength(2);
 await expect(panel).toContainText('confirmed when you finish booking');
});

for(const kind of ['beauty','legal'])test(`category storefront ${kind}`,async({page})=>{await page.goto(`/shida/services/providers/professional-${kind}`);await expect(page.locator('.professional-service-row')).toHaveCount(3);await expect(page.locator('.service-provider-header')).not.toContainText('Verified');await page.screenshot({path:`test-results/marketplace-${kind}.png`,fullPage:true});});

for(const width of [390,1440])test(`real package references and photo layout ${width}`,async({page})=>{await page.setViewportSize({width,height:960});await page.goto('/shida/services/beauty-packages');await expect(page.locator('.service-option')).toHaveCount(2);await page.getByRole('button',{name:/Hair treatment/}).click();await expect(page).toHaveURL(/option=SPK_care/);await expect(page.locator('.service-selection-summary')).toContainText('35 USD');await expect(page.locator('.service-selection-summary')).toContainText('1 h');await expect(page.locator('.service-identity-photo img').first()).toBeVisible();await expect.poll(()=>page.locator('.service-identity-photo img').first().evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);await page.screenshot({path:`test-results/marketplace-packages-${width}.png`,fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);});

for (const width of [390,1440]) test(`Business professional choice at ${width}`, async ({page}) => {
  await page.setViewportSize({width,height:940});
  const choices:(string|null)[]=[];
  await page.route('**/api/shida/services/booking-link?**',route=>{
    choices.push(new URL(route.request().url()).searchParams.get('professional'));
    return route.fulfill({json:{booking_url:'https://wa.me/243812345678?text=START%20opaque'}});
  });
  await page.goto('/shida/services/team-appointments');
  const panel=page.locator('.service-availability:visible');
  await panel.locator('.service-date-grid button:enabled').first().click();
  await expect(panel.locator('.service-slot-grid button')).toHaveCount(2);
  await panel.getByRole('button',{name:'09:30–10:00'}).click();
  await expect(panel.getByRole('link',{name:'Continue on WhatsApp'})).toBeVisible();
  await panel.getByRole('combobox').selectOption({label:'Amina'});
  await expect(panel.getByRole('link',{name:'Continue on WhatsApp'})).toHaveCount(0);
  await panel.locator('.service-date-grid button:enabled').first().click();
  await expect(panel.locator('.service-slot-grid button')).toHaveCount(1);
  await panel.getByRole('button',{name:'09:00–09:30'}).click();
  await expect(panel.getByRole('link',{name:'Continue on WhatsApp'})).toBeVisible();
  await expect(panel).toContainText('pending until the business approves');
  expect(choices).toEqual([null,'a'.repeat(32)]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await panel.screenshot({path:`test-results/public-appointment-${width}.png`});
});

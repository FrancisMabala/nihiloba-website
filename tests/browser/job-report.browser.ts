import {test,expect} from '@playwright/test';
import {signInReader} from './job-reader-session';

for(const width of [390,1440])for(const [slug,reference] of [['technical','JOB_technical'],['home-helper','JOB_home'],['report-external','JOB_airtel']]){
 test(`WhatsApp report handoff ${slug} ${width}`,async({page,context})=>{
  await page.setViewportSize({width,height:960});
  await signInReader(page);
  // The reader has access to the offer. If the reporting session expires,
  // the public WhatsApp fallback remains available.
  await page.route('**/api/shida/public-jobs/**/full/**',async route=>{
   const response=await route.fetch();
   await page.route('**/api/shida/employment/session/', next=>next.fulfill({status:401,json:{detail:'sign_in_required'}}));
   await route.fulfill({response});
  });
  // Capture the destination locally: never contact WhatsApp or create a ticket.
  await context.route('https://wa.me/**',route=>route.fulfill({contentType:'text/plain',body:'Isolated handoff destination'}));
  await page.goto(`/fr/shida/emplois/${slug}`);
  await page.getByRole('button',{name:'Tout refuser',exact:true}).click();
  const report=page.getByRole('link',{name:'Signaler l’offre',exact:true});
  await expect(report).toBeVisible();
  const href=await report.getAttribute('href');
  expect(new URL(href!).searchParams.get('text')).toContain(`SHIDA JOB REPORT ${reference} fr`);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await report.scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('report-link.png')});
  const original=page.url();
  const popupPromise=page.waitForEvent('popup');
  await report.click();
  const popup=await popupPromise;
  await expect(popup.locator('body')).toHaveText('Isolated handoff destination');
  expect(page.url()).toBe(original);
  await popup.close();
 });

 test(`Authenticated report ${slug} ${width}`,async({page})=>{
  await page.setViewportSize({width,height:960});
  await signInReader(page);
  let reports=0;
  await page.route('**/api/shida/personal/trust/reports',route=>{
   expect(route.request().method()).toBe('POST');
   expect(route.request().postDataJSON()).toMatchObject({target_type:'publication',target_ref:reference,language:'fr',marketplace:'employment',channel:'web',reason:'payment_request'});
   reports++;
   return route.fulfill({json:{reference:'SCT_test'}});
  });
  await page.goto(`/fr/shida/emplois/${slug}`);
  await page.getByRole('button',{name:'Tout refuser',exact:true}).click();
  const report=page.locator('.job-safety-report');
  await expect(page.locator('.job-payment-warning strong')).toHaveText('Ne payez jamais pour postuler.');
  await report.locator('summary').click();
  await report.locator('select').selectOption('payment_request');
  const submit=report.locator('button[type=submit]');
  await submit.click();
  await expect(report.getByRole('status')).toContainText('SCT_test');
  await expect(submit).toBeDisabled();
  expect(reports).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}

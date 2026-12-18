import {fixture as registrationFixture,fillName,fillCountry} from './registration-fixture';
import {registrationCopy,registrationEligibility} from '../../app/lib/registration/copy';
import {personalLoginCopy} from '../../app/lib/personal-login-copy';
import {authDesignCopy} from '../../app/lib/auth-design-copy';
import {signInReader} from './job-reader-session';
import {assertSearchLayout} from './shared-search-layout';
import {test,expect} from '@playwright/test';
import {JOBS_SLOGAN} from '../../app/lib/brand';
for(const width of [360,1440])test(`compact external job detail ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await signInReader(page);
 await page.goto('/shida/emplois/report-external');
 await expect(page.getByRole('heading',{name:'IP Network Engineer'})).toBeVisible();
 await expect(page.locator('.job-detail-return a')).toHaveCount(1);
 await expect(page.locator('.job-detail-primary-actions button svg')).toHaveCount(2);
 await expect(page.getByText('No SHIDA jobseeker profile is required to apply.')).toBeVisible();
 await expect(page.locator('.job-external-source')).toContainText('Originally published by the employer');
 await expect(page.locator('.job-applicant-safety')).toBeVisible();
 await expect(page.getByRole('button',{name:'Apply on the official website'})).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`test-results/jobs-detail-compact-${width}.png`,fullPage:true});
});
for(const width of [320,1440])test(`referenced organisation remains clearly unclaimed ${width}`,async({page}, info)=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/shida/emplois/employeurs/ORG_airtel');
 await expect(page.getByRole('heading',{name:'Airtel RDC'})).toBeVisible();
 await expect(page).toHaveURL(/\/shida\/organisations\/ORG_airtel\/?\?from=jobs$/);
 await expect(page.locator('.marketplace-breadcrumb')).toContainText('Organisations');
 await expect(page.locator('.restaurant-languages')).toHaveCount(0);
 await expect(page.getByRole('link',{name:'All jobs'})).toHaveAttribute('href','/shida/emplois/');
 await expect(page.getByText(/The organization does not yet manage this page/)).toBeVisible();
 await expect(page.getByRole('link',{name:'Claim this page'})).toBeVisible();
 await expect(page.locator('.employer-job-arrow,.employer-invitation')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const reject=page.getByRole('button',{name:'Reject all'});if(await reject.isVisible())await reject.click();
 await page.screenshot({path:info.outputPath("jobs-organisation-"+width+".png"),fullPage:true});
});
for(const locale of ['en','fr','ln','sw'] as const)test(`compact Jobs discovery ${locale}`,async({page})=>{
 const width=locale==='fr'?320:390;
 await page.setViewportSize({width,height:900});await page.goto(`${locale==='en'?'':`/${locale}`}/shida/emplois`);
 await expect(page.locator('.job-offer-tabs a')).toHaveCount(3);
 await expect(page.locator('.jobs-search-secondary .job-filter-trigger svg').first()).toBeVisible();
 await expect(page.locator('#main-content .job-category-strip')).toBeVisible();
 await expect(page.locator('#main-content .job-more-categories summary')).toBeVisible();
 if(locale==='fr'){await page.locator('#main-content .job-more-categories summary').click();await expect(page.locator('#main-content .job-more-categories')).toHaveAttribute('open','');}
 await expect(page.locator('#main-content .job-list-row').first()).toBeVisible();
 if(locale==='fr')await expect(page.locator('#main-content .job-list-deadline').first()).toContainText('31 décembre 2027');
 await expect(page.locator('.job-list-arrow')).toHaveCount(0);
 await expect(page.locator('#main-content .jobs-invitation')).toHaveCount(3);
 await expect(page.locator('#main-content .jobs-invitation-candidate a').last()).not.toContainText('→');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(locale==='fr'){await page.getByRole('button',{name:'Tout refuser'}).click();await page.screenshot({path:'test-results/jobs-compact-fr-320.png',fullPage:true});}
});
for(const locale of ['en','fr','ln','sw'])for(const width of [390,1440])test(`final Jobs branding and invitations ${locale} ${width}`,async({page})=>{
 await page.setViewportSize({width,height:960});await page.goto(`${locale==='en'?'':`/${locale}`}/shida/emplois`);
 await expect(page.locator('#main-content .jobs-brand-slogan')).toHaveCount(1);await expect(page.locator('#main-content .jobs-brand-slogan')).toHaveText(JOBS_SLOGAN);await expect(page.locator('#main-content .jobs-brand-slogan')).toHaveAttribute('lang','ln');
 await expect(page.locator('#main-content .jobs-public-topline,.jobs-header-row')).toHaveCount(0);
 await expect(page.locator('#main-content .jobs-invitation')).toHaveCount(3);
 await expect(page.locator('#main-content .jobs-invitation-candidate small a')).toHaveAttribute('href',/^https:\/\/wa.me\//);
 await expect(page.locator('#main-content .jobs-invitation-personal small a')).toHaveAttribute('href',/^https:\/\/wa.me\//);
 await expect(page.locator('#main-content .jobs-invitation-business .button')).toHaveAttribute('href','https://business.nihiloba.com/');
 await expect(page.locator('#main-content .jobs-invitation-candidate a').last()).toHaveAttribute('href',/\/(my-applications|mes-candidatures)\/?$/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`test-results/jobs-final-${locale}-${width}.png`,fullPage:true});
});
for(const width of [320,360,375,390,430,768,1024,1440,1920])test(`employment discovery and detail at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:960});await page.goto('/shida/emplois');
 await expect(page.getByRole('heading',{name:'Jobs',exact:true})).toBeVisible();
 if(width>=768) await assertSearchLayout(page,width);
 else {
  const box=async(selector:string)=>(await page.locator('#main-content '+selector).boundingBox())!;
  const [hero,query,city,submit,filters]=await Promise.all(['.illustrated-jobs','.jobs-public-filters input[name=query]','.jobs-public-filters input[name=city]','.jobs-public-filters .marketplace-search-submit','.job-filter-trigger'].map(box));
  expect(hero.height).toBeGreaterThanOrEqual(110);
  await expect(page.locator('#main-content .illustrated-jobs .marketplace-hero-art img')).toBeVisible();
  expect(city.y).toBeGreaterThanOrEqual(query.y+query.height);
  expect(submit.y).toBeGreaterThanOrEqual(city.y+city.height);
  expect(submit.y).toBeCloseTo(filters.y,0);
  expect(submit.x+submit.width).toBeLessThanOrEqual(filters.x);
  expect(Math.min(submit.height,filters.height)).toBeGreaterThanOrEqual(44);
 } await expect(page.locator('#main-content .job-list-row')).toHaveCount(5);
 for(const amount of ['180 USD / month','25 USD / day','20 USD / intervention'])await expect(page.locator('#main-content .job-list-rows').getByText(amount,{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`test-results/jobs-home-${width}.png`,fullPage:true});
 await page.getByRole('link',{name:'Individuals',exact:true}).click();await expect(page.locator('#main-content .job-list-row')).toHaveCount(2);
 await page.screenshot({path:`test-results/jobs-individual-${width}.png`,fullPage:true});
 await page.getByRole('link',{name:'Professional',exact:true}).click();await expect(page.locator('#main-content .job-list-row')).toHaveCount(3);
 await page.getByRole('link',{name:'Skilled trades',exact:true}).click();await expect(page.locator('#main-content .job-list-row')).toHaveCount(2);
 await page.screenshot({path:`test-results/jobs-category-${width}.png`,fullPage:true});
 const row=page.locator('#main-content .job-list-row').filter({hasText:'Electrical technician (test)'});
 if(width>=1024){
  await row.click();
  await expect(row).toHaveAttribute('aria-current','true');
 }
 const opener=width>=1024?page.locator('#main-content .job-list-pane a[href*="technical"]').last():row;
 const url=page.url();
 let fullFetches=0;
 page.on('request',req=>{if(req.url().includes('/full/'))fullFetches++;});
 await opener.evaluate(link=>link.scrollIntoView({block:'center',behavior:'instant'}));
 await opener.click();
 const modal=page.getByRole('dialog');
 await expect(modal).toBeVisible();
 await expect(modal.getByRole('link',{name:'Create an account'})).toHaveAttribute('href',/returnTo=.*technical/);
 expect(page.url()).toBe(url);
 expect(fullFetches).toBe(0);
 const scroll=await page.evaluate(()=>scrollY);
 await page.keyboard.press('Escape');
 await expect(opener).toBeFocused();
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(scroll);
 await signInReader(page);
 await opener.click();
 await expect(page.locator('.job-other-facts')).toContainText('20 USD / intervention');
 await expect(page.getByRole('link',{name:'Apply via WhatsApp'})).toHaveAttribute('href',/^https:\/\/wa.me\//);
 const action=page.getByRole('link',{name:'Apply via WhatsApp'});
 const handoffUrl=new URL((await action.getAttribute('href'))!);
 const panel=page.locator('.job-application-panel');
 const qr=panel.getByRole('img',{name:'Apply via WhatsApp · QR'});
 if(width>=1024){
  await expect(qr).toBeVisible();
  await expect(panel).toContainText(handoffUrl.searchParams.get('text')!);
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  const copy=panel.getByRole('button',{name:/copy/i});
  await copy.last().click();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(handoffUrl.searchParams.get('text'));
  await copy.first().click();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('+'+handoffUrl.pathname.slice(1));
 }else await expect(qr).toBeHidden();
 await expect(page.locator('.job-application-panel')).toContainText('does not submit an application');
 await expect(page.locator('.job-my-applications')).toHaveAttribute('href','/shida/space/?view=job-search&section=applications');
 await expect(page.locator('.job-similar .job-result')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('heading',{name:'Electrical technician (test)',exact:true}).click();
 await page.screenshot({path:`test-results/jobs-detail-${width}.png`,fullPage:true});
});
test('search, empty, failure, pagination and expired states',async({page})=>{
 await page.goto('/shida/emplois');await page.getByRole('searchbox').fill('Learning');await page.getByRole('button',{name:'Search',exact:true}).click();await expect(page.locator('#main-content .job-list-row')).toHaveCount(1);await page.screenshot({path:'test-results/jobs-search.png',fullPage:true});
 await page.goto('/shida/emplois?query=missing');await expect(page.getByText('No jobs match your search')).toBeVisible();await page.screenshot({path:'test-results/jobs-empty.png',fullPage:true});
 await page.goto('/shida/emplois?query=failure');await expect(page.locator('.job-api-error')).toContainText('temporarily unavailable');await page.screenshot({path:'test-results/jobs-error.png',fullPage:true});
 await page.goto('/shida/emplois?view=professional&page_size=1');await expect(page.locator('#main-content .job-list-row')).toHaveCount(1);await page.getByRole('link',{name:'Next',exact:true}).click();await expect(page).toHaveURL(/page=2/);
 await signInReader(page); await page.goto('/shida/emplois/expired');await expect(page.getByText('Expired offer',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Apply on employer website'})).toHaveCount(0);await page.screenshot({path:'test-results/jobs-expired.png',fullPage:true});
});
test('recruitment contact stays private until a signed-in candidate applies', async ({page}) => {
 let signedIn = false;
 let reveals = 0;
 await page.route('**/api/shida/employment/session/', route => route.fulfill(signedIn
   ? {json:{binding:'a'.repeat(64),user:{display_name:'Candidate'}}}
   : {status:401,json:{detail:'sign_in_required'}}));
 await page.route('**/api/shida/personal/job-search/jobs/JOB_contact/recruitment-contact/**', async route => {
   expect(route.request().method()).toBe('POST');
   expect(route.request().headers()['x-shida-session']).toBe('a'.repeat(64));
   reveals++;
   await route.fulfill({json:{email:'apply@example.org',phone:'+243812345678'}});
 });
 const navigation = await page.goto('/shida/emplois/JOB_contact');
 expect(await navigation!.text()).not.toContain('apply@example.org');
 await expect(page.getByRole('dialog')).toBeVisible();
 await expect(page).toHaveURL(/offer=JOB_contact/);
 expect(reveals).toBe(0);
 signedIn=true;
 await signInReader(page);
 await page.goto('/shida/emplois/JOB_contact');
 const apply=page.getByRole('button',{name:'Apply with the recruiter'});
 await expect(apply).toBeVisible();
 const instructions=page.locator('section').filter({has:page.getByRole('heading',{name:'How to apply',exact:true})}).locator('.offer-formatted-text').last();
 await expect(instructions.locator('ol li')).toHaveCount(2);
 await expect(instructions.locator('strong')).toHaveText('Indiquez le poste dans l’objet.');
 await expect(instructions.locator('p')).toHaveText('Écrivez à jobs@example.org ou appelez le +243 810 123 456.');
 await expect(page.locator('.job-offer-facts')).toContainText('Kinshasa, Beni, Goma');
 await expect(page.locator('.job-offer-facts dd').filter({hasText:/^CDI$/})).toHaveCount(1);
 await expect(page.locator('a[href="mailto:apply@example.org"]')).toHaveCount(0);
 expect(reveals).toBe(0);
 await apply.click();
 await expect(page.getByRole('link',{name:/Apply by email/})).toHaveAttribute('href','mailto:apply@example.org');
 await expect(page.getByRole('link',{name:/Call.*243812345678/})).toHaveAttribute('href','tel:+243812345678');
 await expect(instructions).toBeVisible();
 expect(reveals).toBe(1);
 await page.evaluate(() => window.dispatchEvent(new Event('shida-personal-session-changed')));
 await expect(page.locator('a[href="mailto:apply@example.org"], a[href="tel:+243812345678"]')).toHaveCount(0);
});
for(const locale of ['fr','ln','sw'])test(`localized Jobs ${locale}`,async({page})=>{await page.goto(`/${locale}/shida/emplois`); await expect(page.locator('#main-content .job-list-row')).toHaveCount(5);await expect(page.locator('#main-content .jobs-public')).toHaveAttribute('lang',locale);await page.screenshot({path:`test-results/jobs-${locale}.png`,fullPage:true});});

for(const width of [390,1440])test('shared offer returns through WhatsApp sign-in '+width,async({page})=>{
 await page.setViewportSize({width,height:840});
 await page.addInitScript(()=>{window.open=()=>null;});
 await page.route('**/api/shida/personal/auth/whatsapp/**',async route=>{
   const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
   if(path.endsWith('/session')){
     expect(route.request().postDataJSON().code).toBe('610294');
     await signInReader(page);
     return route.fulfill({json:{authenticated:true}});
   }
   if(path.endsWith('/whatsapp'))return route.fulfill({status:201,json:{challenge_ref:'DWC_fixture_gate',expires_at:new Date(Date.now()+300000).toISOString(),whatsapp_url:'https://wa.me/243000000000?text=synthetic-not-sent'}});
   return route.fulfill({json:{status:'verified'}});
 });
 const direct=await page.goto('/fr/shida/emplois/formatted/');
 const html=await direct!.text();
 expect(html).not.toContain('Encadrer');
 expect(html).not.toContain('careers.example/apply');
 const dialog=page.getByRole('dialog');
 await expect(dialog.getByRole('heading')).toHaveText('Connectez-vous pour lire l’offre complète');
 await expect(page).toHaveURL(/emplois\/\?offer=formatted/);
 await expect(dialog.getByRole('link',{name:'Créer un compte'})).toHaveAttribute('href',/returnTo=%2Ffr%2Fshida%2Femplois%2Fformatted%2F/);
 await dialog.getByRole('button',{name:'Se connecter',exact:true}).click();
 await dialog.getByRole('button',{name:authDesignCopy.fr.whatsapp,exact:true}).click();
 await dialog.locator('input[autocomplete="one-time-code"]').fill('610294');

 await expect(page).toHaveURL(/\/fr\/shida\/emplois\/formatted\/$/);
 await expect(page.getByText('Encadrer',{exact:true})).toBeVisible();
 const api='/api/shida/public-jobs/formatted/full/?language=fr';
 const full=await page.request.get(api);
 expect(full.ok()).toBe(true);
 expect(full.headers()['cache-control']).toContain('no-store');
 await page.context().clearCookies();
 expect((await page.request.get(api)).status()).toBe(401);
 expect(await (await page.request.get('/fr/shida/emplois/formatted/')).text()).not.toContain('Encadrer');
});

for(const width of [390,1440])test('register from the offer dialog and return to its description '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const state=await registrationFixture(page,false,false,()=>signInReader(page));
 const t=registrationCopy.fr,login=personalLoginCopy.fr;
 await page.goto('/fr/shida/emplois/?view=individual');
 const first=page.locator('#main-content .job-list-row').first();
 await first.click();
 if(width>=1024) await page.locator('#main-content .job-list-pane a.button-primary').click();
 const dialog=page.getByRole('dialog');
 const registration=dialog.getByRole('link',{name:'Créer un compte'});
 const offer=new URL((await registration.getAttribute('href'))!,'http://127.0.0.1:3028').searchParams.get('returnTo');
 await registration.click();
 const reject=page.getByRole('button',{name:'Tout refuser',exact:true});
 if(await reject.isVisible())await reject.click();
 await page.getByRole('button',{name:t.next,exact:true}).click();
 await fillName(page,'Synthetic Personal');
 await page.locator('#registration-phone').fill('+243910004001');
 await page.locator('#registration-city').fill('Kinshasa');
 await fillCountry(page,'CD');
 await page.getByRole('button',{name:t.next,exact:true}).click();
 await page.getByLabel(registrationEligibility.fr).check();
 await page.getByRole('button',{name:login.open,exact:true}).click();
 await Promise.all([page.waitForResponse(response=>response.url().includes('/auth/whatsapp/registration/')&&response.url().includes('/session')&&response.ok()),page.getByLabel('Code de vérification').fill('610294')]);
 await expect(page.locator('.registration-consent input')).toHaveCount(2);
 for(const box of await page.locator('.registration-consent input').all())await box.check();
 await page.getByRole('button',{name:t.next,exact:true}).click();
 await page.getByRole('button',{name:t.finish,exact:true}).click();
 await expect(page.locator('.mission-public h1')).toBeVisible();
 expect(state.completed).toBe(true);
 expect(new URL(page.url()).pathname.replace(/\/$/,'')).toBe(offer!.replace(/\/$/,''));
});

test('job filters preserve the search and discard dismissed changes',async({page})=>{
 await page.setViewportSize({width:375,height:760});
 await page.goto('/shida/emplois?view=professional&city=Kinshasa');
 const trigger=page.locator('#main-content .job-filter-trigger'), dialog=page.locator('#main-content .job-filter-sheet');
 await trigger.click();
 await dialog.locator('[name=area]').fill('Test');
 await page.keyboard.press('Escape');
 await expect(dialog).toBeHidden();
 await expect(trigger).toBeFocused();
 await trigger.click();
 await expect(dialog.locator('[name=area]')).toHaveValue('');
 await dialog.locator('[name=contract]').selectOption('cdi');
 await dialog.locator('[type=submit]').click();
 await expect(page).toHaveURL(/contract=cdi/);
 expect(new URL(page.url()).searchParams.get('city')).toBe('Kinshasa');
 expect(new URL(page.url()).searchParams.get('view')).toBe('professional');
});

test('mobile return keeps the filtered list and its scroll position',async({page})=>{
 await page.setViewportSize({width:390,height:640});
 await signInReader(page);
 await page.goto('/fr/shida/emplois/?view=professional&city=Kinshasa&category=skilled_trades_maintenance&page=1');
 await page.getByRole('button',{name:'Tout refuser',exact:true}).click();
 const list=page.url();
 const row=page.locator('#main-content .job-list-row').first();
 await row.evaluate(element=>element.scrollIntoView({block:'center',behavior:'instant'}));
 await row.evaluate(element=>element.addEventListener('click',()=>sessionStorage.setItem('test:clicked-at',String(scrollY)),{capture:true,once:true}));
 await row.click();
 const back=page.getByRole('link',{name:/Retour aux offres/});
 await expect(back).toHaveCount(2);
 for(const link of await back.all())await expect(link).toHaveAttribute('href',new URL(list).pathname+new URL(list).search);
 const scroll=await page.evaluate(()=>Number(sessionStorage.getItem('test:clicked-at')));
 expect(scroll).toBeGreaterThan(0);
 await back.first().click();
 await expect(page).toHaveURL(list);
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(scroll);
});

import {test,expect,type Page} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

function screenshotPath(info: {outputPath(name:string):string},name:string){
 const directory=process.env.MEDA_SCREENSHOT_DIR;
 if(!directory)return info.outputPath(name);
 mkdirSync(directory,{recursive:true});
 return join(directory,name);
}

async function fixture(page:Page){
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Meda test'}}}));
 await page.route('**/api/shida/personal/meda/**',route=>route.fulfill({json:{items:[],page:1,has_more:false}}));
 await page.route('**/api/shida/personal/meda/identity/**',route=>route.fulfill({json:{eligible:true,first_name:'Meda',family_name:'Test',phone_verified:true,photo:{url:'/api/assets/PAV_test'},missing:[],revision:'rev_test'}}));
 await page.route('**/api/shida/personal/meda/airports/**',route=>route.fulfill({json:{items:[{code:'CDG',name:'Paris Charles de Gaulle',city:'Paris',country:'FR',timezone:'Europe/Paris'},{code:'FIH',name:'N’djili',city:'Kinshasa',country:'CD',timezone:'Africa/Kinshasa'}]}}));
 await page.route('**/api/shida/registration-reference/**',route=>{const q=new URL(route.request().url()).searchParams.get('q')??'';const code=q.toLowerCase().startsWith('f')?'FR':'CD';return route.fulfill({json:{matched_code:code,items:code==='FR'?[{code:'FR',name:'France'}]:[{code:'CD',name:'Congo (RDC)'}]}});});
}

for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,360,375,390,430])test(`transport choices keep readable text ${locale} ${width}px`,async({page,context},info)=>{
 await context.addCookies([{name:'nihiloba_personal_session',value:'meda-transport-layout',domain:'127.0.0.1',path:'/'}]);
 await page.setViewportSize({width,height:844});await fixture(page);
 await page.goto(`${locale==='en'?'':'/'+locale}/shida/space/?view=listings&tab=meda&meda_view=create&intent=request`);
 const form=page.locator('.meda-publication-form');await expect(form).toBeVisible();
 expect(await form.evaluate(element=>getComputedStyle(element).borderTopWidth)).toBe('0px');
 for(const side of ['request','offer'] as const){
  await form.locator('[name=intention]').nth(side==='request'?0:1).check();
  const choices=form.locator('.meda-sender-categories .meda-choice:visible, .meda-offer-categories .meda-choice:visible');
  await expect(choices).toHaveCount(3);
  for(const choice of await choices.all()){
   await expect(choice.locator('img')).toHaveAttribute('src',/(luggage|airport|container)\.webp/);
   await expect.poll(()=>choice.locator('img').evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
   const geometry=await choice.evaluate(element=>{
    const radio=element.querySelector('input')!.getBoundingClientRect();
    const copy=element.querySelector('.meda-transport-copy')!.getBoundingClientRect();
    const title=element.querySelector('strong')!.getBoundingClientRect();
    const description=element.querySelector('small')!.getBoundingClientRect();
    const image=element.querySelector('img')!.getBoundingClientRect();
    return {radio:radio.right,copyLeft:copy.left,copyRight:copy.right,copyWidth:copy.width,titleLeft:title.left,descriptionLeft:description.left,imageLeft:image.left,imageRight:image.right};
   });
   expect(geometry.copyWidth).toBeGreaterThan(100);
   expect(geometry.radio).toBeLessThan(geometry.copyLeft);
   expect(geometry.copyRight).toBeLessThan(geometry.imageLeft);
   expect(geometry.titleLeft).toBe(geometry.descriptionLeft);
   expect(geometry.imageRight).toBeLessThanOrEqual(width);
   await choice.click();await expect(choice.locator('input')).toBeChecked();
  }
  if((locale==='fr'&&width===320)||(locale==='sw'&&width===430))await page.screenshot({path:info.outputPath(`transport-${side}.png`),fullPage:true});
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const width of [390,1440])test(`illustrated container publication at ${width}px`,async({page,context},info)=>{
 await context.addCookies([{name:'nihiloba_personal_session',value:'meda-publication-batch02',domain:'127.0.0.1',path:'/'}]);
 await page.setViewportSize({width,height:900});await fixture(page);
 await page.goto('/fr/shida/space/?view=listings&tab=meda&meda_view=create&intent=offer');
 await page.addStyleTag({content:'html { scroll-behavior: auto !important; }'});
 await page.getByRole('button',{name:'Tout refuser'}).click();
 const form=page.locator('.meda-form');await expect(form).toBeVisible();
 await form.locator('[name=transport][value=container]').check();
 await expect(form.locator('.meda-publication-header img')).toHaveAttribute('src',/container\.webp/);
 await expect.poll(()=>form.locator('.meda-publication-header img').evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await form.locator('[name=collection_mode]').selectOption('pickup');
 await page.getByLabel('Pays de départ',{exact:true}).fill('FR');
 await expect(page.getByLabel('Pays de départ',{exact:true})).toHaveValue('France');
 await page.getByLabel('Pays d’arrivée',{exact:true}).fill('CD');
 await expect(page.getByLabel('Pays d’arrivée',{exact:true})).toHaveValue('Congo (RDC)');
 for(const [name,value] of [['origin_city','Anvers'],['destination_city','Kinshasa'],['container_pickup','Anvers centre'],['collection_from','2026-12-10'],['collection_to','2026-12-23'],['journey_date','2026-12-28']])await form.locator(`[name=${name}]`).fill(value);
 await form.locator('.meda-actions .meda-action-next').click();
 await expect(form.locator('[data-step="1"]')).toBeVisible();
 await expect(form.locator('.meda-carton-presets .meda-illustrated-choice')).toHaveCount(4);
 await form.locator('.meda-carton-presets .meda-illustrated-select').nth(1).click();
 await form.locator('.meda-carton-presets .meda-illustrated-choice').nth(1).getByRole('spinbutton').fill('80');
 await form.locator('[name=container_goods][value=clothes]').check();
 await form.locator('[name=container_goods][value=other]').check();
 await form.locator('[name=container_other_goods]').fill('Printed books');
 await form.locator('[name=destination_mode]').selectOption('agree');
 await form.locator('[name=container_timing]').selectOption('collection');
 await form.locator('[name=payment_methods][value=cash]').check();
 await form.locator('details:has(.meda-fee-rows) > summary').click();
 await form.locator('.meda-fee-rows select').first().selectOption('included');
 await expect(form.locator('[name=container_included]')).toHaveCount(1);
 await expect(form.locator('[name=container_excluded]')).toHaveCount(0);
 await form.locator('.meda-fee-rows select').first().selectOption('excluded');
 await expect(form.locator('[name=container_included]')).toHaveCount(0);
 await expect(form.locator('[name=container_excluded]')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:screenshotPath(info,`container-${width}-step2.png`),fullPage:true});
 await form.locator('.meda-actions .meda-action-next').click();
 await expect(form.locator('[data-step="2"]')).toBeVisible();
 await expect(form.locator('.meda-provider-recap')).toContainText('80');
 await expect(form.locator('.meda-provider-recap')).toContainText('Printed books');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:screenshotPath(info,`container-${width}-recap.png`),fullPage:true});
});

for(const category of ['luggage','airport'] as const)for(const width of [390,1440])test(`illustrated ${category} publication at ${width}px`,async({page,context},info)=>{
 await context.addCookies([{name:'nihiloba_personal_session',value:'meda-publication-batch02',domain:'127.0.0.1',path:'/'}]);
 await page.setViewportSize({width,height:900});await fixture(page);
 await page.goto('/fr/shida/space/?view=listings&tab=meda&meda_view=create&intent=offer');
 await page.addStyleTag({content:'html { scroll-behavior: auto !important; }'});
 await page.getByRole('button',{name:'Tout refuser'}).click();
 const form=page.locator('.meda-form');await expect(form).toBeVisible();
 await form.locator(`[name=transport][value=${category}]`).check();
 await expect(form.locator('.meda-publication-header img')).toHaveAttribute('src',new RegExp(`${category}\\.webp`));
 await expect.poll(()=>form.locator('.meda-publication-header img').evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 if(category==='luggage'){
  await page.getByLabel('Pays de départ',{exact:true}).fill('FR');
  await expect(page.getByLabel('Pays de départ',{exact:true})).toHaveValue('France');
  await page.getByLabel('Pays d’arrivée',{exact:true}).fill('CD');
  await expect(page.getByLabel('Pays d’arrivée',{exact:true})).toHaveValue('Congo (RDC)');
  for(const [name,value] of [['origin_city','Paris'],['destination_city','Kinshasa'],['journey_date','2027-01-20']])await form.locator(`[name=${name}]`).fill(value);
 }else{
  const airports=form.locator('.meda-airport-picker select');
  await airports.nth(0).selectOption('CDG');await airports.nth(1).selectOption('FIH');
  await form.locator('[name=departure_local]').fill('2027-01-20T15:00');
  await form.locator('[name=handover_local]').fill('2027-01-20T13:00');
 }
 await form.locator('.meda-actions .meda-action-next').click();
 await expect(form.locator('[data-step="1"]')).toBeVisible();
 if(category==='luggage'){
  await expect(form.locator('.meda-baggage-options .meda-illustrated-choice')).toHaveCount(4);
  await form.locator('[name=baggage_types][value=suitcase]').check();
  await form.locator('[name=max_weight_kg]').fill('5');
 }else await expect(form.locator('.meda-airport-route-card')).toContainText('CDG');
 await form.locator('[name=capacity]').fill('20');
 await form.locator('[name=accepted_objects][value=clothes]').check();
 await form.locator('[name=price]').fill('5');
 await form.locator('[name=payment_methods][value=cash]').check();
 await form.locator('[name=payment_timing]').selectOption('handover');
 if(category==='luggage')await form.locator('[name=handover_modes][value=at_destination]').check();
 await form.locator('[name=destination_mode]').selectOption('collection');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:screenshotPath(info,`${category}-${width}-step2.png`),fullPage:true});
 await form.locator('.meda-actions .meda-action-next').click();
 await expect(form.locator('[data-step="2"]')).toBeVisible();
 if(category==='luggage')await expect(form.locator('.meda-provider-recap')).toContainText('Valise');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:screenshotPath(info,`${category}-${width}-recap.png`),fullPage:true});
});

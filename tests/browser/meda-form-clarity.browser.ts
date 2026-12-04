import {test,expect,type Page} from '@playwright/test';

async function fixture(page:Page){
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Meda test'}}}));
 await page.route('**/api/shida/personal/meda/**',route=>route.fulfill({json:{items:[],page:1,has_more:false}}));
 await page.route('**/api/shida/personal/meda/identity/**',route=>route.fulfill({json:{eligible:true,first_name:'Meda',family_name:'Test',phone_verified:true,photo:{url:'/api/assets/PAV_test'},missing:[],revision:'rev_test'}}));
 await page.route('**/api/shida/registration-reference/**',route=>{const q=new URL(route.request().url()).searchParams.get('q')??'';const matched_code=q.toLowerCase().startsWith('f')?'FR':'CD';return route.fulfill({json:{matched_code,items:matched_code==='FR'?[{code:'FR',name:'France'}]:[{code:'CD',name:'Congo (RDC)'}]}});});
}

for(const width of [320,390,1440])test(`container date error and actions fit ${width}px`,async({page,context})=>{
 await context.addCookies([{name:'nihiloba_personal_session',value:'meda-form-clarity-session',domain:'127.0.0.1',path:'/'}]);
 await page.setViewportSize({width,height:900});await fixture(page);
 await page.goto('/fr/shida/space/?view=listings&tab=meda&meda_view=create&intent=offer');
 const form=page.locator('.meda-form');await expect(form).toBeVisible();
 await expect(page.locator('.meda-private-heading,.meda-notes')).toHaveCount(0);
 await form.locator('[name=transport][value=container]').check();
 await form.locator('[name=collection_mode]').selectOption('pickup');
 await page.getByLabel('Pays de départ',{exact:true}).fill('FR');
 await expect(page.getByLabel('Pays de départ',{exact:true})).toHaveValue('France');
 await page.getByLabel('Pays d’arrivée',{exact:true}).fill('CD');
 await expect(page.getByLabel('Pays d’arrivée',{exact:true})).toHaveValue('Congo (RDC)');
 for(const [name,value] of [['origin_city','Anvers'],['destination_city','Kinshasa'],['container_pickup','Anvers'],['collection_from','2026-12-10'],['collection_to','2026-12-23'],['journey_date','2026-12-28'],['arrival_from','2027-02-05'],['arrival_to','2026-12-20']])await form.locator(`[name=${name}]`).fill(value);
 const actions=form.locator('.meda-actions');
 await expect(actions.locator('button').first()).toContainText('Retour');
 await expect(actions.locator('button').last()).toContainText('Suivant');
 await expect.poll(()=>form.locator('[data-step="0"]').evaluate(node=>Array.from(node.querySelectorAll('input,select,textarea')).filter(field=>!(field as HTMLInputElement).checkValidity()).map(field=>field.id||(field as HTMLInputElement).name))).toEqual([]);
 await form.locator('[name=arrival_to]').blur();
 await actions.locator('button').last().click();
 await expect(form.locator('[name=arrival_to]')).toBeFocused();
 await expect(form.locator('[name=arrival_to]')).toHaveAttribute('aria-invalid','true');
 await expect(form.locator('.meda-date-field .meda-field-error')).toBeVisible();
 await expect(form.locator('[data-step="0"]')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('sender can leave the first step without a duplicate account heading',async({page,context})=>{
 await context.addCookies([{name:'nihiloba_personal_session',value:'meda-form-clarity-session',domain:'127.0.0.1',path:'/'}]);
 await fixture(page);
 await page.goto('/fr/shida/space/?view=listings&tab=meda&meda_view=create&intent=request');
 const form=page.locator('.meda-form');await expect(form).toBeVisible();
 await expect(page.locator('.meda-private-heading,.meda-notes')).toHaveCount(0);
 await expect(form.locator('.meda-actions button').first()).toHaveText('Retour');
});

import {occText} from '../../app/lib/occasional-copy';
import {candidateWorkspaceCopy as workspaceCopy} from '../../app/lib/candidate-workspace-copy';
import {test,expect,type Page} from '@playwright/test';
import {formText} from '../../app/lib/professional-form-copy';
import {candidateUX} from '../../app/lib/candidate-ux';
import {sourcingCopy} from '../../app/lib/candidate-sourcing-copy';
import {candidateCopy} from '../../app/lib/candidate-profile-copy';
import {candidateSaveIssueMessage} from '../../app/components/shida/candidate-profile-space';

for(const [locale,width] of [['fr',390],['en',1440]] as const)test(`contextual history editing ${locale} ${width}`,async({page})=>{
 const writes=await fixture(page),t=candidateCopy[locale];await page.setViewportSize({width,height:900});
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=candidate`);
 const cookieClose=page.getByRole('button',{name:/Fermer l’avis sur les cookies|Dismiss cookie notice/});
 if(await cookieClose.isVisible())await cookieClose.click();
 const panel=page.locator('.candidate-profile-panel').filter({has:page.getByRole('heading',{name:workspaceCopy[locale].company,exact:true})});
 await panel.getByRole('button',{name:workspaceCopy[locale].start,exact:true}).click();
 const wizard=page.locator('.candidate-form');
 await wizard.getByRole('combobox',{name:t.fields.primary_category}).click();await wizard.getByRole('option',{name:'Administration'}).click();
 await wizard.getByLabel(t.fields.desired_titles,{exact:true}).fill('Analyst');await page.keyboard.press('Enter');
 await wizard.getByLabel(t.fields.city).fill('Kinshasa');
 await wizard.getByLabel(candidateUX[locale].contracts[0],{exact:true}).check();
 await wizard.getByRole('combobox',{name:t.fields.availability}).click();await wizard.getByRole('option',{name:candidateUX[locale].availability[0]}).click();
 await wizard.getByRole('button',{name:t.next,exact:true}).click();
 const history=wizard.locator('.professional-history').first();
 await history.getByRole('button',{name:/Ajouter une expérience|Add experience/}).click();
 const edit=history.locator('.professional-history-edit');
 await wizard.getByRole('button',{name:t.back,exact:true}).click();
 await expect(edit).toBeVisible();
 await edit.getByRole('textbox',{name:/Fonction|Role/}).fill('Analyst');
 if(width===1440){
  await page.getByRole('navigation',{name:/Mon espace|My space/}).getByRole('link').first().click();
  const leave=page.locator('.qs-leave-dialog');await expect(leave).toBeVisible();
  await leave.getByRole('button').first().click();await expect(edit).toBeVisible();
 }
 await edit.getByRole('textbox',{name:/Organisation/}).fill('Example');
 await edit.getByLabel(/Début|Start/).fill('2026-11');
 await edit.getByLabel(/Fin|End/).fill('2024-11');
 await expect(edit.getByLabel(/Fin|End/)).toHaveValue('2024-11');
 await edit.getByLabel(/Fin|End/).blur();
 await edit.getByRole('button',{name:/Enregistrer|Save/,exact:true}).click();
 await expect(edit.getByRole('alert')).toBeVisible();
 expect(writes.filter(item=>item.action==='save')).toHaveLength(0);
 await edit.getByLabel(/Fin|End/).fill('2026-12');
 await edit.getByRole('textbox',{name:/Détails|Details/}).fill('Hidden\u200bcharacter');
 await edit.getByRole('button',{name:/Enregistrer|Save/,exact:true}).click();
 await expect(edit.getByRole('alert')).toBeVisible();
 await edit.getByRole('textbox',{name:/Détails|Details/}).fill('**Research**\n- Coordination');
 await expect(edit.getByLabel(/Fin|End/)).toHaveValue('2026-12');
 await edit.getByRole('textbox',{name:/Détails|Details/}).blur();
 await expect(edit.locator('.professional-history-preview .offer-formatted-text strong')).toContainText('Research');
 await edit.getByRole('button',{name:/Enregistrer|Save/,exact:true}).click();
 await expect(history.locator('.professional-history-summary')).toContainText('Analyst');
 await expect(history.locator('.professional-history-summary .offer-formatted-text strong')).toContainText('Research');
 await history.getByRole('button',{name:/Modifier|Edit/}).click();
 await edit.getByRole('textbox',{name:/Fonction|Role/}).fill('Changed');
 page.once('dialog',dialog=>dialog.accept());await edit.getByRole('button',{name:/^(Annuler|Cancel)$/}).click();
 await expect(history.locator('.professional-history-summary')).toContainText('Analyst');
 await expect(history.locator('.professional-history-summary')).not.toContainText('Changed');
 await history.getByRole('button',{name:/Ajouter une expérience|Add experience/}).click();
 await edit.getByRole('textbox',{name:/Fonction|Role/}).fill('Second');
 await edit.getByRole('button',{name:/Enregistrer|Save/,exact:true}).click();
 await history.locator('.professional-history-entry').nth(1).getByRole('button',{name:/Modifier|Edit/}).click();
 await expect(history.locator('.professional-history-entry').first().getByRole('button',{name:/Supprimer|Delete/})).toBeDisabled();
 await edit.getByRole('button',{name:/^(Annuler|Cancel)$/}).click();
 page.once('dialog',dialog=>dialog.accept());await history.locator('.professional-history-entry').nth(1).getByRole('button',{name:/Supprimer|Delete/}).click();
 page.once('dialog',dialog=>dialog.dismiss());await history.getByRole('button',{name:/Supprimer|Delete/}).click();
 await expect(history.locator('.professional-history-summary')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 page.once('dialog',dialog=>dialog.accept());await history.getByRole('button',{name:/Supprimer|Delete/}).click();
 await expect(history.locator('.professional-history-summary')).toHaveCount(0);
});
async function fixture(page:Page, options:{lateDraft?:'saved'|'other-job';archiveSuccess?:boolean;finalPhoto?:string;sourcing?:boolean;success?:boolean;expired?:boolean;existing?:boolean;failSave?:boolean;failDelete?:boolean;companyDraft?:boolean;validationError?:string}={}){
 let draft:Record<string,unknown>|null=options.expired?{public_ref:'COP_test',profile_type:'occasional_work',state:'expired',revision:2,updated_at:'2026-11-06T10:00:00Z',values:{city:'Goma',work_types:['Gardening'],preferred_areas:['Centre'],availability:'Weekdays',short_experience:'Two years',description:'Garden maintenance'},return_job_ref:null}:null;
 let profiles:Record<string,unknown>[]=options.existing?[{reference:'CND_test',type:'occasional_work',version:'2026-11-04T00:00:00Z',archived:false,visibility:'private',has_cv:false,values:{city:'Goma',work_types:['Gardening'],preferred_areas:['Centre'],availability:'Weekdays',short_experience:'Two years',description:'Garden maintenance'}}]:[];
 const writes:Record<string,unknown>[]=[];
 await page.route('**/api/**',async route=>{
  const r=route.request(),path=new URL(r.url()).pathname.replace(/\/$/,'');
  const reply=(json:unknown,status=200)=>route.fulfill({json,status});
  if(path.endsWith('/employment/session'))return reply({binding:'a'.repeat(64),user:{display_name:'Test candidate'}});
  if(path.endsWith('/job-search/privacy'))return reply({profiles:[],blocked_organizations:[]});
  if(path.endsWith('/personal/candidate')){
   if(r.method()==='GET')return reply({profiles,progress:[...(options.companyDraft?[{public_ref:'COP_company',profile_type:'professional',state:'active',revision:1,values:{city:'Matadi'},return_job_ref:null}]:[]),...(draft?[draft]:[])],metadata:{sourcing_choices:options.sourcing,communes:['Bumbu','Gombe'],categories:[{id:'administration_office',label:'Administration'}],required:{professional:['primary_category','desired_titles','city','work_types','availability','skills','experience_level','description','cv_choice'],occasional_work:['work_types','city','preferred_areas','availability','short_experience','description']}}});
   const body=r.postDataJSON();
   if(body.action==='preview'){
    expect(body).not.toHaveProperty('search_visible');
    expect(body).not.toHaveProperty('allow_invitations');
    return reply({recruiter_preview:{name:'Example',desired_titles:body.values.desired_titles,city:body.values.city,skills:body.values.skills,presentation:'Safe professional summary',email:'excluded@example.invalid'}});
   }
   writes.push(body);
   if(body.action==='start'&&body.edit_ref&&options.existing)return reply({},409);
   if(body.action==='start'&&options.lateDraft){
    const saved=options.lateDraft==='saved';
    draft={public_ref:'COP_other',profile_type:'professional',state:'active',revision:saved?2:1,values:saved?{city:'Bukavu'}:{},return_job_ref:saved?'JOB_fixture':'JOB_other'};
    return reply(draft);
   }
   if(body.action==='start'){draft={public_ref:'COP_test',profile_type:body.profile_type,state:'active',revision:1,values:{},return_job_ref:body.return_job_ref??null};return reply(draft);}
   if(body.action==='cancel'){if(options.failDelete)return reply({},503);draft=null;return reply({state:'cancelled'});}
   if(body.action==='save'){if(options.failSave)return reply({},503);draft={...draft,revision:Number(draft?.revision)+1,values:body.values};return reply(draft);}
   if(body.action==='recover'){draft={...draft,state:'active',revision:3};return reply(draft);}
   if(body.action==='finalize'){
    if(options.validationError&&writes.filter(item=>item.action==='finalize').length===1)return reply({code:options.validationError},422);
    if(!options.success)return reply({},503);
    profiles=[{reference:'CND_test',type:draft?.profile_type,version:'2026-11-04T00:00:00Z',archived:false,visibility:'private',has_cv:false,values:draft?.values,...(options.finalPhoto?{photo:{asset_ref:options.finalPhoto}}:{})}];draft={...draft,state:'completed',result_profile_ref:'CND_test',values:{}};return reply(draft);
   }
  }
  if(path.endsWith('/personal/candidate/profile')){
   const body=r.postDataJSON();writes.push(body);
   if(options.archiveSuccess&&body.action==='archive'){profiles=[];return reply({archived:true});}
   return reply({},409);
  }
  return reply({},404);
 });return writes;
}
for(const sourcing of [false,true])for(const [locale,width] of (['en','fr','ln','sw'] as const).flatMap(locale=>([360,390,768,1024,1440] as const).map(width=>[locale,width] as const)).filter(([,width])=>!sourcing||width===390||width===1440))test(`candidate ${sourcing?"sourcing":"private"} creation ${locale} ${width}`,async({page})=>{
 const writes=await fixture(page,{sourcing}),c=sourcingCopy[locale],t=candidateCopy[locale];await page.setViewportSize({width,height:1000});
 const deepLink=sourcing&&width===390;
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=candidate${deepLink?"&profile=professional":""}`);
 await page.locator('.website-statistics-notice .website-statistics-close').click();
 await expect(page.locator('.website-statistics-notice')).not.toBeVisible();
 const panel=page.locator('.candidate-profile-panel').filter({has:page.getByRole('heading',{name:workspaceCopy[locale].company,exact:true})});
 if(!deepLink)await panel.getByRole('button',{name:workspaceCopy[locale].start,exact:true}).click();
 const wizard=page.locator('.candidate-form');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.screenshot({path:`test-results/candidate-profile/step1-${locale}-${width}.png`,fullPage:true});
 const select=async(name:string,option:string)=>{await wizard.getByRole('combobox',{name}).click();await wizard.getByRole('option',{name:option,exact:true}).click();};
 await select(t.fields.primary_category,'Administration');
 await wizard.getByLabel(t.fields.desired_titles,{exact:true}).fill('Assistant, Clerk');await page.keyboard.press('Enter');
 await wizard.getByLabel(t.fields.city).fill('Kinshasa');
 await wizard.getByLabel(candidateUX[locale].contracts[0],{exact:true}).check();await select(t.fields.availability,candidateUX[locale].availability[0]);
 await wizard.getByRole('button',{name:t.next,exact:true}).click();
 await select(t.fields.experience_level,candidateUX[locale].experience[0]);
 await wizard.getByLabel(t.fields.skills,{exact:true}).fill('Excel');await page.keyboard.press('Enter');
 await wizard.getByLabel(t.fields.description,{exact:false}).fill('Test candidate information');
 await page.screenshot({path:`test-results/candidate-profile/step2-${locale}-${width}.png`,fullPage:true});
 await wizard.getByRole('button',{name:formText(locale,'check'),exact:true}).click();
 await expect(wizard.getByRole('button',{name:sourcing?c.create:t.create,exact:true})).toBeDisabled();
 if(sourcing){
  const search=wizard.getByRole('switch',{name:c.search}),invite=wizard.getByRole('switch',{name:c.invite});
  await expect(search).not.toBeChecked();await expect(invite).toBeDisabled();
  await search.check();await invite.check();
  await expect(wizard.locator('.candidate-privacy-preview')).toContainText('Safe professional summary');
  await expect(wizard.locator('.candidate-privacy-preview')).not.toContainText('excluded@example.invalid');
  await wizard.getByLabel(c.confirm,{exact:true}).check();
  await search.uncheck();await expect(invite).toBeDisabled();await expect(invite).not.toBeChecked();
  await expect(wizard.getByLabel(c.confirm,{exact:true})).not.toBeChecked();
  await search.check();await expect(invite).not.toBeChecked();
  if(width===390)await invite.check();else await search.uncheck();
  await expect(page.locator('#candidate-blocked-organizations')).toHaveCount(1);
 }else await expect(wizard.locator('.candidate-sourcing')).toHaveCount(0);
 await wizard.getByLabel(sourcing?c.confirm:t.confirm,{exact:true}).check();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:`test-results/candidate-profile/review-${locale}-${width}.png`,fullPage:true});
 await wizard.getByRole('button',{name:sourcing?c.create:t.create,exact:true}).click();await expect(page.locator('.candidate-notice[role="alert"]')).toContainText(t.error);
 if(deepLink){
  for(const name of [c.search,c.invite]){
   const choice=wizard.getByRole('switch',{name});
   await expect(choice).toBeChecked();
   await expect(choice).toBeDisabled();
  }
 }
 await wizard.getByRole('button',{name:sourcing?c.create:t.create,exact:true}).click();await expect.poll(()=>writes.filter(w=>w.action==='finalize').length).toBe(2);
 expect(writes.filter(w=>w.action!=='finalize').every(w=>!JSON.stringify(w).includes('search_visible')&&!JSON.stringify(w).includes('allow_invitations'))).toBe(true);
 const final=writes.filter(w=>w.action==='finalize');expect(final[0]).toEqual(final[1]);
 if(sourcing)expect(final[0]).toMatchObject({search_visible:width===390,allow_invitations:width===390});
 else {expect(final[0]).not.toHaveProperty('search_visible');expect(final[0]).not.toHaveProperty('allow_invitations');}
 expect(writes.filter(w=>w.action==='save')).toHaveLength(1);
 expect(writes.find(w=>w.action==='save')?.values).toMatchObject({desired_titles:['Assistant','Clerk'],cv_choice:'2'});
});

for(const [locale,width] of [['fr',360],['en',1440]] as const)test(`definite profile validation unlocks editing ${locale} ${width}`,async({page})=>{
 const writes=await fixture(page,{success:true,validationError:'candidate_social_link_invalid'}),t=candidateCopy[locale];
 await page.setViewportSize({width,height:900});
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=candidate`);
 const panel=page.locator('.candidate-profile-panel').filter({has:page.getByRole('heading',{name:workspaceCopy[locale].company,exact:true})});
 await panel.getByRole('button',{name:workspaceCopy[locale].start,exact:true}).click();
 const wizard=page.locator('.candidate-form');
 const select=async(name:string,option:string)=>{await wizard.getByRole('combobox',{name}).click();await wizard.getByRole('option',{name:option,exact:true}).click();};
 await select(t.fields.primary_category,'Administration');
 await wizard.getByLabel(t.fields.desired_titles,{exact:true}).fill('Assistant');await page.keyboard.press('Enter');
 await wizard.getByLabel(t.fields.city).fill('Kinshasa');
 await wizard.getByLabel(candidateUX[locale].contracts[0],{exact:true}).check();
 await select(t.fields.availability,candidateUX[locale].availability[0]);
 await wizard.getByRole('button',{name:t.next,exact:true}).click();
 await select(t.fields.experience_level,candidateUX[locale].experience[0]);
 await wizard.getByLabel(t.fields.skills,{exact:true}).fill('Excel');await page.keyboard.press('Enter');
 await wizard.getByLabel(t.fields.description,{exact:false}).fill('Test candidate information');
 await wizard.getByRole('button',{name:formText(locale,'check'),exact:true}).click();
 await wizard.getByLabel(t.confirm,{exact:true}).check();
 await wizard.getByRole('button',{name:t.create,exact:true}).click();
 await expect(page.locator('.candidate-notice[role="alert"]')).toContainText(candidateSaveIssueMessage(locale,'candidate_social_link_invalid'));
 await expect(wizard.getByRole('button',{name:t.create,exact:true})).toBeEnabled();
 await wizard.getByRole('button',{name:t.create,exact:true}).click();
 await expect.poll(()=>writes.filter(item=>item.action==='finalize').length).toBe(2);
 await expect(page.locator('.candidate-notice[role="alert"]')).toHaveCount(0);
 expect(writes.filter(item=>item.action==='save')).toHaveLength(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test('expired occasional progress resumes and creates one private profile',async({page})=>{
 const writes=await fixture(page,{success:true,expired:true}),t=candidateCopy.fr;
 await page.setViewportSize({width:390,height:844});
 await page.goto('/fr/shida/space?view=candidate');
 await page.getByRole('button',{name:t.recover,exact:true}).click();
 const wizard=page.locator('.candidate-form');
 await expect(wizard).toContainText('Goma');
 await expect(wizard.getByLabel(t.cv,{exact:true})).toHaveCount(0);
 await wizard.getByRole('button',{name:occText('fr','flexible'),exact:true}).click();
 await wizard.getByRole('button',{name:t.next,exact:true}).click();
 await wizard.getByRole('button',{name:'+ Ajouter un savoir-faire'}).click();
 await wizard.locator('#occ-tasks-0 input').fill('Arroser les plantes');
 await wizard.locator('#occ-tasks-0 button').last().click();
 await wizard.getByRole('button',{name:occText('fr','paid'),exact:true}).click();
 await wizard.getByRole('button',{name:occText('fr','verify'),exact:true}).click();
 await expect(wizard.getByRole('switch')).not.toBeChecked();
 await wizard.getByRole('checkbox',{name:occText('fr','confirm')}).check();
 await wizard.getByRole('button',{name:occText('fr','submit'),exact:true}).click();
 await expect(page.getByText(occText('fr','saved'),{exact:true})).toBeVisible();
 const panel=page.locator('.candidate-profile-panel').filter({has:page.getByRole('heading',{name:workspaceCopy.fr.individual,exact:true})});
 await expect(panel.getByRole('button',{name:occText('fr','editProfile'),exact:true})).toBeVisible();
 await expect(panel.getByText(occText('fr','private'),{exact:true})).toBeVisible();
 expect(writes.map(w=>w.action)).toEqual(['recover','save','finalize']);
 await page.screenshot({path:'test-results/candidate-profile/created-occasional-mobile.png',fullPage:true});
});

test('existing profile editing retains input on a concurrent conflict',async({page})=>{
 const writes=await fixture(page,{existing:true}),t=candidateCopy.en;
 await page.goto('/shida/space?view=candidate');
 const panel=page.locator('.candidate-profile-panel').filter({has:page.getByRole('heading',{name:workspaceCopy.en.individual,exact:true})});
 await expect(panel.getByRole('button',{name:workspaceCopy.en.start,exact:true})).toHaveCount(0);
 await panel.getByRole('button',{name:occText('en','editProfile'),exact:true}).click();
 const wizard=page.locator('.candidate-form');
 await wizard.getByRole('combobox',{name:/Town or city/}).click();await wizard.getByRole('option',{name:'Bukavu'}).click();
 await wizard.getByRole('button',{name:t.save,exact:true}).click();
 await expect(page.locator('.candidate-notice[role="alert"]')).toContainText(t.conflict);
 await expect(wizard.getByRole('combobox',{name:/Town or city/})).toContainText('Bukavu');
 await expect(wizard.getByRole('button',{name:t.save,exact:true})).toBeDisabled();
 expect(writes).toHaveLength(1);expect(writes[0]).toMatchObject({action:'start',profile_type:'occasional_work',edit_ref:'CND_test',edit_version:'2026-11-04T00:00:00Z'});
});

for(const width of [390,1440])test(`candidate draft delete confirmation ${width}`,async({page})=>{
 const writes=await fixture(page,{expired:true}),u=candidateUX.fr;await page.setViewportSize({width,height:900});await page.goto('/fr/shida/space?view=candidate');
 if(!await page.locator('.candidate-draft-card details[open]').count())await page.locator('.candidate-draft-card summary').click();await page.getByRole('button',{name:workspaceCopy.fr.remove,exact:true}).click();const modal=page.getByRole('dialog');await expect(modal).toBeVisible();await page.screenshot({path:`test-results/candidate-profile/delete-${width}.png`,fullPage:true});
 await modal.getByRole('button',{name:u.keep}).click();await expect(page.locator('.candidate-draft-card summary')).toBeFocused();expect(writes).toHaveLength(0);if(!await page.locator('.candidate-draft-card details[open]').count())await page.locator('.candidate-draft-card summary').click();await page.getByRole('button',{name:workspaceCopy.fr.remove,exact:true}).click();await modal.getByRole('button',{name:u.delete,exact:true}).click();await expect(modal).not.toBeVisible();expect(writes).toEqual([{action:'cancel',public_ref:'COP_test',revision:2}]);
});

for(const width of [390,1440])test(`candidate failed save keeps edits and saved draft ${width}`,async({page})=>{
 const writes=await fixture(page,{failSave:true}),t=candidateCopy.fr,u=candidateUX.fr;await page.setViewportSize({width,height:900});await page.goto('/fr/shida/space?view=candidate&job=JOB_example');
 const panel=page.locator('.candidate-profile-panel').filter({has:page.getByRole('heading',{name:workspaceCopy.fr.company,exact:true})});await panel.getByRole('button',{name:workspaceCopy.fr.start,exact:true}).click();await page.locator('.candidate-form').getByLabel(t.fields.city,{exact:false}).fill('Bukavu');await page.getByRole('link',{name:new RegExp(t.returnJob)}).click();
 const modal=page.getByRole('dialog');await expect(modal).toBeVisible();await expect(modal).toContainText(u.leave);await modal.getByLabel('Enregistrer et quitter',{exact:true}).check();await modal.getByRole('button',{name:'Continuer',exact:true}).click();await expect(modal.getByRole('alert')).toBeVisible();await page.screenshot({path:`test-results/candidate-profile/leave-${width}.png`,fullPage:true});await modal.getByRole('button',{name:'Annuler',exact:true}).click();await expect(page.locator('.candidate-form').getByLabel(t.fields.city,{exact:false})).toHaveValue('Bukavu');expect(writes.filter(w=>w.action==='save')).toHaveLength(1);expect(writes.some(w=>w.action==='cancel')).toBe(false);
});
test('candidate failed deletion retains the draft',async({page})=>{
 const writes=await fixture(page,{expired:true,failDelete:true}),u=candidateUX.fr;await page.goto('/fr/shida/space?view=candidate');if(!await page.locator('.candidate-draft-card details[open]').count())await page.locator('.candidate-draft-card summary').click();await page.getByRole('button',{name:workspaceCopy.fr.remove,exact:true}).click();const modal=page.getByRole('dialog');await modal.getByRole('button',{name:u.delete,exact:true}).click();await expect(modal.getByRole('alert')).toBeVisible();await modal.getByRole('button',{name:u.keep}).click();await expect(page.locator('.candidate-draft-card')).toBeVisible();expect(writes).toHaveLength(1);
});

for(const locale of ['en','fr','ln','sw'] as const)test(`candidate confirmation keyboard and failure ${locale}`,async({page})=>{
 const writes=await fixture(page,{existing:true}),t=candidateCopy[locale];
 page.on('dialog',()=>{throw new Error('Native browser confirmation must not open');});
 await page.setViewportSize({width:390,height:844});
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=candidate`);
 const menu=page.locator('.candidate-profile-panel summary');await menu.click();
 const trigger=page.getByRole('button',{name:t.archive,exact:true});await trigger.click();
 const modal=page.getByRole('dialog');await expect(modal).toBeVisible();
 await expect(modal).toHaveAttribute('aria-describedby',/.+/);
 await page.keyboard.press('Escape');await expect(modal).not.toBeVisible();await expect(menu).toBeFocused();expect(writes).toHaveLength(0);
 await page.keyboard.press('Enter');await trigger.click();await modal.getByRole('button',{name:t.archive,exact:true}).click();
 await expect(modal.getByRole('alert')).toBeVisible();await expect(modal).toBeVisible();expect(writes).toHaveLength(1);
 await page.keyboard.press('Escape');await expect(modal).not.toBeVisible();await expect(menu).toBeFocused();
 expect(writes[0]).toMatchObject({action:'archive',reference:'CND_test',version:'2026-11-04T00:00:00Z'});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

for (const [width,withCV] of [[360,true],[1440,false]] as const) test(`professional draft, section edits and private creation at ${width}`,async({page})=>{
 const writes=await fixture(page,{success:true});
 const t=candidateCopy.fr;let uploads=0;
 await page.route('**/personal/candidate/document/**',route=>++uploads===1?route.fulfill({json:{asset_ref:'AST_fixture'}}):route.fulfill({status:503,json:{}}));
 await page.setViewportSize({width,height:800});
 await page.goto('/fr/shida/space?view=job-search&section=profiles&profile=professional');
 const wizard=page.locator('.professional-wizard');
 await wizard.getByRole('button',{name:t.next,exact:true}).click();
 await expect(wizard.locator('[role=alert]')).toHaveCount(5);
 await expect(wizard.getByRole('combobox').first()).toBeFocused();
 const sector=wizard.getByRole('combobox',{name:t.fields.primary_category});
 await sector.press('ArrowDown');await sector.press('Enter');
 const roles=wizard.getByLabel(t.fields.desired_titles,{exact:true});
 for(const name of ['Comptable','Assistant','Analyste','comptable']){await roles.fill(name);await roles.press('Enter');}
 await expect(wizard.locator('.candidate-chips button')).toHaveCount(3);
 await roles.fill('Quatrième');await roles.press('Enter');await expect(wizard.locator('.candidate-chips button')).toHaveCount(3);await roles.fill('');
 await wizard.getByLabel(t.fields.city).fill('Goma');
 await wizard.getByRole('button',{name:t.save}).click();
 await page.reload();
 await expect(wizard.getByLabel(t.fields.city)).toHaveValue('Goma');
 await expect(wizard.locator('.candidate-chips button')).toHaveCount(3);
 await wizard.getByRole('checkbox',{name:'CDI',exact:true}).check();
 const availability=wizard.getByRole('combobox',{name:t.fields.availability});await availability.press('ArrowDown');await availability.press('Enter');
 await wizard.getByRole('button',{name:t.next,exact:true}).click();
 await wizard.getByRole('button',{name:formText('fr','check'),exact:true}).click();
 const level=wizard.getByRole('combobox',{name:t.fields.experience_level});
 await expect(level).toBeFocused();await level.press('ArrowDown');await level.press('ArrowDown');await level.press('Escape');
 await expect(level).toContainText('Sélectionner un niveau');await level.press('ArrowDown');await level.press('Enter');
 await level.click();await expect(wizard.getByRole('option',{selected:true})).toHaveText(/Aucune expérience/);
 await page.screenshot({path:`test-results/candidate-profile/selector-${width}.png`,fullPage:true});await level.press('Escape');
 await wizard.getByLabel(t.fields.skills,{exact:true}).fill('Excel');await page.keyboard.press('Enter');
 const introduction='Je prépare les factures.\nJe suis les paiements.';
 await wizard.getByLabel(t.fields.description).fill(introduction);
 await wizard.locator('.candidate-optional summary').click();await wizard.getByLabel(t.fields.education,{exact:true}).fill('Graduat');
 if(withCV){
  const pdf={name:'Parcours.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7 fixture')};
  await wizard.locator('input[accept="application/pdf"]').setInputFiles(pdf);await expect(wizard.getByText(pdf.name,{exact:true})).toBeVisible();
  await wizard.locator('input[accept="application/pdf"]').setInputFiles({...pdf,name:'Autre.pdf'});await expect(wizard.getByRole('alert')).toBeVisible();await expect(wizard.getByText(pdf.name,{exact:true})).toBeVisible();
 }
 await wizard.getByRole('button',{name:t.save}).click();await page.reload();
 await expect(wizard.getByRole('heading',{name:t.review})).toBeVisible();
 await expect(wizard).toContainText(withCV?'Parcours.pdf':'Aucun CV ajouté');await expect(wizard).toContainText('Graduat');
 await wizard.getByLabel(t.confirm).check();
 await wizard.getByRole('button',{name:'Modifier ma recherche'}).press('Enter');await wizard.getByLabel(t.fields.city).fill('Bukavu');await wizard.getByRole('button',{name:'Revenir à la vérification'}).click();
 await expect(wizard).toContainText('Bukavu');await expect(wizard.getByLabel(t.confirm)).not.toBeChecked();
 await wizard.getByRole('button',{name:'Modifier les détails'}).press('Enter');await expect(wizard.getByLabel(t.fields.education,{exact:true})).toBeVisible();
 await wizard.getByRole('button',{name:'Revenir à la vérification'}).click();await expect(wizard.locator('.review-introduction dd')).toHaveText(introduction);
 await wizard.getByLabel(t.confirm).press('Space');await wizard.getByRole('button',{name:t.create}).press('Enter');
 await expect(page.getByText(t.success,{exact:true})).toBeVisible();
 expect(writes.filter(item=>item.action==='finalize')).toHaveLength(1);
});

for(const width of [360,1440])test('owner reviews household profile and reopens saved answers '+width,async({page},info)=>{
 await fixture(page,{success:true,companyDraft:true});
 await page.setViewportSize({width,height:900});
 const url='/fr/shida/space/?view=job-search&section=profiles';
 await page.goto(url);
 await page.getByRole('button',{name:'Tout refuser',exact:true}).click();
 await expect(page.locator('.website-statistics-notice')).not.toBeVisible();
 const individual=page.locator('.candidate-profile-panel').filter({hasText:workspaceCopy.fr.individual});
 await individual.getByRole('button',{name:workspaceCopy.fr.start}).click();
 const form=page.locator('.occ-wizard');
 const button=(name:string)=>form.getByRole('button',{name,exact:true});
 const noDuplicate=()=>expect(page.getByRole('heading',{name:'Mes profils',exact:true})).toHaveCount(0);
 await noDuplicate();
 const questions=form.locator('.occ-group>h3');
 const tabFont=await page.locator('.search-tabs [data-key=overview]').evaluate(el=>getComputedStyle(el).fontFamily);
 for(const question of await questions.all()){
  await expect(question).toHaveCSS('font-family',tabFont);
  await expect(question).toHaveCSS('font-weight','600');
  await expect(question).toHaveCSS('font-size',width===360?'17px':'18px');
 }
 await button('Garde d’enfants').click();await button('Conduite de wewa').click();
 await button('+ Ajouter une autre mission').click();
 await form.getByLabel('Ajouter une autre mission').fill('Jardinage');await button('Ajouter').click();
 await expect(form.getByText('3 sur 3 sélectionnées')).toBeVisible();
 await button('Aide en cuisine').click();await expect(form.getByText('3 sur 3 sélectionnées')).toBeVisible();
 await button('✓ Jardinage ×').click();await button('✓ Conduite de wewa').click();
 await form.getByRole('combobox',{name:/Ville/}).click();await form.getByRole('option',{name:'Kinshasa'}).click();
 const commune=form.getByRole('combobox',{name:/Commune de travail/});await commune.click();
 const search=form.getByRole('combobox',{name:'Rechercher une commune'});await search.fill('bum');
 await expect(form.getByRole('option',{name:'Bumbu'})).toBeVisible();
 await expect(form.getByRole('option',{name:'Gombe'})).toHaveCount(0);
 const field=await commune.boundingBox(),panel=await form.locator('.candidate-options').boundingBox();
 expect(Math.abs(field!.width-panel!.width)).toBeLessThan(2);
 await page.screenshot({path:info.outputPath('commune-'+width+'.png')});
 await search.press('Enter');
 for(const name of ['Lundi','Mardi','Après-midi'])await button(name).click();
 await button(candidateCopy.fr.save).click();await page.reload();
 await expect(page.locator('.website-statistics-notice')).not.toBeVisible();
 await individual.getByRole('button',{name:workspaceCopy.fr.resume}).click();
 await noDuplicate();await expect(form.getByRole('heading',{name:'Garde d’enfants'})).toBeVisible();
 await button('Aider aux devoirs').click();await button('Je débute').click();
 await form.getByRole('textbox',{name:'Un exemple de votre savoir-faire (facultatif)'}).fill('Accompagner les enfants après la classe.');
 await page.screenshot({path:info.outputPath('household-actions.png'),fullPage:true});
 await button('Vérifier mon profil').click();await noDuplicate();
 const expected=['Garde d’enfants','Kinshasa','Bumbu','Lundi et Mardi','Après-midi','Aider aux devoirs','Je débute'];
 for(const value of expected)await expect(form).toContainText(value);
 await expect(form.getByRole('switch')).not.toBeChecked();
 await form.getByLabel('Je confirme ces informations.').check();await button('Créer mon profil').click();
 await expect(page.getByRole('status').filter({hasText:occText('fr','saved')})).toBeVisible();
 await page.reload();await noDuplicate();
 for(const value of expected)await expect(individual).toContainText(value);
 await individual.getByRole('link',{name:'Voir mon profil'}).click();await page.reload();
 const detail=page.locator('.occ-read');
 for(const value of [...expected,'Accompagner les enfants après la classe.'])await expect(detail).toContainText(value);
 await expect(detail).toContainText(occText('fr','private'));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.screenshot({path:info.outputPath('owner-'+width+'.png'),fullPage:true});
 await detail.getByRole('link',{name:/Retour à mes profils/}).click();
 const company=page.locator('.candidate-profile-panel').filter({hasText:workspaceCopy.fr.company});
 await company.getByRole('button',{name:workspaceCopy.fr.resume}).click();
 await expect(page.locator('.professional-wizard').getByLabel(candidateCopy.fr.fields.city)).toHaveValue('Matadi');
});

test('two household missions keep their own answers through review, save and refresh',async({page})=>{
 await fixture(page,{success:true});await page.goto('/fr/shida/space/?view=job-search&section=profiles');
 const card=page.locator('.candidate-profile-panel').filter({hasText:workspaceCopy.fr.individual});
 await card.getByRole('button',{name:workspaceCopy.fr.start}).click();
 const form=page.locator('.occ-wizard');
 const select=(name:string)=>form.getByRole('button',{name,exact:true}).click();
 await select('Garde d’enfants');await select('Ménage et entretien');
 await form.getByRole('combobox',{name:/Ville/}).click();await form.getByRole('option',{name:'Goma'}).click();
 await select('À convenir');await select('Travail régulier');await select('Continuer');
 for(const [i,skill,experience,example] of [[0,'Aider aux devoirs','Je débute','Travaux scolaires'],[1,'Nettoyer les sols','Oui, pour des proches','Entretien des sols']] as const){
  const mission=form.locator('.occ-mission').nth(i);
  await mission.getByRole('button',{name:skill,exact:true}).click();await mission.getByRole('button',{name:experience,exact:true}).click();
  await mission.getByRole('textbox',{name:occText('fr','example')}).fill(example);
 }
 await select('Vérifier mon profil');await select('Modifier mon savoir-faire');
 await expect(form.locator('.occ-mission').nth(1).getByRole('textbox',{name:occText('fr','example')})).toHaveValue('Entretien des sols');
 await select('Revenir à la vérification');await form.getByLabel('Je confirme ces informations.').check();await select('Créer mon profil');
 await card.getByRole('link',{name:'Voir mon profil'}).click();await page.reload();
 const skills=page.locator('.occ-summary section').nth(1);
 const childcare=skills.locator('div').filter({has:page.getByRole('heading',{name:'Garde d’enfants'})}).first();
 const cleaning=skills.locator('div').filter({has:page.getByRole('heading',{name:'Ménage et entretien'})}).first();
 await expect(childcare).toContainText('Aider aux devoirs');await expect(childcare).toContainText('Travaux scolaires');await expect(childcare).not.toContainText('Nettoyer les sols');
 await expect(cleaning).toContainText('Nettoyer les sols');await expect(cleaning).toContainText('Entretien des sols');await expect(cleaning).not.toContainText('Aider aux devoirs');
});

for(const [locale,width] of [['fr',390],['en',1440]] as const)test(`private account photo choice ${locale} ${width}`,async({page})=>{
 const events=await fixture(page,{success:true,finalPhoto:"AST_copy"});
 const t=candidateCopy[locale];
 let revision=1,uploads=0;
 const accountWrites:string[]=[];
 const owner={account_ref:"ACC_owner",profile_ref:"PPR_"+"c".repeat(32),display_name:"Test account",introduction:"Original bio",public_city:"Goma",consented:true,consent_version:"personal-public-profile-v1"};
 const staged="PAV_"+"e".repeat(32);
 const ref="PAV_"+"b".repeat(32);
 const jpeg=Buffer.from(await page.evaluate(()=>document.createElement("canvas").toDataURL("image/jpeg").split(",")[1]),"base64");
 await page.route("**/personal/public-profile/**",async route=>{
  if(route.request().method()!=="GET"){
   expect(events.some(row=>row.action==="finalize")).toBe(true);
   accountWrites.push(route.request().method());
   if(route.request().method()==="POST"){
    expect(route.request().headers()["content-type"]).toBe("image/jpeg");
    return route.fulfill({json:{asset_ref:staged}});
   }
   expect(route.request().postDataJSON()).toMatchObject({expected_revision:revision,expected_profile_ref:owner.profile_ref,avatar_asset_ref:staged,display_name:owner.display_name,public_city:"Goma",introduction:"Original bio"});
   return route.fulfill({json:{...owner,revision:revision+1,avatar:{asset_ref:staged}}});
  }
  expect(route.request().headers()["x-shida-session"]).toBe("a".repeat(64));
  if(route.request().url().includes("/avatar/"))return route.fulfill({contentType:"image/jpeg",body:jpeg});
  return route.fulfill({json:{...owner,revision,avatar:{asset_ref:ref}}});
 });
 await page.route("**/personal/candidate/photo/**",async route=>{
  if(route.request().method()==="GET")return route.fulfill({contentType:"image/jpeg",body:jpeg});
  uploads++;
  const query=new URL(route.request().url()).searchParams;
  expect(query.get("reference")).toBe("COP_test");
  expect(route.request().postDataBuffer()?.equals(jpeg)).toBe(true);
  return route.fulfill({json:{public_ref:"COP_test",profile_type:"professional",revision:4,state:"active",values:events.filter(row=>row.action==="save").at(-1)?.values??{},photo:{asset_ref:"AST_copy"}}});
 });await page.setViewportSize({width,height:900});
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=candidate`);
 const cookieClose=page.getByRole('button',{name:/Fermer l’avis sur les cookies|Dismiss cookie notice/});
 await cookieClose.click();
 const panel=page.locator('.candidate-profile-panel').filter({has:page.getByRole('heading',{name:workspaceCopy[locale].company,exact:true})});
 await panel.getByRole('button',{name:workspaceCopy[locale].start,exact:true}).click();
 const wizard=page.locator('.candidate-form');
 await wizard.getByRole('combobox',{name:t.fields.primary_category}).click();await wizard.getByRole('option',{name:'Administration'}).click();
 await wizard.getByLabel(t.fields.desired_titles,{exact:true}).fill('Analyst');await page.keyboard.press('Enter');
 await wizard.getByLabel(t.fields.city).fill('Kinshasa');
 await wizard.getByLabel(candidateUX[locale].contracts[0],{exact:true}).check();
 await wizard.getByRole('combobox',{name:t.fields.availability}).click();await wizard.getByRole('option',{name:candidateUX[locale].availability[0]}).click();
 await wizard.getByRole('button',{name:t.next,exact:true}).click();
 const source=wizard.locator(".candidate-account-photo");
 await expect(source.locator("img")).toBeVisible();
 expect(uploads).toBe(0);
 revision++;
 await source.getByRole("button").click();
 await expect(wizard.getByText(/La photo a changé|Your photo changed/)).toBeVisible();
 expect(uploads).toBe(0);
 await source.getByRole("button").click();
 await expect(wizard.locator(".candidate-photo > img")).toBeVisible();
 expect(uploads).toBe(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const optIn=wizard.locator(".candidate-copy-option input");
 await expect(optIn).not.toBeChecked();
 await optIn.check();
 await wizard.locator(".candidate-photo").screenshot({path:test.info().outputPath("photo-choice.png")});
 await wizard.getByRole('combobox',{name:t.fields.experience_level}).click();
 await wizard.getByRole('option',{name:candidateUX[locale].experience[0]}).click();
 await wizard.getByLabel(t.fields.skills,{exact:true}).fill('Excel');await page.keyboard.press('Enter');
 await wizard.getByLabel(t.fields.description,{exact:false}).fill('Test candidate information');
 await wizard.getByRole('button',{name:formText(locale,'check'),exact:true}).click();
 await wizard.getByLabel(t.confirm,{exact:true}).check();
 const submit=wizard.getByRole('button',{name:t.create,exact:true});
 await expect(submit).toBeDisabled();
 await wizard.locator(".candidate-copy-option input").last().check();
 await expect(submit).toBeEnabled();
 expect(accountWrites).toEqual([]);
 if(locale==='en')revision++;
 await submit.click();
 await expect(page.getByText(locale==='en'?/Professional profile saved. Check/:/Photo copiée dans votre compte/)).toBeVisible();
 expect(accountWrites).toEqual(locale==='en'?[]:['POST','PUT']);
});

for(const [locale,width] of [['fr',390],['en',1440]] as const)for(const archive of [false,true]){
 test('focus after removing '+(archive?'profile ':'draft ')+width,async({page})=>{
  const writes=await fixture(page,archive?{existing:true,archiveSuccess:true}:{expired:true});
  await page.setViewportSize({width,height:900});
  await page.goto((locale==='en'?'':'/'+locale)+'/shida/space?view=candidate');
  const panel=page.locator('.candidate-profile-panel').filter({has:page.getByRole('heading',{name:workspaceCopy[locale].individual,exact:true})});
  const summary=panel.locator('summary');
  await summary.press('Enter');
  const label=archive?candidateCopy[locale].archive:workspaceCopy[locale].remove;
  await panel.getByRole('button',{name:label,exact:true}).press('Enter');
  await page.getByRole('dialog').getByRole('button',{name:archive?label:candidateUX[locale].delete,exact:true}).press('Enter');
  await expect(panel.getByRole('button',{name:workspaceCopy[locale].start,exact:true})).toBeVisible();
  await expect(panel.getByRole('heading',{name:workspaceCopy[locale].individual,exact:true})).toBeFocused();
  expect(writes.map(item=>item.action)).toEqual([archive?'archive':'cancel']);
 });
}

for(const [locale,width,companyDraft] of [['fr',390,false],['en',1440,false],['ln',360,true],['sw',390,false]] as const){
 test('application profile suggestions '+locale,async({page})=>{
  const writes=await fixture(page,{companyDraft});
  let reads=0;
  await page.route('**/job-search/jobs/JOB_fixture/application/profile-suggestions/**',route=>{
   reads++;
   return route.fulfill({json:{suggestions:{city:'Kinshasa',cv_asset_ref:'AST_fixture',cv_choice:'1',cv_filename:'CV.pdf'}}});
  });
  await page.setViewportSize({width,height:900});
  await page.goto((locale==='en'?'':'/'+locale)+'/shida/space?view=job-search&section=profiles&profile=professional&job=JOB_fixture');
  const wizard=page.locator('.candidate-form');
  await expect(wizard.getByLabel(candidateCopy[locale].fields.city,{exact:false})).toHaveValue(companyDraft?'Matadi':'Kinshasa');
  expect(reads).toBe(companyDraft?0:1);
  expect(writes).toHaveLength(0);
  expect(page.url()).not.toContain('AST_fixture');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 });
}

for(const lateDraft of ['saved','other-job'] as const)test('application profile suggestions preserve a concurrent draft '+lateDraft,async({page})=>{
 const writes=await fixture(page,{lateDraft}),t=candidateCopy.en;
 await page.route('**/job-search/jobs/JOB_fixture/application/profile-suggestions/**',route=>route.fulfill({json:{suggestions:{city:'Kinshasa'}}}));
 await page.goto('/shida/space?view=job-search&section=profiles&profile=professional&job=JOB_fixture');
 const wizard=page.locator('.candidate-form');
 const city=wizard.getByLabel(t.fields.city,{exact:false});
 await expect(city).toHaveValue('Kinshasa');
 await city.fill('Goma');
 await wizard.getByRole('button',{name:t.save,exact:true}).click();
 await expect(page.getByRole("alert").filter({hasText:t.conflict})).toBeVisible();
 expect(writes.map(item=>item.action)).toEqual(['start']);
 await page.getByRole('button',{name:t.reload,exact:true}).click();
 await expect(city).toHaveValue(lateDraft==='saved'?'Bukavu':'');
});

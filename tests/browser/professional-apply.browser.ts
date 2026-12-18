import {test,expect} from '@playwright/test';
import {applicationSteps,professionalApplicationCopy} from '../../app/lib/professional-application-copy';

test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('shida_statistics_consent_v1',JSON.stringify({choice:'declined',expires:Date.now()+3600000})));
});

for(const [locale,width] of ([...(['fr','en','ln','sw'] as const).map(locale=>[locale,320] as const),['fr',1440] as const])){
 test(`professional apply in full Website ${locale} ${width}`,async({page})=>{
  const c=professionalApplicationCopy[locale];let application:string|null=null;const writes:unknown[]=[];
  await page.context().addCookies([{name:'nihiloba_personal_session',value:'isolated-job-test-session',domain:'127.0.0.1',path:'/api/shida',httpOnly:true}]);
  await page.route('**/api/**',route=>route.fulfill({json:{},status:404}));
  await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Synthetic candidate'}}}));
  await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
   if(route.request().method()==='POST'){const body=route.request().postDataJSON();expect(body).toMatchObject({profile_ref:'CND_fixture',expected_job_revision:'revision-1',confirmed:true});writes.push(body);application='APP_fixture';return route.fulfill({json:{application:{reference:application,status:'received'},replayed:false}});}
   return route.fulfill({json:{job:{reference:'JOB_fixture',title:'Accountant',revision:'revision-1',status:'open'},profiles:[{reference:'CND_fixture',name:'Candidate synthetic'}],application:application?{reference:application,status:'received'}:null}});
  });
  await page.route('**/api/notifications/**',route=>route.fulfill({json:{unread_count:0,items:[],next_cursor:null}}));
  await page.setViewportSize({width,height:width===320?720:960});
  const prefix=locale==='en'?'':`/${locale}`;
  await page.goto(`${prefix}/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture`);
  if(locale==='fr'){const reject=page.getByRole('button',{name:'Tout refuser'});if(await reject.isVisible())await reject.click();}
  await expect(page.getByRole('heading',{name:applicationSteps[locale][0],exact:true})).toBeVisible();
  await page.locator('.professional-apply button[type=submit]').click();
  await expect(page.getByText('Accountant',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(locale==='fr')await page.screenshot({path:`test-results/professional-apply/${locale}-${width}-review.png`,fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:c.submit}).click();
  await expect(page.getByText(c.sent,{exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:c.view})).toHaveAttribute('href',`${prefix}/shida/${locale==='fr'?'mes-candidatures':'my-applications'}/APP_fixture`);
  expect(writes).toHaveLength(1);
  if(locale==='fr')await page.screenshot({path:`test-results/professional-apply/${locale}-${width}-sent.png`,fullPage:true,animations:'disabled'});
 });
}

for(const width of [320,1440])test(`explicit private CV, letter and diploma selection ${width}px`,async({page})=>{
 let application:string|null=null;let draft:Record<string,unknown>|null=null;let draftRevision=0;const writes:Record<string,unknown>[]=[];
 await page.context().addCookies([{name:'nihiloba_personal_session',value:'isolated-job-test-session',domain:'127.0.0.1',path:'/api/shida',httpOnly:true}]);
 await page.route('**/api/**',route=>route.fulfill({json:{},status:404}));
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Synthetic candidate'}}}));
 await page.route('**/api/shida/personal/candidate-document-library**',route=>route.fulfill({json:{entries:[
  {reference:'CLD_'+'a'.repeat(32),name:'Synthetic CV',category:'cv',revision:2},
  {reference:'CLD_'+'b'.repeat(32),name:'Synthetic letter',category:'cover_letter',revision:3},
  {reference:'CLD_'+'d'.repeat(32),name:'Synthetic diploma',category:'diploma',revision:4},
 ],has_more:false}}));
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/draft/**',route=>{
  if(route.request().method()==='GET')return route.fulfill({json:{draft}});
  const body=route.request().postDataJSON();writes.push({draft:body});if(!draft||JSON.stringify(draft.document_selection)!==JSON.stringify(body.document_selection))draftRevision++;draft={reference:'CAD_'+'c'.repeat(32),revision:draftRevision,job_revision:body.expected_job_revision,profile_ref:body.profile_ref,expected_profile_revision:body.expected_profile_revision,document_selection:body.document_selection,updated_at:'2026-12-09T00:00:00Z'};return route.fulfill({json:{draft}});
 });
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
  if(new URL(route.request().url()).pathname.includes('/application/draft'))return route.fallback();
  if(route.request().method()==='POST'){writes.push(route.request().postDataJSON());application='APP_fixture';return route.fulfill({json:{application:{reference:application,status:'received'},replayed:false}});}
  return route.fulfill({json:{job:{reference:'JOB_fixture',title:'Accountant',employer:'Synthetic employer',revision:'revision-1',status:'open'},profiles:[{reference:'CND_fixture',name:'Candidate synthetic',revision:'2026-12-09T00:00:00Z',documents:{cv:true,cover_letter:false}}],application:application?{reference:application,status:'received'}:null}});
 });
 await page.setViewportSize({width,height:900});await page.goto('/fr/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture');
 const reject=page.getByRole('button',{name:'Tout refuser'});if(await reject.isVisible())await reject.click();
 const section=page.locator('.professional-apply');
 await section.locator('button[type=submit]').click();
 await expect(section.getByText('Documents à partager').first()).toBeVisible({timeout:20000});
 await section.getByRole('combobox',{name:'CV',exact:true}).selectOption('CLD_'+'a'.repeat(32));
 await section.getByRole('combobox',{name:'Lettre de motivation',exact:true}).selectOption('CLD_'+'b'.repeat(32));
 await section.getByRole('combobox',{name:'Diplôme',exact:true}).selectOption('CLD_'+'d'.repeat(32));
 await section.getByRole('button',{name:'Enregistrer le brouillon'}).click();
 await expect(section.getByText('Brouillon enregistré. Vous pouvez le reprendre sur WhatsApp ou le Web.')).toBeVisible();
 await page.reload();
 await section.locator('button[type=submit]').click();
 await expect(section.getByRole('combobox',{name:'CV',exact:true})).toHaveValue('CLD_'+'a'.repeat(32));
 await expect(section.getByRole('combobox',{name:'Lettre de motivation',exact:true})).toHaveValue('CLD_'+'b'.repeat(32));
 await expect(section.getByRole('combobox',{name:'Diplôme',exact:true})).toHaveValue('CLD_'+'d'.repeat(32));
 await page.screenshot({path:`test-results/professional-apply/documents-${width}-review.png`,fullPage:true,animations:'disabled'});
 await section.locator('button[type=submit]').click();
 await section.getByRole('button',{name:'Envoyer ma candidature'}).click();
 await expect(section.getByText('Synthetic employer · APP_fixture')).toBeVisible();
 expect(writes).toHaveLength(3);
 expect(writes[0]).toMatchObject({draft:{expected_profile_revision:'2026-12-09T00:00:00Z',document_selection:{cv:{kind:'library',reference:'CLD_'+'a'.repeat(32),revision:2},cover_letter:{kind:'library',reference:'CLD_'+'b'.repeat(32),revision:3},diploma:{kind:'library',reference:'CLD_'+'d'.repeat(32),revision:4}}}});
 expect(writes[1]).toMatchObject({draft:{expected_revision:1}});
 expect(writes[2]).toMatchObject({draft_reference:'CAD_'+'c'.repeat(32),expected_draft_revision:1,document_selection:{cv:{kind:'library',reference:'CLD_'+'a'.repeat(32),revision:2},cover_letter:{kind:'library',reference:'CLD_'+'b'.repeat(32),revision:3},diploma:{kind:'library',reference:'CLD_'+'d'.repeat(32),revision:4}}});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:`test-results/professional-apply/documents-${width}.png`,fullPage:true,animations:'disabled'});
});

for(const upload of [false,true])test('required certificate is selected explicitly and saved with the application '+(upload?'by upload':'from library'),async({page})=>{
 const certificate='CLD_'+'a'.repeat(32);
 const writes:Record<string,unknown>[]=[];
 const t=professionalApplicationCopy.en;
 await page.context().addCookies([{name:'nihiloba_personal_session',value:'isolated-job-test-session',
  domain:'127.0.0.1',path:'/api/shida',httpOnly:true}]);
 await page.route('**/api/**',route=>route.fulfill({json:{},status:404}));
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Synthetic candidate'}}}));
 await page.route('**/api/shida/personal/candidate-document-library**',route=>route.fulfill({json:{
  entries:upload?[]:[{reference:certificate,name:'Synthetic certificate',category:'certificate',revision:2}],has_more:false,
 }}));
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/draft/**',route=>{
  if(route.request().method()==='GET')return route.fulfill({json:{draft:null}});
  const body=route.request().postDataJSON();writes.push(body);
  return route.fulfill({json:{draft:{...body,reference:'CAD_'+'a'.repeat(32),revision:1,job_revision:body.expected_job_revision}}});
 });
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
  if(new URL(route.request().url()).pathname.includes('/application/draft'))return route.fallback();
  if(route.request().method()==='POST'){
   writes.push(route.request().postDataJSON());
   return route.fulfill({json:{application:{reference:'APP_fixture',status:'received'},replayed:false}});
  }
  return route.fulfill({json:{job:{reference:'JOB_fixture',title:'Accountant',revision:'revision-1',status:'open',
   document_requirements:{certificate:'required',other:'optional'}},
   profiles:[{reference:'CND_fixture',name:'Synthetic candidate',revision:'2026-12-09T00:00:00Z'}],application:null}});
 });
 await page.setViewportSize({width:320,height:900});
 await page.goto('/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture');
 const form=page.locator('.professional-apply');
 await form.locator('button[type=submit]').click();
 const submit=form.locator('button[type=submit]');
 await expect(submit).toBeDisabled();
 await expect(form.getByRole('combobox',{name:'CV',exact:true})).toHaveCount(0);
 await expect(form.getByRole('combobox',{name:'Other document',exact:true})).toBeVisible();
 const required=form.getByRole('combobox',{name:'Certificate · Required'});
 await expect(required).toHaveAttribute('aria-required','true');
 if(upload){
  const keys:string[]=[];
  await page.route('**/candidate-document-library/upload**',route=>{
   const request=route.request();
   expect(new URL(request.url()).searchParams.get('category')).toBe('certificate');
   expect(request.headers()['x-shida-session']).toBe('a'.repeat(64));
   keys.push(request.headers()['idempotency-key']);
   if(keys.length===1)return route.fulfill({status:503,json:{}});
   return route.fulfill({json:{reference:certificate,name:'Sample certificate',category:'certificate',revision:2}});
  });
  const input=form.getByLabel('Add a PDF · Certificate',{exact:true});
  await input.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('bad')});
  await expect(form.getByText('Choose a PDF up to 10 MB.')).toBeVisible();
  expect(keys).toHaveLength(0);
  const pdf={name:'private.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')};
  await input.setInputFiles(pdf);
  await expect(form.getByText(/Unable to load or save/)).toBeVisible();
  await form.locator('.apply-actions>button[type=button]').last().click();
  await expect(input).toHaveCount(0);
  await submit.click();
  await input.setInputFiles(pdf);
  await expect(required).toHaveValue(certificate);
  expect(keys).toHaveLength(2);expect(keys[1]).toBe(keys[0]);
  expect(writes).toEqual([]);
 }else await required.selectOption(certificate);
 await expect(submit).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await submit.click();
 await form.getByRole('button',{name:t.submit}).click();
 await expect(form.getByText(t.sent,{exact:true})).toBeVisible();
 expect(writes).toHaveLength(3);
 expect(writes[1]).toMatchObject({expected_revision:1});
 for(const write of writes)expect(write.document_selection).toMatchObject({
  certificate:{kind:'library',reference:certificate,revision:2},other:{kind:'none'},
  cv:{kind:'none'},cover_letter:{kind:'none'},
 });
});

test('a replaced Library PDF cannot silently change a resumed application draft',async({page})=>{
 await page.route('**/api/**',route=>route.fulfill({json:{},status:404}));
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Synthetic candidate'}}}));
 const documentRef='CLD_'+'d'.repeat(32),writes:string[]=[];
 await page.route('**/api/shida/personal/candidate-document-library**',route=>route.fulfill({json:{entries:[{reference:documentRef,name:'Updated diploma',category:'diploma',revision:5}],has_more:false}}));
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/draft/**',route=>{
  if(route.request().method()!=='GET')writes.push('draft');
  return route.fulfill({json:{draft:{reference:'CAD_'+'c'.repeat(32),revision:1,job_revision:'revision-1',profile_ref:'CND_fixture',expected_profile_revision:'2026-12-09T00:00:00Z',document_selection:{cv:{kind:'none'},cover_letter:{kind:'none'},diploma:{kind:'library',reference:documentRef,revision:4}},updated_at:'2026-12-09T00:00:00Z'}}});
 });
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
  if(new URL(route.request().url()).pathname.includes('/application/draft'))return route.fallback();
  if(route.request().method()==='POST')writes.push('application');
  return route.fulfill({json:{job:{reference:'JOB_fixture',title:'Accountant',revision:'revision-1',status:'open'},profiles:[{reference:'CND_fixture',name:'Candidate synthetic',revision:'2026-12-09T00:00:00Z',documents:{cv:false,cover_letter:false}}],application:null}});
 });
 await page.setViewportSize({width:320,height:900});await page.goto('/fr/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture');
 const section=page.locator('.professional-apply');
 await section.locator('button[type=submit]').click();
 await expect(section.getByRole('combobox',{name:'Diplôme',exact:true})).toHaveValue(documentRef);
 await section.locator('button[type=submit]').click();
 await expect(section.getByRole('button',{name:'Envoyer ma candidature'})).toHaveCount(0);
 await expect(section.getByRole('alert')).toContainText(professionalApplicationCopy.fr.changed);
 expect(writes).toEqual([]);
});

for(const [locale,width] of ([...(['fr','en','ln','sw'] as const).map(locale=>[locale,320] as const),['fr',1440] as const]))test(`screening answers are required, reviewed and submitted ${locale} ${width}px`,async({page})=>{
 const t=professionalApplicationCopy[locale],writes:Record<string,unknown>[]=[];
 await page.context().addCookies([{name:'nihiloba_personal_session',value:'isolated-job-test-session',domain:'127.0.0.1',path:'/api/shida',httpOnly:true}]);
 await page.route('**/api/**',route=>route.fulfill({json:{},status:404}));
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Synthetic candidate'}}}));
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
  if(route.request().method()==='POST'){writes.push(route.request().postDataJSON());return route.fulfill({json:{application:{reference:'APP_fixture',status:'received'},replayed:false}});}
  return route.fulfill({json:{job:{reference:'JOB_fixture',title:'Accountant',revision:'revision-1',status:'open',screening_questions:[{key:'start',type:'yes_no',prompt:'Available now?',required:true},{key:'skills',type:'multiple_choice',prompt:'Which tools?',required:true,options:[{key:'word',label:'Word'},{key:'excel',label:'Excel'}]},{key:'summary',type:'short_text',prompt:'Describe your work',required:false}]},profiles:[{reference:'CND_fixture',name:'Synthetic candidate'}],application:null}});
 });
 await page.setViewportSize({width,height:width===320?800:960});
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture`);
 const section=page.locator('.professional-apply');await section.locator('button[type=submit]').click();await expect(section.getByText('Available now?',{exact:false}).first()).toBeVisible();
 await section.locator('button[type=submit]').click();await expect(section.getByRole('alert')).toContainText(t.missingAnswer);expect(writes).toHaveLength(0);
 await section.getByRole('combobox',{name:/Available now/}).selectOption('false');
 await section.getByRole('group',{name:/Which tools/}).getByRole('checkbox',{name:'Excel'}).check();
 await section.getByRole('textbox',{name:'Describe your work'}).fill('Administrative work');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await section.locator('button[type=submit]').click();
 await section.getByRole('button',{name:t.submit}).click();await expect(section.getByText(t.sent,{exact:true})).toBeVisible();
 expect(writes).toHaveLength(1);expect(writes[0]).toMatchObject({screening_answers:{start:false,skills:['excel'],summary:'Administrative work'}});
});

for(const [locale,width] of [['fr',390],['fr',1440],['en',320],['en',391],['en',392],['ln',360],['ln',375],['sw',375]] as const){
 test('review without a profile '+locale+' '+width,async({page})=>{
  const labels=applicationSteps[locale],t=professionalApplicationCopy[locale],writes:unknown[]=[];
  const cv='CLD_'+'a'.repeat(32),reference='CAD_'+'b'.repeat(32);
  await page.setViewportSize({width,height:900});
  await page.route('**/api/**',route=>route.fulfill({json:{},status:404}));
  await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Test Person'}}}));
  await page.route('**/api/shida/personal/candidate-document-library**',route=>route.fulfill({json:{entries:[{reference:cv,category:'cv',name:'Test.pdf',revision:2}],has_more:false}}));
  const relationshipMethods:string[]=[];
  await page.route(url=>url.pathname==='/api/shida/personal/job-search/jobs/JOB_fixture/',route=>{
   relationshipMethods.push(route.request().method());
   return route.fulfill({json:{saved:true,employer:width===1440?null:{name:'Test employer',following:false}}});
  });
  await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
   const req=route.request();
   if(width===392&&req.method()==='GET'&&req.url().includes('/draft'))return route.fulfill({json:{draft:{reference,applicant:{name:'First',city:'Kinshasa'},revision:2,job_revision:'revision-1',document_selection:{cv:{kind:'library',reference:cv,revision:1}}}}});
   if(req.method()==='GET')return route.fulfill({json:req.url().includes('/draft')?{draft:null}:{job:{reference:'JOB_fixture',title:'Test job',employer:'Test employer',revision:'revision-1',status:'open',document_requirements:{cv:'required'},screening_questions:[{key:'start',type:'yes_no',prompt:'Start?',required:true}]},profiles:[],application:null}});
   const body=req.postDataJSON();writes.push(body);
   return route.fulfill({json:req.method()==='PUT'?{draft:{...body,reference,revision:1,profile_ref:null,expected_profile_revision:null,job_revision:'revision-1'}}:{application:{reference:'APP_fixture',status:'received'},replayed:false}});
  });
  await page.goto((locale==='en'?'':'/'+locale)+'/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture');
  const form=page.locator('.professional-apply'),advance=form.locator('button[type=submit]');
  await form.getByLabel(labels[1]).fill('Test Person');await form.getByLabel(labels[2]).fill('Kinshasa');
  if(width===391){
   await page.route('**/application/draft/**',route=>route.fulfill({status:409,json:{}}),{times:1});
   await advance.click();
   await expect(form.getByRole('link',{name:/Open the current draft/})).toHaveAttribute('target','_blank');
   await expect(form.getByLabel(labels[1])).toHaveValue('Test Person');
   await expect(advance).toBeDisabled();
   expect(writes).toEqual([]);
   return;
  }
  if(width===392){
   await advance.click();
   await expect(form.getByRole('combobox')).toBeVisible();
   expect(writes).toEqual([]);
   return;
  }
  if(width===360){
   await page.route('**/application/draft/**',route=>route.fulfill({status:503,json:{}}),{times:1});
   await advance.click();
   await expect(form.getByRole('alert')).toContainText(t.draftError);
   await expect(form.getByLabel(labels[1])).toHaveValue('Test Person');
   expect(writes).toEqual([]);
  }
  await advance.click();await expect(form.getByRole('combobox')).toBeVisible();await expect(advance).toBeDisabled();
  expect(writes[0]).toMatchObject({expected_revision:null,applicant:{name:'Test Person',city:'Kinshasa'}});
  await form.getByRole('combobox').selectOption(cv);await advance.click();
  await form.getByRole('combobox').selectOption('false');await advance.click();
  await expect(form.getByText('Test Person · Kinshasa')).toBeVisible();
  await expect(form.locator('.apply-confirmation')).toContainText('Test employer');
  const summary=await form.locator('.apply-summary').boundingBox(),panel=await form.locator('.apply-actions').boundingBox();
  if(!summary||!panel)throw Error('Missing review');
  expect(width>1000?panel.x>=summary.x+summary.width:panel.y>=summary.y+summary.height).toBe(true);
  await expect(form.getByText(/Test\.pdf/)).toBeVisible();expect(writes).toHaveLength(3);
  expect(writes[1]).toMatchObject({expected_revision:1,document_selection:{cv:{kind:'library',reference:cv}}});
  expect(writes[2]).toMatchObject({expected_revision:1,screening_answers:{start:false}});
  for(const write of writes)expect(write).not.toHaveProperty('confirmed');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  if(width===360){
   await page.route('**/application/draft/**',route=>route.fulfill({status:503,json:{}}));
   await form.getByRole('button',{name:t.saveDraft}).click();
   await expect(form.getByText(t.draftError,{exact:false})).toBeVisible();
   await expect(advance).toBeDisabled();
   await expect(form.locator('.apply-confirmation')).toHaveCount(0);
   expect(writes).toHaveLength(3);
   return;
  }
  await form.getByRole('button',{name:t.submit}).click();
  await expect(form.getByText(t.sent,{exact:true})).toBeVisible();
  expect(writes).toHaveLength(5);
  expect(writes[4]).toMatchObject({confirmed:true,applicant:{name:'Test Person',city:'Kinshasa'},draft_reference:reference,expected_draft_revision:1,screening_answers:{start:false}});
  expect(writes[4]).not.toHaveProperty('profile_ref');
  const createProfile=form.getByRole('link',{name:labels[7]});
  await expect(createProfile).toBeVisible();
  const destination=new URL(await createProfile.evaluate(link=>(link as HTMLAnchorElement).href));
  expect(Object.fromEntries(destination.searchParams)).toEqual({
   view:'job-search',section:'profiles',job:'JOB_fixture',profile:'professional',
  });
  await form.locator('.apply-confirmation button').click();
  await expect(form.locator('a[href="'+(locale==='en'?'':'/'+locale)+'/shida/emplois"]')).toBeVisible();
  await expect.poll(()=>relationshipMethods.length).toBeGreaterThan(0);
  await expect(form.locator('.job-action-button')).toHaveCount(width===1440?0:1);
  await expect(form.getByRole('link',{name:t.view})).toBeVisible();
  await expect(form.locator('.apply-confirmation')).toHaveCount(0);
  if(width===390){
   await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'c'.repeat(64),user:{display_name:'Other account'}}}));
   await page.evaluate(()=>window.dispatchEvent(new Event('shida-personal-session-changed')));
   await expect(form.locator('form')).toBeVisible();
   await expect(form.locator('.apply-receipt')).toHaveCount(0);
   await expect(form.locator('.job-action-button')).toHaveCount(0);
  }
  expect(relationshipMethods.every(method=>method==='GET')).toBe(true);
  expect(writes).toHaveLength(5);
 });
}
test('a lost submission response can be reconciled without a second write',async({page})=>{
 let submitted=false,reads=0,writes=0;
 await page.route('**/api/**',route=>route.fulfill({json:{},status:404}));
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Test Person'}}}));
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
  if(route.request().method()==='POST'){submitted=true;writes++;return route.abort();}
  if(submitted&&++reads===1)return route.abort();
  return route.fulfill({json:{job:{reference:'JOB_fixture',title:'Test job',revision:'revision-1',status:'open'},profiles:[{reference:'CND_fixture',name:'Test'}],application:submitted?{reference:'APP_fixture',status:'received'}:null}});
 });
 await page.goto('/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture');
 const form=page.locator('.professional-apply');
 await form.locator('button[type=submit]').click();
 await form.getByRole('button',{name:professionalApplicationCopy.en.submit}).click();
 await form.getByRole('button',{name:professionalApplicationCopy.en.retry}).click();
 await expect(form.locator('a[href$="APP_fixture"]')).toBeVisible();
 expect(writes).toBe(1);
});

test('the private preview uses sample data without opening a Personal session',async({page,baseURL})=>{
 const requests:string[]=[];
 const website='https://nihiloba.com';
 if(!baseURL||new URL(baseURL).hostname!=='127.0.0.1')throw Error('Local preview build required');
 await page.route(website+'/**',async route=>{
  const url=new URL(route.request().url());
  if(route.request().method()!=='GET'||(!url.pathname.startsWith('/_next/')&&url.pathname!=='/shida/emplois/preview/'))return route.abort();
  const response=await page.request.get(baseURL+url.pathname+url.search,{maxRedirects:0});
  return route.fulfill({response});
 });
 await page.route('**/api/**',route=>{requests.push(route.request().method());return route.abort()});
 await page.route('https://business.nihiloba.com/fixture',route=>route.fulfill({contentType:'text/html',body:
  '<iframe width="390" height="820" src="'+website+'/shida/emplois/preview/"></iframe>'}));
 await page.goto('https://business.nihiloba.com/fixture');
 const frame=page.frameLocator('iframe'),form=frame.locator('.professional-apply');
 await expect(frame.getByRole('status')).toBeVisible();
 const preview={job:{origin:'direct',offer_type:'enterprise',public_ref:'JOB_fixture',title:'Demo job',employer:{name:'Demo'},location:{},experience:{},application:{methods:['web'],apply_url:null,external_action:null},apply_url:null,external_application_action:null,relationship_capabilities:{},requirements_document:{}},screening_questions:[{key:'start',type:'yes_no',prompt:'Start?',required:true}],document_requirements:{cv:'required'}};
 await page.evaluate(({preview,baseURL})=>document.querySelector('iframe')!.contentWindow!.postMessage({type:'shida:employment-preview',id:crypto.randomUUID(),view:'application',preview},baseURL!),{preview,baseURL:website});
 await expect(form.getByLabel('Full name')).toBeDisabled();
 await form.locator('button[type=submit]').click();
 await expect(form.locator('input[type=file]')).toHaveCount(0);
 for(let i=0;i<2;i++)await form.locator('button[type=submit]').click();
 await expect(form.getByText('Alex Test · Kinshasa')).toBeVisible();
 await expect(form.getByRole('button',{name:professionalApplicationCopy.en.submit})).toBeDisabled();
 await expect(form.getByRole('button',{name:professionalApplicationCopy.en.saveDraft})).toBeDisabled();
 await frame.getByRole('button',{name:'With a candidate profile',exact:true}).click();
 await expect(form.locator('select')).toBeDisabled();
 await expect(form.getByRole('link')).toHaveCount(0);
 for(let i=0;i<3;i++)await form.locator('button[type=submit]').click();
 await expect(form.getByText('Alex Test',{exact:true})).toBeVisible();
 await expect(form.getByRole('button',{name:professionalApplicationCopy.en.submit})).toBeDisabled();
 await frame.getByRole('button',{name:'Without a candidate profile'}).click();
 await expect(form.getByLabel('Full name')).toBeDisabled();
 expect(requests).toEqual([]);
});

test('a revised job must be reviewed again before sending',async({page})=>{
 let reads=0;
 const writes:unknown[]=[];
 await page.route('**/api/**',route=>route.fulfill({json:{},status:404}));
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Test Person'}}}));
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
  if(route.request().method()==='POST'){
   writes.push(route.request().postDataJSON());
   return route.fulfill({json:{application:{reference:'APP_fixture',status:'received'},replayed:false}});
  }
  const revision=++reads===1?'revision-1':'revision-2';
  return route.fulfill({json:{job:{reference:'JOB_fixture',title:revision,revision,status:'open'},profiles:[{reference:'CND_fixture',name:'Test'}],application:null}});
 });
 await page.goto('/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture');
 const form=page.locator('.professional-apply'),advance=form.locator('button[type=submit]');
 await advance.click();await advance.click();
 await expect(form.getByText('revision-2')).toBeVisible();
 await expect(form.getByRole('heading',{name:applicationSteps.en[0]})).toBeVisible();
 expect(writes).toHaveLength(0);
 await advance.click();await advance.click();
 await expect(form.locator('a[href$="APP_fixture"]')).toBeVisible();
 expect(writes).toEqual([expect.objectContaining({expected_job_revision:'revision-2'})]);
});

test('an archived profile draft cannot silently become a profile-free submission',async({page})=>{
 const writes:string[]=[];
 await page.route('**/api/**',route=>route.fulfill({json:{},status:404}));
 await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Test Person'}}}));
 await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
  if(route.request().method()!=='GET')writes.push(route.request().method());
  return route.fulfill({json:route.request().url().includes('/draft')?{draft:{profile_ref:'CND_archived',revision:1,document_selection:{cv:{kind:'none'},cover_letter:{kind:'none'}}}}:{job:{reference:'JOB_fixture',title:'Test job',revision:'revision-1',status:'open'},profiles:[],application:null}});
 });
 await page.goto('/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture');
 const form=page.locator('.professional-apply');
 await expect(form.getByRole('link',{name:professionalApplicationCopy.en.createProfile})).toHaveAttribute('href',/section=profiles/);
 await expect(form.locator('form')).toHaveCount(0);
 expect(writes).toEqual([]);
});

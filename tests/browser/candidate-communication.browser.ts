import {test,expect} from '@playwright/test';

const base={reference:'APP_candidate-safe',revision:1,job_title:'Programme Officer',employer_name:'Community Foundation',status:'received',created_at:'2026-12-01T10:00:00Z',interview:{date:null,time:null,location:null,notes:null,meeting_link:null},status_history:[],messages:[],documents:{cv:'/api/assets/AST_TEST123',motivation_letter:null},actions:{reply:true,withdraw:true,legacy_interview_accept:false,follow_up:{can_request:true,eligible_at:'2026-12-08T10:00:00Z',outstanding:false,reason:null}}};

for(const width of [320,1440])test(`candidate Web messaging and follow-up ${width}`,async({page})=>{
 let application={...base,messages:[] as Array<Record<string,string>>,actions:{...base.actions,follow_up:{...base.actions.follow_up,eligible_at:base.actions.follow_up.eligible_at as string|null,reason:null as string|null}}};
 await page.route('**/api/shida/employment/**',route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  const reply=(json:unknown,status=200)=>route.fulfill({json,status});
  if(path.endsWith('/session'))return reply({user:{display_name:'Candidate',account_type:'personal'}});
  if(path.endsWith('/interview'))return reply({error:{code:'not_found'}},404);
  if(path.endsWith('/actions')){
   const body=route.request().postDataJSON();expect(body.expected_revision).toBe(application.revision);
   if(body.action==='reply')application={...application,revision:application.revision+1,messages:[...application.messages,{sender:'you',channel:'web',message_type:'text',body:body.body,delivery_status:'stored',created_at:'2026-12-09T08:00:00Z'}]};
   if(body.action==='follow_up')application={...application,revision:application.revision+1,actions:{...application.actions,follow_up:{can_request:false,eligible_at:null,outstanding:true,reason:'outstanding'}}};
   if(body.action==='withdraw')application={...application,revision:application.revision+1,status:'withdrawn',actions:{...application.actions,reply:false,withdraw:false,follow_up:{can_request:false,eligible_at:null,outstanding:false,reason:'unavailable'}}};
   return reply({saved:true});
  }
  if(path.endsWith('/APP_candidate-safe'))return reply({application});
  return reply({error:{code:'not_found'}},404);
 });
 await page.setViewportSize({width,height:width===320?720:960});
 await page.goto('/fr/shida/mes-candidatures/APP_candidate-safe');
 const reject=page.getByRole('button',{name:'Tout refuser'});await reject.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await reject.isVisible())await reject.click();
 await expect(page.getByText('Programme Officer')).toBeVisible();
 await expect(page.getByRole('link',{name:'Télécharger le CV'})).toHaveAttribute('href','/api/shida/employment/applications/APP_candidate-safe/documents/cv');
 await page.getByLabel('Votre message').fill('Bonjour, merci pour votre réponse.');
 await page.getByRole('button',{name:'Envoyer',exact:true}).click();
 await expect(page.getByText('Bonjour, merci pour votre réponse.')).toBeVisible();
 await page.getByRole('button',{name:'Demander des nouvelles'}).click();
 await expect(page.getByText('Envoyer une demande de nouvelles au recruteur ?')).toBeVisible();
 await page.getByRole('group',{name:'Envoyer une demande de nouvelles au recruteur ?'}).getByRole('button',{name:'Demander des nouvelles'}).click();
 await expect(page.getByText('Votre demande de nouvelles est en attente.')).toBeVisible();
 await page.getByRole('button',{name:'Retirer ma candidature'}).click();
 await expect(page.getByText('Retirer cette candidature ? Le recruteur en sera informé.')).toBeVisible();
 await page.getByRole('button',{name:'Confirmer le retrait'}).click();
 await expect(page.locator('.candidate-status-withdrawn')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:`test-results/candidate-communication/fr-${width}.png`,fullPage:true,animations:'disabled'});
});

for(const locale of ['en','ln','sw'] as const)test(`candidate actions ${locale} 320`,async({page})=>{
 await page.route('**/api/shida/employment/**',route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  if(path.endsWith('/session'))return route.fulfill({json:{user:{display_name:'Candidate',account_type:'personal'}}});
  if(path.endsWith('/APP_candidate-safe'))return route.fulfill({json:{application:base}});
  return route.fulfill({json:{error:{code:'not_found'}},status:404});
 });
 await page.setViewportSize({width:320,height:720});
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/my-applications/APP_candidate-safe`);
 await expect(page.getByText('Programme Officer')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('stale reply refresh keeps the unsent draft',async({page})=>{
 let application={...base,revision:1};
 await page.route('**/api/shida/employment/**',route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  if(path.endsWith('/session'))return route.fulfill({json:{user:{display_name:'Candidate',account_type:'personal'}}});
  if(path.endsWith('/actions')){application={...application,revision:2};return route.fulfill({json:{error:{code:'conflict'}},status:409})}
  if(path.endsWith('/APP_candidate-safe'))return route.fulfill({json:{application}});
  return route.fulfill({json:{error:{code:'not_found'}},status:404});
 });
 await page.setViewportSize({width:320,height:720});
 await page.goto('/fr/shida/mes-candidatures/APP_candidate-safe');
 const reject=page.getByRole('button',{name:'Tout refuser'});await reject.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await reject.isVisible())await reject.click();
 const draft=page.getByLabel('Votre message');await draft.fill('Mon message en cours');
 await page.getByRole('button',{name:'Envoyer',exact:true}).click();
 await expect(draft).toHaveValue('Mon message en cours');
 await expect(page.locator('.candidate-application-actions [role=alert]')).toContainText('Cette action n’a pas pu être enregistrée');
 await expect(page.getByText('Programme Officer')).toBeVisible();
});

test('late interview page cannot append to another tab',async({page})=>{
 await page.route('**/api/shida/employment/**',async route=>{
  const url=new URL(route.request().url()),path=url.pathname.replace(/\/$/,'');
  if(path.endsWith('/session'))return route.fulfill({json:{user:{display_name:'Candidate',account_type:'personal'}}});
  if(path.endsWith('/applications'))return route.fulfill({json:{applications:[],total:0,has_more:false}});
  if(path.endsWith('/interviews')){
   const row={reference:url.searchParams.get('view')==='history'?'INT_history':url.searchParams.get('offset')==='1'?'INT_late':'INT_upcoming',application_ref:'APP_candidate-safe',job_title:url.searchParams.get('view')==='history'?'History role':'Upcoming role',revision:1,state:'proposed',starts_at:'2026-12-10T10:00:00Z',ends_at:'2026-12-10T10:30:00Z',timezone_name:'Africa/Kinshasa',mode:'video',title:'Interview',location:null,meeting_link:null,instructions:null,candidate_availability:null,can_respond:true,allowed_actions:[]};
   if(url.searchParams.get('offset')==='1')await new Promise(resolve=>setTimeout(resolve,700));
   return route.fulfill({json:{interviews:[row],has_more:url.searchParams.get('view')==='upcoming'&&url.searchParams.get('offset')!=='1'}});
  }
  return route.fulfill({json:{error:{code:'not_found'}},status:404});
 });
 await page.setViewportSize({width:320,height:720});await page.goto('/fr/shida/mes-candidatures');
 const reject=page.getByRole('button',{name:'Tout refuser'});await reject.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await reject.isVisible())await reject.click();
 await expect(page.getByText('Upcoming role')).toBeVisible();
 await page.getByRole('button',{name:'Afficher plus'}).click();
 await page.getByRole('button',{name:'Historique'}).click();
 await expect(page.getByText('History role')).toBeVisible();
 await page.waitForTimeout(800);
 await expect(page.getByText('Upcoming role')).toHaveCount(0);
});

test('a late detail refresh cannot restore a signed-out candidate',async({page})=>{
 let detailReads=0;
 await page.route('**/api/shida/employment/**',async route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  if(path.endsWith('/session'))return route.fulfill({json:{user:{display_name:'Candidate',account_type:'personal'}}});
  if(path.endsWith('/actions'))return route.fulfill({json:{saved:true}});
  if(path.endsWith('/logout'))return route.fulfill({json:{saved:true}});
  if(path.endsWith('/APP_candidate-safe')){if(++detailReads>1)await new Promise(resolve=>setTimeout(resolve,700));return route.fulfill({json:{application:base}})}
  return route.fulfill({json:{error:{code:'not_found'}},status:404});
 });
 await page.setViewportSize({width:320,height:720});await page.goto('/fr/shida/mes-candidatures/APP_candidate-safe');
 const reject=page.getByRole('button',{name:'Tout refuser'});await reject.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await reject.isVisible())await reject.click();
 await page.getByLabel('Votre message').fill('Message à envoyer');
 await page.getByRole('button',{name:'Envoyer',exact:true}).click();
 await page.getByRole('button',{name:'Se déconnecter'}).click();
 await page.waitForTimeout(800);
 await expect(page.getByText('Connecté en tant que')).toHaveCount(0);
 await expect(page.getByText('Programme Officer')).toHaveCount(0);
});

for(const width of [375,1440])test(`candidate revokes contact independently of the application ${width}`,async({page},info)=>{
 let revoked=false,writes=0,staleRead=false;
 await page.route('**/api/shida/employment/**',route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  if(path.endsWith('/session'))return route.fulfill({json:{user:{display_name:'Candidate',account_type:'personal'}}});
  if(path.endsWith('/actions')){
   const body=route.request().postDataJSON();writes++;
   expect(body).toEqual({action:'revoke_contact',expected_revision:1,confirmed:true,idempotency_key:expect.any(String)});
   if(writes===1)return route.fulfill({status:503,json:{error:{code:'unavailable'}}});
   revoked=true;return route.fulfill({json:{revoked:true,revision:2}});
  }
  if(path.endsWith('/APP_candidate-safe')&&revoked&&!staleRead){staleRead=true;return route.fulfill({status:503,json:{error:{code:'unavailable'}}});}
  if(path.endsWith('/APP_candidate-safe'))return route.fulfill({json:{application:{...base,revision:revoked?2:1,actions:{...base.actions,direct_contact_channels:revoked?[]:['whatsapp','email']}}}});
  return route.fulfill({json:{error:{code:'not_found'}},status:404});
 });
 await page.setViewportSize({width,height:900});
 await page.goto('/fr/shida/mes-candidatures/APP_candidate-safe');
 const reject=page.getByRole('button',{name:'Tout refuser'});
 await reject.waitFor({state:'visible',timeout:5000}).catch(()=>{});
 if(await reject.isVisible())await reject.click();
 const action=page.getByRole('button',{name:'Retirer mon accord',exact:true});
 await expect(action).toBeVisible();
 await page.getByLabel('Votre message').fill('Brouillon privé');
 await action.click();
 await expect(page.locator('.candidate-application-actions [role=alert]')).toBeVisible();
 await expect(action).toBeEnabled();
 await page.screenshot({path:info.outputPath('revoke-retry.png'),fullPage:true});
 await action.click();
 await expect.poll(()=>staleRead).toBe(true);
 await expect(page.locator('.candidate-contact-permissions')).toHaveCount(0);
 await expect(action).toHaveCount(0);
 await expect(page.getByLabel('Votre message')).toHaveValue('Brouillon privé');
 await expect(page.getByText('Programme Officer')).toBeVisible();
 expect(writes).toBe(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.reload();await expect(page.getByLabel('Votre message')).toBeVisible();await expect(action).toHaveCount(0);
});

for(const width of [320,375,390,768,1280,1440,1920])test(`published organisation contact in private history ${width}`,async({page})=>{
 let published=true;
 const phone='+243810000321';
 const message={sender:'other',channel:'web',message_type:'organization_contact',body:'Coordonnées WhatsApp',delivery_status:'stored',created_at:'2026-12-09T08:00:00Z'};
 await page.route('**/api/shida/employment/**',route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  if(path.endsWith('/session'))return route.fulfill({json:{user:{display_name:'Candidate',account_type:'personal'}}});
  if(path.endsWith('/APP_candidate-safe'))return route.fulfill({json:{application:{...base,messages:[published?
   {...message,signature:{text:'',contacts:{phone}}}:message]}}});
  return route.fulfill({status:404,json:{error:{code:'not_found'}}});
 });
 await page.setViewportSize({width,height:900});
 await page.goto('/fr/shida/mes-candidatures/APP_candidate-safe');
 const reject=page.getByRole('button',{name:'Tout refuser'});
 await reject.waitFor({state:'visible',timeout:3000}).catch(()=>{});if(await reject.isVisible())await reject.click();
 const link=page.getByRole('link',{name:'WhatsApp · '+phone});
 await expect(link).toHaveAttribute('href','https://wa.me/243810000321');
 await expect(link).toHaveAttribute('rel','noopener noreferrer');
 await expect(link).toHaveAttribute('referrerpolicy','no-referrer');
 for(const selector of ['body','.candidate-employment-hero','.candidate-employment-section']){
  await expect(page.locator(selector)).toHaveCSS('background-color','rgb(255, 255, 255)');
 }
 await expect(page.locator('.candidate-employment-hero h1')).toHaveCSS('font-family',/sans-serif/);
 await link.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 await expect(link).toBeInViewport({ratio:1});
 await link.click({trial:true});
 const contactBox=await link.boundingBox();
 const dateBox=await page.locator('.candidate-message time').boundingBox();
 expect(dateBox!.y).toBeGreaterThanOrEqual(contactBox!.y+contactBox!.height);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:test.info().outputPath('candidate-contact.png')});
 published=false;await page.reload();
 await expect(page.getByText(message.body)).toBeVisible();
 await expect(link).toHaveCount(0);
 await expect(page.locator('body')).not.toContainText(phone);
});

for(const width of [320,375,390,768,1280,1440,1920])test(`private application history layout ${width}`,async({page})=>{
 const message={sender:'other',channel:'web',message_type:'text',body:'Votre candidature a été reçue.',delivery_status:'stored',created_at:'2026-12-09T08:00:00Z'};
 await page.route('**/api/shida/employment/**',route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  if(path.endsWith('/session'))return route.fulfill({json:{user:{display_name:'Candidate',account_type:'personal'}}});
  if(path.endsWith('/APP_candidate-safe'))return route.fulfill({json:{application:{...base,messages:[message]}}});
  return route.fulfill({status:404,json:{error:{code:'not_found'}}});
 });
 await page.setViewportSize({width,height:900});
 await page.goto('/fr/shida/mes-candidatures/APP_candidate-safe');
 const reject=page.getByRole('button',{name:'Tout refuser'});
 await reject.waitFor({state:'visible',timeout:3000}).catch(()=>{});if(await reject.isVisible())await reject.click();
 await expect(page.getByText(message.body)).toBeVisible();
 for(const selector of ['body','.candidate-employment-hero','.candidate-employment-section']){
  await expect(page.locator(selector)).toHaveCSS('background-color','rgb(255, 255, 255)');
 }
 await expect(page.locator('.candidate-employment-hero h1')).toHaveCSS('font-family',/sans-serif/);
 await expect(page.locator('.candidate-message time')).toHaveCSS('display','block');
 await expect(page.locator('.candidate-session button')).toBeVisible();
 await page.getByLabel('Votre message').click({trial:true});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:test.info().outputPath('history.png'),fullPage:true});
});

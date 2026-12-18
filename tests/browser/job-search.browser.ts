import {candidateWorkspaceCopy as workspaceCopy} from '../../app/lib/candidate-workspace-copy';
import {applicationsCopy} from '../../app/components/shida/workspace-applications';
import {test,expect,type Page} from '@playwright/test';
import {jobSearchCopy,jobSearchSections} from '../../app/lib/job-search-copy';
import {employerCopy} from '../../app/lib/employer-page-copy';
import {candidateCopy} from '../../app/lib/candidate-profile-copy';
import {personalSpaceMobileCopy} from '../../app/lib/personal-space-mobile-copy';

async function fixture(page:Page,{direct=false,guest=false,directory=false,expired=false,initialSaved=false,initialFollowing=false}={}) {
  let signedIn=!guest,account='a',saved=initialSaved,following=initialFollowing,notifications=false,application:string|null=null;
  let availability=true,invitations=false,blockedOrganization=true;
  const searches:Array<{reference:string;revision:number;name:string;criteria:Record<string,string|null>;frequency:string}>=[];
  const writes:{path:string;body:Record<string,unknown>|null}[]=[];
  await page.addInitScript(()=>{window.open=()=>null;});
  await page.route('**/api/**',async route=>{
    const request=route.request(),path=new URL(request.url()).pathname.replace(/\/$/,''),method=request.method();
    const reply=(json:unknown,status=200)=>route.fulfill({json,status});
    if(path.endsWith('/employment/session'))return reply(signedIn?{binding:account.repeat(64),user:{display_name:'Synthetic candidate'}}:{},signedIn?200:401);
    if(path.endsWith('/auth/whatsapp')&&method==='POST')return reply({challenge_ref:'challenge_fixture',whatsapp_url:'https://wa.me/00000000000',expires_at:new Date(Date.now()+120000).toISOString()});
    if(path.endsWith('/challenge_fixture'))return reply({status:'verified'});
    if(path.endsWith('/challenge_fixture/session')){signedIn=true;return reply({ok:true});}
    if(path.endsWith('/employment/applications'))return reply({applications:[{reference:'APP_fixture',job_title:'Existing application',employer_name:'Fixture employer',status:'received',created_at:'2026-11-01T10:00:00Z',interview:{},messages:[],status_history:[]}]});
    if(path.endsWith('/personal/candidate'))return reply({profiles:[{reference:'CND_fixture',type:'professional',version:'2026-11-01T10:00:00Z',archived:false,visibility:'open_to_work',has_cv:false,values:{city:'Kinshasa'}}],progress:[],metadata:{categories:[],required:{professional:[],occasional_work:[]}}});
    if(!path.includes('/job-search/'))return reply({},404);
    if(!signedIn)return reply({},401);
    if(method!=='GET')writes.push({path,body:method==='DELETE'?null:request.postDataJSON()});
    if(path.endsWith('/application-drafts'))return reply({items:[],page:1,has_more:false});
    if(path.endsWith('/privacy'))return reply({profiles:[{reference:'CND_fixture',type:'professional',version:'2026-11-01T10:00:00Z',visibility:'open_to_work',discovery_enabled:true,show_availability:availability,allow_invitations:invitations,recruiter_preview:{name:'Synthetic candidate',desired_titles:['Accountant'],city:'Kinshasa',availability:availability?'Now':null}}],blocked_organizations:blockedOrganization?[{reference:'BUS_fixture',name:'Fixture employer'}]:[]});
    if(path.includes('/privacy/profiles/')){const body=request.postDataJSON();availability=body.show_availability;invitations=body.allow_invitations;return reply({profile:{reference:'CND_fixture',type:'professional',version:'2026-11-01T10:01:00Z',visibility:'open_to_work',discovery_enabled:true,show_availability:availability,allow_invitations:invitations,recruiter_preview:{name:'Synthetic candidate',desired_titles:['Accountant'],city:'Kinshasa',availability:availability?'Now':null}}});}
    if(path.includes('/privacy/organizations/')){blockedOrganization=false;return reply({blocked:false});}
    const employer={kind:directory?'organization_directory':'company',reference:directory?'DIR_fixture':'BUS_fixture',name:'SERVTEC',following};
    if(path.includes('/jobs/')){
      if(path.endsWith('/application')){if(method==='POST'){const body=request.postDataJSON();expect(body).toMatchObject({profile_ref:'CND_fixture',expected_job_revision:'revision-1',confirmed:true});application='APP_fixture';return reply({application:{reference:application,status:'received'},replayed:false});}return reply({...(direct?{contact_options:{channels:['whatsapp','phone','email'],revision:'a'.repeat(64)}}:{}),job:{reference:'JOB_fixture',title:'Accountant',revision:'revision-1',status:'open',...(direct?{employer:'Kivu Services'}:{})},profiles:[{reference:'CND_fixture',name:'Candidate synthetic'}],application:application?{reference:application,status:'received'}:null});}
      if(method==='PUT'){const body=request.postDataJSON();if(body.action==='save')saved=body.enabled;else following=body.enabled;}
      return reply({saved:account==='a'&&saved,can_save:!expired,employer:{...employer,following:account==='a'&&following}});
    }
    if(path.endsWith('/notifications')){notifications=request.postDataJSON().enabled;return reply({enabled:notifications});}
    if(path.includes('/relations/')){if(path.endsWith('1'.repeat(64)))saved=false;else {following=false;notifications=false;}return reply({removed:true});}
    if(path.endsWith('/recommendations'))return reply({has_profile:false,recommendations:[]});
    if(path.endsWith('/saved-searches')){
      if(method==='POST'){const body=request.postDataJSON();searches.push({reference:'ESS_'+'a'.repeat(32),revision:1,...body});return reply({search:searches.at(-1)});}
      return reply({searches,categories:[],contracts:[]});
    }
    if(path.includes('/saved-searches/')){const ref=path.split('/').at(-1)==='delete'?path.split('/').at(-2):path.split('/').at(-1);const index=searches.findIndex(item=>item.reference===ref);if(index<0)return reply({},404);if(path.endsWith('/delete')){searches.splice(index,1);return reply({deleted:true});}searches[index]={...searches[index],...request.postDataJSON(),revision:searches[index].revision+1};return reply({search:searches[index]});}
    if(path.endsWith('/alerts'))return reply({profile_count:0,enabled_count:0,external_application_tracking:false});
    const items=path.endsWith('/saved')&&saved?[{relation_ref:'REL_'+'1'.repeat(64),kind:'job',reference:'JOB_fixture',name:'Cash Sales Manager',employer_name:'SERVTEC',location:'Kinshasa',available:true,status:expired?'expired':'open',origin:'external'}]:path.endsWith('/following')&&following?[{relation_ref:'REL_'+'2'.repeat(64),...employer,available:true,notifications,management_status:'shida_created',open_job_count:1}]:[];
    return reply({items,total:items.length,page:1,has_more:false});
  });
  return {writes,switchAccount:()=>{account='b';},expireSession:()=>{signedIn=false;}};
}

for(const [locale,width] of [['fr',390],['fr',1440],['en',375],['ln',390],['sw',390]] as const){
 test(`WhatsApp block link reaches profile controls ${locale} ${width}`,async({page},info)=>{
  await page.setViewportSize({width,height:800});
  const {writes}=await fixture(page);
  await page.goto(`${locale==='en'?'':'/'+locale}/shida/space?view=job-search&section=profiles#candidate-blocked-organizations`);
  const heading=page.locator('#candidate-blocked-organizations');
  const row=page.locator('.candidate-privacy-block');
  await expect(row).toContainText('Fixture employer');
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  await expect(row.getByRole('button')).toBeInViewport();
  expect(writes).toHaveLength(0);
  await page.screenshot({path:info.outputPath(`blocks-${locale}-${width}.png`)});
  await row.getByRole('button').click();
  await expect(row).toHaveCount(0);
  await expect(page.locator('.candidate-privacy-settings [role="status"]')).toBeVisible();
 });
}

test('late privacy data preserves the current keyboard focus',async({page})=>{
 await fixture(page);
 let release!:()=>void;
 const wait=new Promise<void>(resolve=>{release=resolve});
 await page.route('**/job-search/privacy/**',async route=>{
  await wait;
  await route.fulfill({json:{profiles:[],blocked_organizations:[{reference:'BUS_fixture',name:'Fixture employer'}]}});
 });
 await page.goto('/fr/shida/space?view=job-search&section=profiles#candidate-blocked-organizations');
 const edit=page.getByRole('button',{name:'Modifier le profil'}).first();
 await edit.focus();
 release();
 await expect(page.locator('.candidate-privacy-block')).toBeVisible();
 await expect(edit).toBeFocused();
});

for(const [locale,width] of [['fr',320],['fr',390],['fr',1440],['en',320],['ln',320],['sw',320]] as const){
 test(`candidate privacy choices stay usable ${locale} ${width}`,async({page},info)=>{
  await page.setViewportSize({width,height:844});const {writes}=await fixture(page);
  await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=job-search&section=profiles`);
  const settings=page.locator('.candidate-privacy-settings');
  await expect(settings.locator('input[role="switch"]')).toHaveCount(2);
  await expect(settings).toContainText('Synthetic candidate');
  await settings.locator('input[role="switch"]').nth(1).click();
  await expect(settings.locator('input[role="switch"]').nth(1)).toBeChecked();
  expect(writes.some(item=>item.path.includes('/privacy/profiles/CND_fixture')&&item.body?.allow_invitations===true)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.screenshot({path:info.outputPath(`candidate-privacy-${locale}-${width}.png`),fullPage:true});
 });
}

for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,390,768,1440]){
 test(`candidate workspace nine direct destinations ${locale} ${width}`,async({page},info)=>{
  await page.setViewportSize({width,height:844});await fixture(page);
  await page.route('**/job-search/summary/?*',route=>route.fulfill({json:{saved_offers:1,applications:2,followed_employers:3,interviews:4,unread_messages:5,drafts:6,to_do:{interview_confirmations:1,incomplete_applications:2}}}));
  const prefix=locale==='en'?'':`/${locale}`,base=`${prefix}/shida/space?view=job-search&section=`;
  await page.goto(base+'overview');
  await expect(page.locator('.search-tab-groups>.search-tabs')).toHaveCount(1);
  for(const key of jobSearchSections)await expect(page.locator(`.search-tab-groups [data-key="${key}"]`)).toHaveCount(1);
  await expect(page.locator('.search-counts a')).toHaveCount(6);
  await expect(page.locator('.job-search-todo a')).toHaveCount(3);
  const inbox=prefix+'/shida/space?view=messages&employment=1';
  await expect(page.locator('[data-counter=messages]')).toHaveAttribute('href',inbox);
  await expect(page.locator('.job-search-todo a').nth(1)).toHaveAttribute('href',inbox);
  await expect(page.locator('#candidate-tools,.job-search-more')).toHaveCount(0);
  await page.locator('[data-counter=drafts]').click();
  await expect(page.locator('#candidate-draft-destinations a')).toHaveCount(4);
  await expect(page.locator('#candidate-draft-destinations a').first()).toHaveAttribute('href',base+'applications#application-drafts');
  await expect(page.locator('.job-search-todo a').last()).toHaveAttribute('href',base+'applications#application-drafts');
  await page.locator('[data-counter=drafts]').click();
  await expect(page.locator('#candidate-draft-destinations')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.screenshot({path:info.outputPath(`candidate-overview-${locale}-${width}.png`),fullPage:true});
  const direct=page.locator('.search-tabs [data-key]');
  await expect(direct).toHaveCount(9);
  await direct.first().focus();await page.keyboard.press('End');
  await expect(direct.last()).toBeFocused();
  await page.keyboard.press('Home');await expect(direct.first()).toBeFocused();
  await page.locator('[data-key="interviews"]').click();
  await expect(page).toHaveURL(base+'interviews');
  await expect(page.locator('.candidate-interview-list')).toBeVisible();
  await page.goBack();await expect(page.locator('.search-counts a')).toHaveCount(6);
  await page.goto(base+'cvs');await expect(page.locator('.candidate-document-workspace')).toBeVisible();
  await page.goto(base+'documents');await expect(page.locator('.candidate-library')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}

for(const [locale,width] of [['fr',320],['en',1440]] as const){
 test(`professional Web application submits one profile ${locale} ${width}`,async({page})=>{
  await page.setViewportSize({width,height:900});const data=await fixture(page);
  const prefix=locale==='en'?'':`/${locale}`;
  await page.goto(`${prefix}/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture`);
  await page.locator('.professional-apply button[type=submit]').click();
  await expect(page.getByText('Accountant',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:locale==='fr'?'Envoyer ma candidature':'Submit my application'}).click();
  await expect(page.getByRole('link',{name:locale==='fr'?'Voir ma candidature':'View my application'})).toHaveAttribute('href',`${prefix}/shida/${locale==='fr'?'mes-candidatures':'my-applications'}/APP_fixture`);
  expect(data.writes.filter(item=>item.path.endsWith('/application'))).toHaveLength(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`test-results/job-search/professional-apply-${locale}-${width}.png`,fullPage:true});
 });
}

for(const locale of ['fr','en','ln','sw'] as const){
  const prefix=locale==='en'?'':`/${locale}`,t=jobSearchCopy[locale];
  test(`persisted saves, repeated clicks and isolated accounts ${locale}`,async({page})=>{
    const data=await fixture(page);
    await page.goto(`${prefix}/shida/emplois/JOB_fixture`);
    const save=page.getByRole('button',{name:t.save,exact:true});
    await expect(save).toBeEnabled();
    await save.evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
    await expect(page).toHaveURL(/section=saved$/);
    await expect(page.locator('.workspace-record')).toContainText('Cash Sales Manager');
    expect(data.writes).toHaveLength(1);
    await page.goto(`${prefix}/shida/emplois/JOB_fixture`);
    await expect(page.getByRole('button',{name:t.unsave,exact:true})).toHaveAttribute('aria-pressed','true');
    data.switchAccount();await page.evaluate(()=>window.dispatchEvent(new Event('shida-personal-session-changed')));
    await expect(page.getByRole('button',{name:t.save,exact:true})).toHaveAttribute('aria-pressed','false');
  });
  test(`follows remain opt-in and directory navigation is distinct ${locale}`,async({page})=>{
    const data=await fixture(page,{directory:true});
    await page.goto(`${prefix}/shida/emplois/JOB_fixture`);
    await page.getByRole('button',{name:t.follow,exact:true}).click();
    await expect(page).toHaveURL(/section=following$/);
    await expect(page.getByText(employerCopy[locale].created,{exact:true})).toBeVisible();
    await expect(page.getByText(`${t.notifications}: ${t.disabled}`,{exact:true})).toHaveCount(0);
    await expect(page.locator('.followed-companies .followed-company-link')).toHaveAttribute('href',`${prefix}/shida/organisations/DIR_fixture?from=jobs`);
    expect(data.writes.map(w=>w.body)).toEqual([{action:'follow',enabled:true}]);
    if(await page.locator('.followed-companies .record-actions summary').count())await page.locator('.followed-companies .record-actions summary').click();
    await page.getByRole('button',{name:t.unfollow,exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:t.unfollow,exact:true}).click();
    await expect(page.getByText(t.emptyFollowing,{exact:true})).toBeVisible();
  });
  test(`expired offers, applications and existing profiles ${locale}`,async({page})=>{
    const data=await fixture(page,{initialSaved:true,expired:true});
    await page.goto(`${prefix}/shida/space?view=job-search&section=saved`);
    await expect(page.getByText(t.expired,{exact:true})).toBeVisible();
    await expect(page.locator('.saved-offer-link').first()).toHaveAttribute('href',`${prefix}/shida/emplois/JOB_fixture`);
    await page.locator('.saved-offer-remove').click();
    await page.getByRole('dialog').getByRole('button',{name:t.remove,exact:true}).click();
    await expect(page.getByText(t.emptySaved,{exact:true})).toBeVisible();
    await page.locator('.search-tabs').getByRole('button',{name:personalSpaceMobileCopy[locale].tabs.applications,exact:true}).click();
    await expect(page.getByText('Existing application',{exact:true})).toBeVisible();
    await expect(page.getByText(applicationsCopy[locale].scope,{exact:true})).toBeVisible();
    await expect(page.locator('a[href*="APP_fixture"]')).toHaveAttribute('href',`${prefix}/shida/${locale==='fr'?'mes-candidatures':'my-applications'}/APP_fixture`);
    await page.locator('.search-tabs').getByRole('button',{name:personalSpaceMobileCopy[locale].tabs.profiles,exact:true}).click();
    await expect(page.getByRole('heading',{name:workspaceCopy[locale].company,exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:candidateCopy[locale].edit,exact:true})).toBeVisible();
    expect(data.writes).toHaveLength(1);
  });
  test(`job-page unfollow requires confirmation ${locale}`,async({page})=>{
    const data=await fixture(page,{initialFollowing:true});
    await page.goto(`${prefix}/shida/emplois/JOB_fixture`);
    if(await page.locator('.followed-companies .record-actions summary').count())await page.locator('.followed-companies .record-actions summary').click();
    await page.getByRole('button',{name:t.unfollow,exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:t.cancel,exact:true}).click();
    expect(data.writes).toHaveLength(0);
    if(await page.locator('.followed-companies .record-actions summary').count())await page.locator('.followed-companies .record-actions summary').click();
    await page.getByRole('button',{name:t.unfollow,exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:t.unfollow,exact:true}).click();
    await expect(page.getByRole('status')).toContainText(t.unfollowedAction);
    await page.reload();await expect(page.getByRole('button',{name:t.follow,exact:true})).toHaveAttribute('aria-pressed','false');
    expect(data.writes.map(w=>w.body)).toEqual([{action:'follow',enabled:false}]);
  });
}

test('embedded WhatsApp sign-in completes the intended save and opens saved offers',async({page})=>{
  const data=await fixture(page,{guest:true}),t=jobSearchCopy.en;
  await page.goto('/shida/emplois/JOB_fixture');
  await page.getByRole('button',{name:t.save,exact:true}).click();
  await expect(page).toHaveURL(/job-action=save/);
  await page.reload();
  await expect(page.locator('a[href*="register"]')).toHaveAttribute('href',/returnTo=%2Fshida%2Femplois%2FJOB_fixture%3Fjob-action%3Dsave/);
  await page.getByRole('button',{name:/WhatsApp/,exact:false}).first().click();
  const code=page.locator('input[name="code"]');
  await expect(code).toBeVisible();
  await code.fill('123456');

  await expect(page).toHaveURL(/section=saved$/);
  await expect(page.locator('.workspace-record')).toContainText('Cash Sales Manager');
  expect(data.writes.map(w=>w.body)).toEqual([{action:'save',enabled:true}]);
});

test('cancelling while post-login session restores cannot save the job',async({page})=>{
 const data=await fixture(page,{guest:true});
 await page.goto('/shida/emplois/JOB_fixture');
 await page.getByRole('button',{name:jobSearchCopy.en.save,exact:true}).click();
 await page.getByRole('button',{name:/WhatsApp/}).first().click();
 const code=page.locator('input[name="code"]');await expect(code).toBeVisible();
 let release!:()=>void,observed!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;}),seen=new Promise<void>(resolve=>{observed=resolve;});
 await page.route('**/employment/session/',async route=>{observed();await gate;await route.fallback();});
 await code.fill('123456');
 await seen;
 await page.locator('.job-action-login').getByRole('button',{name:jobSearchCopy.en.cancel,exact:true}).click();
 release();
 await expect(page.getByRole('button',{name:jobSearchCopy.en.save,exact:true})).toBeEnabled();
 await expect(page).not.toHaveURL(/section=saved$/);
 expect(data.writes).toHaveLength(0);
});

test('alerts require an explicit choice and survive refresh',async({page})=>{
  const data=await fixture(page,{initialFollowing:true});
  await page.goto('/shida/space?view=job-search&section=alerts');
  await expect(page.getByText('No automatic WhatsApp messages are sent.',{exact:false})).toBeVisible();
  await page.getByRole('button',{name:'New alert'}).click();
  await page.getByLabel('Search name').fill('Accounting');
  await page.getByLabel('Role or keywords').fill('accountant');
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.getByText('Accounting',{exact:true})).toBeVisible();
  await page.getByRole('switch',{name:/SERVTEC/}).click();
  await expect(page.getByRole('switch',{name:/SERVTEC/})).toBeChecked();
  await page.reload();
  await expect(page.getByRole('switch',{name:/SERVTEC/})).toBeChecked();
  expect(data.writes.map(w=>w.body)).toEqual([expect.objectContaining({name:'Accounting',frequency:'daily'}),{enabled:true}]);
});

for(const [locale,heading] of [['ln','Boluki ebombami'],['sw','Utafutaji uliohifadhiwa']] as const)
 test(`Web alert labels and narrow layout ${locale}`,async({page})=>{
  await page.setViewportSize({width:320,height:900});await fixture(page);
  await page.goto(`/${locale}/shida/space?view=job-search&section=alerts`);
  await expect(page.getByRole('heading',{name:heading})).toBeVisible();
  await expect(page.getByText('WhatsApp',{exact:false}).first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });

test('failed lists show retry instead of a misleading empty state',async({page})=>{
  await fixture(page);
  let fail=true;
  await page.route('**/job-search/saved/?*',route=>fail?route.fulfill({json:{},status:503}):route.fallback());
  await page.goto('/shida/space?view=job-search&section=saved');
  await expect(page.getByRole('alert')).toContainText(jobSearchCopy.en.error);
  await expect(page.getByText(jobSearchCopy.en.emptySaved,{exact:true})).toBeHidden();
  fail=false;await page.getByRole('button',{name:jobSearchCopy.en.retry,exact:true}).click();
  await expect(page.getByText(jobSearchCopy.en.emptySaved,{exact:true})).toBeVisible();
});

test('an expired session preserves the intended unsave through sign-in',async({page})=>{
  const data=await fixture(page,{initialSaved:true}),t=jobSearchCopy.en;
  await page.goto('/shida/emplois/JOB_fixture');
  await expect(page.getByRole('button',{name:t.unsave,exact:true})).toBeEnabled();
  data.expireSession();
  await page.getByRole('button',{name:t.unsave,exact:true}).click();
  await expect(page).toHaveURL(/job-action=unsave/);
  await page.getByRole('button',{name:/WhatsApp/}).first().click();
  const code=page.locator('input[name="code"]');await code.fill('123456');

  await expect(page.getByRole('button',{name:t.save,exact:true})).toBeVisible();
  await expect(page.getByRole('status')).toContainText(t.removedAction);
  expect(data.writes.map(w=>w.body)).toEqual([{action:'save',enabled:false}]);
});

test('overview preserves loaded sections if follows fail on mobile',async({page})=>{
 await page.setViewportSize({width:375,height:740});await fixture(page,{initialSaved:true});
 await page.route('**/job-search/following/?**',r=>r.fulfill({status:503,json:{}}));
 await page.goto('/fr/shida/space?view=job-search&section=overview');
 await expect(page.getByText('Cash Sales Manager')).toBeVisible();
 await expect(page.getByText('Existing application')).toBeVisible();
 await expect(page.getByRole('alert')).toContainText(jobSearchCopy.fr.error);
 await expect(page.locator('.search-counts strong').nth(0)).toHaveText('1');
 await expect(page.locator('.search-counts strong').nth(1)).toHaveText('1');
 await expect(page.locator('.search-counts [data-counter=following] strong')).toHaveText('—');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
for(const width of [320,390,1440])test(`job search action follows tabs at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});await fixture(page,{initialSaved:true});
 await page.goto('/fr/shida/space?view=job-search&section=overview');
 const tabs=await page.locator('.search-tabs').boundingBox(),action=await page.locator('.search-browse-action').boundingBox();
 expect(tabs&&action&&(action.y>=tabs.y+tabs.height||action.x>=tabs.x+tabs.width)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const width of [820,1440])test('populated overview at '+width+'px',async({page},info)=>{
 await page.setViewportSize({width,height:900});await fixture(page,{initialSaved:true,initialFollowing:true});
 await page.goto('/fr/shida/space?view=job-search&section=overview');
 await expect(page.getByText('Cash Sales Manager')).toBeVisible();
 await expect(page.getByText('SERVTEC',{exact:true})).toBeVisible();
 await expect(page.getByText('Existing application')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('overview.png'),fullPage:true});
});
test('empty account shows loaded zeros and both profile actions',async({page})=>{
 await fixture(page);
 await page.route('**/employment/applications/*',r=>r.fulfill({json:{applications:[]}}));
 await page.route('**/personal/candidate/?*',r=>r.fulfill({json:{profiles:[],progress:[]}}));
 await page.goto('/fr/shida/space?view=job-search&section=overview');
 await expect(page.locator('.search-counts strong')).toHaveCount(6);
 await expect(page.locator('.search-counts strong').nth(0)).toHaveText('0');
 await expect(page.locator('.search-counts strong').nth(1)).toHaveText('0');
 await expect(page.locator('.search-counts [data-counter=following] strong')).toHaveText('0');
 await expect(page.getByText(jobSearchCopy.fr.emptySaved,{exact:true})).toHaveCount(0);
 await expect(page.getByText(jobSearchCopy.fr.emptyFollowing,{exact:true})).toHaveCount(0);
 await expect(page.getByText('Aucune candidature envoyée via SHIDA.')).toHaveCount(0);
 await expect(page.locator('.search-counts [data-counter=saved]')).toHaveAttribute('href',/section=saved/);
 await expect(page.locator('.search-counts [data-counter=applications]')).toHaveAttribute('href',/section=applications/);
 await expect(page.getByRole('link',{name:/Tout voir/})).toHaveCount(0);
 await expect(page.getByRole('link',{name:/Mon profil professionnel.*Créer mon profil/})).toHaveAttribute('href',/section=profiles&profile=professional$/);
});

const overview='/fr/shida/space?view=job-search&section=overview';
const meta={categories:[],required:{professional:['city'],occasional_work:['work_types']}};

for(const width of [390,1440])test('detail actions populate mockup and destination tabs at '+width,async({page},info)=>{
 await page.setViewportSize({width,height:900});const f=await fixture(page,{directory:true});
 await page.route('**/employment/applications/*',r=>r.fulfill({json:{applications:[]}}));
 await page.route('**/personal/candidate/?*',r=>r.fulfill({json:{profiles:[],progress:[],metadata:meta}}));
 await page.goto('/fr/shida/emplois/JOB_fixture');
 await page.getByRole('button',{name:jobSearchCopy.fr.save,exact:true}).click();
 await expect(page).toHaveURL(/section=saved$/);await page.goto('/fr/shida/emplois/JOB_fixture');
 await page.getByRole('button',{name:jobSearchCopy.fr.follow,exact:true}).click();
 await expect(page).toHaveURL(/section=following$/);
 await page.goto(overview);
 const counts=page.locator('.search-counts a');
 await expect(counts).toHaveCount(6);
 await expect(page.locator('[data-counter=saved] strong')).toHaveText('1');
 await expect(page.locator('[data-counter=applications] strong')).toHaveText('0');
 await expect(page.locator('[data-counter=following] strong')).toHaveText('1');
 await expect(page.locator('[data-counter=saved] span')).toHaveText('offre enregistrée');
 await expect(page.locator('[data-counter=applications] span')).toHaveText('candidature');
 await expect(page.locator('[data-counter=following] span')).toHaveText('entreprise suivie');
 await expect(page.getByText('SERVTEC · Kinshasa')).toBeVisible();
 await expect(page.locator('.search-badges span')).toHaveText(['Ouverte']);
 await expect(page.getByRole('link',{name:/Tout voir/})).toHaveCount(0);
 await expect(page.locator('.search-tab-groups [data-key]')).toHaveCount(9);
 await expect(page.locator('.search-tabs [aria-current]')).toHaveText('Aperçu');
 await page.screenshot({path:info.outputPath('signed-in-overview.png'),fullPage:true});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('.saved-preview.search-row-link').click();await expect(page).toHaveURL(/emplois\/JOB_fixture$/);
 await page.goto(overview);await page.locator('.followed-preview.search-row-link').click();await expect(page).toHaveURL(/\/fr\/shida\/organisations\/DIR_fixture\?from=jobs$/);
 for(const [i,section] of ['saved','applications','following'].entries()){
  await page.goto(overview);await page.locator('[data-counter='+section+']').focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(new RegExp('section='+section+'$'));
  if(i!==1)await expect(page.locator('.candidate-application-list article')).toHaveCount(1);
  else await expect(page.getByText(applicationsCopy.fr.scope)).toBeVisible();
 }
 for(const type of ['professional','occasional_work']){
  await page.goto(overview);await page.locator('.search-profile-row[href$="profile='+type+'"]').click();
  await expect(page.locator('.candidate-form')).toBeVisible();
  await expect(page.getByLabel(candidateCopy.fr.fields.primary_category,{exact:false})).toHaveCount(type==='professional'?1:0);
 }
 await page.goto(overview);await page.getByRole('link',{name:'Explorer les offres'}).click();await expect(page).toHaveURL(/\/fr\/shida\/emplois$/);
 expect(f.writes.map(v=>v.body)).toEqual([{action:'save',enabled:true},{action:'follow',enabled:true}]);
});

for(const width of [320,1440])test('previews, draft and completed record targets at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});await fixture(page);
 for(const section of ['saved','following']){
  const saved=section==='saved';
  await page.route('**/job-search/'+section+'/?*',r=>r.fulfill({json:{items:Array.from({length:5},(_,i)=>({relation_ref:'r'+i,kind:saved?'job':'organization_directory',reference:(saved?'JOB_':'ORGDIR_')+i,name:'Organisme de démonstration '+i,available:true,status:'open',origin:'direct'})),total:5,page:1,has_more:false}}));
 }
 const applications=Array.from({length:4},(_,i)=>({reference:'APP_'+i,job_title:'Poste '+i,employer_name:'Entreprise',status:'received',created_at:'2026-11-0'+(i+1)+'T10:00:00Z',interview:{},messages:[],status_history:[]}));
 await page.route('**/employment/applications/*',r=>r.fulfill({json:{applications}}));
 await page.route('**/personal/candidate/?*',r=>r.fulfill({json:{metadata:meta,profiles:[{reference:'CND_complete',type:'professional',archived:false,version:'1',visibility:'private',values:{city:'Ville du profil'}}],progress:[{public_ref:'DRAFT_same',profile_type:'occasional_work',state:'active',revision:1,values:{city:'Ville du brouillon'}}]}}));
 await page.goto(overview);
 await expect(page.locator('.search-counts strong')).toHaveCount(6);
 await expect(page.locator('.search-counts strong').nth(0)).toHaveText('5');
 await expect(page.locator('.search-counts strong').nth(1)).toHaveText('4');
 await expect(page.locator('.search-counts [data-counter=following] strong')).toHaveText('5');
 await expect(page.locator('.search-panel header a')).toHaveCount(3);
 for(const selector of ['article.search-row','.saved-preview','.followed-preview'])await expect(page.locator('.search-panel').locator(selector)).toHaveCount(3);
 await expect(page.locator('.search-panel').filter({has:page.locator('article.search-row')}).locator('article').first()).toContainText('Poste 3');
 await expect(page.locator('.search-panel').filter({has:page.locator('article.search-row')}).locator('article a').first()).toHaveAttribute('href','/fr/shida/mes-candidatures/APP_3');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const [section,total] of [['saved',5],['applications',4],['following',5]] as const){
  await page.goto(overview);await page.locator(`.search-panel header a[href$="section=${section}"]`).click();
  await expect(page).toHaveURL(new RegExp('section='+section+'$'));
  if(section==='applications')await expect(page.locator('a[href*="APP_"]')).toHaveCount(total);
  else await expect(page.locator('.candidate-application-list article')).toHaveCount(total);
 }
 for(const [label,ref,city] of [['Mon profil professionnel','CND_complete','Ville du profil'],['Mon profil occasionnel','DRAFT_same','Ville du brouillon']]){
  await page.goto(overview);await page.getByRole('link',{name:label}).click();await expect(page).toHaveURL(new RegExp('record='+ref+'$'));
  if(ref==='CND_complete')await expect(page.locator('input[value="'+city+'"]')).toBeVisible();
  else await expect(page.locator('.occ-wizard').getByRole('combobox',{name:/Ville/})).toContainText(city);
 }
});

test('creating from the overview persists only the chosen profile and only on save',async({page})=>{
 await fixture(page);
 const writes:Record<string,unknown>[]=[];
 let draft:{public_ref:string;profile_type:string;state:string;revision:number;values:Record<string,string>;return_job_ref:null}|null=null;
 await page.route('**/personal/candidate/?*',async r=>{
  if(r.request().method()==='GET')return r.fulfill({json:{profiles:[],metadata:meta,progress:draft?[draft]:[]}});
  const body=r.request().postDataJSON();writes.push(body);
  if(body.action==='start')draft={public_ref:'DRAFT_new',profile_type:body.profile_type,revision:1,values:{},state:'active',return_job_ref:null};
  else if(body.action==='save'&&draft)draft={...draft,values:body.values,revision:2};
  return r.fulfill({json:draft});
 });
 await page.goto(overview);
 await page.getByRole('link',{name:/Mon profil occasionnel.*Créer mon profil/}).click();
 const city=page.locator('.occ-wizard').getByRole('combobox',{name:/Ville/});
 await city.click();await page.getByRole('option',{name:'Kisangani',exact:true}).click();expect(writes).toEqual([]);
 await page.getByRole('button',{name:candidateCopy.fr.save,exact:true}).click();
 await expect(page.locator('.candidate-draft-card')).toHaveCount(1);
 expect(writes.map(x=>x.action)).toEqual(['start','save']);expect(writes[0].profile_type).toBe('occasional_work');
 expect(writes[1]).toMatchObject({public_ref:'DRAFT_new',revision:1});expect(JSON.parse((writes[1].values as {occasional_answers:string}).occasional_answers).city).toBe('Kisangani');
 await page.goto(overview);await page.getByRole('link',{name:/Mon profil occasionnel.*Brouillon enregistré.*Compléter mon profil/}).click();
 await expect(city).toContainText('Kisangani');
});

for(const width of [390,1440])test('saved list removal is recoverable and synchronized '+width,async({page},info)=>{
 await page.setViewportSize({width,height:900});await fixture(page,{initialSaved:true});
 let fail=true;
 await page.route('**/relations/REL_*/**',r=>fail?r.fulfill({json:{},status:503}):r.fallback());
 const url=overview.replace('section=overview','section=saved');
 await page.goto(url);await expect(page.locator('.workspace-heading')).toHaveText('1 offre enregistrée');
 await expect(page.getByText('SERVTEC · Kinshasa')).toBeVisible();
 await page.screenshot({path:info.outputPath('saved-'+width+'.png'),fullPage:true});
 await page.locator('.saved-offer-remove').click();
 const dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'Retirer de ma liste'}).click();
 await expect(dialog.getByRole('alert')).toBeVisible();await expect(page.locator('.workspace-heading')).toHaveText('1 offre enregistrée');
 fail=false;await dialog.getByRole('button',{name:'Réessayer'}).click();await expect(page.locator('.workspace-heading')).toHaveText('0 offre enregistrée');
 await expect(page.getByRole('status')).toContainText('Offre retirée de votre liste.');
 await expect(page.getByText('Aucune offre enregistrée pour le moment.')).toBeVisible();
 await page.getByRole('button',{name:'Annuler'}).click();await expect(page.locator('.workspace-heading')).toHaveText('1 offre enregistrée');
 await expect(page.locator('.saved-offer-link')).toHaveCount(1);
 await page.locator('.saved-offer-remove').click();await page.getByRole('dialog').getByRole('button',{name:'Retirer de ma liste'}).click();
 await page.goto(overview);await expect(page.locator('.search-counts strong').first()).toHaveText('0');
 await page.goto('/fr/shida/emplois/JOB_fixture');await expect(page.getByRole('button',{name:jobSearchCopy.fr.save,exact:true})).toHaveAttribute('aria-pressed','false');
 await page.route('**/job-search/saved/?*',r=>r.fulfill({json:{items:[{relation_ref:'REL_x',kind:'job',available:false,reference:null},{relation_ref:'REL_y',kind:'job',available:true,reference:'JOB_closed',status:'closed',name:'Un titre très long '.repeat(9),origin:'direct'}],total:2,page:1,has_more:false}}));
 await page.goto(url);await expect(page.locator('.workspace-heading')).toHaveText('2 offres enregistrées');
 await expect(page.getByText('Offre indisponible')).toBeVisible();await expect(page.getByText('Clôturée')).toBeVisible();
 await expect(page.locator('.saved-offer-link')).toHaveCount(1);await expect(page.locator('.workspace-record-actions button')).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const width of [390,1440])test('application counts, empty next steps and recorded interviews '+width,async({page},info)=>{
 await page.setViewportSize({width,height:900});await fixture(page);
 const url=overview.replace('section=overview','section=applications');
 let n=0,available=true,mode=0,failed=true;
 await page.route('**/job-search/saved/?*',r=>r.fulfill({json:{total:n,items:n?[{relation_ref:'REL_saved',name:'Emploi',available,reference:available?'JOB_fixture':null,kind:'job'}]:[],page:1,has_more:false}}));
 await page.route('**/employment/applications/*',r=>r.fulfill({status:failed?503:200,json:{applications:Array.from({length:mode},(_,i)=>({reference:'APP_'+i,job_title:'Travail '+i,employer_name:'Bureau Central',submission_source:['whatsapp','web',undefined][i],communication_channel:'whatsapp',job_location:'Gombe',status:['interview_confirmed','under_review','interview_confirmed'][i],created_at:'2026-10-05T12:00:00Z',interview:i===0?{date:'2099-12-01',time:'10:00'}:{},messages:[],status_history:[]}))}}));
 await page.goto(url);await expect(page.getByRole('alert')).toBeVisible();await expect(page.locator('.workspace-heading')).toHaveText('Mes candidatures');
 failed=false;await page.getByRole('button',{name:'Réessayer'}).click();await expect(page.locator('.workspace-heading')).toHaveText('Mes candidatures');
 await expect(page.getByText(applicationsCopy.fr.empty)).toBeVisible();await expect(page.locator('.applications-empty').getByRole('link',{name:jobSearchCopy.fr.browse,exact:true})).toHaveAttribute('href','/fr/shida/emplois');
 await expect(page.getByText(applicationsCopy.fr.detailsEmpty)).toBeVisible();
 await expect(page.getByRole('link',{name:jobSearchCopy.fr.browse,exact:true})).toHaveCount(1);
 const reject=page.getByRole('button',{name:'Tout refuser'});
 if(await reject.isVisible())await reject.click();
 for(const [total,access,single] of [[1,true,true],[2,true,false],[1,false,false]] as const){
  n=total;available=access;await page.reload();const link=page.getByRole('link',{name:applicationsCopy.fr.many});await expect(link).toHaveAttribute('href','/fr/shida/space?view=job-search&section=saved');
  if(single)await page.screenshot({path:info.outputPath('applications-empty-'+width+'.png'),fullPage:true});
 }
 for(const total of [1,3]){
  mode=total;await page.goto(url);await expect(page.locator('.workspace-heading')).toHaveText(`${total} ${total===1?'candidature':'candidatures'}`);await expect(page.locator('.workspace-app-list article')).toHaveCount(total);
  const rows=page.locator('.workspace-app-list article');
  await expect(rows.first().locator('.app-tile')).toHaveText('BC');
  await expect(rows.first()).toContainText('WhatsApp');
  if(total===3){
   await expect(rows.nth(1)).toContainText('SHIDA Web');
   await expect(rows.nth(2)).not.toContainText(/WhatsApp|SHIDA Web/);
  }
  await expect(page.getByRole('link',{name:'Voir l’entretien'})).toHaveAttribute('href','/fr/shida/mes-candidatures/APP_0#interview');
  if(total===3){await expect(page.getByText('En cours d’examen')).toBeVisible();await expect(page.getByRole('link',{name:'Voir ma candidature'})).toHaveCount(2);await page.screenshot({path:info.outputPath('applications-'+width+'.png'),fullPage:true});}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.goto(overview);await expect(page.locator('.search-counts strong').nth(1)).toHaveText(String(total));
 }
});

for(const width of [390,1440])test('followed organizations stay in SHIDA and synchronize '+width,async({page},info)=>{
 await page.setViewportSize({width,height:900});const f=await fixture(page,{directory:true});
 const url=overview.replace('section=overview','section=following'),job='/fr/shida/emplois/JOB_fixture';
 await page.goto(job);await page.getByRole('button',{name:jobSearchCopy.fr.follow,exact:true}).click();
 await expect(page).toHaveURL(/section=following$/);
 await expect(page.locator('.workspace-heading')).toHaveText('1 entreprise suivie');await expect(page.getByText('Profil créé par SHIDA')).toBeVisible();
 await expect.poll(()=>page.locator('.search-tabs [aria-current=page]').evaluate(a=>a.getBoundingClientRect().right<=a.parentElement!.getBoundingClientRect().right+1)).toBe(true);
 const profile='/fr/shida/organisations/DIR_fixture?from=jobs';
 await expect(page.getByRole('link',{name:'1 offre ouverte'})).toHaveAttribute('href',profile+'#vacancies');
 await expect(page.locator('.followed-companies .followed-company-link')).toHaveAttribute('href',profile);
 await page.screenshot({path:info.outputPath('following-'+width+'.png'),fullPage:true});
 await page.locator('.followed-companies .followed-company-link').click();await expect(page).toHaveURL(url=>url.pathname.replace(/\/$/,'')+url.search===profile);
 await page.goto(url);await expect(page.locator('.followed-companies .workspace-record')).toBeVisible();
 let fail=true;await page.route('**/relations/REL_*/**',r=>fail?r.fulfill({status:503,json:{}}):r.fallback());
 await page.locator('.followed-companies .record-actions summary').click();await page.getByRole('button',{name:'Ne plus suivre'}).click();const dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'Ne plus suivre'}).click();
 await expect(dialog.getByRole('alert')).toBeVisible();await expect(page.locator('.workspace-heading')).toHaveText('1 entreprise suivie');
 fail=false;await dialog.getByRole('button',{name:'Réessayer'}).click();
 await expect(page.getByText('Vous ne suivez plus SERVTEC.')).toBeVisible();await expect(page.getByText('Vous ne suivez encore aucune entreprise.')).toBeVisible();
 await expect(page.locator('.workspace-heading')).toHaveText('0 entreprise suivie');
 await page.goto(overview);await expect(page.locator('.search-counts [data-counter=following] strong')).toHaveText('0');
 await page.goto(job);await expect(page.getByRole('button',{name:jobSearchCopy.fr.follow,exact:true})).toHaveAttribute('aria-pressed','false');
 expect(f.writes.map(x=>x.body)).toEqual([{action:'follow',enabled:true},null]);
 await page.route('**/job-search/following/?*',r=>r.fulfill({json:{total:2,page:1,has_more:false,items:[0,4].map((n,i)=>({available:true,kind:'company',reference:'BUS_'+i,relation_ref:'relation'+i,name:'Bureau '+i,open_job_count:n,management_status:'managed'}))}}));
 await page.goto(url);await expect(page.getByText('Aucune offre ouverte',{exact:true})).toBeVisible();await expect(page.getByText('Géré par l’organisation',{exact:true})).toHaveCount(2);
 await expect(page.getByRole('link',{name:'4 offres ouvertes'})).toHaveAttribute('href','/fr/shida/organisations/BUS_1?from=jobs&view=jobs#vacancies');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const width of [320,390,1440])test('profile descriptions and Web alert controls '+width,async({page},info)=>{
 await page.setViewportSize({width,height:940});await fixture(page,{initialFollowing:true,directory:true});
 const profileUrl=overview.replace('section=overview','section=profiles'),alerts=overview.replace('section=overview','section=alerts');
 const started:string[]=[];
 await page.route('**/personal/candidate/?*',r=>{
 if(r.request().method()==='GET')return r.fulfill({json:{profiles:[],progress:[],metadata:meta}});
 const type=r.request().postDataJSON().profile_type;started.push(type);return r.fulfill({json:{public_ref:'DRAFT_example',profile_type:type,state:'active',revision:1,values:{},return_job_ref:null}});
 });
 for(const [type,help] of [['professional','Pour travailler dans une entreprise.'],['occasional_work','Pour travailler chez un particulier : ménage, garde d’enfants, conduite…']]){
 await page.goto(profileUrl);await expect(page.locator('.search-tabs [data-key="profiles"]')).toHaveAttribute('aria-current','page');await expect(page.getByRole('heading',{name:'Mes profils',exact:true})).toHaveCount(0);
 const card=page.locator('.candidate-profile-panel').filter({hasText:help});await expect(card).toContainText(help);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(type==='professional')await page.screenshot({path:info.outputPath('profiles-'+width+'.png'),fullPage:true});
 await card.getByRole('button',{name:workspaceCopy.fr.start}).click();await expect(page.locator('.candidate-form')).toBeVisible();expect(started.at(-1)).toBe(type);
 }
 await page.goto(alerts);await expect(page.getByText('Les alertes d’offres apparaissent sur SHIDA.',{exact:false})).toBeVisible();
 await page.getByRole('button',{name:'Nouvelle alerte'}).click();
 await page.getByLabel('Nom de la recherche').fill('Comptabilité');
 await page.getByLabel('Métier ou mots clés').fill('comptable');
 await page.getByRole('button',{name:'Enregistrer',exact:true}).click();
 await expect(page.getByText('Comptabilité',{exact:true})).toBeVisible();
 await page.getByRole('switch').click();await expect(page.getByRole('switch')).toBeChecked();
 await page.reload();await expect(page.getByRole('switch')).toBeChecked();
 await page.screenshot({path:info.outputPath('alerts-'+width+'.png'),fullPage:true});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,390,768,1440]){
 test(`profile status stays independent of vacancy expiry ${locale} ${width}`,async({page})=>{
  await page.setViewportSize({width,height:900});
  const {writes}=await fixture(page,{expired:true,initialSaved:true});
  const copy=workspaceCopy[locale],t=candidateCopy[locale];
  const base=(locale==='en'?'':'/'+locale)+'/shida/space?view=job-search&section=overview';
  const record={reference:'CND_fixture',type:'professional',archived:false,visibility:'private',values:{city:'Kinshasa',availability:'Now'}};
  const draft={profile_type:'professional',public_ref:'COP_fixture',state:'expired',return_job_ref:'JOB_fixture'};
  const metadata={required:{professional:['city','availability'],occasional_work:['city']}};
  let payload:unknown={profiles:[],progress:[draft],metadata};
  await page.route('**/personal/candidate/?*',route=>route.fulfill({json:payload}));
  await page.goto(base);
  const professional=page.locator('.search-profile-row').filter({hasText:copy.company});
  await expect(professional).toContainText(copy.company,{timeout:20000});
  await expect(professional).not.toContainText(jobSearchCopy[locale].expired);
  await expect(professional).toContainText(copy.expiredDraft);
  await expect(professional).toContainText(t.recover);
  await expect(professional).toHaveAttribute('href',/record=COP_fixture/);
  await expect(page.locator('.saved-preview')).toContainText(jobSearchCopy[locale].expired);
  payload={profiles:[record],progress:[draft],metadata};
  await page.reload();
  await expect(professional).toContainText(t.private);
  await expect(professional).toHaveAttribute('href',/record=CND_fixture/);
  await expect(professional.locator('b')).toHaveAttribute('aria-label',copy.edit);
  await expect(professional).not.toContainText(jobSearchCopy[locale].expired);
  await expect(professional).toContainText(t.fields.availability+' · Now');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.route('**/job-search/saved/?*',route=>route.fulfill({json:{items:[{relation_ref:'REL_'+'1'.repeat(64),kind:'job',available:true,reference:'JOB_fixture',name:'Active job',status:'open'}],total:1}}));
  payload={profiles:[],progress:[draft,{...draft,state:'active',public_ref:'COP_active'}],metadata};
  await page.reload();
  await expect(page.locator('.saved-preview')).toContainText('Active job');
  await expect(professional).toHaveAttribute('href',/record=COP_active/);
  await expect(professional).toContainText(copy.draft);
  await expect(page.locator('.search-profile-row').filter({hasText:copy.individual}).locator('b')).toHaveAttribute('aria-label',copy.start);
  payload={profiles:[{...record,values:{city:'',availability:'Now'}}],progress:[],metadata};
  await page.reload();
  await expect(professional.locator('b')).toHaveAttribute('aria-label',copy.complete);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  payload={profiles:[{...record,values:{}}],progress:[],metadata};
  await page.reload();
  const panel=page.locator('.search-panel').filter({has:page.getByRole('heading',{name:jobSearchCopy[locale].profiles,exact:true})});
  await expect(panel.getByRole('alert')).toBeVisible();
  await expect(panel.locator('.search-profile-row')).toHaveCount(0);
  payload={profiles:[record],progress:[],metadata};
  await panel.getByRole('button').click();
  await expect(professional).toContainText(t.private);
  expect(writes).toEqual([]);
 });
}

for(const locale of ['fr','en','ln','sw'] as const)test(`application drafts resume safely after retry in ${locale}`,async({page})=>{
 await fixture(page);await page.setViewportSize({width:locale==='en'?1280:320,height:820});
 let count=0;
 await page.route('**/job-search/application-drafts/**',route=>++count===1?route.fulfill({status:503,json:{}}):route.fulfill({json:{items:[{reference:'JOB_resume',title:'Gestion administrative et comptable'}],page:1,has_more:false}}));
 const path=(locale==='en'?'':'/'+locale)+'/shida/space?view=job-search&section=';
 await page.route('**/employment/applications/*',r=>r.fulfill({json:{applications:[],total:0,has_more:false}}));
 await page.goto(path+'applications#application-drafts');
 const panel=page.locator('#application-drafts');
 await panel.getByRole('alert').getByRole('button').click();
 await expect(panel.getByRole('link')).toHaveAttribute('href',path+'apply&kind=apply&offer=JOB_resume');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await expect(page.getByText(applicationsCopy[locale].empty)).toHaveCount(0);
 await panel.getByRole('link').click();
 await expect(page).toHaveURL(new RegExp('section=apply&kind=apply&offer=JOB_resume'));
});


for(const [locale,width] of [['fr',390],['en',1440],['ln',768],['sw',375]] as const){
 test(`optional direct contact per application ${locale} ${width}`,async({page})=>{
  await page.setViewportSize({width,height:900});
  const data=await fixture(page,{direct:true});
  await page.goto(`${locale==='en'?'':'/'+locale}/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture`);
  await page.locator('.professional-apply button[type=submit]').click();
  const options=page.locator('.application-contact');
  await expect(options).toContainText('Kivu Services');
  await expect(options.getByRole('checkbox')).toHaveCount(3);
  await expect(options.locator('input:checked')).toHaveCount(0);
  if(locale==='fr'||locale==='ln')await options.getByLabel('WhatsApp').check();
  await options.scrollIntoViewIfNeeded();
  await options.screenshot({path:test.info().outputPath('contact.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.locator('.professional-apply button[type=submit]').click();
  await expect(page.locator('.professional-apply a[href$="APP_fixture"]')).toBeVisible();
  const writes=data.writes.filter(row=>row.path.endsWith('/application'));
  expect(writes).toHaveLength(1);
  if(locale==='fr'||locale==='ln')expect(writes[0].body?.direct_contact).toEqual({channels:['whatsapp'],revision:'a'.repeat(64)});
  else expect(writes[0].body).not.toHaveProperty('direct_contact');
 });
}

for(const state of ['private','expired','paused','open_to_work']){
 test(`private invitation guard for ${state} preserves independent availability`,async({page})=>{
  await fixture(page);
  const writes:unknown[]=[];
  const profile={reference:'CND_fixture',type:'professional',version:'2026-11-01T10:00:00Z',visibility:state,discovery_enabled:state!=='open_to_work',show_availability:true,allow_invitations:true,recruiter_preview:{name:'Hidden recruiter preview'}};
  await page.route('**/job-search/privacy/**',route=>{
   if(route.request().method()==='GET')return route.fulfill({json:{profiles:[profile],blocked_organizations:[]}});
   const body=route.request().postDataJSON();writes.push(body);
   return route.fulfill({json:{profile:{...profile,show_availability:false,allow_invitations:false}}});
  });
  await page.goto('/shida/space?view=job-search&section=profiles');
  const settings=page.locator('.candidate-privacy-settings');
  const invite=settings.getByRole('switch',{name:'Allow recruiter invitations'});
  await expect(invite).toBeDisabled();await expect(invite).not.toBeChecked();
  await expect(settings).not.toContainText('Hidden recruiter preview');
  await expect(settings).toContainText('Make your profile visible');
  expect(writes).toEqual([]);
  await settings.getByRole('switch',{name:'Show my availability'}).click();
  await expect(settings.getByRole('switch',{name:'Show my availability'})).not.toBeChecked();
  await expect(settings).toContainText('Preferences saved');
  expect(writes).toEqual([{show_availability:false,allow_invitations:false,expected_version:profile.version}]);
 });
}
test('candidate privacy discards mismatched responses and rechecks on return',async({page})=>{
 await fixture(page);
 let hidden=false;
 const profile={reference:'CND_fixture',type:'professional',version:'2026-11-01T10:00:00Z',visibility:'open_to_work',discovery_enabled:true,show_availability:true,allow_invitations:false,recruiter_preview:{name:'Original preview'}};
 await page.route('**/job-search/privacy/**',route=>{
  if(route.request().method()==='GET')return route.fulfill({json:{profiles:[hidden?{...profile,visibility:'private',discovery_enabled:false}:profile],blocked_organizations:[]}});
  return route.fulfill({json:{profile:{...profile,reference:'CND_other',allow_invitations:true,recruiter_preview:{name:'Other preview'}}}});
 });
 await page.goto('/shida/space?view=job-search&section=profiles');
 const settings=page.locator('.candidate-privacy-settings');
 const invite=settings.getByRole('switch',{name:'Allow recruiter invitations'});
 await invite.click();await expect(settings.getByRole('alert')).toBeVisible();
 await expect(settings).not.toContainText('Other preview');await expect(invite).not.toBeChecked();
 hidden=true;await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
 await expect(invite).toBeDisabled();await expect(settings).not.toContainText('Original preview');
});

for(const width of [375,1440])test(`visibility consent expires on profile refresh ${width}`,async({page},info)=>{
 await page.setViewportSize({width,height:900});await fixture(page);
 let version=1;
 await page.route('**/job-search/privacy/**',route=>{
  const profile={reference:'CND_fixture',type:'professional',version:String(version),visibility:'private',discovery_enabled:false,allow_invitations:false,show_availability:route.request().method()==='GET',recruiter_preview:null};
  return route.fulfill({json:route.request().method()==='GET'?{profiles:[profile],blocked_organizations:[]}:{profile}});
 });
 const writes:unknown[]=[];
 await page.route('**/personal/candidate/?*',route=>route.fulfill({json:{profiles:[{reference:'CND_fixture',type:'professional',version:String(version),archived:false,visibility:'private',values:{city:'Goma'},recruiter_preview:{name:'Preview '+version,city:'Goma',desired_titles:['Analyst']}}],progress:[],metadata:meta}}));
 await page.route('**/personal/candidate/profile/**',route=>{writes.push(route.request().postDataJSON());return route.fulfill({json:{}});});
 await page.goto('/shida/space?view=job-search&section=profiles');
 const panel=page.locator('.candidate-profile-panel').first();
 async function openReview(){
  await panel.locator('.record-actions summary').click();
  await panel.getByRole('button',{name:candidateCopy.en.visibility,exact:true}).click();
 }
 await openReview();
 const review=panel.locator('.candidate-visibility-review');
 await expect(review).toContainText('Preview 1');
 const agree=review.getByRole('checkbox');
 await expect(agree).not.toBeChecked();
 await agree.check();
 await expect(review.getByRole('button',{name:candidateCopy.en.open,exact:true})).toBeEnabled();
 await page.screenshot({path:info.outputPath('owner-preview.png'),fullPage:true});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 version++;
 await page.locator('.candidate-privacy-settings [role=switch]').first().click();
 await expect(review).toHaveCount(0);
 await openReview();await expect(review).toContainText('Preview 2');
 await expect(agree).not.toBeChecked();
 await expect(review.getByRole('button',{name:candidateCopy.en.open,exact:true})).toBeDisabled();
 expect(writes).toEqual([]);
});

test('late profile refresh cannot replace newer privacy data',async({page})=>{
 await fixture(page);
 let count=0,release!:()=>void;
 const wait=new Promise<void>(resolve=>{release=resolve;});
 await page.route('**/personal/candidate/?*',async route=>{
  const version=++count;
  if(version===2)await wait;
  await route.fulfill({json:{profiles:[{reference:'CND_fixture',type:'professional',version:String(version),archived:false,visibility:'private',values:{city:'City '+version}}],progress:[],metadata:meta}});
 });
 await page.goto('/shida/space?view=job-search&section=profiles');
 const panel=page.locator('.candidate-profile-panel').first();
 await expect(panel).toContainText('City 1');
 const availability=page.locator('.candidate-privacy-settings [role=switch]').first();
 try{
  await availability.click();await expect.poll(()=>count).toBe(2);
  await availability.click();await expect(panel).toContainText('City 3');
 }finally{release();}
 await page.waitForLoadState('networkidle');
 await expect(panel).toContainText('City 3');
 await expect(panel).not.toContainText('City 2');
});
for(const width of [390,1440])test('slow recommendations recover independently at '+width,async({page})=>{
 await page.setViewportSize({width,height:820});
 await page.clock.install();
 await fixture(page,{initialSaved:true});
 let reads=0;
 await page.route('**/job-search/recommendations/?**',route=>{
  if(++reads===1)return;
  return route.fulfill({json:{has_profile:false,recommendations:[]}});
 });
 await page.goto('/fr/shida/space?view=job-search&section=overview');
 const panel=page.locator('.candidate-recommendations');
 await expect(page.getByText('Cash Sales Manager')).toBeVisible();
 await expect(panel.getByRole('status',{name:jobSearchCopy.fr.loading})).toBeVisible();
 await page.clock.fastForward(16000);
 await expect(panel.getByRole('alert')).toBeVisible();
 await expect(page.getByText('Existing application')).toBeVisible();
 expect(reads).toBe(1);
 await panel.getByRole('button').press('Enter');
 await expect(panel.getByRole('heading')).toBeFocused();
 await expect(panel.locator('.recommendation-invite a')).toBeVisible();
 expect(reads).toBe(2);
 await expect(page.getByText('Cash Sales Manager')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
for(const width of [375,1440])test('employer initials fit saved and followed previews at '+width,async({page})=>{
 await page.setViewportSize({width,height:820});
 await fixture(page,{initialSaved:true,initialFollowing:true});
 await page.goto('/fr/shida/space?view=job-search&section=overview');
 // The isolated harness omits globals.css. Exercise its gallery-sized image default.
 await page.addStyleTag({content:'.marketplace-image-fallback{min-height:180px}'});
 for(const selector of ['.saved-preview-icon','.followed-preview .search-avatar']){
  const tile=page.locator(selector).first();
  const fallback=tile.locator('.marketplace-image-fallback');
  await expect(fallback).toHaveText(/\S/);
  expect(await fallback.evaluate(node=>{
   const range=document.createRange();
   range.selectNodeContents(node);
   const text=range.getBoundingClientRect();
   const box=node.parentElement!.getBoundingClientRect();
   return text.height>0&&text.width>0&&text.top>=box.top&&text.bottom<=box.bottom&&text.left>=box.left&&text.right<=box.right;
  })).toBe(true);
 }
});
for(const [locale,width] of [['fr',375],['en',1440],['ln',390],['sw',768]] as const){
 test('returning candidate actions '+locale+' '+width,async({page})=>{
  await page.setViewportSize({width,height:820});
  const {writes}=await fixture(page);
  let reads=0;
  let release!:()=>void;
  const pending=new Promise<void>(resolve=>{release=resolve});
  const prefix=locale==='en'?'':'/'+locale;
  const summary={saved_offers:0,applications:1,followed_employers:0,interviews:0,unread_messages:1,drafts:0,to_do:{interview_confirmations:0,incomplete_applications:0}};
  await page.route('**/job-search/summary/?*',route=>route.fulfill({json:summary}));
  await page.route('**/employment/interviews?*',async route=>{
   expect(route.request().headers()['x-shida-session']).toBe('a'.repeat(64));
   if(++reads===1)return route.fulfill({status:503,json:{}});
   await pending;
   const event={job_title:'Analyste',application_ref:'APP_next',state:'confirmed',timezone_name:'Africa/Kinshasa',starts_at:'2099-01-02T10:00:00Z'};
   return route.fulfill({json:{interviews:[{...event,starts_at:'2000-01-01T10:00:00Z',job_title:'Past'},event],has_more:false}});
  });
  await page.goto(prefix+'/shida/space?view=job-search&section=overview');
  const unread=page.locator('.job-search-todo a').first();
  await expect(unread).toHaveAttribute('href',prefix+'/shida/space?view=messages&employment=1');
  expect(reads).toBe(0);
  summary.interviews=2;
  await page.reload();
  await page.locator('.job-search-todo [role=alert] button').press('Enter');
  const panel=page.locator('.upcoming-interview');
  await expect(panel.getByRole('status')).toBeVisible();
  await expect(panel.getByRole('heading')).toBeFocused();
  release();
  const next=page.locator('.upcoming-interview a');
  await expect(next).toHaveAttribute('href',/\/APP_next$/);
  await expect(panel.getByRole('heading')).toBeFocused();
  await expect(next).toContainText('Africa/Kinshasa');
  await expect(next).not.toContainText('Past');
  expect(await next.evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('.candidate-recommendations')!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(writes).toEqual([]);
 });
}

test('application counts, empty state waits for refreshed submissions',async({page})=>{
 await fixture(page);
 let wait=false,release!:()=>void;
 const pending=new Promise<void>(resolve=>{release=resolve;});
 await page.route('**/employment/applications/*',async r=>{
  if(wait)await pending;
  return r.fulfill({json:{applications:wait?[{reference:'APP_new',job_title:'New application',employer_name:'Bureau',status:'received',interview:{},messages:[],status_history:[]}]:[]}});
 });
 await page.goto('/fr/shida/space?view=job-search&section=applications');
 await expect(page.locator('.applications-empty')).toBeVisible();
 wait=true;
 const refreshed=page.waitForResponse(response=>response.url().includes('/application-drafts'));
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await refreshed;
 await expect(page.locator('#application-drafts')).toHaveCount(0);
 await expect(page.locator('.applications-empty')).toHaveCount(0);
 release();
 await expect(page.getByText('New application')).toBeVisible();
});
for(const width of [390,1440])test('private external tracking '+width,async({page})=>{
 await page.setViewportSize({width,height:900});await fixture(page);
 let writes=0;
 await page.route('**/employment/applications/*',r=>r.fulfill({json:{applications:[]}}));
 await page.route('**/job-search/external-records/?*',r=>{
  if(r.request().method()==='GET')return r.fulfill({json:{records:[]}});
  const body=r.request().postDataJSON();writes++;
  return r.fulfill({json:{records:body.record?[{...body.record,reference:body.reference,revision:1}]:[]}});
 });
 await page.goto(overview.replace('section=overview','section=applications'));
 const decline=page.getByRole('button',{name:'Tout refuser'});
 await page.addLocatorHandler(decline,async()=>{await decline.click();});
 await page.getByRole('button',{name:'Candidatures externes',exact:true}).click();
 await page.getByRole('button',{name:'Ajouter une candidature externe'}).click();
 expect(writes).toBe(0);
 await page.locator('input[name=title]').fill('Analyste');
 await page.locator('input[name=organization]').fill('Demo');
 await page.locator('input[name=applied_on]').fill('2026-10-10');
 await page.locator('textarea[name=notes]').fill('Note privée');
 await page.locator('form').filter({has:page.locator('input[name=applied_on]')}).getByRole('button',{name:'Enregistrer'}).click();
 await expect(page.getByText('Analyste · Demo')).toBeVisible();
 expect(writes).toBe(1);
 await expect(page.getByText('Note privée')).toHaveCount(0);
 await page.getByRole('button',{name:'Supprimer',exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Supprimer'}).click();
 await expect(page.getByText('Aucune candidature externe enregistrée.')).toBeVisible();
 expect(writes).toBe(2);
 await page.route('**/public-jobs/job-demo/full/?*',route=>route.fulfill({json:{item:{origin:'external',title:'Test emploi',employer:{name:'Demo'},external_source:{canonical_url:'https://example.org/job'}}}}));
 await page.goto(overview);
 await page.goto(overview.replace('section=overview','section=applications')+'#external=job-demo');
 await expect(page.locator('input[name=title]')).toHaveValue('Test emploi');
 await expect(page.locator('input[name=organization]')).toHaveValue('Demo');
 await expect(page.locator('input[name=job_url]')).toHaveValue('https://example.org/job');
 expect(writes).toBe(2);
});

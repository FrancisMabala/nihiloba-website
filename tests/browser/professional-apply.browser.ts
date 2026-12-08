import {test,expect} from '@playwright/test';
import {professionalApplicationCopy} from '../../app/lib/professional-application-copy';

for(const [locale,width] of ([...(['fr','en','ln','sw'] as const).map(locale=>[locale,320] as const),['fr',1440] as const])){
 test(`professional apply in full Website ${locale} ${width}`,async({page})=>{
  const c=professionalApplicationCopy[locale];let application:string|null=null;const writes:unknown[]=[];
  await page.route('**/api/shida/employment/session/**',route=>route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Synthetic candidate'}}}));
  await page.route('**/api/shida/personal/job-search/jobs/JOB_fixture/application/**',route=>{
   if(route.request().method()==='POST'){const body=route.request().postDataJSON();expect(body).toMatchObject({profile_ref:'CND_fixture',expected_job_revision:'revision-1',confirmed:true});writes.push(body);application='APP_fixture';return route.fulfill({json:{application:{reference:application,status:'received'},replayed:false}});}
   return route.fulfill({json:{job:{reference:'JOB_fixture',title:'Accountant',revision:'revision-1',status:'open'},profiles:[{reference:'CND_fixture',name:'Candidate synthetic'}],application:application?{reference:application,status:'received'}:null}});
  });
  await page.route('**/api/notifications/**',route=>route.fulfill({json:{unread_count:0,items:[],next_cursor:null}}));
  await page.setViewportSize({width,height:width===320?720:960});
  const prefix=locale==='en'?'':`/${locale}`;
  await page.goto(`${prefix}/shida/space?view=job-search&section=apply&kind=apply&offer=JOB_fixture`);
  if(locale==='fr'){const reject=page.getByRole('button',{name:'Tout refuser'});await reject.waitFor({state:'visible',timeout:5000});await reject.click();}
  await expect(page.getByRole('heading',{name:c.title,exact:true})).toBeVisible();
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

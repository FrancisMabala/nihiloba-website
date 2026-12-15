import {test,expect} from '@playwright/test';

const application={reference:'APP_candidate-safe',job_title:'Programme Officer',employer_name:'Community Foundation',status:'interview_proposed',created_at:'2026-12-01T10:00:00Z',interview:{date:null,time:null,location:null,notes:null,meeting_link:null},status_history:[],messages:[]};
const proposed={reference:'INT_safe',revision:1,state:'proposed',application_ref:application.reference,starts_at:'2099-12-10T10:00:00Z',ends_at:'2099-12-10T10:30:00Z',timezone_name:'Africa/Kinshasa',mode:'video',title:'Programme interview',location:null,meeting_link:'https://teams.live.com/meet/123456789',instructions:'Bring your portfolio',candidate_availability:null,group_interview:true,can_respond:true,allowed_actions:['confirm','decline','request_reschedule']};

for(const [locale,width] of (['fr','en','ln','sw'] as const).flatMap(locale=>[320,1440].map(width=>[locale,width] as const))){
  test(`candidate interview ${locale} ${width}`,async({page})=>{
    let interview: typeof proposed & {confirmation_required?: boolean}={...proposed};
    await page.route('**/api/shida/employment/**',route=>{
      const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
      const reply=(json:unknown,status=200)=>route.fulfill({json,status});
      if(path.endsWith('/session'))return reply({user:{display_name:'Candidate',account_type:'personal'}});
      if(path.endsWith('/interview/commands')){const body=route.request().postDataJSON();expect(body.action).toBe('confirm');interview={...interview,state:'confirmed',revision:2};return reply(interview);}
      if(path.endsWith('/interview'))return reply(interview);
      if(path.endsWith('/APP_candidate-safe'))return reply({application});
      return reply({error:{code:'not_found'}},404);
    });
    await page.setViewportSize({width,height:width===320?720:960});
    await page.goto(`${locale==='fr'?'/fr':locale==='en'?'':`/${locale}`}/shida/${locale==='fr'?'mes-candidatures':'my-applications'}/APP_candidate-safe`);
    if(locale==='fr'&&await page.getByRole('button',{name:'Tout refuser'}).isVisible())await page.getByRole('button',{name:'Tout refuser'}).click();
    const panel=page.locator('#interview');
    await expect(panel).toContainText('Programme interview');
    await expect(panel.getByRole('note')).toContainText(locale==='fr'?'Entretien de groupe':locale==='en'?'Group interview':locale==='ln'?'Entretien ya etuluku':'Mahojiano ya kikundi');
    await expect(panel.getByRole('link')).toHaveAttribute('href','https://teams.live.com/meet/123456789');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    if(locale==='fr'&&(width===320||width===1440))await page.screenshot({path:`test-results/candidate-interview/${locale}-${width}.png`,fullPage:true,animations:'disabled'});
    await panel.getByRole('button',{name:locale==='fr'?'Confirmer':locale==='en'?'Confirm':locale==='ln'?'Ndima':'Thibitisha'}).click();
    await expect(panel).toContainText(locale==='fr'?'Confirmé':locale==='en'?'Confirmed':locale==='ln'?'Endimami':'Yamethibitishwa');
    interview={...proposed,confirmation_required:false,allowed_actions:['decline','request_reschedule']};
    await page.reload();
    const scheduled={fr:'Planifié',en:'Scheduled',ln:'Ebongisami',sw:'Yamepangwa'};
    await expect(panel.locator('.candidate-status')).toHaveText(scheduled[locale]);
    await expect(panel.getByRole('button',{name:locale==='fr'?'Confirmer':locale==='en'?'Confirm':locale==='ln'?'Ndima':'Thibitisha'})).toHaveCount(0);
  });
}

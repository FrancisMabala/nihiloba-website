import {intakeDesignText} from '../../app/lib/restaurant-intake-design-copy';
import {reservationDesignText} from '../../app/lib/restaurant-reservation-design-copy';
import {refinementCopy} from '../../app/lib/restaurant-refinement-copy';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const evidence=process.env.RESTAURANT_EVIDENCE_DIR??fsEvidence();
function fsEvidence(){ return join(tmpdir(), 'shida-settings-'+Date.now()); }
import {receivingCopy} from '../../app/lib/restaurant-receiving';
import {test,expect,type Page} from '@playwright/test';
import {fixture} from './restaurant-c1e-fixture';
import {settingsCopy} from '../../app/lib/restaurant-settings-copy';
import {workText} from '../../app/lib/restaurant-work-copy';
import {discardChangesCopy} from '../../app/components/shida/discard-changes';
const reservationLabel=(key:'resume'|'pause')=>reservationDesignText('en',key);

async function seed(page:Page,kind='malewa',paid=true) {
 await page.clock.setFixedTime(new Date('2026-10-16T08:00:00Z')); const base=await fixture(page);
 Object.assign(base.establishment,{status:'active'});Object.assign(base.establishment.profile,{service_modes:kind==='malewa'?'':'eat_there',food_business_type:kind});
 const state={enabled:false,revision:1,stale:false,uncertain:false,failRead:false,failCapabilities:false,pickupBlocked:false,resFail:false,requirements:kind==='malewa'?['seated']:[] as string[],reservation:false,resRevision:0,resStale:false,resUncertain:false,writes:[] as string[]};
 const committed=new Map<string,string>();
 await page.route('**/RST_fixture/**',async route=>{
  const p=new URL(route.request().url()).pathname.replace(/\/$/,'');
  const reply=(json:unknown,status=200)=>route.fulfill({json,status});
  if(p.endsWith('/service/daily/summary'))return reply({currencies:{CDF:{recorded_net:'0',balance_due:'0'},USD:{recorded_net:'0',balance_due:'0'}}});
  if(p.endsWith('/reservations/pending')||p.endsWith('/reservations/calendar'))return reply({items:[],total:0,has_more:false});
  if(p.endsWith('/visits')||p.endsWith('/groups')||p.endsWith('/reservations')||p.endsWith('/inventory'))return reply({items:[],total:0,has_more:false});
  if(p.endsWith('/capabilities'))return state.failCapabilities?reply({},503):reply({capabilities:['restaurant.reservations',...(paid?['restaurant.pos']:[])].map(capability=>({capability,available:true}))});
  if(p.endsWith('/hours'))return reply({revision:'hours-1',result:{schedule:{windows:[{weekday:3,start:'08:00',end:'20:00'}]},exceptional_closures:[],status:'open',confirmed_at:'2026-10-15T08:00:00Z',timezone_name:'Africa/Kinshasa'}});
  if(p.endsWith('/service/payment-methods'))return reply({items:[{method_ref:'cash',label:'Cash CDF',enabled:true,currencies:['CDF']},{method_ref:'mobile',label:'Mobile USD',enabled:false,currencies:['USD']}]});
  if(p.endsWith('/guest-auto-accept'))return reply({enabled:false,revision:'auto-1'});
  if(p.endsWith('/order-configuration')){
   const pickup={available:state.enabled&&!state.pickupBlocked,reasons:state.pickupBlocked?['hours']:[]};
   return state.failRead?reply({},503):reply({revision:String(state.revision),intake_released:true,receiving:{evaluated_at:'2026-10-16T08:00:00Z',pickup:{web:pickup,whatsapp:pickup,activation_blockers:pickup.reasons},delivery:{web:{available:false,reasons:[]},whatsapp:{available:false,reasons:[]},activation_blockers:[]}},pickup:{enabled:state.enabled,windows:[{starts_at:'2026-10-16T09:00:00+00:00',ends_at:'2026-10-16T12:00:00+00:00'}]},delivery:null});
  }
  if(p.endsWith('/pickup-intake')){
   state.writes.push(route.request().postData()!);
   if(state.stale){state.stale=false;state.revision++;return reply({detail:'restaurant_stale'},409);}
   const body=route.request().postDataJSON();
   if(committed.has(body.operation_key))return reply({enabled:state.enabled});
   state.enabled=body.enabled;state.revision++;committed.set(body.operation_key,route.request().postData()!);
   if(state.uncertain){state.uncertain=false;return route.abort();}
   return reply({enabled:state.enabled});
  }
  if(p.endsWith('/reservations/workspace')){
   if(state.resFail)return reply({},503);
   const request={reservation_ref:'RRS_existing',state:'pending',starts_at:'2026-10-17T10:00:00Z',response_deadline:'2026-10-17T08:00:00Z',party_size:2,guest_name:'Existing guest',revision:1};
   if(new URL(route.request().url()).searchParams.get('scope')!=='overview')return reply({items:[request],total:1,page:1,page_size:20,has_more:false,as_of:'2026-10-16T08:00:00Z',timezone_name:'Africa/Kinshasa'});
   return reply({counts:{pending:1,upcoming:0,history:0},today:[],local_today:'2026-10-16',timezone_name:'Africa/Kinshasa',as_of:'2026-10-16T08:00:00Z',setting:{enabled:state.reservation,available:state.reservation&&!state.requirements.length,revision:state.resRevision,requirements:state.requirements,can_configure:true,paused:!state.reservation&&!state.requirements.length}});
  }
  if(p.endsWith('/reservations/setting')){
   if(route.request().method()==='PUT'){
    const body=route.request().postDataJSON();state.writes.push(route.request().postData()!);
    if(state.resStale){state.resStale=false;state.resRevision++;return reply({detail:'restaurant_stale'},409);}
    if(!committed.has(body.operation_key)){state.reservation=body.enabled;state.resRevision++;committed.set(body.operation_key,route.request().postData()!);}
    if(state.resUncertain){state.resUncertain=false;return route.abort();}
   }
   return reply({enabled:state.reservation,available:state.reservation&&kind!=='malewa',revision:state.resRevision});
  }
  return route.fallback();
 });
 return state;
}
async function open(page:Page,locale:keyof typeof settingsCopy='en'){
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/seller/restaurants?establishment=RST_fixture&tab=settings`);await expect(page.locator('.rst-settings')).toBeVisible();const notice=page.locator('.website-statistics-notice .website-statistics-close');if(await notice.isVisible())await notice.click();await page.locator('.rst-settings-reservation').getByRole('button',{name:refinementCopy[locale].configure,exact:true}).click();
}
for(const locale of ['en','fr','ln','sw'] as const)for(const width of [360,820,1440])test(`Settings ${locale} ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await seed(page,width===360?'malewa':width===820?'fast_food':'cafe');await open(page,locale);
 const c=settingsCopy[locale],root=page.locator('.rst-settings');await expect(page.locator('.rst-local-tabs').getByRole('button',{name:c.payments,exact:true})).toBeVisible();
 await expect(root.getByRole('heading',{name:settingsCopy[locale].reservations,exact:true})).toBeVisible();await expect(root.getByText(reservationDesignText(locale,'kept'),{exact:false})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await expect(root.locator('.rst-settings-reservation').getByText(c.saved+' · '+c.off,{exact:true})).toBeVisible();
 await page.evaluate(()=>{window.scrollTo({top:0,behavior:'instant'});(document.activeElement as HTMLElement)?.blur();});
 await page.screenshot({path:join(evidence,`settings-${locale}-${width}.png`),fullPage:true});
});
for(const width of [360,820,1440])test(`intake save reload stale recovery exact retry offline ${width}`,async({page,context})=>{
 await page.setViewportSize({width,height:1000});const state=await seed(page,'restaurant');await open(page);
 const form=page.locator('.rst-settings .rst-intake'),pickup=form.locator('[data-service=pickup]'),d=(key:Parameters<typeof intakeDesignText>[1])=>intakeDesignText('en',key);
 await expect(pickup.getByText(d('paused'),{exact:true})).toBeVisible();await pickup.getByRole('button',{name:d('resume'),exact:true}).click();await expect(pickup.getByText(d('ready'),{exact:true})).toBeVisible();expect(state.enabled).toBe(true);
 await open(page);await expect(pickup.getByText(d('ready'),{exact:true})).toBeVisible();state.stale=true;await pickup.getByRole('button',{name:d('pause'),exact:true}).click();await expect(pickup.getByRole('button',{name:d('pause'),exact:true})).toBeDisabled();await form.locator('header').getByRole('button').click();await expect(pickup.getByRole('button',{name:d('pause'),exact:true})).toBeEnabled();
 state.uncertain=true;await pickup.getByRole('button',{name:d('pause'),exact:true}).click();await expect(form.getByRole('button',{name:workText('en','retry'),exact:true})).toBeEnabled();const original=state.writes.at(-1);await form.getByRole('button',{name:workText('en','retry'),exact:true}).click();await expect(pickup.getByText(d('paused'),{exact:true})).toBeVisible();expect(state.writes.at(-1)).toBe(original);
 await context.setOffline(true);await expect(pickup.getByRole('button',{name:d('resume'),exact:true})).toBeDisabled();await context.setOffline(false);await form.locator('header').getByRole('button').click();await expect(pickup.getByRole('button',{name:d('resume'),exact:true})).toBeEnabled();
});
test('reservation requests require confirmation and show saved authority after reload',async({page})=>{
 const state=await seed(page,'restaurant');await open(page);const scope=page.locator('.rst-settings-reservation'),c=settingsCopy.en;
 await scope.getByRole('button',{name:reservationLabel('resume'),exact:true}).click();expect(state.reservation).toBe(false);await scope.getByRole('button',{name:c.cancel,exact:true}).click();expect(state.reservation).toBe(false);
 await scope.getByRole('button',{name:reservationLabel('resume'),exact:true}).click();await scope.getByRole('button',{name:c.confirm,exact:true}).click();await expect(scope.getByText('Saved · Enabled',{exact:true})).toBeVisible();await open(page);await expect(scope.getByText('Saved · Enabled',{exact:true})).toBeVisible();
 await scope.getByRole('button',{name:reservationLabel('pause'),exact:true}).click();await scope.getByRole('button',{name:c.confirm,exact:true}).click();await expect(scope.getByText('Saved · Disabled',{exact:true})).toBeVisible();
});
test('free Malewa retains explicit service and payment requirements',async({page})=>{
 await seed(page,'malewa',false);await open(page);await expect(page.locator('.rst-local-tabs').getByRole('button',{name:settingsCopy.en.payments})).toHaveCount(0);await expect(page.locator('.rst-settings-reservation').getByRole('button',{name:reservationDesignText('en','seated')})).toBeVisible();await expect(page.locator('.rst-settings-reservation').getByRole('button',{name:reservationLabel('resume')})).toBeDisabled();
});
test('paid establishment opens the dedicated payment editor from settings',async({page})=>{
 await seed(page,'restaurant');await open(page,'fr');
 await page.locator('.rst-local-tabs').getByRole('button',{name:settingsCopy.fr.payments,exact:true}).click();
 const editor=page.locator('.rst-money');
 await expect(editor.getByRole('option',{name:'Cash CDF'})).toBeAttached();
 await expect(editor.getByRole('option',{name:'Mobile USD'})).toBeAttached();
 await expect(page.getByText(settingsCopy.fr.paymentHelp,{exact:true})).toBeVisible();
 await expect(page.locator('.rst-settings')).toHaveCount(0);
});
test('reservation stale recovery, uncertain replay and Settings refresh preserve pending work',async({page})=>{
 const state=await seed(page,'restaurant');await open(page);const scope=page.locator('.rst-settings-reservation'),c=settingsCopy.en;
 state.resStale=true;
 await scope.getByRole('button',{name:reservationLabel('resume'),exact:true}).click();await scope.getByRole('button',{name:c.confirm,exact:true}).click();
 await expect(scope.getByRole('button',{name:workText('en','retry'),exact:true})).toBeDisabled();
 await scope.getByRole('button',{name:c.refresh,exact:true}).click();await expect(scope.getByText('Saved · Disabled',{exact:true})).toBeVisible();
 state.resUncertain=true;await scope.getByRole('button',{name:reservationLabel('resume'),exact:true}).click();await scope.getByRole('button',{name:c.confirm,exact:true}).click();
 await expect(scope.getByText('Saved · Disabled',{exact:true})).toBeVisible();const original=state.writes.at(-1);
 await expect(scope.getByRole('button',{name:c.refresh,exact:true})).toBeDisabled();
 await expect(scope.getByRole('button',{name:workText('en','retry'),exact:true})).toBeEnabled();await scope.getByRole('button',{name:workText('en','retry'),exact:true}).click();await expect(scope.getByText('Saved · Enabled',{exact:true})).toBeVisible();expect(state.writes.at(-1)).toBe(original);
});
test('failed reread leaves saved state unconfirmed until refresh',async({page})=>{
 const state=await seed(page);await open(page);const form=page.locator('.rst-settings .rst-intake');
 await form.getByRole('button',{name:intakeDesignText('en','editHours'),exact:true}).click();await form.getByRole('checkbox',{name:receivingCopy.en.enable,exact:true}).check();await form.getByRole('button',{name:receivingCopy.en.reviewPickup,exact:true}).click();state.failRead=true;await form.getByRole('button',{name:receivingCopy.en.confirm,exact:true}).click();
 await expect(form.getByText(intakeDesignText('en','error'),{exact:true})).toBeVisible();await expect(form.getByRole('button',{name:receivingCopy.en.reviewPickup,exact:true})).toBeDisabled();state.failRead=false;await form.locator('header').getByRole('button').click();await expect(form.locator('[data-service=pickup]')).toContainText(intakeDesignText('en','ready'));
});
test('lost exact-establishment access removes Settings',async({page})=>{
 await seed(page);await page.route('**/RST_fixture/reservations/workspace**',route=>route.fulfill({status:403,json:{detail:'restaurant_unavailable'}}));
 await page.goto('/shida/seller/restaurants?establishment=RST_fixture&tab=settings');
 await expect(page.locator('.rst-settings')).toHaveCount(0);await expect(page.locator('.rst [role=alert]')).toBeVisible();
});
test('unconfirmed hours and closed rollout gate cannot be opened by business label',async({page})=>{
 const state=await seed(page,'restaurant');state.requirements=['hours'];
 const closed={web:{available:false,reasons:['release']},whatsapp:{available:false,reasons:['release']},activation_blockers:['release']};
 await page.route('**/RST_fixture/order-configuration**',route=>route.fulfill({json:{revision:'1',intake_released:false,pickup:null,delivery:null,receiving:{evaluated_at:'2026-10-16T08:00:00Z',pickup:closed,delivery:closed}}}));
 await open(page);await expect(page.locator('.rst-settings-reservation').getByRole('button',{name:reservationLabel('resume'),exact:true})).toBeDisabled();await expect(page.locator('.rst-settings-reservation').getByRole('button',{name:reservationDesignText('en','hours')})).toBeVisible();await expect(page.locator('.rst-intake [data-service=pickup]')).toContainText(intakeDesignText('en','blocked'));expect(state.writes).toHaveLength(0);
});


test('calendar configuration opens only the reservation editor and returns to existing requests',async({page})=>{
 const state=await seed(page,'restaurant');
 await page.goto('/shida/seller/restaurants?establishment=RST_fixture&tab=reservations');
 const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();
 const calendar=page.locator('.rst-reservations');
 await expect(calendar.getByText('Existing guest')).toBeVisible();
 await calendar.getByRole('button',{name:reservationDesignText('en','configure'),exact:true}).click();
 const panel=page.locator('.rst-settings-reservation');
 await expect(panel.getByRole('heading')).toBeFocused();
 await expect(page.locator('.rst-intake')).toHaveCount(0);
 await panel.getByRole('button',{name:reservationLabel('resume')}).click();
 expect(state.writes).toHaveLength(0);
 await panel.getByRole('button',{name:settingsCopy.en.confirm}).click();
 await expect(panel.getByText('Saved · Enabled',{exact:true})).toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(panel.getByText('Saved · Enabled',{exact:true})).toBeVisible();
 await panel.getByRole('button',{name:'Back to reservations'}).click();
 await expect(calendar.getByText('Existing guest')).toBeVisible();
});

test('reservation settings distinguish a failed read from disabled requests and recover on refresh',async({page})=>{
 const state=await seed(page,'restaurant');state.resFail=true;
 await open(page);
 const panel=page.locator('.rst-settings-reservation'),c=settingsCopy.en;
 await expect(panel).toContainText(c.unknown);
 await expect(panel.getByRole('button',{name:reservationLabel('resume')})).toBeDisabled();
 state.resFail=false;
 await panel.getByRole('button',{name:c.refresh}).click();
 await expect(panel.getByRole('button',{name:reservationLabel('resume')})).toBeEnabled();
 await expect(panel.getByText('Saved · Disabled',{exact:true})).toBeVisible();
 expect(state.writes).toHaveLength(0);
});

test('unverified capabilities can be retried from settings',async({page})=>{
 const state=await seed(page,'restaurant');state.failCapabilities=true;
 await page.goto('/shida/seller/restaurants?establishment=RST_fixture&tab=settings');
 const reservation=page.locator('.rst-settings-reservation'),c=settingsCopy.en;
 await expect(reservation.getByText(c.unknown,{exact:true})).toBeVisible();
 await expect(page.locator('.rst-local-tabs').getByRole('button',{name:c.payments})).toHaveCount(0);
 state.failCapabilities=false;
 await page.getByRole('button',{name:c.refresh,exact:true}).click();
 await expect(reservation).toContainText(c.off);
 await expect(page.locator('.rst-local-tabs').getByRole('button',{name:c.payments})).toBeVisible();
 expect(state.writes).toHaveLength(0);
});

test('compact intake links directly to the hours prerequisite',async({page})=>{
 const state=await seed(page,'restaurant');state.enabled=true;state.pickupBlocked=true;
 await open(page);
 await page.locator('.rst-intake [data-service=pickup]').getByRole('button',{name:receivingCopy.en.goHours,exact:true}).click();
 await expect(page.locator('.rst-hours-flat')).toBeVisible();
 expect(state.writes).toHaveLength(0);
});

test('intake drafts require an explicit reload after a concurrent revision',async({page})=>{
 const state=await seed(page,'restaurant');await open(page);
 const intake=page.locator('.rst-settings .rst-intake'),form=intake.locator('form.rst-intake-editor'),r=receivingCopy.en;
 await intake.getByRole('button',{name:intakeDesignText('en','editHours'),exact:true}).click();
 const enabled=form.getByRole('checkbox',{name:r.enable,exact:true});await enabled.check();
 state.revision++;
 await intake.locator('header').getByRole('button').click();
 await expect(form.getByRole('button',{name:r.reviewPickup,exact:true})).toBeDisabled();
 await expect(enabled).toBeChecked();
 await form.getByRole('button',{name:r.refresh,exact:true}).click();
 const dialog=page.getByRole('dialog',{name:discardChangesCopy.en.title});
 await expect(dialog).toBeVisible();await page.keyboard.press('Escape');
 await expect(enabled).toBeChecked();
 await form.getByRole('button',{name:r.refresh,exact:true}).click();
 await dialog.getByRole('button',{name:discardChangesCopy.en.action,exact:true}).click();
 await expect(enabled).not.toBeChecked();
 await enabled.check();await expect(form.getByRole('button',{name:r.reviewPickup,exact:true})).toBeEnabled();
 expect(state.writes).toHaveLength(0);
});

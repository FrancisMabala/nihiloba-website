import {mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const evidence=process.env.RESTAURANT_EVIDENCE_DIR??join(tmpdir(),`shida-restaurant-evidence-${Date.now()}`);mkdirSync(evidence,{recursive:true});
import {test,expect,type Page} from '@playwright/test';
import {managementNavigation} from './restaurant-management-navigation';
import {managementCopy} from '../../app/lib/restaurant-management-copy';
const stamp='2026-11-14T09:00:00Z';
async function seed(page:Page,upcomingCount=5){
 const category={public_ref:'RMC_one',name:'Plats',visible:true};
 const item={public_ref:'RMI_one',name:'Pondu avec accompagnement et une très longue description du plat',category,pricing_model:'UNIT_PRICED',currency:'CDF',unit_price:'3000.00',sale_unit_label:'assiette',availability:'available',visible:true,presentation:'fixed_dish',permanent:true,image_url:null,preparation_station:'serve',enable_blocker:null,menu_state:'available'};
 const state={pickup:true,delivery:false,qr:false,qrRevision:1,lostIntake:false,staleIntake:false,failConfig:false,blocked:'',failItems:false,revision:stamp,items:[item] as Record<string,unknown>[],lost:'',keys:new Map<string,unknown>(),writes:[] as {path:string;body:Record<string,unknown>}[],queries:[] as URLSearchParams[]};
 const reservations=Array.from({length:upcomingCount===0?2:8},(_,i)=>({reservation_ref:'RRS_'+i,establishment_ref:'RST_menu',guest_name:i===0?'Marie K.':i===1?'Patrick N.':'Alice M.',state:i<2?'pending':i===7?'cancelled':'accepted',revision:1,party_size:i===0?4:2,starts_at:new Date(Date.now()+(4+i)*3600000).toISOString(),response_deadline:new Date(Date.now()+2*3600000).toISOString(),timezone_name:'Africa/Kinshasa'}));
 const bump=()=>state.revision=new Date(Date.parse(state.revision)+1000).toISOString();
 const parent=()=>({public_ref:'RST_menu',revision:state.revision,status:'active',menu_currency:'CDF',location_confirmed:true,missing_publication_fields:[],actions:['read','edit','menu','hours','preview','links'],profile:{name:'Menu acceptance fixture',food_business_type:'malewa',city:'Kinshasa',commune:'Lemba',timezone_name:'Africa/Kinshasa'}});
 await page.route('**/api/**',async route=>{
  const req=route.request(),url=new URL(req.url()),p=url.pathname.replace(/\/$/,'');const send=(json:unknown,status=200)=>route.fulfill({status,json});
  if(p.endsWith('/employment/session'))return send({user:{display_name:'Fixture'},binding:'a'.repeat(64)});
  if(p.endsWith('/capabilities'))return send({capabilities:[{capability:'restaurant.pos',available:true}]});
  if(p.endsWith('/order-feed'))return send({changed:[],removed:[],cursor:'fixture',as_of:stamp});
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kinshasa',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const cash={opening:null,counted:null,cash_receipts_net:'80000.00',actual_cash_refunds:'0.00',cash_expense_effect:'-20000.00',cash_movements:'0.00',expected:null,discrepancy:null};
 if(p.endsWith('/time-zone'))return send({time_zone:'Africa/Kinshasa',time_zone_revision:1,confirmed_at:stamp});
 if(p.endsWith('/reports'))return send({reports:[],next_before:null});
 if(p.endsWith('/preview')){const day=p.split('/days/')[1].split('/')[0];return send({local_date:day,time_zone:'Africa/Kinshasa',start_utc:day+'T00:00:00Z',end_utc:day+'T23:59:59Z',revision:1,closed:false,preview_revision:'a'.repeat(64),currencies:{CDF:{opening:null,counted:null},USD:{opening:null,counted:null}},cash:{CDF:cash,USD:{...cash,cash_receipts_net:'25.00',cash_expense_effect:'0.00'}},expenses:{CDF:'20000.00',USD:'0.00'},outstanding:{CDF:{balance_due:day===today?'14000.00':'1.00',refund_owed:'3000.00'},USD:{balance_due:'0.00',refund_owed:'0.00'}},open_orders:{count:0,refs:[]},stock_exceptions:{count:0,refs:[]},methods:[{method_ref:'PM_mobile',label:'Mobile Money',kind:'external_mobile_money',currency:'CDF',recorded_net:'5000.00',corrections:'0.00'}],supplemental_adjustment_count:0,supplemental_adjustments:[]});}
 if(p.endsWith('/activity'))return send({items:[{entry_ref:'F_one',kind:'expense',description:'Achat de riz',amount:'-20000.00',currency:url.searchParams.get('currency'),recorded_at:stamp,method:'Espèces'}],next_before:null});
 if(p.endsWith('/invoices')){state.queries.push(url.searchParams);return send({items:[{group_ref:'RSG_test',created_at:stamp,invoice_state:'checkout',payment_status:url.searchParams.get('status')==='refund'?'refund':'due',currency:'CDF',chargeable:'40000.00',balance_due:'14000.00',refund_owed:'3000.00'}],next_before:null});}
 if(p.endsWith('/entries')&&req.method()==='GET')return send({entries:[],financial_revision:0,next_after_revision:null});
 if(p.endsWith('/payment-methods'))return send({items:[{method_ref:'PM_cash',label:'Espèces',kind:'cash',currencies:['CDF','USD'],enabled:true}]});
 if(p.endsWith('/entries')&&req.method()==='POST'){state.writes.push({path:p,body:req.postDataJSON()});if(state.lost==='expense')return route.abort();return send({});}
 if(p.endsWith('/recover'))return send({found:false});
  if(p.endsWith('/order-summary')){state.queries.push(url.searchParams);const start=url.searchParams.get('from_date')!;return send({as_of:new Date().toISOString(),coverage_from:'2020-01-01T00:00:00Z',coverage_to:new Date().toISOString(),measurement_status:'available',metrics:state.failItems?null:{submitted_orders:48,handed_from_cohort:40,completed_in_period:41,status_breakdown:{completed:40,cancelled:3,pending:5},daily_orders:[{date:start,count:48}],ordered_foods:{total:6,items:Array.from({length:6},(_,i)=>({item_ref:'RMI_'+i,name:i===0?'Poulet braisé et accompagnement avec une très longue description':'Pondu '+i,pricing_model:i===5?'AMOUNT_PRICED':'UNIT_PRICED',sale_unit_label:i===5?null:'portions',currency:'CDF',units:24-i,occurrences:1}))},by_channel:{counter:{submitted:24},whatsapp:{submitted:16},web:{submitted:8}},by_method:{takeaway:{submitted:48,completed:41}},completed_food_value:{CDF:'1234.56',USD:'25.00'},completed_delivery_fees:{CDF:'100.00'}}});}
  if(p.endsWith('/insights'))return send({state:'unavailable',coverage:'not_measured',current_followers:{state:'available',value:126},period:{from:stamp,to:stamp},metrics:{profile_opens:{state:'unavailable',value:null}},by_channel:{},popular_items:[]});
  if(p.endsWith('/reservations/workspace')){state.queries.push(url.searchParams);const scope=url.searchParams.get('scope');const pending=reservations.filter(x=>x.state==='pending'),upcoming=reservations.filter(x=>x.state==='accepted'),history=reservations.filter(x=>['rejected','cancelled'].includes(x.state));if(scope==='overview')return send({counts:{pending:pending.length,upcoming:upcoming.length,history:history.length},today:upcoming.slice(0,2),timezone_name:'Africa/Kinshasa',local_today:today,as_of:new Date().toISOString(),setting:{enabled:false,revision:1,available:false,can_configure:true,requirements:[],paused:true}});if(scope==='calendar')return send({days:{[today]:5}});if(state.failItems)return send({},503);const result=(scope==='pending'?pending:scope==='upcoming'?upcoming:history).filter(row=>!url.searchParams.get('search')||row.reservation_ref.includes(url.searchParams.get('search')!));return send({items:result,total:result.length,page:1,page_size:20,has_more:false,as_of:new Date().toISOString(),timezone_name:'Africa/Kinshasa'});}
  const reservation=p.match(/\/reservations\/(RRS_\d+)(?:\/(accept|reject|cancel|arrive|complete))?$/);if(reservation){const row=reservations.find(x=>x.reservation_ref===reservation[1])!;if(req.method()==='GET')return send({...row,history:[{state:'pending',at:stamp}]});const body=req.postDataJSON();state.writes.push({path:p,body});if(state.keys.has(body.operation_key))return send(state.keys.get(body.operation_key));if(body.expected_revision!==row.revision)return send({detail:'restaurant_stale'},409);row.state=({accept:'accepted',reject:'rejected',cancel:'cancelled',arrive:'arrived',complete:'completed'} as Record<string,string>)[reservation[2]];row.revision++;state.keys.set(body.operation_key,{...row});if(state.lost==='response'){state.lost='';return route.abort();}return send(row);}
  if(p.endsWith('/pos'))return send({intake_released:true,items:state.items,recent:[]});
  if(p.endsWith('/orders'))return send({items:[],total:0,as_of:stamp});
  if(p.endsWith('/restaurants'))return send({items:[parent()],total:1,page:1,page_size:20,actions:['create']});
  if(p.endsWith('/RST_menu'))return send(parent());
  if(p.endsWith('/menu/categories'))return send({revision:state.revision,currency:'CDF',result:{items:[category],total:1,page:1,page_size:50}});
  if(req.method()==='GET'&&p.endsWith('/menu/items')){
   if(state.failItems)return send({},503);state.queries.push(url.searchParams);const rows=state.items.filter(row=>(!url.searchParams.get('search')||String(row.name).toLowerCase().includes(url.searchParams.get('search')!.toLowerCase()))&&(!url.searchParams.get('menu_state')||row.menu_state===url.searchParams.get('menu_state')));const start=(Number(url.searchParams.get('page')||1)-1)*20;
   return send({revision:state.revision,currency:'CDF',result:{items:rows.slice(start,start+20),total:rows.length,page:1,page_size:20}});
  }
  const ref=p.match(/\/menu\/items\/(RMI_\w+)$/)?.[1];
  if(req.method()==='GET'&&ref)return send({revision:state.revision,currency:'CDF',result:state.items.find(row=>row.public_ref===ref)});
  if(req.method()!=='GET'){
   const body=req.postDataJSON();state.writes.push({path:p,body});if(state.keys.has(body.operation_key))return send(state.keys.get(body.operation_key));
   if(body.expected_updated_at!==state.revision)return send({detail:'restaurant_stale'},409);
   let result:unknown,stage='';bump();
   if(p.endsWith('/menu-batches')){stage='item';const fields=body.rows[0].fields;const created={...item,...fields,public_ref:'RMI_created',preparation_station:null,category,menu_state:'hidden'};state.items.push(created);result={revision:state.revision,operation_outcome:{items:[{item_ref:'RMI_created'}]}};}
   else if(p.includes('/preparation-routing/')){stage='route';const row=state.items.find(row=>p.endsWith(String(row.public_ref)))!;row.preparation_station=body.station;result={revision:state.revision};}
   else if(ref){stage='enable';const row=state.items.find(row=>row.public_ref===ref)!;Object.assign(row,body.fields);row.menu_state=row.visible?row.availability==='available'?'available':'unavailable':'hidden';result={revision:state.revision,currency:'CDF',result:row};}
   else return send({},404);
   state.keys.set(body.operation_key,result);if(state.lost===stage){state.lost='';return route.abort();}return send(result);
  }
  return send({},404);
 });return state;
}

async function enter(page:Page,locale:'fr'|'en'|'ln'|'sw'='fr'){await page.goto(`/${locale}/shida/seller/restaurants`);await managementNavigation(page,managementCopy[locale].reservations);await expect(page.locator('.rst-res-row')).toHaveCount(2);}
test('disabled intake, local update and mobile arrivals remain usable',async({page})=>{
 await page.setViewportSize({width:375,height:667});await seed(page);await enter(page);
 await expect(page.locator('.rst-res-intake')).toContainText('Les réservations sont désactivées');
 await expect(page.locator('.rst-res-intake')).toContainText('Vos demandes déjà reçues restent accessibles.');
 await expect(page.locator('.rst-res-intake').getByRole('button',{name:'Configurer'})).toBeEnabled();
 await expect(page.locator('.rst-res-arrivals')).toBeVisible();
 await expect(page.locator('.rst-res-arrivals')).toContainText('Alice M.');
 await expect(page.locator('.rst-res-body>section small')).toContainText('Actualisé à');
 await expect(page.locator('.rst-res-body>section small')).not.toContainText('Africa/Kinshasa');
 await expect(page.locator('.rst-res-upcoming')).toBeVisible();
 await expect(page.locator('.rst-desktop-fullscreen')).toBeVisible();
});
test('zero upcoming count hides the shortcut and keeps the calendar',async({page})=>{
 await seed(page,0);await enter(page);
 await expect(page.locator('.rst-res-upcoming')).toHaveCount(0);
 await expect(page.locator('.rst-res-arrivals').getByRole('button',{name:'Ouvrir le calendrier'})).toBeVisible();
});
for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,375,390,430,820,1440])test(`reservations layout ${locale} ${width}`,async({page})=>{await page.setViewportSize({width,height:width===390?844:1000});await seed(page);await enter(page,locale);await expect(page.locator('.rst-res-tabs button')).toHaveCount(3);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(locale==='fr'&&[375,390,1440].includes(width))await page.screenshot({path:`${evidence}/reservations-${width}.png`,fullPage:true});});
test('confirmation preserves notification flow; refusal, filtering, details and calendar',async({page})=>{const s=await seed(page);await enter(page);const first=page.locator('.rst-res-row').first();await first.getByRole('button',{name:'✓ Confirmer',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Marie K.');await page.getByRole('dialog').getByRole('button',{name:'Confirmer',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Confirmée');await expect(page.getByRole('dialog').getByRole('button',{name:'Fermer',exact:true})).toBeEnabled();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.locator('.rst-res-tabs button').first()).toContainText('1');await page.locator('.rst-res-row').first().getByRole('button',{name:'× Refuser',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Refuser',exact:true}).click();await expect(page.getByRole('dialog').getByRole('button',{name:'Fermer',exact:true})).toBeEnabled();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.locator('.rst-res-row')).toHaveCount(0);await page.locator('.rst-res-tabs button').nth(1).click();await expect(page.locator('.rst-res-row')).toHaveCount(6);await page.getByRole('button',{name:'Calendrier',exact:true}).click();await expect(page.locator('.shida-cal-day small')).toContainText(['5']);await page.getByRole('button',{name:'Liste',exact:true}).click();await page.getByRole('searchbox').fill('RRS_0');await page.getByRole('button',{name:'Rechercher',exact:true}).click();await expect(page.locator('.rst-res-row')).toHaveCount(1);await page.locator('.rst-res-row').getByRole('button',{name:'Voir les détails',exact:true}).click();await expect(page.getByRole('dialog').getByRole('button',{name:'Fermer',exact:true})).toBeEnabled();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();await expect(page.getByRole('searchbox')).toHaveValue('RRS_0');expect(s.writes).toHaveLength(2);});
test('lost response retries the same command once, list failure keeps arrivals usable',async({page})=>{const s=await seed(page);await enter(page);s.lost='response';await page.locator('.rst-res-row').first().getByRole('button',{name:'✓ Confirmer',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Confirmer',exact:true}).click();await expect(page.getByText(/Réponse incertaine/)).toBeVisible();await page.getByRole('dialog').getByRole('button',{name:'Confirmer',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Confirmée');expect(s.writes).toHaveLength(2);expect(s.writes[0].body.operation_key).toBe(s.writes[1].body.operation_key);await expect(page.getByRole('dialog').getByRole('button',{name:'Fermer',exact:true})).toBeEnabled();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();s.failItems=true;await page.locator('.rst-res-header>button').click();await expect(page.locator('.rst-res-body>section')).toContainText('Chargement impossible');await expect(page.locator('.rst-res-arrivals')).toContainText('Alice M.');});

test('fullscreen fallback keeps filters and open detail, including history',async({page})=>{
 await seed(page);await enter(page);
 await page.evaluate(()=>{Object.defineProperty(Element.prototype,'requestFullscreen',{configurable:true,value:undefined});});
 await page.getByRole('searchbox').fill('RRS_0');await page.getByRole('button',{name:'Rechercher',exact:true}).click();
 await expect(page.locator('.rst-res-row')).toHaveCount(1);
 await page.locator('.rst-desktop-fullscreen').click();await expect(page.locator('.rst-focus-mode')).toBeVisible();
 await page.locator('.rst-res-row').getByRole('button',{name:'Voir les détails',exact:true}).click();
 await page.getByRole('dialog').locator('summary').click();await expect(page.getByRole('dialog').locator('li')).toContainText(['À confirmer']);
 await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();
 await page.keyboard.press('Escape');await expect(page.locator('.rst-focus-mode')).toHaveCount(0);
 await expect(page.getByRole('searchbox')).toHaveValue('RRS_0');await expect(page.locator('.rst-res-row')).toHaveCount(1);
});

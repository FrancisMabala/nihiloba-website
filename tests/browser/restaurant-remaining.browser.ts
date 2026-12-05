import {test,expect,type Page} from '@playwright/test';
import {managementNavigation} from './restaurant-management-navigation';
import {refinementCopy} from '../../app/lib/restaurant-refinement-copy';
import {operationsCopy} from '../../app/lib/restaurant-operations-copy';
import {sellerDesignCopy} from '../../app/lib/restaurant-seller-design-copy';
import {restaurantReviewCopy} from '../../app/lib/restaurant-review-copy';
import {restaurantText} from '../../app/lib/restaurant-seller-copy';
import {managementCopy} from '../../app/lib/restaurant-management-copy';
import {settingsCopy} from '../../app/lib/restaurant-settings-copy';
import {restaurantProfileEditCopy} from '../../app/lib/restaurant-profile-edit-copy';
import {restaurantSharingCopy} from '../../app/lib/restaurant-sharing-copy';
import {mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const evidence=process.env.RESTAURANT_EVIDENCE_DIR??join(tmpdir(),`shida-restaurant-evidence-${Date.now()}`);mkdirSync(evidence,{recursive:true});
const revision='2026-11-15T08:00:00Z';
async function seed(page:Page){
 const state={stock:0,stockError:false,stockDelay:0,reviewError:false,reviewStale:false,reviewGone:false,reviewWriteUnavailable:false,reviews:0,reviewPages:[] as number[],reviewResponse:null as string|null,reviewWrites:[] as {path:string;body:Record<string,unknown>}[],profileWrites:[] as {path:string;body:{expected_updated_at:string;fields:Record<string,unknown>}}[],locationConflict:false,pointConflict:false,failProfileRefresh:false,makePublic:()=>{},publicAvailable:true,publicError:false,publicLogo:null as string|null,empty:true,hoursKnown:true,hoursConflict:false,hoursConflictNextKnown:false,qrEnabled:true,failSave:false,writes:[] as {path:string;body:{fields?:{confirm?:boolean;closures?:unknown;windows?:unknown[]}}}[]};
 const restaurant={public_ref:'RST_refine',revision,status:'active',menu_currency:'CDF',location_confirmed:true,missing_publication_fields:[],actions:['read','edit','menu','hours','preview','links','unpublish'],profile:{name:'Restaurant SHIDA Test',description:'Cuisine congolaise : pondu, fumbwa et poisson braisé.',food_business_type:'malewa',country_code:'CD',city:'Kinshasa',commune:'Lemba',quartier:'Gombele',public_address:'Adresse privée de test',address_visibility:'broad',timezone_name:'Africa/Kinshasa',service_modes:'eat_there,takeaway',establishment_photo_url:null,logo_url:'https://example.invalid/private-logo'}};
 const location={revision,country_code:'CD',city:'Kinshasa',commune:'Lemba',quartier:'Gombele',public_address:'Adresse privée de test',landmark:null as string|null,address_visibility:'broad',timezone_name:'Africa/Kinshasa',private_avenue:'Rue privée',private_number:'12',private_latitude:null as number|null,private_longitude:null as number|null,location_confirmed:true};
 state.makePublic=()=>{restaurant.profile.address_visibility='public';location.address_visibility='public';location.public_address='Old published address';};
 let windows=[{weekday:0,start:'11:00',end:'14:00'},{weekday:0,start:'18:00',end:'22:00'},{weekday:5,start:'12:30',end:'01:00'}];
 let closures=[{starts_at:'2026-12-20T10:00:00+01:00',ends_at:'2026-12-20T14:00:00+01:00',timezone_name:'Africa/Kinshasa',confirmed_at:revision}];
 let hoursRevision=revision;
 const hours=()=>({revision:hoursRevision,result:{timezone_name:'Africa/Kinshasa',status:state.hoursKnown?'open':'unknown',confirmed_at:state.hoursKnown?revision:null,evaluated_at:'2026-12-05T11:00:00Z',schedule:state.hoursKnown?{windows}:null,exceptional_closures:closures}});
 await page.route('**/*',route=>new URL(route.request().url()).origin===(process.env.RESTAURANT_TEST_BASE_URL??'http://localhost:3013')?route.continue():route.abort());
 await page.route('**/api/**',async route=>{const req=route.request(),url=new URL(req.url()),p=url.pathname.replace(/\/$/,'');const send=(json:unknown,status=200)=>route.fulfill({json,status});
 if(p.endsWith('/employment/session'))return send({user:{display_name:'Fixture'},binding:'a'.repeat(64)});
 if(p.endsWith('/capabilities'))return send({capabilities:['restaurant.pos','restaurant.inventory','restaurant.reservations'].map(capability=>({capability,available:true}))});
 if(p.endsWith('/restaurants'))return send({items:[restaurant],total:1,page:1,page_size:20,actions:['create']});
 if(p.endsWith('/restaurant-public-status/RST_refine'))return send(state.publicError?{}:{available:state.publicAvailable,...(state.publicLogo?{logo_url:state.publicLogo}:{})},state.publicError?503:200);
 if(p.endsWith('/RST_refine/location')){if(req.method()==='PATCH'){const body=req.postDataJSON();state.profileWrites.push({path:p,body});if(state.locationConflict){state.locationConflict=false;location.revision='2026-12-05T01:00:00Z';location.landmark='Another editor';if(state.pointConflict){location.private_latitude=-4.5;location.private_longitude=16.5;}return send({detail:'restaurant_conflict'},409);}if(state.failSave)return send({},503);Object.assign(location,body.fields);Object.assign(restaurant.profile,body.fields);}return send(location);}
 if(p.endsWith('/RST_refine')){if(req.method()==='PATCH'){const body=req.postDataJSON();state.profileWrites.push({path:p,body});if(state.failSave)return send({},503);Object.assign(restaurant.profile,body.fields);}if(state.failProfileRefresh&&state.profileWrites.some(write=>write.path.endsWith('/location')))return send({},503);return send(restaurant);}
 if(p.endsWith('/preview'))return send({...restaurant,preview:{name:restaurant.profile.name,description:restaurant.profile.description,location:'Lemba, Kinshasa'}});
 if(p.endsWith('/menu-preview'))return send({items:[],total:0,page:1,page_size:5});
 if(p.endsWith('/hours')){if(req.method()==='PUT'){const body=req.postDataJSON();state.writes.push({path:p,body});if(state.hoursConflict){state.hoursConflict=false;state.hoursKnown=state.hoursConflictNextKnown;hoursRevision='2026-12-05T12:00:00Z';return send({detail:'restaurant_conflict'},409);}if(state.failSave)return send({},503);if(body.fields.windows)windows=body.fields.windows;if(body.fields.closures)closures=body.fields.closures;}return send(hours());}
 if(p.includes('/links/')){const destination=p.split('/').at(-1);state.writes.push({path:p,body:{}});return send({establishment_ref:restaurant.public_ref,destination,public_url:`https://nihiloba.com/go/TEST_${destination}`,qr_content:`https://nihiloba.com/go/TEST_${destination}`});}
 if(p.endsWith('/reviews/RVW_test/response')||p.endsWith('/reviews/RVW_test/report')){state.reviewWrites.push({path:p,body:req.postDataJSON()});if(state.reviewGone)return send({},404);if(state.reviewStale)return send({detail:'review_stale'},409);if(state.reviewWriteUnavailable)return send({},503);if(p.endsWith('/response'))state.reviewResponse=req.postDataJSON().response;return send({status:'persisted'});}
 if(p.endsWith('/reviews')){const reviewPage=Number(url.searchParams.get('page')||1);state.reviewPages.push(reviewPage);return send(state.reviewError?{}:{items:state.reviews?[{review_ref:reviewPage===1?'RVW_test':'RVW_page2',rating:4,comment:reviewPage===1?'Très bon repas':'Un autre repas',seller_response:reviewPage===1?state.reviewResponse:null,revision:1,verified_experience:true,created_at:revision,edited:reviewPage===1}]:[],total:state.reviews,average:state.reviews?4.3:null,distribution:state.reviews?{1:0,2:0,3:3,4:11,5:state.reviews-14}:{1:0,2:0,3:0,4:0,5:0}},state.reviewError?503:200);}
 if(p.endsWith('/inventory')){if(state.stockDelay)await new Promise(resolve=>setTimeout(resolve,state.stockDelay));return send(state.stockError?{}:{items:state.stock?[{item_ref:'INV_test',name:'Eau',low_stock:true}]:[],total:state.stock},state.stockError?503:200);}
 if(p.endsWith('/today-orders'))return send({version:1,intake_released:true,sections:Object.fromEntries(['pending','ready','preparing'].map(key=>[key,{items:[],total:0,as_of:revision}]))});
 if(p.endsWith('/orders')){const status=url.searchParams.getAll('states')[0];return send({items:!state.empty&&status==='ready'?[{order_ref:'ROD_test',state:'ready',submitted_at:revision,fulfillment_method:'pickup'}]:[],total:status==='accepted'?2:!state.empty&&status==='ready'?1:0});}
 if(p.endsWith('/reservations/pending')||p.endsWith('/reservations/calendar'))return send({items:[],has_more:false});
 if(p.endsWith('/service/groups'))return send({},503);
 if(p.endsWith('/daily/summary'))return send({as_of:revision,time_zone:'Africa/Kinshasa',currencies:{CDF:{recorded_net:'185000.00',balance_due:'17000.00'},USD:{recorded_net:'25.00',balance_due:'0.00'}}});
 if(p.endsWith('/service/payment-methods'))return send({items:[]});
 if(p.endsWith('/reservations/workspace'))return send({setting:{enabled:true,available:false,revision:1,can_configure:true,requirements:['hours']}});
 if(p.endsWith('/reservations/setting'))return send({enabled:true,available:false,revision:1});
 if(p.endsWith('/guest-auto-accept'))return send({enabled:false,revision:1});
 if(p.endsWith('/order-configuration'))return send({revision,intake_released:true,pickup:{enabled:state.qrEnabled,windows:[]},schedules:{pickup:{weekly_periods:windows,minimum_lead_minutes:0,cutoff_minutes:0,allow_tomorrow:false},delivery:null},delivery:{enabled:false,windows:[],areas:[],fee:{amount:'',currency:'CDF'}},guest_auto_accept:{enabled:false,revision:1}});
 return send({},404);
 });return Object.assign(state,{restaurant,clearClosures:()=>{closures=[];}});
}
for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,375,390,430,820,1440])test(`remaining pages ${locale} ${width}`,async({page})=>{
 await seed(page);await page.setViewportSize({width,height:width===390?844:1000});await page.goto(`${locale==='en'?'':`/${locale}`}/shida/seller/restaurants/`);const c=refinementCopy[locale],op=operationsCopy[locale];
 const today=page.locator('.rst-today');await expect(today.getByText(op.empty,{exact:true})).toBeVisible();await today.getByText(op.about,{exact:true}).click();await expect(today.getByText(op.coverage,{exact:true})).toBeVisible();
 await today.getByText(op.about,{exact:true}).click();await page.evaluate(()=>{(document.activeElement as HTMLElement)?.blur();});await page.addStyleTag({content:'nextjs-portal{display:none}'});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(locale==='fr')await page.screenshot({path:`${evidence}/today-${width}.png`,fullPage:true});
 await managementNavigation(page,sellerDesignCopy[locale].profile);await expect(page.locator('.rst-profile-overview')).toBeVisible();await expect(page.getByText('https://example.invalid/private-logo',{exact:true})).toHaveCount(0);
 if(locale==='fr')await page.screenshot({path:`${evidence}/profile-${width}.png`,fullPage:true});
 await managementNavigation(page,restaurantReviewCopy[locale].reviews);await expect(page.getByRole('heading',{name:c.emptyReviews,exact:true})).toBeVisible();await expect(page.getByText('0 / 5')).toHaveCount(0);
 if(locale==='fr')await page.screenshot({path:`${evidence}/reviews-${width}.png`,fullPage:true});
 await managementNavigation(page,managementCopy[locale].settings);await expect(page.getByRole('heading',{name:refinementCopy[locale].seated,exact:true})).toBeVisible();if(locale==='fr')await page.screenshot({path:`${evidence}/settings-${width}.png`,fullPage:true});
 await managementNavigation(page,sellerDesignCopy[locale].sharing);await expect(page.locator('.rst-share-panel canvas')).toBeVisible();await expect(page.getByRole('button',{name:restaurantSharingCopy[locale].standalone,exact:true})).toBeEnabled();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(locale==='fr')await page.screenshot({path:`${evidence}/sharing-${width}.png`,fullPage:true});
 await managementNavigation(page,sellerDesignCopy[locale].hours);if(locale==='fr')await page.screenshot({path:`${evidence}/hours-overview-${width}.png`,fullPage:true});await page.locator('.rst-hours-flat').getByRole('button',{name:restaurantText(locale,'edit'),exact:true}).click();await expect(page.locator('.rst-week-day')).toHaveCount(7);await expect(page.getByText(c.nextDay,{exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(locale==='fr')await page.screenshot({path:`${evidence}/hours-${width}.png`,fullPage:true});
});

test('settings distinguish saved reservation availability from QR acceptance',async({page})=>{
 const state=await seed(page);state.qrEnabled=false;await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=settings');
 const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();
 const reservation=page.locator('.rst-settings-reservation'),c=settingsCopy.fr;
 await expect(reservation).toContainText('Indisponible');
 await reservation.getByRole('button',{name:refinementCopy.fr.configure,exact:true}).click();
 await expect(reservation).toContainText(`${c.saved} · ${c.on}`);
 await expect(page.locator('.rst-qr-choices').getByRole('radio').first()).toBeChecked();
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(reservation).toContainText(`${c.saved} · ${c.on}`);
 expect(state.writes).toHaveLength(0);
});
test('populated reviews show verified distribution and preserve owner response',async({page})=>{
 const state=await seed(page);state.reviews=24;await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Avis clients');
 const reviews=page.locator('.rst-reviews');await expect(reviews.locator('.rst-review-summary')).toContainText('4,3');await expect(reviews.locator('.rst-review-summary')).toContainText('24');await expect(reviews.locator('.rst-review-summary meter')).toHaveCount(5);await expect(reviews.locator('.rst-review-list')).toContainText('Modifié');
 await reviews.locator('.rst-review-list').getByRole('button',{name:'Réponse du restaurant'}).click();await reviews.locator('textarea').fill('Brouillon');await reviews.getByRole('button',{name:'Voir l’aperçu'}).click();await expect(page.getByRole('dialog',{name:'Quitter ce formulaire ?'})).toBeVisible();await page.getByRole('button',{name:'Rester ici'}).click();await expect(reviews.locator('textarea')).toHaveValue('Brouillon');await reviews.locator('.rst-review-action').getByRole('button',{name:'Annuler'}).click();
 state.reviewStale=true;await reviews.locator('.rst-review-list').getByRole('button',{name:'Réponse du restaurant'}).click();await reviews.locator('.rst-review-action textarea').fill('Ancienne réponse');await reviews.locator('.rst-review-action').getByRole('button',{name:'Publier la réponse'}).click();await expect(reviews.locator('.rst-review-action')).toHaveCount(0);await expect(reviews.getByText(restaurantReviewCopy.fr.conflict)).toBeVisible();state.reviewStale=false;
 await reviews.locator('.rst-review-list').getByRole('button',{name:'Réponse du restaurant'}).click();await expect(reviews.locator('.rst-review-action textarea')).toHaveValue('');await reviews.locator('.rst-review-action textarea').fill('Merci pour votre retour');await reviews.locator('.rst-review-action').getByRole('button',{name:'Publier la réponse'}).click();await expect(reviews.locator('.rst-review-response')).toContainText('Merci pour votre retour');expect(state.reviewWrites).toHaveLength(2);
 await reviews.locator('.rst-review-list').getByRole('button',{name:'Signaler l’avis'}).click();await reviews.locator('.rst-review-action select').selectOption('privacy');await reviews.locator('.rst-review-action').getByRole('button',{name:'Signaler l’avis'}).click();await expect(reviews.getByText('Votre signalement privé est enregistré pour SHIDA.')).toBeVisible();expect(state.reviewWrites).toHaveLength(3);expect(state.reviewWrites[2].body.reason).toBe('privacy');
 await reviews.getByRole('button',{name:'Suivant',exact:true}).click();await expect(reviews).toContainText('Un autre repas');expect(state.reviewPages.at(-1)).toBe(2);
});
test('review response retains its draft after an unavailable write',async({page})=>{
 const state=await seed(page);state.reviews=24;state.reviewWriteUnavailable=true;await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Avis clients');const reviews=page.locator('.rst-reviews');
 await reviews.getByRole('button',{name:'Réponse du restaurant'}).click();await reviews.locator('textarea').fill('Merci pour votre retour');await reviews.getByRole('button',{name:'Publier la réponse'}).click();
 await expect(reviews.locator('textarea')).toHaveValue('Merci pour votre retour');await expect(reviews.getByText('Les avis sont temporairement indisponibles.')).toBeVisible();expect(state.reviewWrites).toHaveLength(1);
 state.reviewWriteUnavailable=false;await reviews.getByRole('button',{name:'Publier la réponse'}).click();await expect(reviews.locator('.rst-review-response')).toContainText('Merci pour votre retour');expect(state.reviewWrites[1].body.expected_revision).toBe(1);
});
test('empty reviews show no fabricated rating',async({page})=>{
 await seed(page);await page.setViewportSize({width:320,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Avis clients');
 const reviews=page.locator('.rst-reviews');await expect(reviews.getByRole('heading',{name:'Pas encore d’avis'})).toBeVisible();await expect(reviews.locator('.rst-review-summary')).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('vanished review closes seller action and refreshes the list',async({page})=>{
 const state=await seed(page);state.reviews=24;await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Avis clients');const reviews=page.locator('.rst-reviews');
 await reviews.getByRole('button',{name:'Réponse du restaurant'}).click();await reviews.locator('textarea').fill('Brouillon');state.reviewGone=true;state.reviews=0;await reviews.getByRole('button',{name:'Publier la réponse'}).click();
 await expect(reviews.locator('.rst-review-action')).toHaveCount(0);await expect(reviews.getByRole('heading',{name:'Pas encore d’avis'})).toBeVisible();await expect(reviews.getByRole('button',{name:'Actualiser'})).toBeEnabled();
});
for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,1440])test(`flat profile ${locale} ${width}`,async({page})=>{
 const state=await seed(page);await page.setViewportSize({width,height:900});await page.goto(`/${locale}/shida/seller/restaurants/`);const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,sellerDesignCopy[locale].profile);
 const profile=page.locator('.rst-profile-overview');await expect(profile).toBeVisible();await expect(profile.locator('.rst-profile-intro h2')).toHaveText('Restaurant SHIDA Test');await expect(profile.getByRole('button',{name:locale==='fr'?'Ajouter ou changer la photo':locale==='en'?'Add or change photo':locale==='ln'?'Bakisa to bongola foto':'Ongeza au badili picha'})).toBeVisible();await expect(profile.getByText('Adresse privée de test')).toHaveCount(0);await expect(profile.getByText('Sans photo')).toHaveCount(0);await expect(profile.locator('address span')).toHaveText(['Gombele','Lemba, Kinshasa','RDC']);await expect(profile.locator('.rst-profile-actions a')).toHaveAttribute('href',new RegExp('/shida/restaurants/RST_refine'));await expect(profile.locator('.rst-profile-availability')).toContainText(locale==='fr'?'Page publique accessible':locale==='en'?'Public page available':locale==='ln'?'Lokasa ya bato nyonso ezali':'Ukurasa wa umma unapatikana');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(locale==='fr')await page.screenshot({path:`${evidence}/flat-profile-${width}.png`,fullPage:true});expect(state.writes).toHaveLength(0);
});
test('public address and long description remain structured and singular',async({page})=>{
 const state=await seed(page);Object.assign(state.restaurant.profile,{address_visibility:'public',public_address:'Avenue des Poids Lourds',landmark:'Gare',quartier:'Kingabwa',commune:'Limete',description:'Un restaurant familial avec des plats traditionnels et des recettes locales. '.repeat(5)});
 await page.setViewportSize({width:375,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');const profile=page.locator('.rst-profile-overview');
 await expect(profile.locator('address span')).toHaveText(['Avenue des Poids Lourds','Kingabwa','Limete, Kinshasa','RDC']);await expect(profile.getByText('Gare',{exact:true})).toBeVisible();await expect(profile.getByRole('button',{name:'Voir plus'})).toBeVisible();await profile.getByRole('button',{name:'Voir plus'}).click();await expect(profile.locator('.rst-profile-description p')).toContainText('recettes locales');await expect(profile.locator('.rst-profile-description p')).toHaveCount(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('profile photo control opens shared upload with mobile navigation',async({page})=>{
 await seed(page);await page.setViewportSize({width:320,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');
 await page.locator('.rst-profile-overview').getByRole('button',{name:'Ajouter ou changer la photo'}).click();await expect(page.getByRole('heading',{name:'Ajouter une photo du restaurant'})).toBeVisible();await expect(page.locator('.management-mobile-nav')).toBeVisible();
});
test('profile services edit opens the authoritative service mode control',async({page})=>{
 await seed(page);await page.setViewportSize({width:320,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');
 await page.locator('.rst-profile-section').getByRole('button',{name:'Modifier · Services'}).click();const mode=page.locator('.rst-editor').getByRole('checkbox',{name:'Repas sur place'});await expect(mode).toBeVisible();await expect(mode).toBeFocused();await expect(mode).toBeChecked();await page.getByRole('button',{name:'Configurer le retrait'}).click();await expect(page.locator('.rst-intake [data-service=pickup] button').first()).toBeFocused();await managementNavigation(page,'Mon établissement');await page.locator('.rst-profile-section').getByRole('button',{name:'Modifier · Services'}).click();await page.getByRole('button',{name:'Configurer la livraison'}).click();await expect(page.locator('.rst-intake [data-service=delivery] button').first()).toBeFocused();
});
test('profile section forms save only their fields and retain mobile navigation',async({page})=>{
 const state=await seed(page);await page.setViewportSize({width:320,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');
 await page.locator('.rst-profile-actions').getByRole('button',{name:'Modifier'}).click();let form=page.locator('.rst-profile-editor');await expect(form.getByRole('heading',{name:'Modifier le profil'})).toBeVisible();await expect(form.locator('[name=city]')).toHaveCount(0);await expect(page.locator('.management-mobile-nav')).toBeVisible();await expect(form.getByRole('button',{name:'Enregistrer'})).toBeDisabled();await form.getByRole('button',{name:'Annuler'}).click();await expect(page.getByRole('dialog',{name:'Quitter ce formulaire ?'})).toHaveCount(0);
 await page.locator('.rst-profile-section').getByRole('button',{name:'Modifier · Adresse'}).click();form=page.locator('.rst-profile-editor');await expect(form.getByRole('heading',{name:'Modifier l’adresse'})).toBeVisible();await expect(form.locator('[name=name]')).toHaveCount(0);await expect(form.locator('[name=private_avenue]')).toHaveValue('Rue privée');await form.locator('[name=private_avenue]').fill('Nouvelle rue privée');await form.getByRole('button',{name:'Enregistrer'}).click();await expect(page.locator('.rst-profile-overview')).toBeVisible();expect(state.profileWrites).toHaveLength(1);expect(state.profileWrites[0].body.fields).toEqual({private_avenue:'Nouvelle rue privée'});
 await page.locator('.rst-profile-section').getByRole('button',{name:'Modifier · Services'}).click();form=page.locator('.rst-profile-editor');await expect(form.getByRole('heading',{name:'Modifier les services'})).toBeVisible();await expect(form.locator('[name=city]')).toHaveCount(0);await expect(page.locator('.management-mobile-nav')).toBeVisible();
});
test('profile section warns only after a real change and retains failed edits',async({page})=>{
 const state=await seed(page);await page.setViewportSize({width:320,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');await page.locator('.rst-profile-actions').getByRole('button',{name:'Modifier'}).click();let form=page.locator('.rst-profile-editor');const name=form.locator('[name=name]');await name.fill('Nom temporaire');await name.fill('Restaurant SHIDA Test');await form.getByRole('button',{name:'Annuler'}).click();await expect(page.getByRole('dialog',{name:'Quitter ce formulaire ?'})).toHaveCount(0);
 await page.locator('.rst-profile-actions').getByRole('button',{name:'Modifier'}).click();form=page.locator('.rst-profile-editor');await form.locator('[name=name]').fill('Restaurant nouveau');await page.locator('.management-mobile-nav').getByRole('button',{name:'Plus'}).click();const more=page.locator('.management-more-sheet');await more.getByRole('button',{name:'Menu'}).click();await expect(page.getByRole('dialog',{name:'Quitter ce formulaire ?'})).toBeVisible();await page.getByRole('button',{name:'Rester ici'}).click();await expect(more).toBeVisible();await more.getByRole('button',{name:'Fermer'}).click();await form.getByRole('button',{name:'Annuler'}).click();await expect(page.getByRole('dialog',{name:'Quitter ce formulaire ?'})).toBeVisible();await page.getByRole('button',{name:'Rester ici'}).click();await expect(form.locator('[name=name]')).toHaveValue('Restaurant nouveau');state.failSave=true;await form.getByRole('button',{name:'Enregistrer'}).click();await expect(form.locator('[name=name]')).toHaveValue('Restaurant nouveau');await expect(form.getByRole('button',{name:'Réessayer'})).toBeVisible();expect(state.profileWrites[0].body.fields).toEqual({name:'Restaurant nouveau'});
});
test('address disclosure requires a fresh public address and explicit consent',async({page})=>{
 const state=await seed(page);await page.setViewportSize({width:375,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');await page.locator('.rst-profile-section').getByRole('button',{name:'Modifier · Adresse'}).click();const form=page.locator('.rst-profile-editor');await form.getByRole('radio',{name:'Afficher mon adresse aux clients'}).check();await expect(form.locator('[name=public_address]')).toHaveValue('');await form.locator('[name=public_address]').fill('Avenue du Marché 1');await form.getByRole('button',{name:'Enregistrer'}).click();await expect(form).toBeVisible();expect(state.profileWrites).toHaveLength(0);await form.getByRole('checkbox',{name:/Je confirme que cette adresse/}).check();await form.getByRole('button',{name:'Enregistrer'}).click();await expect(page.locator('.rst-profile-overview')).toBeVisible();expect(state.profileWrites).toHaveLength(1);expect(state.profileWrites[0].body.fields).toEqual({public_address:'Avenue du Marché 1',address_visibility:'public',confirm_location:true});
});
test('address conflict preserves edits and requires renewed disclosure consent',async({page})=>{
 const state=await seed(page);await page.setViewportSize({width:375,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');await page.locator('.rst-profile-section').getByRole('button',{name:'Modifier · Adresse'}).click();const form=page.locator('.rst-profile-editor');await form.getByRole('radio',{name:'Afficher mon adresse aux clients'}).check();await form.locator('[name=public_address]').fill('Avenue du Marché 1');await form.getByRole('checkbox',{name:/Je confirme que cette adresse/}).check();state.locationConflict=true;
 await form.getByRole('button',{name:'Enregistrer'}).click();await expect(form.getByRole('button',{name:restaurantText('fr','reload')})).toBeVisible();await form.getByRole('button',{name:restaurantText('fr','reload')}).click();await form.getByRole('button',{name:restaurantText('fr','reconcile')}).click();await expect(form.locator('[name=public_address]')).toHaveValue('Avenue du Marché 1');await expect(form.getByRole('checkbox',{name:/Je confirme que cette adresse/})).not.toBeChecked();await form.getByRole('button',{name:'Enregistrer'}).click();expect(state.profileWrites).toHaveLength(1);await form.getByRole('checkbox',{name:/Je confirme que cette adresse/}).check();await form.getByRole('button',{name:'Enregistrer'}).click();await expect(page.locator('.rst-profile-overview')).toBeVisible();expect(state.profileWrites).toHaveLength(2);expect(state.profileWrites[1].body.fields).toEqual({public_address:'Avenue du Marché 1',address_visibility:'public',confirm_location:true});
});
test('hiding a previously public address requires explicit disclosure confirmation',async({page})=>{
 const state=await seed(page);state.makePublic();await page.setViewportSize({width:375,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');await page.locator('.rst-profile-section').getByRole('button',{name:'Modifier · Adresse'}).click();const form=page.locator('.rst-profile-editor');await form.getByRole('radio',{name:'Afficher uniquement ma zone d’activité'}).check();await form.getByRole('button',{name:'Enregistrer'}).click();expect(state.profileWrites).toHaveLength(0);await form.getByRole('checkbox',{name:/Je confirme/}).check();await form.getByRole('button',{name:'Enregistrer'}).click();await expect(page.locator('.rst-profile-overview')).toBeVisible();expect(state.profileWrites[0].body.fields).toEqual({address_visibility:'broad',confirm_location:true});
});
test('conflicted map point keeps both seller coordinates and shows the latest point',async({page})=>{
 const state=await seed(page);state.locationConflict=true;state.pointConflict=true;await page.setViewportSize({width:375,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');await page.locator('.rst-profile-section').getByRole('button',{name:'Modifier · Adresse'}).click();const form=page.locator('.rst-profile-editor');await form.locator('details summary').click();await form.locator('input[type=number]').nth(0).fill('-4.4');await form.locator('input[type=number]').nth(1).fill('15.4');await form.getByRole('button',{name:'Enregistrer'}).click();await form.getByRole('button',{name:restaurantText('fr','reload')}).click();await expect(form.locator('.rst-current')).toContainText('-4.5');await expect(form.locator('.rst-current')).toContainText('16.5');await form.getByRole('button',{name:restaurantText('fr','reconcile')}).click();await expect(form.locator('input[type=number]').nth(0)).toHaveValue('-4.4');await expect(form.locator('input[type=number]').nth(1)).toHaveValue('15.4');await form.getByRole('button',{name:'Enregistrer'}).click();await expect(page.locator('.rst-profile-overview')).toBeVisible();expect(state.profileWrites[1].body.fields).toEqual({private_latitude:-4.4,private_longitude:15.4});
});
test('confirmed address save hides stale profile until a targeted refresh succeeds',async({page})=>{
 const state=await seed(page);state.makePublic();await page.setViewportSize({width:375,height:900});await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');await page.locator('.rst-profile-section').getByRole('button',{name:'Modifier · Adresse'}).click();const form=page.locator('.rst-profile-editor');await form.getByRole('radio',{name:'Afficher uniquement ma zone d’activité'}).check();await form.getByRole('checkbox',{name:/Je confirme/}).check();state.failProfileRefresh=true;await form.getByRole('button',{name:'Enregistrer'}).click();await expect(page.locator('.rst-profile-refresh')).toContainText('Adresse enregistrée');await expect(page.locator('.rst-profile-overview')).toHaveCount(0);await expect(page.locator('.management-mobile-nav button').first()).toBeDisabled();expect(state.profileWrites).toHaveLength(1);state.failProfileRefresh=false;await page.locator('.rst-profile-refresh').getByRole('button',{name:'Actualiser le profil'}).click();await expect(page.locator('.rst-profile-overview')).toBeVisible();await expect(page.locator('.rst-profile-refresh')).toHaveCount(0);await expect(page.locator('.management-mobile-nav button').first()).toBeEnabled();expect(state.profileWrites).toHaveLength(1);
});
for(const locale of ['fr','en','ln','sw'] as const)test(`profile forms ${locale} narrow`,async({page})=>{
 await seed(page);await page.setViewportSize({width:320,height:900});await page.goto(`/${locale}/shida/seller/restaurants/`);const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,sellerDesignCopy[locale].profile);const copy=restaurantProfileEditCopy[locale];
 await page.locator('.rst-profile-actions').getByRole('button',{name:restaurantText(locale,'edit')}).click();await expect(page.locator('.rst-profile-editor').getByRole('heading',{name:copy.identity})).toBeVisible();await page.locator('.rst-profile-editor').getByRole('button',{name:restaurantText(locale,'cancel')}).click();
 await page.locator('.rst-profile-section').first().getByRole('button').click();await expect(page.locator('.rst-profile-editor').getByRole('heading',{name:copy.address})).toBeVisible();await expect(page.locator('.management-mobile-nav')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(locale==='fr')await page.screenshot({path:`${evidence}/address-form-320.png`,fullPage:true});await page.locator('.rst-profile-editor').getByRole('button',{name:restaurantText(locale,'cancel')}).click();
 await page.locator('.rst-profile-section').nth(1).getByRole('button').click();await expect(page.locator('.rst-profile-editor').getByRole('heading',{name:copy.services})).toBeVisible();await expect(page.locator('.management-mobile-nav')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('profile separates unpublished, public unavailable and failed verification',async({page})=>{
 const state=await seed(page);state.publicAvailable=false;await page.goto('/fr/shida/seller/restaurants/');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,'Mon établissement');const profile=page.locator('.rst-profile-overview');await expect(profile.locator('.rst-profile-availability')).toContainText('Page publique indisponible');await expect(profile.locator('.rst-profile-intro')).toContainText('Statut enregistré : publié');
 state.publicError=true;await page.reload();const noticeAgain=page.locator('.website-statistics-notice .website-statistics-close');await noticeAgain.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await noticeAgain.isVisible())await noticeAgain.click();await managementNavigation(page,'Mon établissement');await expect(page.locator('.rst-profile-availability')).toContainText('Visibilité publique non vérifiée');state.publicError=false;state.publicAvailable=true;await page.locator('.rst-profile-availability').getByRole('button',{name:'Réessayer'}).click();await expect(page.locator('.rst-profile-availability')).toContainText('Page publique accessible');
 state.restaurant.status='inactive';await page.reload();const finalNotice=page.locator('.website-statistics-notice .website-statistics-close');await finalNotice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await finalNotice.isVisible())await finalNotice.click();await managementNavigation(page,'Mon établissement');await expect(page.locator('.rst-profile-intro')).toContainText('Statut enregistré : non publié');await expect(page.locator('.rst-profile-availability')).toHaveCount(0);
});
for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,375,820,1440])test(`review list ${locale} ${width}`,async({page})=>{
 const state=await seed(page);state.reviews=24;await page.setViewportSize({width,height:900});await page.goto(`/${locale}/shida/seller/restaurants/`);const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await managementNavigation(page,restaurantReviewCopy[locale].reviews);
 await expect(page.locator('.rst-review-summary')).toContainText('24');await expect(page.locator('.rst-review-list article')).toHaveCount(1);await expect(page.locator('.rst-review-list article')).toContainText(restaurantReviewCopy[locale].reviewer);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(locale==='fr'&&[375,1440].includes(width))await page.screenshot({path:`${evidence}/reviews-populated-${width}.png`,fullPage:true});
});
test('truthful failures, stock states, review pagination and QR output',async({page})=>{
 const state=await seed(page);await page.goto('/fr/shida/seller/restaurants/');const today=page.locator('.rst-today');await expect(today.getByText(operationsCopy.fr.empty,{exact:true})).toBeVisible();state.stock=3;state.empty=false;await today.getByRole('button',{name:'Actualiser',exact:true}).click();await expect(today.locator('.rst-metric-stock-attention strong')).toHaveText('3');await expect(today.locator('.rst-ops-work')).toHaveCount(1);state.stockError=true;await today.getByRole('button',{name:'Actualiser',exact:true}).click();await expect(today.locator('.rst-metric-stock strong')).toHaveText('3');await expect(today.locator('.rst-metric-stock').getByRole('button',{name:/Réessayer/})).toBeVisible();state.stockError=false;state.stock=0;state.stockDelay=800;await today.locator('.rst-metric-stock').getByRole('button',{name:'Réessayer'}).click();await expect(today.locator('.rst-metric-stock')).toBeVisible();await expect(today.locator('.rst-metric-stock strong')).toHaveText('0');
 state.reviewError=true;await managementNavigation(page,'Avis clients');await expect(page.locator('.rst-reviews').getByRole('alert')).toBeVisible();await expect(page.getByRole('heading',{name:'Pas encore d’avis'})).toHaveCount(0);state.reviewError=false;state.reviews=24;await page.locator('.rst-reviews').getByRole('button',{name:'Réessayer'}).click();await expect(page.locator('.rst-review-summary')).toContainText('4,3');await expect(page.locator('.rst-review-summary')).toContainText('24');await expect(page.locator('.rst-review-summary meter')).toHaveCount(5);await expect(page.locator('.rst-review-list')).toContainText('Modifié');await page.locator('.rst-review-list').getByRole('button',{name:'Réponse du restaurant'}).click();await page.locator('.rst-review-action textarea').fill('Merci pour votre retour');await page.locator('.rst-review-action').getByRole('button',{name:'Publier la réponse'}).click();await expect(page.locator('.rst-review-response')).toContainText('Merci pour votre retour');expect(state.reviewWrites).toHaveLength(1);await page.locator('.rst-reviews').getByRole('button',{name:'Suivant',exact:true}).click();await expect(page.locator('.rst-reviews')).toContainText('24');
 await managementNavigation(page,'Partager mon restaurant');await page.locator('.rst-sharing-destinations').getByRole('button',{name:restaurantSharingCopy.fr.menuWa}).click();await expect(page.getByRole('button',{name:restaurantSharingCopy.fr.standalone})).toBeEnabled();const download=page.waitForEvent('download');await page.getByRole('button',{name:restaurantSharingCopy.fr.standalone}).click();expect((await download).suggestedFilename()).toBe('SHIDA-menu-QR.png');
 await page.context().grantPermissions(['clipboard-read','clipboard-write']);await page.getByRole('button',{name:'Copier le lien',exact:true}).click();await expect(page.getByText('Lien copié',{exact:true})).toBeVisible();expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('https://nihiloba.com/go/TEST_menu');
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:()=>Promise.reject(new DOMException('cancelled','AbortError'))}));await page.locator('.rst-share-panel').getByRole('button',{name:'Partager',exact:true}).click();await expect(page.locator('.rst-share-panel').getByText(refinementCopy.fr.failure)).toHaveCount(0);
 const printWindow=page.waitForEvent('popup');await page.getByRole('button',{name:'Imprimer',exact:true}).click();const printed=await printWindow;await expect(printed.locator('img')).toHaveAttribute('alt','Restaurant SHIDA Test · Menu sur WhatsApp');await expect(printed.locator('nav,aside')).toHaveCount(0);await printed.close();
 const pixels=await page.locator('.rst-share-panel canvas').evaluate((canvas:HTMLCanvasElement)=>({data:Array.from(canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data),width:canvas.width,height:canvas.height}));
 const {RGBLuminanceSource,BinaryBitmap,HybridBinarizer,QRCodeReader}=await import('@zxing/library');const rgba=pixels.data;const rgb=Int32Array.from({length:pixels.width*pixels.height},(_,i)=>(rgba[i*4]<<16)|(rgba[i*4+1]<<8)|rgba[i*4+2]);expect(new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(rgb,pixels.width,pixels.height)))).getText()).toBe('https://nihiloba.com/go/TEST_menu');
 await page.locator('.rst-sharing-destinations').getByRole('button',{name:restaurantSharingCopy.fr.malewaWa,exact:true}).click();await expect(page.getByRole('link',{name:'Tester le lien'})).toHaveAttribute('href','https://nihiloba.com/go/TEST_restaurant');expect(state.writes.every(write=>write.path.includes('/links/'))).toBe(true);
});
for(const locale of ['fr','en','ln','sw'] as const)test(`sharing destinations ${locale}`,async({page})=>{
 const state=await seed(page);await page.setViewportSize({width:locale==='fr'?320:390,height:844});
 await page.goto(`${locale==='en'?'':'/'+locale}/shida/seller/restaurants/?establishment=RST_refine&tab=sharing`);
 const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();
 const share=page.locator('.rst-sharing-flat'),copy=restaurantSharingCopy[locale];await expect(share).toBeVisible();
 await expect(page.locator('.management-mobile-nav')).toBeAttached();
 await expect(share.getByRole('link',{name:refinementCopy[locale].test})).toHaveAttribute('href',`https://nihiloba.com${locale==='en'?'':'/'+locale}/shida/restaurants/RST_refine`);
 await expect(share).toContainText(copy.malewaPage);await expect(share).toContainText(copy.onlineMenu);
 await share.getByRole('button',{name:copy.onlineMenu,exact:true}).click();
 await expect(share.getByRole('link',{name:refinementCopy[locale].test})).toHaveAttribute('href',`https://nihiloba.com${locale==='en'?'':'/'+locale}/shida/restaurants/RST_refine/menu`);
 await share.getByRole('button',{name:copy.malewaWa,exact:true}).click();
 await expect(share.getByRole('link',{name:refinementCopy[locale].test})).toHaveAttribute('href','https://nihiloba.com/go/TEST_restaurant');
 await share.getByRole('button',{name:copy.menuWa,exact:true}).click();
 await expect(share.getByRole('link',{name:refinementCopy[locale].test})).toHaveAttribute('href','https://nihiloba.com/go/TEST_menu');
 expect(state.writes.filter(write=>write.path.includes('/links/'))).toHaveLength(2);
 const pixels=await share.locator('canvas').evaluate((canvas:HTMLCanvasElement)=>({data:Array.from(canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data),width:canvas.width,height:canvas.height}));
 const {RGBLuminanceSource,BinaryBitmap,HybridBinarizer,QRCodeReader}=await import('@zxing/library');const rgba=pixels.data;const rgb=Int32Array.from({length:pixels.width*pixels.height},(_,i)=>(rgba[i*4]<<16)|(rgba[i*4+1]<<8)|rgba[i*4+2]);expect(new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(rgb,pixels.width,pixels.height)))).getText()).toBe('https://nihiloba.com/go/TEST_menu');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(locale==='fr'){const download=page.waitForEvent('download');await share.getByRole('button',{name:copy.branded}).click();expect((await download).suggestedFilename()).toBe('SHIDA-menu.png');await page.evaluate(()=>{(document.activeElement as HTMLElement)?.blur();});await page.screenshot({path:`${evidence}/sharing-320.png`,fullPage:true});}
});
test('sharing copies the exact link, prints the poster and keeps fallback behavior',async({page})=>{
 const state=await seed(page);await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=sharing');
 const share=page.locator('.rst-sharing-flat');await expect(share.locator('canvas')).toBeVisible();
 await page.context().grantPermissions(['clipboard-read','clipboard-write']);
 await share.getByRole('button',{name:refinementCopy.fr.copyLink}).click();
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('https://nihiloba.com/fr/shida/restaurants/RST_refine');
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:undefined}));
 await share.getByRole('button',{name:refinementCopy.fr.shareAction}).click();
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('https://nihiloba.com/fr/shida/restaurants/RST_refine');
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:()=>Promise.reject(new Error('unsupported'))}));
 await share.getByRole('button',{name:refinementCopy.fr.shareAction}).click();
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('https://nihiloba.com/fr/shida/restaurants/RST_refine');
 const popup=page.waitForEvent('popup');await share.getByRole('button',{name:refinementCopy.fr.print}).click();
 const printed=await popup;await expect(printed.locator('img')).toHaveAttribute('alt','Restaurant SHIDA Test · Page du Malewa');
 await expect(printed.locator('img')).toHaveAttribute('src',/^data:image\/png;base64,/);
 const posterPixels=await printed.locator('img').evaluate(async(img:HTMLImageElement)=>{await img.decode();const sheet=document.createElement('canvas');sheet.width=800;sheet.height=1050;const context=sheet.getContext('2d')!;context.drawImage(img,0,0);const region=context.getImageData(144,280,512,512);return {data:Array.from(region.data),width:512,height:512};});
 const {RGBLuminanceSource,BinaryBitmap,HybridBinarizer,QRCodeReader}=await import('@zxing/library');const rgba=posterPixels.data;const rgb=Int32Array.from({length:posterPixels.width*posterPixels.height},(_,i)=>(rgba[i*4]<<16)|(rgba[i*4+1]<<8)|rgba[i*4+2]);
 expect(new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(rgb,512,512)))).getText()).toBe('https://nihiloba.com/fr/shida/restaurants/RST_refine');
 await printed.close();
 expect(state.writes.filter(write=>write.path.includes('/links/'))).toHaveLength(0);
});
test('switching destination invalidates a delayed branded QR export',async({page})=>{
 const state=await seed(page);state.publicLogo='https://res.cloudinary.com/dbrxpvmzp/image/upload/test-logo.png';
 await page.route('https://res.cloudinary.com/dbrxpvmzp/image/upload/test-logo.png',async route=>{await new Promise(resolve=>setTimeout(resolve,900));await route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==','base64')});});
 await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=sharing');
 const share=page.locator('.rst-sharing-flat');await expect(share.locator('canvas')).toBeVisible();
 const downloads:string[]=[];page.on('download',download=>downloads.push(download.suggestedFilename()));
 await share.getByRole('button',{name:restaurantSharingCopy.fr.branded}).click({noWaitAfter:true});
 await share.getByRole('button',{name:restaurantSharingCopy.fr.onlineMenu,exact:true}).click();
 await expect(share.getByRole('link',{name:refinementCopy.fr.test})).toHaveAttribute('href','https://nihiloba.com/fr/shida/restaurants/RST_refine/menu');
 await page.waitForTimeout(1700);expect(downloads).toEqual([]);
});
test('sharing never offers a private or unverified destination',async({page})=>{
 const state=await seed(page);state.publicAvailable=false;await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=sharing');
 const share=page.locator('.rst-sharing-flat');await expect(share).toContainText(restaurantSharingCopy.fr.unpublished);
 await expect(share.locator('canvas')).toHaveCount(0);await expect(share.getByRole('link',{name:'Tester le lien'})).toHaveCount(0);
 await share.getByRole('button',{name:restaurantSharingCopy.fr.menuWa}).click();await expect(share).toContainText(restaurantSharingCopy.fr.unpublished);
 expect(state.writes.filter(write=>write.path.includes('/links/'))).toHaveLength(0);
 state.publicError=true;await share.getByRole('button',{name:refinementCopy.fr.retry}).click();await expect(share).toContainText(restaurantSharingCopy.fr.unavailable);
});
for(const locale of ['fr','en','ln','sw'] as const)test(`hours overview and closure editing ${locale}`,async({page})=>{
 const state=await seed(page);await page.setViewportSize({width:locale==='fr'?320:390,height:844});
 await page.goto(`${locale==='en'?'':'/'+locale}/shida/seller/restaurants/?establishment=RST_refine&tab=hours`);
 const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();
 const overview=page.locator('.rst-hours-flat');await expect(overview).toBeVisible();await expect(overview.locator('.rst-hours-week>div')).toHaveCount(7);
 await expect(overview.locator('[aria-current=date]')).toHaveCount(1);await expect(overview).toContainText(refinementCopy[locale].nextDay);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await overview.getByRole('button',{name:restaurantText(locale,'edit'),exact:true}).click();
 await expect(page.locator('.management-mobile-nav')).toBeAttached();
 const save=page.getByRole('button',{name:restaurantText(locale,'save'),exact:true});await expect(save).toBeDisabled();
 const closure=page.locator('.rst-hours-closure').first();await expect(closure).toBeVisible();
 await closure.getByLabel(refinementCopy[locale].start,{exact:true}).fill('2026-12-20T11:00');await expect(closure.getByLabel(refinementCopy[locale].start,{exact:true})).toBeFocused();await expect(save).toBeEnabled();
 if(locale==='fr'){
  await page.locator('.rst-hours-closure').getByRole('button',{name:/Retirer/}).click();
  await expect(page.locator('.rst-hours-closures')).toContainText('Aucune fermeture exceptionnelle prévue.');
  await page.locator('.rst-hours-closures').getByRole('button',{name:refinementCopy.fr.addClosure}).click();
  await page.locator('.rst-hours-closure').getByLabel('Début',{exact:true}).fill('2026-12-21T10:00');
  await page.locator('.rst-hours-closure').getByLabel('Fin',{exact:true}).fill('2026-12-21T14:00');
 }
 expect(await page.locator('.rst-hours-editor').evaluate((form:HTMLFormElement)=>Array.from(form.querySelectorAll('input:invalid')).map(input=>({name:input.getAttribute('aria-label'),value:(input as HTMLInputElement).value,reason:(input as HTMLInputElement).validationMessage})))).toEqual([]);
 await save.click();await page.getByRole('dialog').getByRole('button',{name:settingsCopy[locale].confirm,exact:true}).click();
 await expect.poll(()=>state.writes.filter(write=>write.path.endsWith('/hours')).length).toBe(1);
 const fields=state.writes.find(write=>write.path.endsWith('/hours'))!.body.fields!;
 expect(fields.windows).toBeUndefined();expect(fields.closures).toHaveLength(1);
 const saved=fields.closures as Array<Record<string,unknown>>;
 expect(Object.keys(saved[0]).sort()).toEqual(['ends_at','starts_at']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(locale==='fr')await page.screenshot({path:`${evidence}/hours-closure-320.png`,fullPage:true});
});
test('hours copying, unknown state, overnight overlap and failed save retain edits',async({page})=>{
 const state=await seed(page);state.hoursKnown=false;await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=hours');const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();await page.locator('.rst-hours-flat').getByRole('button',{name:restaurantText('fr','edit'),exact:true}).click();await expect(page.getByText(refinementCopy.fr.unknown,{exact:true})).toBeVisible();await expect(page.locator('.rst-week-day')).toHaveCount(0);await page.getByLabel('Horaires connus',{exact:true}).check();await expect(page.locator('.rst-week-day')).toHaveCount(7);
 const monday=page.getByRole('group',{name:'lundi',exact:true});await monday.getByRole('checkbox').check();await monday.getByLabel('Début',{exact:true}).fill('11:00');await monday.getByLabel('Fin',{exact:true}).fill('14:00');await monday.getByRole('button',{name:/Ajouter un autre/}).click();await monday.getByLabel('Début',{exact:true}).nth(1).fill('18:00');await monday.getByLabel('Fin',{exact:true}).nth(1).fill('22:00');
 await monday.getByLabel('Fin',{exact:true}).first().fill('11:00');await expect(page.getByText('L’heure de fermeture doit être différente de l’ouverture.')).toBeVisible();await monday.getByLabel('Fin',{exact:true}).first().fill('14:00');
 await page.getByRole('button',{name:'Copier des horaires',exact:true}).click();await page.locator('.rst-week-targets').getByLabel('mardi',{exact:true}).check();await page.getByRole('button',{name:'Remplacer ces horaires',exact:true}).click();const tuesday=page.getByRole('group',{name:'mardi',exact:true});await expect(tuesday.getByLabel('Début',{exact:true})).toHaveCount(2);await expect(tuesday.getByLabel('Début',{exact:true}).nth(1)).toHaveValue('18:00');
 const sunday=page.getByRole('group',{name:'dimanche',exact:true});await sunday.getByRole('checkbox').check();await sunday.getByLabel('Début',{exact:true}).fill('22:00');await sunday.getByLabel('Fin',{exact:true}).fill('12:00');await expect(page.getByText(refinementCopy.fr.overlap,{exact:true})).toBeVisible();await sunday.getByLabel('Fin',{exact:true}).fill('01:00');await expect(page.getByText(refinementCopy.fr.overlap,{exact:true})).toHaveCount(0);
 await page.evaluate(()=>{HTMLElement.prototype.requestFullscreen=()=>Promise.reject(new Error('fixture'));});await page.locator('.rst-focus-toolbar').getByRole('button',{name:'Plein écran',exact:true}).filter({visible:true}).click();await page.keyboard.press('Escape');await expect(tuesday.getByLabel('Début',{exact:true}).nth(1)).toHaveValue('18:00');
 state.failSave=true;await page.getByRole('button',{name:'Enregistrer les modifications',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Confirmer le changement',exact:true}).click();await expect.poll(()=>state.writes.filter(w=>w.path.endsWith('/hours')).length).toBe(1);await expect(tuesday.getByLabel('Début',{exact:true}).nth(1)).toHaveValue('18:00');const write=state.writes.find(w=>w.path.endsWith('/hours'))!;expect(write.body.fields?.confirm).toBe(true);expect(write.body.fields?.closures).toBeUndefined();expect(write.body.fields?.windows).toHaveLength(5);
});
test('hours editor warns on changed navigation and leaves clean edits without a warning',async({page})=>{
 await seed(page);await page.setViewportSize({width:320,height:844});
 await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=hours');
 const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();
 await page.locator('.rst-hours-flat').getByRole('button',{name:'Modifier'}).click();
 const form=page.locator('.rst-hours-editor');await expect(form).toBeVisible();
 await page.locator('.management-mobile-nav').getByRole('button',{name:'Aujourd’hui'}).click();
 await expect(page.getByRole('dialog',{name:'Quitter ce formulaire ?'})).toHaveCount(0);
 await expect(form).toHaveCount(0);
 await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=hours');
 await page.locator('.rst-hours-flat').getByRole('button',{name:'Modifier'}).click();
 const closure=page.locator('.rst-hours-closure').first();const start=closure.getByLabel('Début',{exact:true});
 await start.fill('2026-12-20T11:00');await start.fill('2026-12-20T10:00');
 await page.locator('.management-mobile-nav').getByRole('button',{name:'Aujourd’hui'}).click();
 await expect(page.getByRole('dialog',{name:'Quitter ce formulaire ?'})).toHaveCount(0);
 await expect(form).toHaveCount(0);
 await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=hours');
 await page.locator('.rst-hours-flat').getByRole('button',{name:'Modifier'}).click();
 await page.locator('.rst-hours-closure').first().getByLabel('Début',{exact:true}).fill('2026-12-20T11:00');
 await page.locator('.management-mobile-nav').getByRole('button',{name:'Aujourd’hui'}).click();
 await expect(page.getByRole('dialog',{name:'Quitter ce formulaire ?'})).toBeVisible();
 await page.getByRole('button',{name:'Rester ici'}).click();await expect(form).toBeVisible();
});
test('hours reconcile keeps edited periods when a concurrent save made the schedule unknown',async({page})=>{
 const state=await seed(page);await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=hours');
 const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();
 await page.locator('.rst-hours-flat').getByRole('button',{name:'Modifier'}).click();
 const monday=page.getByRole('group',{name:'lundi',exact:true});await monday.getByLabel('Début',{exact:true}).first().fill('10:00');
 state.hoursConflict=true;await page.getByRole('button',{name:'Enregistrer les modifications'}).click();await page.getByRole('dialog').getByRole('button',{name:'Confirmer le changement'}).click();
 await expect.poll(()=>state.writes.length).toBe(1);
 await page.getByRole('dialog').getByRole('button',{name:settingsCopy.fr.cancel}).click();
 await page.getByRole('button',{name:'Charger les valeurs actuelles'}).click();
 await page.getByRole('button',{name:'Conserver mes modifications sur ces valeurs actuelles'}).click();
 await expect(page.getByRole('dialog',{name:'Vérifier les horaires concurrents'})).toBeVisible();
 await page.getByRole('dialog').getByRole('button',{name:'Appliquer mes modifications'}).click();
 await expect(monday.getByLabel('Début',{exact:true}).first()).toHaveValue('10:00');
 await page.getByRole('button',{name:'Enregistrer les modifications'}).click();await page.getByRole('dialog').getByRole('button',{name:'Confirmer le changement'}).click();
 await expect.poll(()=>state.writes.length).toBe(2);expect(state.writes[1].body.fields?.windows).toBeDefined();
});
test('hours reconcile preserves closed all week against concurrent periods',async({page})=>{
 const state=await seed(page);state.hoursKnown=false;state.hoursConflictNextKnown=true;
 await page.goto('/fr/shida/seller/restaurants/?establishment=RST_refine&tab=hours');
 const notice=page.locator('.website-statistics-notice .website-statistics-close');await notice.waitFor({state:'visible',timeout:5000}).catch(()=>{});if(await notice.isVisible())await notice.click();
 await page.locator('.rst-hours-flat').getByRole('button',{name:'Modifier'}).click();await page.getByLabel('Horaires connus',{exact:true}).check();
 await expect(page.locator('.rst-week-interval')).toHaveCount(0);
 state.hoursConflict=true;await page.getByRole('button',{name:'Enregistrer les modifications'}).click();await page.getByRole('dialog').getByRole('button',{name:'Confirmer le changement'}).click();
 await expect.poll(()=>state.writes.length).toBe(1);await page.getByRole('dialog').getByRole('button',{name:settingsCopy.fr.cancel}).click();
 await page.getByRole('button',{name:'Charger les valeurs actuelles'}).click();await page.getByRole('button',{name:'Conserver mes modifications sur ces valeurs actuelles'}).click();
 await page.getByRole('dialog',{name:'Vérifier les horaires concurrents'}).getByRole('button',{name:'Appliquer mes modifications'}).click();
 await expect(page.locator('.rst-week-interval')).toHaveCount(0);
 await page.getByRole('button',{name:'Enregistrer les modifications'}).click();await page.getByRole('dialog').getByRole('button',{name:'Confirmer le changement'}).click();
 await expect.poll(()=>state.writes.length).toBe(2);expect(state.writes[1].body.fields?.windows).toEqual([]);
});

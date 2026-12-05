import {test,expect,type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {photoText} from '../../app/lib/restaurant-photo-copy';
const photo=readFileSync('public/images/restaurants/restaurant-table-header-480.webp');
const replacement=readFileSync('public/images/restaurants/malewa-comptoir-480.webp');
const processed=readFileSync('public/shida-marketplace-menu.jpeg');
async function fixture(page:Page,locale='en',kind='restaurant'){
  let version=1,completed=false,uploads=0,attachments=0,failSelection=false;
  const draft={draft_ref:'RON_'+ 'a'.repeat(48),revision:'1'.repeat(64),status:'active',establishment_ref:null as string|null,fields:{food_business_type:kind,address_visibility:'broad',confirm_location:false} as Record<string,unknown>};
  const writes:{path:string;body:Record<string,unknown>}[]=[];
  const photoRequests:{url:string;method:string;binding:string|undefined;body:Buffer|null}[]=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url()),path=url.pathname.replace(/\/$/,'');
    if(url.origin!=='http://127.0.0.1:3088')return route.abort();
    if(!path.startsWith('/api/'))return route.continue();
    const reply=(json:unknown,status=200)=>route.fulfill({json,status});
    if(path.endsWith('/employment/session'))return reply({user:{display_name:'Isolated seller'},binding:'a'.repeat(64)});
    if(path.includes('/onboarding')){
      const method=route.request().method();if(method==='GET')return reply(path.endsWith('/current')?{draft}:draft);
      const body=route.request().postDataJSON();writes.push({path,body});
      if(path.endsWith('/confirm')){completed=true;draft.status='completed';draft.establishment_ref='RST_fixture';return reply(draft);}
      if(method==='PATCH'){Object.assign(draft.fields,body.fields);draft.revision=String(++version).repeat(64);}
      return reply(draft);
    }
    if(path.endsWith('/photo-uploads')){uploads++;photoRequests.push({url:route.request().url(),method:route.request().method(),binding:route.request().headers()['x-shida-session'],body:route.request().postDataBuffer()});return reply({upload_ref:'RPH_fixture',target:'establishment',item_ref:null,status:'staged',expires_at:'2026-12-03T10:00:00Z',revision:'2026-12-02T10:00:00Z'});}
    if(path.includes('/photo-uploads/')){
      if(path.endsWith('/preview'))return route.fulfill({contentType:'image/jpeg',body:processed});
      if(path.endsWith('/attach')){attachments++;photoRequests.push({url:route.request().url(),method:route.request().method(),binding:route.request().headers()['x-shida-session'],body:route.request().postDataBuffer()});}
      return reply({upload_ref:'RPH_fixture',target:'establishment',item_ref:null,status:attachments?'attached':'staged',expires_at:'2026-12-03T10:00:00Z',revision:'2026-12-02T10:00:00Z'});
    }
    const establishment={public_ref:'RST_fixture',revision:'2026-11-03T10:00:00Z',status:'draft',profile:draft.fields,location_confirmed:false,missing_publication_fields:['description','city','commune','quartier','timezone_name'],menu_currency:null,actions:['read','edit','menu','hours','preview']};
    if(path.endsWith('/personal/restaurants'))return reply({items:completed?[establishment]:[],total:completed?1:0,page:1,page_size:20,actions:['create']});
    if(path.endsWith('/RST_fixture')){if(failSelection){failSelection=false;return reply({detail:'fixture unavailable'},503);}return reply(establishment);}
    if(path.endsWith('/capabilities'))return reply({capabilities:[]});
    return reply({items:[],total:0,count:0,result:{items:[],total:0},capabilities:[]});
  });
  await page.goto(`${locale==='en'?'':'/'+locale}/shida/seller/restaurants?create=restaurant`);
  const notice=page.locator('.website-statistics-notice');
  await expect(notice).toBeVisible();
  await notice.locator('.website-statistics-actions button').nth(1).click();
  await expect(notice).toBeHidden();
  await expect(page.locator('.rc-content form')).toBeVisible();
  return {writes,draft,photoRequests,photoCounts:()=>({uploads,attachments}),failNextSelection:()=>{failSelection=true;}};
}
for(const width of [360,390,768,1024,1440])test(`private three-step creation at ${width}`,async({page})=>{
  await page.setViewportSize({width,height:1000});const state=await fixture(page);
  await page.getByRole('textbox',{name:'Name *',exact:true}).fill('Controlled Malewa');
  await page.getByRole('radio',{name:/Malewa/}).check();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`test-results/restaurant-onboarding/identity-${width}.png`,fullPage:true});
  await page.getByRole('button',{name:/Continue/}).click();
  expect(state.draft.fields.confirm_location).toBe(false);
  await page.getByRole('combobox',{name:/Country/}).selectOption('CD');
  await page.getByRole('textbox',{name:'City *'}).fill('Kinshasa');
  await page.getByRole('textbox',{name:'Commune *'}).fill('Gombe');
  await page.getByRole('textbox',{name:'Neighbourhood *'}).fill('Centre');
  await expect(page.locator('.rc-zone')).toContainText('Africa/Kinshasa');
  await page.screenshot({path:`test-results/restaurant-onboarding/location-${width}.png`,fullPage:true});
  await page.getByRole('button',{name:/Continue/}).click();
  expect(state.draft.fields).toMatchObject({country_code:'CD',city:'Kinshasa',timezone_name:'Africa/Kinshasa',address_visibility:'broad',confirm_location:true});
  await expect(page.locator('.rc-review')).toContainText('Controlled Malewa');
  await expect(page.getByRole('button',{name:/Create my private establishment/})).toBeDisabled();
  await page.getByRole('checkbox',{name:/I confirm these details/}).check();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`test-results/restaurant-onboarding/review-${width}.png`,fullPage:true});
  await page.getByRole('button',{name:/Create my private establishment/}).click();
  await expect(page.getByRole('heading',{name:'Prepare your establishment'})).toBeVisible();
  expect(state.writes.filter(write=>write.path.endsWith('/confirm'))).toHaveLength(1);
  expect(state.writes.find(write=>write.path.endsWith('/confirm'))?.body).toMatchObject({confirmed:true});
  expect(state.writes.some(write=>JSON.stringify(write.body).includes('"status":"active"'))).toBe(false);
});
test('saved draft survives reload with the single type selector',async({page})=>{
  const state=await fixture(page);await page.getByRole('textbox',{name:'Name *',exact:true}).fill('Restaurant draft');
  await page.getByRole('radio',{name:/Malewa/}).check();
  await page.getByRole('button',{name:/Continue/}).click();await page.reload();
  await expect(page.getByRole('textbox',{name:'Name *',exact:true})).toHaveValue('Restaurant draft');
  await expect(page.getByRole('radio',{name:/Malewa/})).toBeChecked();
  await expect(page.getByRole('combobox',{name:'Establishment type',exact:true})).toHaveCount(0);
  expect(state.writes.filter(w=>w.path.endsWith('/onboarding'))).toHaveLength(1);
});
test('a supported existing Café draft keeps its type across recovery',async({page})=>{
  const state=await fixture(page,'en','cafe');
  await expect(page.getByRole('radio',{name:/Café/})).toBeChecked();
  await page.getByRole('textbox',{name:'Name *',exact:true}).fill('Café draft');
  await page.getByRole('button',{name:/Continue/}).click();
  expect(state.draft.fields.food_business_type).toBe('cafe');
  await page.reload();
  await expect(page.getByRole('radio',{name:/Café/})).toBeChecked();
});
test('whitespace name cannot advance',async({page})=>{
  const state=await fixture(page,'en','');
  await page.getByRole('textbox',{name:'Name *',exact:true}).fill('  ');
  await page.getByRole('radio',{name:/Malewa/}).check();
  await page.getByRole('button',{name:/Continue/}).click();
  await expect(page.getByRole('alert').filter({hasText:'Enter a name'})).toBeVisible();
  expect(state.writes.filter(w=>w.path.endsWith('/onboarding'))).toHaveLength(1);
});
test('missing type cannot advance',async({page})=>{
  const state=await fixture(page,'en','');
  await page.getByRole('textbox',{name:'Name *',exact:true}).fill('Named restaurant');
  await page.getByRole('button',{name:/Continue/}).click();
  await expect(page.getByRole('heading',{name:/Introduce your establishment/})).toBeVisible();
  expect(state.writes.filter(w=>w.path.endsWith('/onboarding'))).toHaveLength(1);
});
test('optional photo can be replaced, removed and attached after private creation',async({page})=>{
  await page.setViewportSize({width:1024,height:900});const state=await fixture(page);
  const picker=page.locator('.rc-photo-picker input[type=file]');
  await picker.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('bad')});
  await expect(page.locator('.rc-photo-picker [role=alert]')).toContainText('JPEG');
  await picker.setInputFiles({name:'meal.webp',mimeType:'image/webp',buffer:photo});
  await expect(page.locator('.rc-photo-preview img')).toBeVisible();
  await picker.setInputFiles({name:'replacement.webp',mimeType:'image/webp',buffer:replacement});
  await expect(page.locator('.rc-photo-preview img')).toBeVisible();
  await page.getByRole('button',{name:'Remove photo'}).click();
  await expect(page.locator('.rc-photo-preview')).toHaveCount(0);
  await picker.setInputFiles({name:'final.webp',mimeType:'image/webp',buffer:replacement});
  await page.getByRole('textbox',{name:'Name *',exact:true}).fill('Photo restaurant');
  await page.getByRole('button',{name:/Continue/}).click();
  await page.getByRole('combobox',{name:/Country/}).selectOption('CD');
  await page.getByRole('textbox',{name:'City *'}).fill('Goma');
  await expect(page.locator('.rc-zone')).toContainText('Africa/Lubumbashi');
  await page.getByRole('button',{name:/Continue/}).click();
  await page.getByRole('checkbox',{name:/I confirm these details/}).check();
  await page.getByRole('button',{name:/Create my private establishment/}).click();
  await expect(page.getByRole('heading',{name:'Add your photo'})).toBeVisible();
  await expect(page.locator('.rst-photo-editor img')).toBeVisible();
  expect((await page.locator('.rc-photo-handoff .rc-content').boundingBox())!.width).toBeGreaterThan(600);
  await page.screenshot({path:'test-results/restaurant-onboarding/photo-handoff-desktop.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/restaurant-onboarding/photo-handoff-mobile.png',fullPage:true});
  expect(state.photoCounts()).toEqual({uploads:0,attachments:0});
  await page.getByRole('button',{name:photoText('en','upload'),exact:true}).click();
  await expect(page.getByRole('img',{name:photoText('en','processed'),exact:true})).toBeVisible();
  expect(state.photoCounts()).toEqual({uploads:1,attachments:0});
  expect(state.photoRequests[0].method).toBe('POST');
  expect(new URL(state.photoRequests[0].url).pathname.replace(/\/$/,'')).toBe('/api/shida/personal/restaurants/RST_fixture/photo-uploads');
  expect(new URL(state.photoRequests[0].url).searchParams.get('target')).toBe('establishment');
  expect(new URL(state.photoRequests[0].url).searchParams.get('expected_updated_at')).toBe('2026-11-03T10:00:00Z');
  expect(state.photoRequests[0].binding).toBe('a'.repeat(64));
  expect(state.photoRequests[0].body).toEqual(replacement);
  await page.getByLabel(photoText('en','consent')).check();
  state.failNextSelection();
  await page.getByRole('button',{name:photoText('en','confirm'),exact:true}).click();
  await expect(page.getByRole('alert').filter({hasText:/unavailable/i})).toBeVisible();
  await page.getByRole('button',{name:'Open management'}).click();
  await expect(page.getByRole('heading',{name:'Prepare your establishment'})).toBeVisible();
  expect(state.photoCounts()).toEqual({uploads:1,attachments:1});
  expect(state.photoRequests[1].binding).toBe('a'.repeat(64));
  expect(JSON.parse(state.photoRequests[1].body!.toString())).toMatchObject({target:'establishment',item_ref:null,confirm:true});
});
test('public address requires explicit disclosure and private operating fields stay separate',async({page})=>{
  const state=await fixture(page);
  await page.getByRole('textbox',{name:'Name *',exact:true}).fill('Public venue');
  await page.getByRole('button',{name:/Continue/}).click();
  await page.getByRole('combobox',{name:/Country/}).selectOption('CD');
  await page.getByRole('textbox',{name:'City *'}).fill('Lubumbashi');
  await page.getByRole('textbox',{name:/Street or avenue/}).fill('Private Street 51');
  await page.getByRole('textbox',{name:/Number or plot/}).fill('Secret plot');
  await page.getByRole('radio',{name:/Show my address to customers/}).check();
  await page.getByRole('textbox',{name:/Address shown to customers/}).fill('Market entrance');
  await page.getByRole('button',{name:/Continue/}).click();
  await expect(page.locator('.rc-review')).toHaveCount(0);
  await page.getByRole('checkbox',{name:/I confirm this address/}).check();
  await page.getByRole('button',{name:/Continue/}).click();
  expect(state.draft.fields).toMatchObject({private_avenue:'Private Street 51',private_number:'Secret plot',public_address:'Market entrance',timezone_name:'Africa/Lubumbashi',confirm_location:true});
});
test('public landmark alone works and optional map needs an explicit link',async({page})=>{
  const state=await fixture(page);
  await page.getByRole('textbox',{name:'Name *',exact:true}).fill('Landmark venue');
  await page.getByRole('button',{name:/Continue/}).click();
  await page.getByRole('combobox',{name:/Country/}).selectOption('CD');
  await page.getByRole('textbox',{name:'City *'}).fill('Goma');
  await page.getByText('Map position (optional)').click();
  await expect(page.getByRole('link',{name:'Show map preview'})).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.getByRole('spinbutton',{name:'Latitude'}).fill('-1.68');
  await page.getByRole('spinbutton',{name:'Longitude'}).fill('29.23');
  await expect(page.getByRole('link',{name:'Show map preview'})).toHaveAttribute('href',/openstreetmap\.org.*-1\.68.*29\.23/);
  await page.getByRole('radio',{name:/Show my address to customers/}).check();
  await page.getByRole('textbox',{name:/Public landmark/}).fill('Near the main market');
  await page.getByRole('checkbox',{name:/I confirm this address/}).check();
  await page.getByRole('button',{name:/Continue/}).click();
  expect(state.draft.fields).toMatchObject({landmark:'Near the main market',private_latitude:-1.68,private_longitude:29.23,confirm_location:true});
});
test('unresolved city preserves draft and does not guess viewer time zone',async({page})=>{
  const state=await fixture(page);
  await page.getByRole('textbox',{name:'Name *',exact:true}).fill('Unknown venue');
  await page.getByRole('button',{name:/Continue/}).click();
  await page.getByRole('combobox',{name:/Country/}).selectOption('CD');
  await page.getByRole('textbox',{name:'City *'}).fill('Unknown city');
  await expect(page.locator('.rc-zone')).toContainText('Time zone could not be determined');
  await page.getByRole('button',{name:/Continue/}).click();
  expect(state.draft.fields.timezone_name).toBeNull();
  await page.reload();
  await page.getByRole('button',{name:/Continue/}).click();
  await expect(page.getByRole('textbox',{name:'City *'})).toHaveValue('Unknown city');
});
for(const locale of ['fr','ln','sw'])test(`localized private wizard ${locale}`,async({page})=>{
  await fixture(page,locale);await expect(page.locator('.rc-content h1')).not.toHaveText('Create my establishment');
  expect(await page.locator('.rc-content').innerText()).not.toMatch(/undefined|restaurant_r1_/);
});

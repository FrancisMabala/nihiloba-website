import {test,expect,type Page} from '@playwright/test';
import {myProfilesCopy} from '../../app/lib/my-profiles-copy';
import {customerReceiptCopy} from '../../app/lib/customer-receipt-copy';

async function fixture(page:Page){
 await page.route('**/api/**',route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  const reply=(json:unknown,status=200)=>route.fulfill({json,status});
  if(path.endsWith('/employment/session'))return reply({binding:'a'.repeat(64),user:{display_name:'Test Person'}});
  if(path.endsWith('/personal/public-profile'))return reply({avatar:null,display_name:'Test Person'});
  if(path.endsWith('/personal/candidate'))return reply({profiles:[{reference:'CND_test',type:'professional',archived:true}]});
  if(path.endsWith('/customer/id'))return reply({number:null});
  if(path.endsWith('/customer/receipts'))return reply({items:[],has_more:false});
  if(path.endsWith('/security/navigation'))return reply({markets:['wenze','services','meda'],organization_management:false,travel_profiles:[],activity_counts:{listings:1}});
  if(path.endsWith('/wenze/stores'))return reply({stores:[{public_ref:'WNZ_test',name:'Boutique test',status:'active',catalog_ready:true,visible:'true'}]});
  if(path.endsWith('/restaurants'))return reply({items:[],total:0,actions:[]});
  if(path.endsWith('/services/capabilities'))return reply({capabilities:['profile']});
  if(path.endsWith('/services'))return reply({profiles:[]});
  return reply({},404);
 });
}

for(const locale of ['fr','en','ln','sw'] as const)for(const width of [320,390,1280])test(`profiles ${locale} ${width}`,async({page},info)=>{
 await fixture(page);await page.setViewportSize({width,height:800});
 await page.goto(`${locale==='en'?'':`/${locale}`}/shida/space?view=profiles`);
 const area=page.locator('.my-profiles'),c=myProfilesCopy[locale],receipt=customerReceiptCopy[locale];
 await expect(area.getByRole('heading',{name:'Test Person'})).toBeVisible();
 await expect(area.getByRole('link',{name:c.modify,exact:true})).toBeVisible();
 await expect(area.locator('.my-profile-group').filter({has:page.getByRole('heading',{name:c.employment})})).toContainText(c.archived);
 await expect(area.locator('.my-profile-group').filter({has:page.getByRole('heading',{name:'Wenze'})})).toContainText('Boutique test');
 await expect(area.locator('.my-profile-group').filter({has:page.getByRole('heading',{name:'Meda'})})).toContainText(c.medaListings);
 await expect(area.getByRole('button',{name:receipt.obtain,exact:true})).toBeVisible();
 await expect(area.locator('.customer-receipts')).toContainText(receipt.empty);
 await expect(area.locator('.customer-receipts nav')).toHaveCount(0);
 await expect(area.getByRole('alert')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(locale==='fr'&&[390,1280].includes(width)){await page.getByRole('button',{name:'Tout refuser'}).click();await page.screenshot({path:info.outputPath(`profiles-${width}.png`),fullPage:true});}
});

test('account photo uses the session-bound avatar endpoint',async({page})=>{
 await fixture(page);
 const asset='PAV_'+'a'.repeat(32);
 let authenticatedImage=false;
 await page.route('**/api/shida/personal/public-profile/**',route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
  if(path.endsWith('/public-profile'))return route.fulfill({json:{avatar:{asset_ref:asset},display_name:'Test Person'}});
  authenticatedImage=route.request().headers()['x-shida-session']==='a'.repeat(64);
  return route.fulfill({body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9o4vYAAAAASUVORK5CYII=','base64'),contentType:'image/png'});
 });
 await page.goto('/fr/shida/space?view=profiles');
 await expect(page.locator('.my-profile-photo img')).toBeVisible();
 expect(authenticatedImage).toBe(true);
});

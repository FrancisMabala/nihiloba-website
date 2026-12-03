import {test,expect,type Page} from '@playwright/test';
import {medaRelayPreferenceCopy,medaDeliveryCopy} from '../../app/lib/meda-delivery-copy';

async function postOrigin(page:Page){
 await page.route('**/api/shida/**',async route=>{
  if(route.request().method()!=='POST')return route.fallback();
  const response=await route.fetch({headers:{...route.request().headers(),origin:'https://nihiloba.com','sec-fetch-site':'same-origin'}});
  await route.fulfill({response});
 });
}
async function personal(page:Page,path:string,body?:object){
 return page.evaluate(async({path,body})=>{
  const session=await fetch('/api/shida/employment/session/').then(response=>response.json());
  const response=await fetch('/api/shida/personal/meda/'+path,{method:body?'POST':'GET',headers:{'x-shida-session':session.binding,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  return {status:response.status,data:await response.json()};
 },{path,body});
}

test('real PostgreSQL Meda web messages and explicit WhatsApp preference on mobile',async({browser},info)=>{
 const sender=await browser.newContext({viewport:{width:390,height:844}});
 await sender.addCookies([{name:'nihiloba_personal_session',value:'meda-acceptance-sender-session',domain:'127.0.0.1',path:'/'}]);
 const page=await sender.newPage();await postOrigin(page);
 page.on('response',response=>{if(response.url().includes('relay-preference'))console.log('PREFERENCE_RESPONSE',response.status());});
 await page.goto('/shida/meda/');
 const listings=await page.request.get('/api/shida/meda/listings/');expect(listings.status()).toBe(200);
 const rows=(await listings.json()).items as {reference:string;title:string}[];
 const listing=rows.find(row=>row.title==='Paris to Kinshasa');expect(listing).toBeDefined();
 const before=await personal(page,'relay-preference/');expect(before.status).toBe(200);
 if(before.data.whatsapp_text_relay)expect((await personal(page,'relay-preference/',{whatsapp_text_relay:false})).status).toBe(200);
 const question=await personal(page,`listings/${listing!.reference}/questions/`,{operation_key:'batch07b-web-question',body:'Can you take books on this trip?'});
 expect(question.status).toBe(200);
 const reference=question.data.reference as string;expect(reference).toBeTruthy();
 await page.goto(`/shida/meda/?view=conversation&ref=${reference}`);
 await expect(page.locator('.meda-conversation')).toBeVisible();
 await expect(page.getByText('Can you take books on this trip?')).toBeVisible();
 const toggle=page.getByRole('checkbox',{name:medaRelayPreferenceCopy.en.label});
 await expect(toggle).not.toBeChecked();
 if(await page.getByRole('alert').filter({hasText:medaRelayPreferenceCopy.en.error}).isVisible())await page.getByRole('button',{name:medaRelayPreferenceCopy.en.retry}).click();
 await expect(toggle).toBeEnabled();await toggle.click();await expect(toggle).toBeChecked();
 await expect(page.getByRole('status').filter({hasText:medaRelayPreferenceCopy.en.saved})).toBeVisible();
 const after=await personal(page,'relay-preference/');expect(after.status).toBe(200);expect(after.data.whatsapp_text_relay).toBe(true);
 await expect(page.locator('.meda-message-delivery').filter({hasText:medaDeliveryCopy.en.web_only})).toBeVisible();
 for(const width of [320,360,390,430,1280]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow at ${width}px`).toBe(true);}
 await page.screenshot({path:info.outputPath('meda-07b-mobile.png'),fullPage:true});
 await toggle.click();await expect(toggle).not.toBeChecked();expect((await personal(page,'relay-preference/')).data.whatsapp_text_relay).toBe(false);
 await sender.close();
});

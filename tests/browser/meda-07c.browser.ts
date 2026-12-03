import {test,expect,type BrowserContext,type Page} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {medaCopy} from '../../app/lib/meda-copy';
import {medaInitiationCopy} from '../../app/lib/meda-initiation-copy';
import {medaIntentionCopy} from '../../app/lib/meda-intention-copy';
import {medaParticipationCopy} from '../../app/lib/meda-participation-copy';
import {medaNegotiationCopy} from '../../app/lib/meda-negotiation-copy';

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAN0lEQVR4nO3RMQ0AMAzEQLf8OacQ3CWbD8BHcg4Mm+7qOh340A9UiVSJVIlUiVSJVIlUiVSJMA+hxgE/8m7SpQAAAABJRU5ErkJggg==','base64');

async function identity(context:BrowserContext,kind:'owner'|'sender'){
  await context.addCookies([{name:'nihiloba_personal_session',value:`meda-acceptance-${kind}-session`,domain:'127.0.0.1',path:'/'}]);
}
async function origin(page:Page){
  await page.route('**/api/shida/**',async route=>{
    if(route.request().method()!=='POST')return route.fallback();
    const response=await route.fetch({headers:{...route.request().headers(),origin:'https://nihiloba.com','sec-fetch-site':'same-origin'}});
    await route.fulfill({response});
  });
}
async function detail(page:Page,reference:string){
  return page.evaluate(async ref=>{
    const session=await fetch('/api/shida/employment/session/').then(r=>r.json());
    const response=await fetch(`/api/shida/personal/meda/enquiries/${ref}/`,{headers:{'x-shida-session':session.binding}});
    return {status:response.status,data:await response.json()};
  },reference);
}

test('real two-user negotiation stays held across mobile layouts',async({browser},info)=>{
  const owner=await browser.newContext({viewport:{width:390,height:844}});
  const sender=await browser.newContext({viewport:{width:390,height:844}});
  await identity(owner,'owner');await identity(sender,'sender');
  const a=await owner.newPage(),b=await sender.newPage();await origin(a);await origin(b);
  await b.goto('/shida/meda/');
  const privacy=b.getByRole('button',{name:'Reject all',exact:true});if(await privacy.isVisible())await privacy.click();
  await b.locator('.meda-public-card').filter({has:b.getByRole('heading',{name:'Paris to Kinshasa',exact:true})})
    .getByRole('button',{name:medaCopy.en.details,exact:true}).click();
  await b.getByRole('button',{name:medaInitiationCopy.en.request,exact:true}).click();
  const shipment=b.locator('.meda-initiation-form');
  const uploaded=b.waitForResponse(r=>r.url().endsWith('/meda/photos/')&&r.request().method()==='POST');
  await shipment.locator('input[type=file]').setInputFiles({name:'books.png',mimeType:'image/png',buffer:png});
  const photoResponse=await uploaded;
  expect(photoResponse.status(),JSON.stringify(await photoResponse.json())).toBe(200);
  await shipment.getByLabel(medaInitiationCopy.en.name,{exact:true}).fill('Printed books');
  await shipment.getByLabel(medaParticipationCopy.en.contents,{exact:true}).fill('Printed books shown in the photo');
  await shipment.getByLabel(medaParticipationCopy.en.weight,{exact:true}).fill('2');
  await shipment.getByLabel(medaParticipationCopy.en.packages,{exact:true}).fill('1');
  await shipment.getByRole('checkbox',{name:medaInitiationCopy.en.declaration}).check();
  await shipment.getByRole('button',{name:medaInitiationCopy.en.request,exact:true}).click();
  await expect(b.locator('.meda-conversation')).toBeVisible();
  const reference=new URL(b.url()).searchParams.get('ref')!;
  expect(reference).toBeTruthy();
  const fresh=await detail(b,reference);
  expect(fresh.status).toBe(200);
  expect(fresh.data.agreement.protocol).toBe(2);
  expect(fresh.data.agreement.confirmation_available).toBe(false);
  await expect(b.locator('.meda-agreement form')).toHaveCount(0);

  await a.goto(`/shida/meda/?view=conversation&ref=${reference}`);
  const ownerPrivacy=a.getByRole('button',{name:'Reject all',exact:true});if(await ownerPrivacy.isVisible())await ownerPrivacy.click();
  const negotiation=a.locator('.meda-negotiation');
  await expect(negotiation.getByRole('button',{name:medaIntentionCopy.en.propose,exact:true})).toBeVisible();
  await negotiation.getByRole('button',{name:medaIntentionCopy.en.propose,exact:true}).click();
  const form=negotiation.locator('form');
  await form.getByLabel(medaNegotiationCopy.en.basis).selectOption('kg');
  await form.locator('input[name=amount]').fill('13');
  await form.locator('select[name=payment_method]').selectOption('cash');
  await form.locator('select[name=payment_timing]').selectOption('delivery');
  await form.locator('textarea[name=collection_terms]').fill('Meet at the station');
  await form.locator('textarea[name=destination]').fill('Collect in town');
  await form.locator('textarea[name=conditions]').fill('Inspect the contents together');
  await form.locator('input[name=arrival]').fill(new Date(Date.now()+11*86400000).toISOString().slice(0,16));
  expect(await form.evaluate((element:HTMLFormElement)=>Array.from(element.elements)
    .filter(field=>field instanceof HTMLInputElement||field instanceof HTMLSelectElement||field instanceof HTMLTextAreaElement)
    .filter(field=>!field.checkValidity()).map(field=>({name:field.getAttribute('name'),value:field.value,reason:field.validationMessage})))).toEqual([]);
  await form.evaluate((element:HTMLFormElement)=>element.requestSubmit());
  await expect(negotiation.locator('.meda-negotiation-facts strong')).toContainText('26.00',{timeout:15000});
  const offered=await detail(a,reference);
  expect(offered.data.proposal.protocol).toBe(2);
  expect(offered.data.proposal.pricing.total).toBe('26.00');

  await b.reload();
  const senderNegotiation=b.locator('.meda-negotiation');
  await expect(senderNegotiation.getByRole('button',{name:medaIntentionCopy.en.accept,exact:true})).toBeVisible();
  await senderNegotiation.getByRole('button',{name:medaIntentionCopy.en.accept,exact:true}).click();
  await expect.poll(async()=>(await detail(b,reference)).data.proposal.status).toBe('accepted');
  await expect(senderNegotiation.getByText('No space is reserved.',{exact:false})).toBeVisible();
  const accepted=await detail(b,reference);
  expect(accepted.data.proposal.status).toBe('accepted');
  expect(accepted.data.agreement.confirmation_available).toBe(false);
  expect(accepted.data.agreement.mutual).toBeFalsy();
  await expect(b.locator('.meda-agreement form')).toHaveCount(0);
  const screenshotDir=process.env.MEDA_07C_SCREENSHOTS;
  if(screenshotDir)mkdirSync(screenshotDir,{recursive:true});
  for(const width of [320,360,390,430,1280]){
    await b.setViewportSize({width,height:844});
    expect(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow at ${width}px`).toBe(true);
    await b.screenshot({path:screenshotDir?join(screenshotDir,`meda-07c-${width}.png`):info.outputPath(`meda-07c-${width}.png`),fullPage:true});
  }
  await owner.close();await sender.close();
});

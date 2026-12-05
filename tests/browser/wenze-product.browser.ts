import {test,expect} from '@playwright/test';

for(const locale of ['en','fr','ln','sw'] as const)test(`${locale} public product reading order, payment and purchase`,async({page})=>{
  await page.route('**/api/**',route=>route.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:390,height:844});
  await page.goto(`${locale==='en'?'':'/'+locale}/shida/wenze/${locale==='fr'?'produits':'products'}/WNP_SHIRT/`);
  if(locale==='fr')await page.getByRole('button',{name:'Tout refuser'}).click();
  const product=page.locator('.wzp-product-detail');
  await expect(product.getByRole('heading',{name:'Cotton shirt'})).toBeVisible();
  await expect(product.locator('.wzp-product-gallery')).toBeVisible();
  const order=await product.locator('.wzp-product-gallery, .wzp-product-intro, .wzp-product-info').evaluateAll(elements=>elements.map(element=>element.getBoundingClientRect().top));
  expect(order[0]).toBeLessThan(order[1]);expect(order[1]).toBeLessThan(order[2]);
  await expect(product.locator('.wzp-payment-summary')).toContainText({fr:'Moyens de paiement',en:'Payment methods',ln:'Ndenge ya kofuta',sw:'Njia za malipo'}[locale]);
  await expect(product.locator('.wzp-safety-compact')).toBeVisible();
  await expect(product.locator('.wzp-safety-compact details')).not.toHaveAttribute('open','');
  await expect(product.locator('.wzp-report-action')).toBeVisible();
  await expect(product.locator('.wzp-product-share button')).toHaveCount(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(process.env.WENZE_BATCH1_EVIDENCE&&locale==='fr')await page.screenshot({path:`${process.env.WENZE_BATCH1_EVIDENCE}/fr-product-mobile.png`,fullPage:true});
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await expect(product.locator('.wzp-sticky-purchase')).toBeVisible();
  if(process.env.WENZE_BATCH1_EVIDENCE&&locale==='fr')await page.screenshot({path:`${process.env.WENZE_BATCH1_EVIDENCE}/fr-product-sticky.png`});
  await page.evaluate(()=>window.scrollTo(0,0));
  await expect(product.locator('.wzp-sticky-purchase')).toHaveCount(0);
  await page.setViewportSize({width:1024,height:900});
  const boxes=await product.locator('.wzp-product-gallery, .wzp-product-intro').evaluateAll(elements=>elements.map(element=>element.getBoundingClientRect()));
  expect(boxes[0].right).toBeLessThan(boxes[1].left);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(process.env.WENZE_BATCH1_EVIDENCE&&locale==='fr')await page.screenshot({path:`${process.env.WENZE_BATCH1_EVIDENCE}/fr-product-desktop.png`,fullPage:true});
});

test('sold-out and negotiable products keep their purchase restrictions',async({page})=>{
  await page.route('**/api/**',route=>route.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/shida/wenze/products/WNP_OUT/');
  await expect(page.getByRole('heading',{name:'Unavailable shirt'})).toBeVisible();
  await expect(page.locator('.wzp-sticky-purchase')).toHaveCount(0);
  await expect(page.locator('.wzp-product-purchase .wenze-cart-actions')).toHaveCount(0);
  await page.goto('/shida/wenze/products/WNP_NEG/');
  await expect(page.getByRole('heading',{name:'Negotiable shirt'})).toBeVisible();
  await expect(page.locator('.wzp-product-purchase')).toContainText('Negotiate');
  await expect(page.locator('.wzp-product-purchase a[href^="https://wa.me/"]')).toHaveCount(1);
});

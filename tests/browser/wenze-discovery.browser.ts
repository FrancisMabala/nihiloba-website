import {test,expect} from "@playwright/test";
for(const locale of ['en','fr','ln','sw'] as const)test(`compact Wenze discovery navigation ${locale}`,async({page})=>{
  const path=(locale==='en'?'':`/${locale}`)+'/shida/wenze';
  await page.route('**/api/shida/personal/**',r=>r.fulfill({status:401,json:{}}));
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto(path);
    const tabs=page.locator('.wz-public-tabs');
    await expect(tabs.locator('a')).toHaveCount(2);
    await expect(tabs.locator('a[aria-current=page]')).toHaveCount(1);
    const category=page.locator('.wz-category-browser:visible').first();
    await expect(category).toBeVisible();
    const chip=category.locator('.mp-chips').first(),more=category.locator('summary').first();
    const chipBox=await chip.boundingBox(),moreBox=await more.boundingBox();
    expect(chipBox!.x+chipBox!.width).toBeLessThanOrEqual(moreBox!.x+1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(locale==='fr'&&[320,390,1440].includes(width))await page.screenshot({path:`test-results/wenze-marketplace-${width}.png`});
  }
  await page.locator('.wz-public-tabs a').last().click();
  await expect(page).toHaveURL(/view=shops/);
  await expect(page.locator('.wz-public-tabs a[aria-current=page]')).toHaveCount(1);
});
test('seller invitations retain distinct artwork and readable layouts',async({page})=>{
  await page.route('**/api/shida/personal/**',route=>route.fulfill({status:401,json:{}}));
  await page.goto('/fr/shida/wenze');
  await page.getByRole('button',{name:'Tout refuser'}).click();
  const cards=page.locator('.wzp-selling article');
  await expect(cards).toHaveCount(2);
  await expect(cards.first().getByRole('link',{name:'Vendre un article'})).toBeVisible();
  await expect(cards.last().getByRole('link',{name:'Créer ma boutique'})).toBeVisible();
  const colors=await cards.evaluateAll(elements=>elements.map(element=>getComputedStyle(element).backgroundColor));
  expect(colors[0]).not.toBe(colors[1]);
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(width===390||width===1440)await page.locator('.wzp-selling').screenshot({path:`test-results/wenze-promotion-${width}.png`});
  }
});
for(const locale of ["en","fr"])test(`mobile catalog filters and continuation ${locale}`,async({page})=>{
  await page.route("**/api/shida/personal/**",r=>r.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:390,height:844});
  const path=(locale==="fr"?"/fr":"")+"/shida/wenze/catalog";
  await page.goto(path+"?currency=USD&min_price=10&variant_type=size&variant_option=M");
  await expect(page.getByRole("heading",{name:"Cotton shirt",exact:true})).toBeVisible();
  await expect(page.locator(".wenze-card-meta")).toContainText(locale==="fr"?"D’occasion":"Used");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:`docs/evidence/wenze-discovery/${locale}-mobile.png`,fullPage:true});
  await page.getByRole("button",{name:locale==="fr"?"Voir plus de produits":"Load more products"}).click();
  await expect(page.getByRole("heading",{name:"Second item",exact:true})).toBeVisible();
  const url=new URL(page.url());expect(url.searchParams.get("currency")).toBe("USD");
  expect(url.searchParams.get("variant_option")).toBe("M");
  await page.getByRole("button",{name:locale==="fr"?"Rechercher":"Search",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Cotton shirt",exact:true})).toBeVisible();
  expect(new URL(page.url()).searchParams.has("cursor")).toBe(false);
});

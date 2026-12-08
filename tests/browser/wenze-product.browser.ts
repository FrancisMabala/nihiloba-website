import {test,expect} from '@playwright/test';

test('individual seller identity, actions, and private-data boundary fit phone and desktop',async({page})=>{
  const ref='PPR_'+'a'.repeat(32);
  await page.route('**/api/shida/personal/**',route=>route.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:320,height:844});
  await page.goto(`/fr/shida/wenze/sellers/${ref}/`);
  await page.getByRole('button',{name:'Tout refuser'}).click();
  await expect(page.getByRole('heading',{name:'Amina Seller With a Long Public Name'})).toBeVisible();
  await expect(page.locator('.wzp-seller-heading')).toContainText('Kinshasa');
  await expect(page.locator('.wzp-seller-heading')).toContainText('Téléphone vérifié');
  await expect(page.locator('.wzp-seller-heading')).toContainText('juillet 2026');
  await expect(page.locator('body')).not.toContainText('PRIVATE_TEST_ADDRESS');
  await page.screenshot({path:'test-results/wenze-seller-correction-mobile.png',fullPage:true});
  await expect(page.locator('.wenze-product-card')).toHaveCount(1);
  await expect(page.locator('.wenze-product-card')).not.toContainText('Amina Seller With a Long Public Name');
  await expect(page.getByRole('button',{name:'Voir plus d’articles'})).toBeVisible();
  await page.evaluate(()=>history.replaceState(history.state,'',location.pathname+'?cursor=secret#private'));
  await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async (value:unknown)=>{sessionStorage.setItem('test-shared-profile',JSON.stringify(value));}}));
  await page.locator('.wzp-share-action summary').click();
  await page.getByRole('button',{name:'Partager avec une application'}).click();
  expect(JSON.parse(await page.evaluate(()=>sessionStorage.getItem('test-shared-profile')||'{}')).url).toBe(`http://127.0.0.1:3027/fr/shida/wenze/sellers/${ref}/`);
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied');}}}));
  await page.locator('.wzp-share-action').getByRole('button',{name:'Copier le lien'}).click();
  await expect(page.locator('.wzp-share-action [role="status"]')).toHaveText('Impossible de partager ce lien');
  await page.locator('.wzp-share-action summary').click();
  await page.evaluate(()=>history.replaceState(history.state,'',location.pathname));
  await page.locator('.wzp-seller-more summary').click();
  await expect(page.getByRole('button',{name:'Signaler le profil'})).toBeVisible();
  expect(await page.locator('.wzp-seller-more-panel').evaluate(element=>{const box=element.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth})).toBe(true);
  await page.getByRole('button',{name:'Signaler le profil'}).click();
  await expect(page.getByRole('region',{name:'Se connecter'})).toBeVisible();
  const relay=await page.request.get(`/api/shida/wenze-sellers/${ref}/?cursor=fixture-seller-next`);
  expect(relay.ok()).toBe(true);
  expect(await relay.text()).not.toContain('PRIVATE_TEST_ADDRESS');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.setViewportSize({width:768,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.setViewportSize({width:1440,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/wenze-seller-correction-desktop.png',fullPage:true});
  await page.getByRole('button',{name:'Voir plus d’articles'}).click();
  await expect(page.locator('.wenze-product-card')).toHaveCount(2);
  await expect(page.getByRole('button',{name:'Voir plus d’articles'})).toHaveCount(0);
  await page.locator('.wenze-product-card h2').getByRole('link',{name:'Refurbished phone'}).click();
  await expect(page).toHaveURL(/WNP_PHONE/);
  await page.goBack();
  await expect(page.locator('.wenze-product-card')).toHaveCount(2);
});

test('individual seller omits unavailable trust claims and shows an empty article state',async({page})=>{
  await page.route('**/api/shida/personal/**',route=>route.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:390,height:844});
  await page.goto(`/shida/wenze/sellers/PPR_${'b'.repeat(32)}/`);
  await page.getByRole('button',{name:'Reject all'}).click();
  await expect(page.getByRole('heading',{name:'New Seller'})).toBeVisible();
  await expect(page.locator('.wzp-seller-heading')).not.toContainText('Phone verified');
  await expect(page.locator('.wzp-seller-heading')).not.toContainText('Member since');
  await expect(page.getByRole('heading',{name:'0 available articles'})).toBeVisible();
  await expect(page.getByText('No articles are currently available.')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const [locale,share,more] of [
  ['ln','Kabola','Tala biloko mosusu'],
  ['sw','Shiriki','Tazama bidhaa zaidi'],
] as const)test(`${locale} individual seller controls remain localized and fit a phone`,async({page})=>{
  await page.route('**/api/shida/personal/**',route=>route.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:320,height:844});
  await page.goto(`/${locale}/shida/wenze/sellers/PPR_${'a'.repeat(32)}/`);
  await expect(page.getByRole('heading',{name:'Amina Seller With a Long Public Name'})).toBeVisible();
  await expect(page.locator('.wzp-share-action summary')).toHaveAttribute('aria-label',share);
  await expect(page.getByRole('button',{name:more})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const [locale,headings] of Object.entries({
  en:['New arrivals','Shops to discover'],
  fr:['Nouveautés','Boutiques à découvrir'],
  ln:['Biloko ya sika','Baboutique ya kotala'],
  sw:['Bidhaa mpya','Gundua maduka'],
}))test(`${locale} Wenze discovery sections fit a phone`,async({page})=>{
  await page.route('**/api/shida/personal/**',route=>route.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:390,height:844});
  await page.goto(`${locale==='en'?'':'/'+locale}/shida/wenze/`);
  for(const heading of headings)await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('discovery catalogue loads more without navigation and retains browsing context',async({page})=>{
  await page.route('**/api/shida/personal/**',route=>route.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:768,height:900});
  await page.goto('/fr/shida/wenze/catalog/?sort=discover');
  await expect(page.locator('.wenze-product-card')).toHaveCount(4);
  await expect(page).toHaveURL(/rotation_window=123/);
  await page.getByRole('button',{name:'Voir plus de produits'}).click();
  await expect(page.getByRole('heading',{name:'Additional shirt'})).toBeVisible();
  await expect(page.locator('.wenze-product-card')).toHaveCount(5);
  await expect(page.getByRole('button',{name:'Voir plus de produits'})).toHaveCount(0);
  await page.locator('.wenze-product-card h2').getByRole('link',{name:'Additional shirt'}).scrollIntoViewIfNeeded();
  await page.locator('.wenze-product-card h2').getByRole('link',{name:'Additional shirt'}).click();
  const clickedScroll=await page.evaluate(()=>JSON.parse(Object.entries(sessionStorage).find(([key])=>key.startsWith('wenze-products:fr:'))![1]).scrollY as number);
  await expect(page).toHaveURL(/WNP_EXTRA/);
  await page.goBack();
  await expect(page).toHaveURL(/sort=discover/);
  await expect(page).toHaveURL(/rotation_ceiling=WNP_AUDIO/);
  await expect(page.getByRole('heading',{name:'Additional shirt'})).toBeVisible();
  await expect.poll(async()=>Math.abs((await page.evaluate(()=>window.scrollY))-clickedScroll)).toBeLessThan(80);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('boutique catalogue adds more shops in place',async({page})=>{
  await page.route('**/api/shida/personal/**',route=>route.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/fr/shida/wenze/?view=shops');
  await expect(page.locator('.wenze-store-card')).toHaveCount(1);
  await page.getByRole('button',{name:'Voir plus de boutiques'}).click();
  await expect(page.locator('.wenze-store-card')).toHaveCount(2);
  await expect(page.getByRole('heading',{name:'Additional Boutique'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Voir plus de boutiques'})).toHaveCount(0);
  await page.locator('.wenze-store-card h2').getByRole('link',{name:'Additional Boutique'}).scrollIntoViewIfNeeded();
  await page.locator('.wenze-store-card h2').getByRole('link',{name:'Additional Boutique'}).click();
  const clickedScroll=await page.evaluate(()=>JSON.parse(Object.entries(sessionStorage).find(([key])=>key.startsWith('wenze-stores:fr:'))![1]).scrollY as number);
  await expect(page).toHaveURL(/WNZ_EXTRA/);
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Additional Boutique'})).toBeVisible();
  await expect.poll(async()=>Math.abs((await page.evaluate(()=>window.scrollY))-clickedScroll)).toBeLessThan(80);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('boutique page keeps identity compact and products first across widths',async({page})=>{
  await page.route('**/api/**',route=>new URL(route.request().url()).pathname.startsWith('/api/shida/wenze-reviews/')?route.fulfill({json:{items:[],total:0,summary:{average:null,count:0}}}):route.fulfill({status:401,json:{}}));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/fr/shida/wenze/WNZ_FIXTURE/');
  await page.getByRole('button',{name:'Tout refuser'}).click();
  const boutique=page.locator('.wzp-boutique');
  await expect(boutique.getByRole('heading',{name:'Controlled Boutique'})).toBeVisible();
  await expect(boutique.locator('.wzp-public-store-cover')).toHaveCount(0);
  await expect(boutique.locator('.wzp-store-heading')).not.toContainText('Isolated review shop.');
  await expect(boutique.locator('#about')).toContainText('Isolated review shop.');
  await expect(boutique.getByRole('button',{name:'Suivre la boutique'})).toHaveCount(0);
  await expect(boutique.getByRole('link',{name:'Mes favoris'})).toHaveCount(0);
  await expect(boutique.locator('.wenze-product-card')).toHaveCount(4);
  await expect(boutique.locator('#products .wzp-section-title')).toContainText('4 produits');
  await expect(boutique.locator('#products > h2')).toHaveCount(0);
  for(const control of [boutique.locator('.wzp-store-heading .wzp-relation-icon button'),boutique.locator('.wzp-store-heading .wzp-share-action summary'),boutique.locator('.wzp-store-menu summary')]){
    const box=await control.boundingBox();expect(box?.width).toBeGreaterThanOrEqual(40);expect(box?.width).toBeLessThanOrEqual(48);expect(box?.height).toBeGreaterThanOrEqual(40);
  }
  await boutique.locator('.wzp-store-menu summary').click();await expect(boutique.getByRole('link',{name:/WhatsApp/})).toHaveCount(0);await expect(boutique.getByRole('button',{name:'Signaler cette boutique'})).toBeVisible();await boutique.locator('.wzp-store-menu summary').click();
  await expect(boutique.locator('.wenze-product-card').first()).not.toContainText('Controlled Boutique');
  await expect(boutique.getByRole('link',{name:'Filtres'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/wenze-boutique-mobile.png',fullPage:true});
  await page.setViewportSize({width:1440,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/wenze-boutique-desktop.png',fullPage:true});
  await boutique.getByRole('link',{name:'À propos'}).click();
  await expect(page).toHaveURL(/#about$/);
});

for(const locale of ['en','fr','ln','sw'] as const)test(`${locale} single-product boutique stays compact`,async({page})=>{
  await page.route('**/api/**',route=>route.fulfill({status:401,json:{}}));
  for(const width of locale==='fr'?[320,390,768,1440]:[390]){
    await page.setViewportSize({width,height:900});
    await page.goto(`${locale==='en'?'':'/'+locale}/shida/wenze/WNZ_SINGLE/`);
    const boutique=page.locator('.wzp-boutique');
    await expect(boutique.getByRole('heading',{name:'One product boutique'})).toBeVisible();
    await expect(boutique.locator('.wzp-store-filter')).toHaveCount(0);
    await expect(boutique.locator('.wenze-product-card')).toHaveCount(1);
    await expect(boutique.locator('#about dl:empty')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(locale==='fr'&&[320,390,1440].includes(width))await page.screenshot({path:`test-results/wenze-boutique-single-${width}.png`});
  }
});

test('unavailable boutique cover collapses and accepted payment methods show configured facts',async({page})=>{
  let reviewReads=0;
  await page.route('**/api/**',route=>{if(new URL(route.request().url()).pathname.startsWith('/api/shida/wenze-reviews/')){reviewReads++;return route.fulfill({json:{items:[{review_ref:'RVW_fixture',rating:5,comment:'Good service',verified_experience:true}],total:2,summary:{average:4.5,count:2}}});}return route.fulfill({status:401,json:{}});});
  await page.setViewportSize({width:768,height:900});
  await page.goto('/shida/wenze/WNZ_PAY/');
  await page.getByRole('button',{name:'Reject all'}).click();
  const boutique=page.locator('.wzp-boutique');
  await expect(boutique.locator('.wzp-public-store-cover')).toBeHidden();
  await expect(boutique.locator('.wzp-payment-summary')).toContainText('Payment methods accepted by this shop');
  await expect(boutique.locator('.wzp-payment-summary')).toContainText('Mobile Money');
  await expect(boutique.locator('.wzp-payment-summary')).toContainText('Payments go directly to the shop');
  await expect(boutique.locator('.wzp-store-rating')).toContainText('4.5 ★ · 2');
  expect(reviewReads).toBe(1);
  await expect(boutique.locator('.wzp-store-menu summary')).toHaveAttribute('aria-label','More actions');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/wenze-boutique-tablet.png',fullPage:true});
});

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
  await expect(product.locator('.wzp-safety-compact')).toContainText({fr:'Vérifiez votre article avant de payer',en:'Check your item before paying',ln:'Talá eloko na yo liboso ya kofuta',sw:'Kagua bidhaa yako kabla ya kulipa'}[locale]);
  await expect(product.locator('.wzp-safety-compact details')).toHaveCount(0);
  await expect(product.locator('.wzp-report-action')).toBeVisible();
  await expect(product.locator('.wzp-favourites-link')).toHaveCount(0);
  await expect(product.locator('.wzp-product-share summary')).toHaveCount(1);
  const actionSizes=await product.locator('.wzp-gallery-actions .wzp-relation-icon button, .wzp-product-share summary').evaluateAll(elements=>elements.map(element=>({width:element.getBoundingClientRect().width,height:element.getBoundingClientRect().height})));
  expect(actionSizes).toEqual([{width:44,height:44},{width:44,height:44}]);
  await product.locator('.wzp-product-share summary').click();
  await expect(product.locator('.wzp-product-share').getByRole('button',{name:'WhatsApp'})).toBeVisible();
  await expect(product.locator('.wzp-product-share').getByRole('button',{name:{en:'Copy link',fr:'Copier le lien',ln:'Kopi lien',sw:'Nakili kiungo'}[locale]})).toBeVisible();
  expect(await product.locator('.wzp-product-share').getByRole('button',{name:{en:'Copy link',fr:'Copier le lien',ln:'Kopi lien',sw:'Nakili kiungo'}[locale]}).evaluate(element=>{const box=element.getBoundingClientRect();return document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)===element})).toBe(true);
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

for(const locale of ['en','fr','ln','sw'] as const)test(`${locale} delivery coverage wraps without clipping`,async({page})=>{
  await page.route('**/api/**',route=>route.fulfill({status:401,json:{}}));
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto(`${locale==='en'?'':'/'+locale}/shida/wenze/${locale==='fr'?'produits':'products'}/WNP_COVERAGE/`);
    const cookieNotice=page.locator('.website-statistics-notice');
    await cookieNotice.waitFor({state:'visible',timeout:2000}).catch(()=>{});
    if(await cookieNotice.isVisible())await cookieNotice.locator('.website-statistics-close').click();
    const coverage=page.locator('.shida-coverage-disclosure:visible');
    await expect(coverage).toBeVisible();
    await expect(coverage.locator('summary')).toContainText('14');
    await coverage.locator('summary').click();
    await expect(coverage.locator('.shida-coverage-list li')).toHaveCount(14);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const overflows=await coverage.locator('.shida-coverage-list li').evaluateAll(elements=>elements.filter(element=>element.scrollWidth>element.clientWidth+1).map(element=>element.textContent));
    expect(overflows).toEqual([]);
    if(locale==='fr'&&[320,390,1440].includes(width))await coverage.screenshot({path:`test-results/wenze-coverage-${width}.png`});
  }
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

test('Mon espace favourites filters and removes a hidden item without leaking details',async({page})=>{
  let removed=false;const binding='a'.repeat(64),key='b'.repeat(64);
  await page.route('**/api/**',route=>{
    const request=route.request(),url=new URL(request.url()),path=url.pathname.replace(/\/$/,'');
    if(path==='/api/apartments/photos/APF_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==','base64')});
    if(path.endsWith('/employment/session'))return route.fulfill({json:{binding,user:{display_name:'Fixture buyer'}}});
    if(path===`/api/shida/personal/saved-items/${key}`&&request.method()==='DELETE'){removed=true;return route.fulfill({json:{removed:true}});}
    if(path==='/api/shida/personal/saved-items')return route.fulfill({json:{page:1,has_more:false,items:[
      {kind:'wenze_product',reference:'WNP_SHIRT',name:'Cotton shirt',available:true,removal_key:'a'.repeat(64),price:'50000',currency:'CDF',seller:'Fixture shop',location:'Kinshasa',thumbnail_urls:['https://images.test/legacy.jpg','https://api.nihiloba.com/api/apartments/photos/APF_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa']},
      ...(!removed?[{kind:'wenze_product',reference:null,name:null,available:false,removal_key:key}]:[]),
    ]}});
    return route.fulfill({status:404,json:{}});
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/fr/shida/space/?view=favourites');
  await expect(page.getByRole('heading',{name:'Mes favoris'})).toBeVisible();
  await expect(page.locator('.saved-items-space').getByRole('link',{name:'Cotton shirt'})).toBeVisible();
  await expect(page.locator('.saved-items-space')).toContainText('Indisponible');
  await page.getByRole('button',{name:'Wenze',exact:true}).click();
  await expect(page.getByRole('button',{name:'Wenze',exact:true})).toHaveAttribute('aria-current','page');
  await expect(page.locator('.saved-item-visual img').first()).toHaveAttribute('src',/api\.nihiloba\.com\/api\/apartments\/photos/);
  await expect.poll(()=>page.locator('.saved-item-visual img').first().evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('.saved-items-space')).toContainText('50\u00a0000');
  await page.getByRole('button',{name:'Retirer des favoris: Indisponible'}).click();
  await expect(page).toHaveURL(/view=favourites/);
  await expect(page.locator('.saved-item')).toHaveCount(1);
  expect(removed).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('favourites row navigation stays separate from confirmed unavailable removal',async({page})=>{
  const removed:string[]=[],attempts:string[]=[],binding='a'.repeat(64),hidden=['b'.repeat(64),'c'.repeat(64)];let failSecond=true;
  await page.route('**/api/**',route=>{
    const request=route.request(),path=new URL(request.url()).pathname.replace(/\/$/,'');
    if(path.endsWith('/employment/session'))return route.fulfill({json:{binding,user:{display_name:'Fixture buyer'}}});
    if(path.startsWith('/api/shida/personal/saved-items/')&&request.method()==='DELETE'){
      const key=path.split('/').pop()??'';attempts.push(key);
      if(key===hidden[1]&&failSecond){failSecond=false;return route.fulfill({status:503,json:{}});}
      removed.push(key);return route.fulfill({json:{removed:true}});
    }
    if(path==='/api/shida/personal/saved-items')return route.fulfill({json:{page:1,has_more:false,items:[
      {kind:'wenze_product',reference:'WNP_SHIRT',name:'Cotton shirt',available:true,removal_key:'d'.repeat(64),price:'45000.00',currency:'CDF',seller:'Fixture shop',location:'Kinshasa'},
      ...hidden.filter(key=>!removed.includes(key)).map(removal_key=>({kind:'wenze_product',reference:null,name:null,available:false,removal_key})),
    ]}});
    return route.fulfill({status:404,json:{}});
  });
  await page.setViewportSize({width:320,height:740});
  await page.goto('/fr/shida/space/?view=favourites');
  await expect(page.locator('.saved-item')).toHaveCount(3);
  await expect(page.locator('.saved-item-price')).toContainText('45\u00a0000');
  await page.getByRole('button',{name:'Retirer les favoris indisponibles affichés'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button',{name:'Revenir'}).click();
  expect(removed).toHaveLength(0);
  await page.getByRole('button',{name:'Retirer les favoris indisponibles affichés'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Retirer les favoris indisponibles affichés'}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.saved-items-notice[role="alert"]')).toContainText('Impossible de mettre à jour vos favoris');
  await expect(page.locator('.saved-item')).toHaveCount(2);
  await page.getByRole('button',{name:'Retirer les favoris indisponibles affichés'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Retirer les favoris indisponibles affichés'}).click();
  await expect(page.locator('.saved-item')).toHaveCount(1);
  expect(removed).toEqual(hidden);
  expect(attempts).toEqual([hidden[0],hidden[1],hidden[1]]);
  await expect(page.locator('.saved-item-link')).toHaveAttribute('href','/fr/shida/wenze/produits/WNP_SHIRT');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.setViewportSize({width:1280,height:800});
  await expect(page.locator('.saved-item')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('.saved-item-link').first().click();
  await expect(page).toHaveURL(/\/fr\/shida\/wenze\/produits\/WNP_SHIRT/);
});

test('product heart rolls back a failed save and recovers on retry',async({page})=>{
  let saved=false,fail=true;
  await page.route('**/api/**',route=>{
    const request=route.request(),path=new URL(request.url()).pathname.replace(/\/$/,'');
    if(path.endsWith('/employment/session'))return route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Fixture buyer'}}});
    if(path.endsWith('/relations/products/states'))return route.fulfill({json:{saved:saved?['WNP_SHIRT']:[]}});
    if(path.endsWith('/relations/wenze_product/WNP_SHIRT')){
      if(request.method()==='PUT'){if(fail){fail=false;return route.fulfill({status:503,json:{}});}saved=request.postDataJSON().enabled;return route.fulfill({json:{enabled:saved}});}
      return route.fulfill({json:{saved}});
    }
    return route.fulfill({status:404,json:{}});
  });
  await page.goto('/shida/wenze/products/WNP_SHIRT/');
  const heart=page.locator('.wzp-gallery-actions .wzp-relation button');
  await expect(heart).toHaveAttribute('aria-pressed','false');
  await heart.click();await expect(heart).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('.wzp-gallery-actions [role=alert]')).toBeVisible();
  await heart.click();await expect(heart).toHaveAttribute('aria-pressed','true');
  expect(saved).toBe(true);
});

test('a guest heart completes its intended save after the existing sign-in event',async({page})=>{
  let signedIn=false,saved=false;
  await page.addInitScript(()=>{window.open=()=>null;});
  await page.route('**/api/**',route=>{
    const request=route.request(),path=new URL(request.url()).pathname.replace(/\/$/,'');
    if(path.endsWith('/employment/session'))return route.fulfill(signedIn?{json:{binding:'a'.repeat(64),user:{display_name:'Fixture buyer'}}}:{status:401,json:{}});
    if(path.endsWith('/personal/auth/whatsapp')&&request.method()==='POST')return route.fulfill({status:201,json:{challenge_ref:'DWC_fixture',expires_at:new Date(Date.now()+300000).toISOString(),whatsapp_url:'https://wa.me/243000000000?text=synthetic-not-sent'}});
    if(path.endsWith('/personal/auth/whatsapp/DWC_fixture'))return route.fulfill({json:{status:'verified'}});
    if(path.endsWith('/personal/auth/whatsapp/DWC_fixture/session')){signedIn=true;return route.fulfill({json:{authenticated:true}});}
    if(path.endsWith('/relations/products/states'))return route.fulfill({json:{saved:[]}});
    if(path.endsWith('/relations/wenze_product/WNP_SHIRT')&&request.method()==='PUT'){saved=request.postDataJSON().enabled;return route.fulfill({json:{enabled:saved}});}
    return route.fulfill({status:404,json:{}});
  });
  await page.goto('/shida/wenze/products/WNP_SHIRT/');
  await page.locator('.wzp-gallery-actions .wzp-relation button').click();
  await expect(page.getByRole('region',{name:'Sign in'})).toBeVisible();
  await page.getByRole('button',{name:'Continue with WhatsApp'}).click();
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.locator('input[autocomplete="one-time-code"]').fill('610294');
  await page.getByRole('button',{name:'Verify and sign in',exact:true}).click();
  await expect(page.locator('.wzp-gallery-actions .wzp-relation button')).toHaveAttribute('aria-pressed','true');
  expect(saved).toBe(true);
});

for(const [locale,title,empty] of [
  ['en','My favourites','Find your favourites here'],
  ['ln','Biloko nalingaka','Talá biloko obombi awa'],
  ['sw','Vipendwa vyangu','Pata vipendwa vyako hapa'],
] as const)test(`${locale} favourites navigation and empty state`,async({page})=>{
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname.replace(/\/$/,'');
    if(path.endsWith('/employment/session'))return route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Fixture buyer'}}});
    if(path==='/api/shida/personal/saved-items')return route.fulfill({json:{items:[],page:1,has_more:false}});
    return route.fulfill({status:404,json:{}});
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto(`${locale==='en'?'':'/'+locale}/shida/space/?view=favourites`);
  await expect(page.getByRole('heading',{name:title})).toBeVisible();
  await expect(page.getByRole('heading',{name:empty})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const locale of ['en','fr','ln','sw'] as const)test(`compact Wenze boutique directory ${locale}`,async({page})=>{
  await page.route('**/api/shida/personal/**',route=>route.fulfill({status:401,json:{}}));
  const path=(locale==='en'?'':`/${locale}`)+'/shida/wenze?view=shops';
  for(const width of locale==='fr'?[320,390,768,1440]:[390]){
    await page.setViewportSize({width,height:844});
    await page.goto(path);
    const cookieReject=page.getByRole('button',{name:locale==='fr'?'Tout refuser':'Reject all'});
    if(await cookieReject.isVisible())await cookieReject.click();
    const filter=page.locator('.wzp-filter-bottom summary');
    await expect(filter).toBeVisible();
    await expect(filter.locator('svg')).toHaveCount(1);
    await expect(page.locator('.wzp-clear-filters')).toHaveCount(0);
    const card=page.locator('.wenze-store-card').first();
    await expect(card).toContainText('Controlled Boutique');
    await expect(card.locator('.marketplace-location')).toContainText('Kinshasa');
    const cityBox=await page.locator('.wzp-search input[name=city]').boundingBox();
    const filterBox=await filter.boundingBox();
    if(width<768)expect(Math.abs(cityBox!.y-filterBox!.y)).toBeLessThan(3);
    const categories=page.locator('.wz-category-browser:visible').first();
    const chipBox=await categories.locator('.mp-chips').first().boundingBox();
    const expandBox=await categories.locator('summary').first().boundingBox();
    if(width<768)expect(chipBox!.x+chipBox!.width).toBeLessThanOrEqual(expandBox!.x+1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(locale==='fr'&&width===390)await card.screenshot({path:'test-results/wenze-boutique-directory-390.png'});
  }
  if(locale==='fr'){
    await page.goto(path+'&city=Kinshasa');
    await expect(page.locator('.wzp-clear-filters:visible').first()).toBeVisible();
  }
});

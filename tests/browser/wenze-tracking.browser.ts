import {test,expect} from "@playwright/test";
import {progressText} from "../../app/components/shida/wenze-order-timeline";
test('exact buyer link accepts the private Individual shop projection',async({page})=>{
 const reference='SH-SO-ABCDEF1234';
 await page.route('**/api/**',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path.includes('/employment/session'))return route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Buyer'}}});
  if(path.includes(`/wenze-buyer/orders/${reference}`))return route.fulfill({json:{reference,source:'fixed',store_reference:'WNZ_fixture',store_name:null,counterparty_profile:{profile_ref:'PPR_'+'b'.repeat(32),display_name:'Consented seller',introduction:null,public_city:'Kinshasa',avatar:null,member_since:null,verification:{}},items:[{name:'Bicycle',quantity:1,variant:null}],total:'50',currency:'USD',fulfillment_method:'delivery',delivery_fee:'0',delivery_fee_status:'known',delivery_details:null,timeline:{current:'processing',steps:['processing','ready']},estimates:null}});
  return route.fulfill({json:{updates:[]}});
 });
 await page.goto(`/shida/wenze/orders/${reference}/`);
 await expect(page.getByRole('heading',{name:'Bicycle'})).toBeVisible();
 await expect(page.getByText('Consented seller').first()).toBeVisible();
 await expect(page.getByText('Delivery fee: 0 USD')).toBeVisible();
 await expect(page.getByText('We couldn’t load your orders. Please try again.')).toHaveCount(0);
});
for(const locale of ["en","fr","ln","sw"] as const)test(`buyer tracking mobile ${locale}`,async({page})=>{
 let detailLoads=0;
 await page.route("**/api/**",route=>{
  const path=new URL(route.request().url()).pathname;
  if(path.includes("/updates"))return route.fulfill({json:{unread_count:path.endsWith("read/")?0:1,updates:[{event:"web_preparing",created_at:"2026-10-20T12:00:00Z"}]}});
  if(path.includes("/employment/session"))return route.fulfill({json:{binding:"a".repeat(64),user:{display_name:"Buyer"}}});
  if(path.includes("/wenze-buyer/orders/SO_fixture")){detailLoads++;return route.fulfill({json:{reference:"SO_fixture",store_name:"Boutique du Fleuve",total:"15000",currency:"CDF",payment_method:"cash",payment_status:"pending",fulfillment_method:"pickup",items:[{name:"Chemise blanche",quantity:1,variant:"M"}],timeline:{current:"preparing",steps:["processing","preparing","ready","collected"]},estimates:{preparation:"2 heures",delivery:null}}});}
  return route.fulfill({json:{}});
 });
 await page.setViewportSize({width:390,height:844});
 await page.goto(`${locale==="en"?"":"/"+locale}/shida/wenze/orders/#SO_fixture`);
 await expect(page).toHaveURL(new RegExp(`/shida/wenze/orders/SO_fixture/?$`));
 await expect(page.getByRole("status")).toContainText(progressText(locale,"preparing"));
 await expect(page.locator('[aria-current="step"]')).toHaveText(progressText(locale,"preparing"));
 await expect(page.getByText("Chemise blanche M × 1")).toBeVisible();
 await expect(page.getByRole("region",{name:({en:"Order history",fr:"Historique de la commande",ln:"Lisolo ya komande",sw:"Historia ya agizo"})[locale]})).toBeVisible();
 expect(detailLoads).toBe(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`docs/evidence/wenze-updates/${locale}-buyer-mobile.png`,fullPage:true});
});
for(const locale of ["en","fr","ln","sw"] as const)test(`seller preparing mobile ${locale}`,async({page})=>{
 const order={reference:"SO_fixture",source:"fixed",bucket:"action_required",shop_reference:"WNZ_fixture",shop_name:"Boutique du Fleuve",buyer_name:"Test buyer",status_label:"Order received",total:"15000",currency:"CDF",fulfillment_method:"pickup",payment_verified:false,created_at:"2026-10-20T10:00:00Z",updated_at:"2026-10-20T10:00:00Z",items:[{name:"Chemise blanche",quantity:1,unit_price:"15000"}],allowed_actions:["preparing","ready"],action_revision:"WOR_fixture",timeline:{current:"processing",steps:["processing","preparing","ready","collected"]}};
 await page.route("**/api/**",route=>{
  const path=new URL(route.request().url()).pathname.replace(/\/$/,"");
  if(path.includes("/updates"))return route.fulfill({json:{unread_count:path.endsWith("read")?0:1,updates:[{event:"new_order",created_at:"2026-10-20T12:00:00Z"}]}});
  if(path.endsWith("/employment/session"))return route.fulfill({json:{binding:"a".repeat(64),user:{display_name:"Seller"}}});
  const shop={public_ref:"WNZ_fixture",name:"Boutique du Fleuve",status:"active"};
  if(path.endsWith("/stores")||path.endsWith("/catalog-imports/options"))return route.fulfill({json:{stores:[shop],categories:[],currencies:["CDF","USD"]}});
  if(path.endsWith("/WNZ_fixture"))return route.fulfill({json:shop});
  if(path.endsWith("/products"))return route.fulfill({json:{products:[],total:0}});
  if(path.endsWith("/orders"))return route.fulfill({json:{orders:[order],total:1,counts:{all:1,action_required:1}}});
  if(path.endsWith("/SO_fixture"))return route.fulfill({json:order});
  return route.fulfill({json:{}});
 });
 await page.setViewportSize({width:390,height:844});
 await page.goto(`${locale==="en"?"":"/"+locale}/shida/seller/wenze/?view=orders&store=WNZ_fixture`);
 await page.getByRole("button",{name:/SO_fixture/}).click();
 await expect(page.locator('.wo-history [aria-current="step"]')).toContainText(progressText(locale,"processing"));
 await expect(page.getByRole("region",{name:({en:"Order history",fr:"Historique de la commande",ln:"Lisolo ya komande",sw:"Historia ya agizo"})[locale]})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`docs/evidence/wenze-updates/${locale}-seller-mobile.png`,fullPage:true});
});

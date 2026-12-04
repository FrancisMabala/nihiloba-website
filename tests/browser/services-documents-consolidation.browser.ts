import {test,expect} from "@playwright/test";
import {servicesProviderOffering} from "./fixtures/services-provider";
import {counterCopy} from "../../app/lib/services-counter-copy";

for(const width of [390,1440])test(`Counter receipts remain accessible from Finance and old links at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  let counterReads=0;
  await page.route("**/api/**",route=>{
    const url=new URL(route.request().url()),path=url.pathname.replace(/\/$/,"");
    const reply=(json:unknown)=>route.fulfill({json});
    if(path.endsWith("/employment/session"))return reply({binding:"a".repeat(64),user:{display_name:"Atelier"}});
    if(path.endsWith("/capabilities"))return reply({capabilities:["profile","bills","manual_journal","basic_totals"]});
    if(path.endsWith("/services"))return reply({profiles:[{...servicesProviderOffering,professional_settings:{counter_enabled:false}}]});
    if(path.endsWith("/reviews"))return reply({reviews:[]});
    if(path.endsWith("/bill-presentation"))return reply({preview:{display_name:"Atelier"}});
    if(path.endsWith("/finance/workspace"))return reply({start:"2026-12-04",end:"2026-12-04",currency:"CDF",previous:"2026-12-03",previous_end:"2026-12-03",previous_received:"0",totals:{billed:"0",received:"0",spent:"0",outstanding:"0"},days:[],methods:{},categories:{},entries:[],jobs:[],advances:[],closes:[],dues:[]});
    if(path.endsWith("/counter")){counterReads++;return reply({sales:[],next_offset:null});}
    return reply({});
  });
  await page.goto("/fr/shida/seller/services?view=finance&tab=receipts");
  await expect(page.getByRole("button",{name:"Documents",exact:true})).toHaveCount(0);
  await expect(page.locator(".management-desktop-navigation").getByText("Comptoir",{exact:true})).toHaveCount(0);
  expect(counterReads).toBe(0);
  const history=page.getByRole("button",{name:counterCopy.fr.history,exact:true});
  await expect(history).toBeVisible();
  await history.click();
  await expect(page.locator(".svc-counter-history")).toBeVisible();
  await expect(page.locator(".svc-counter-history select")).toBeVisible();
  await expect(page.locator(".svc-counter-history button",{hasText:"Actualiser"})).toHaveCount(0);
  expect(new URL(page.url()).searchParams.get("tab")).toBe("history");
  expect(new URL(page.url()).searchParams.get("view")).toBe("counter");
  await page.locator(".svc-view-heading .svc-refresh").click();
  await expect.poll(()=>counterReads).toBeGreaterThan(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.goto("/fr/shida/seller/services?view=documents");
  await expect(page.locator(".svc-counter-history")).toBeVisible();
  expect(new URL(page.url()).searchParams.get("view")).toBe("counter");
});

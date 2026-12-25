import {test, expect} from "@playwright/test";
for(const width of [320,1280]) for(const locale of ["fr","en","ln","sw"]) {
  test("private comparison "+width+" "+locale,async({page},info)=>{
    await page.setViewportSize({width,height:820});
    const secret="T".repeat(43);
    const leaks:string[]=[];
    await page.route("**/*",route=>{
      const url=new URL(route.request().url());
      if(url.href.includes(secret)) leaks.push("token in URL");
      if(url.origin!=="http://127.0.0.1:3167") return route.abort();
      if(url.pathname==="/api/shida/advice/open/") return route.fulfill({json:{
        expires_at:new Date(Date.now()+3600000).toISOString(),question:"Sac pour samedi ?",products:["Sac brun","Sac noir"].map((title,i)=>({
          title,number:i+1,reference:"WNP_"+i,price:200,currency:"CDF",available:i===0,
        }))}});
      if(url.pathname==="/api/shida/advice/respond/") return route.fulfill({json:{accepted:true}});
      return route.continue();
    });
    await page.goto("/shida/advice/#"+secret);
    await expect(page.getByText("Sac pour samedi ?")).toBeVisible();
    await page.locator("main select").selectOption(locale);
    expect(page.url()).not.toContain(secret);
    expect(leaks).toEqual([]);
    await expect(page.getByRole("radio").last()).toBeDisabled();
    await page.getByRole("radio").first().check();
    await expect(page.locator("form button")).toBeEnabled();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:info.outputPath("advice.png"),fullPage:true});
    await page.locator("form button").click();
    await expect(page.locator("form")).toHaveCount(0);
    await expect(page.locator("main [role=status]")).toBeVisible();
    await page.reload();
    await expect(page.locator("main [role=status]")).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
  });
}
test("anonymous fragment replacement, offline recovery, conflict and revocation",async({page})=>{
  const origin="http://127.0.0.1:3167";
  const first="A".repeat(43), second="B".repeat(43);
  let opened=0, sent=0;
  const origins:string[]=[];
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(!url.pathname.startsWith("/api/shida/advice/"))return route.continue();
    origins.push(route.request().headers().origin);
    const token=route.request().postDataJSON().token;
    if(url.pathname.endsWith("/respond/")){
      sent++;return route.fulfill({status:409,json:{available:false}});
    }
    if(!opened++)return route.abort();
    if(opened>3)return route.fulfill({status:404,json:{available:false}});
    return route.fulfill({json:{question:token===first?"Premier":"Deuxième",expires_at:new Date(Date.now()+90000).toISOString(),
      products:[1,2].map(number=>({number,title:"X".repeat(100),reference:"WNP_"+number,available:token===second}))}});
  });
  await page.goto("/shida/advice/#"+first);
  await page.locator("main button").click();
  await expect(page.getByText("Premier")).toBeVisible();
  await expect(page.locator("form button")).toHaveCount(0);
  await page.evaluate(v=>{location.hash=v;},second);
  await expect(page.getByText("Deuxième")).toBeVisible();
  await expect(page.getByText("Premier")).toHaveCount(0);
  await page.getByRole("radio").first().check();
  await page.locator("form button").click();
  await expect(page.locator("form")).toHaveCount(0);
  expect(sent).toBe(1);
  await page.evaluate(v=>{location.hash=v;},first);
  await expect(page.locator("main [role=status]")).toHaveText(/unavailable|indisponible/);
  expect(opened).toBe(4);
  expect(origins).toEqual(Array(5).fill(origin));
});

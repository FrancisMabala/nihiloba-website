import {test,expect} from "@playwright/test";
for(const locale of ["fr","en","ln","sw"])test("personal delivery choices and ended sessions "+locale,async({page},info)=>{
 await page.setViewportSize({width:locale==="en"?1280:375,height:840});
 const base=(locale==="en"?"":"/"+locale)+"/shida/space/?view=";
 const generation="f".repeat(64);
 const state={synthetic:false,email_available:true,preferences:[] as object[],generation,
  marketing:{enabled:false,policy:"inbox-offers-v1",revision:0}};
 const writes:unknown[]=[];
 let conflict=true;
 await page.route("**/*",route=>{
  const req=route.request(),url=new URL(req.url()),p=url.pathname.replace(/\/$/,"");
  const reply=(json:unknown,status=200)=>route.fulfill({json,status});
  if(url.hostname!=="127.0.0.1")return route.abort();
  if(!p.includes("/api/"))return route.continue();
  if(p.endsWith("/employment/session"))return reply({binding:"a".repeat(64),user:{display_name:"Test account"}});
  if(p.endsWith("/security/navigation"))return reply({can_manage:false,markets:[],organization_management:false});
  if(p.endsWith("/security/profile"))return reply({revision:"r1",values:{personal_name:"Test account",country_code:"CD",city:"Kinshasa",area:"Gombe"},primary_phone:{masked:"•••• 0001",verified:true},neighborhood:null});
  if(p.endsWith("/security"))return reply({email:null,email_ready_at:null,passkeys:[],protected:false});
  if(p.endsWith("/security/sessions"))return reply({sessions:[{reference:"fixture",current:true,last_seen_at:"2026-11-10T12:00:00Z"}]});
  if(p.endsWith("/security/sessions/ended"))return reply({ended:[{created_at:"2026-11-11T12:00:00Z",ended_at:"2026-11-12T12:00:00Z"}]});
  if(p.endsWith("/security/phone"))return reply({changes:[]});
  if(p.endsWith("/security/recovery"))return reply({methods:[]});
  if(p.endsWith("/notifications/count"))return reply({unread_count:0});
  if(p.endsWith("/delivery-preferences"))return reply({mode:"inbox_only",daily_time:null,timezone_name:null,timezones:[],personal_choices:1});
  if(p.endsWith("/communication/preferences"))return reply(state);
  if(p.includes("/communication/preferences/")&&req.method()==="PUT"){
   const data=req.postDataJSON();
   writes.push(data);
   if(p.endsWith("/offers"))state.marketing={...data,revision:data.revision+1};
   else if(conflict){conflict=false;return reply({},409);}
   else state.preferences=[{category:data.category,enabled:data.enabled,revision:1}];
   return reply({saved:true});
  }
  return reply({},404);
 });
 await page.goto(base+"messages&preferences=1");
 const section=page.locator(".personal-choices");
 await section.locator("summary").click();
 const buttons=section.locator("fieldset button");
 await expect(buttons).toHaveCount(2);
 expect(writes).toEqual([]);
 await buttons.first().click();
 await expect(section.locator("fieldset [role=status]")).toBeVisible();
 await buttons.first().click();
 await expect.poll(()=>state.marketing.revision).toBe(2);
 await section.locator("select").selectOption("13");
 await buttons.last().click();
 await section.getByRole("alert").getByRole("button").click();
 await buttons.last().click();
 await expect(section.locator("fieldset [role=status]")).toBeVisible();
 expect(writes).toEqual([{policy:"inbox-offers-v1",enabled:true,revision:0},{policy:"inbox-offers-v1",enabled:false,revision:1},
  ...Array(2).fill({category:"malewa",enabled:true,revision:0,generation})]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await section.screenshot({path:info.outputPath("choices.png")});
 await page.goto(base+"settings");
 const dates=page.locator(".personal-ended");
 await dates.locator("summary").click();
 await expect(dates.locator("time")).toHaveCount(2);
 await expect(dates.getByRole("button")).toHaveCount(0);
 await dates.screenshot({path:info.outputPath("history.png")});
});

import {it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {business,productOffer,jobPosting,Schema,Publisher} from "../app/components/shida/public-schema";
import type {PublicJob,WenzeProduct} from "../app/types/shida-public";
import {MarketplaceBreadcrumb} from "../app/components/shida/marketplace-primitives";

const job={origin:"direct",offer_type:"enterprise",title:"Analyste",description:"Description complète",lifecycle_state:"published",
  application_deadline:"2099-12-10",published_at:"2025-01-03",employer:{name:"Maison"},location:{country_code:"CD",city:"Goma"},
  application_available:true,apply_url:"https://example.test/secret"} as PublicJob;
const product={name:"Robe",price:"25.00",currency:"USD",available_stock:2} as WenzeProduct;
it("emits only complete public openings without copying application tokens",()=>{
  const data=jobPosting(job,"public-detail","/job");
  expect(jobPosting({...job,title:"Software Test Engineer",application_deadline:new Date().toISOString().slice(0,10)},"public-detail","/job")).not.toBeNull();
  expect(data?.["@type"]).toBe("JobPosting");
  expect(JSON.stringify(data)).not.toMatch(/secret|directApply/);
  for(const scope of ["collection","member","preview"] as const)expect(jobPosting(job,scope,"/job")).toBeNull();
  for(const change of [{origin:"external"},{application_available:false},{description:null},{lifecycle_state:"closed"},{application_deadline:"2020-01-01"},{title:"Démo emploi"},{is_private:true},{is_test:true}])
    expect(jobPosting({...job,...change} as PublicJob,"public-detail","/job")).toBeNull();
});
it("requires a real price, currency and inventory and safely embeds JSON",()=>{
  expect(productOffer({...product,store:{selling_mode:"individual"},advertised_price_checkout_available:false} as WenzeProduct,"/robe")).toBeNull();
  expect(productOffer(product,"/robe")?.offers.availability).toContain("InStock");
  expect(productOffer({...product,available_stock:0},"/robe")?.offers.availability).toContain("OutOfStock");
  for(const change of [{price:null},{currency:null},{available_stock:null},{price_negotiable:true},{has_variants:true},{is_test:true},{status:"blocked"},{deleted_at:"yesterday"},{name:"Demo boutique"}])
    expect(productOffer({...product,...change} as WenzeProduct,"/robe")).toBeNull();
  const html=renderToStaticMarkup(<Schema data={business("Store",{name:"</script><script>"},"/store")}/>);
  expect(html).not.toContain("</script><script>");
  expect(JSON.parse(html.slice(html.indexOf(">")+1,html.lastIndexOf("<"))).name).toBe("</script><script>");
  expect(renderToStaticMarkup(<Publisher/>)).toContain("WebSite");
  expect(renderToStaticMarkup(<MarketplaceBreadcrumb structured label="Meda" items={[{label:"SHIDA",href:"/shida"},{label:"Meda"}]}/>)).toContain("BreadcrumbList");
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const getApartments = vi.fn();
const publicHotelPage = vi.fn();
const getJobEmployer = vi.fn();
const getWenzeProducts = vi.fn();
const getRestaurants = vi.fn();
const medaPreviews = vi.fn();
vi.mock("../app/services/shida/restaurants-client",()=>({getRestaurants}));
vi.mock("../app/services/shida/meda-preview",()=>({medaPreviews}));
const getWenzeStores = vi.fn();
const getServices = vi.fn();
const getJobs = vi.fn();

vi.mock("../app/services/shida/public-client", () => ({ getApartments, getJobEmployer, publicHotelPage, getWenzeProducts, getWenzeStores, getServices, getJobs }));

describe("marketplace sitemap", () => {
  beforeEach(() => {
    vi.resetModules();
    getApartments.mockReset();
    publicHotelPage.mockReset().mockResolvedValue({items:[],has_more:false});
    getJobEmployer.mockReset().mockResolvedValue({public_ref:"EMP-1"});
    getRestaurants.mockReset().mockResolvedValue({items:[],total:0,page_size:50});
    getWenzeProducts.mockReset().mockResolvedValue({items:[],next_cursor:null});
    medaPreviews.mockReset().mockResolvedValue({items:[],has_more:false});
    getWenzeStores.mockReset();
    getServices.mockReset();
    getJobs.mockReset();
  });

  it("includes apartment and owner canonicals without indexing filter combinations", async () => {
    getApartments.mockResolvedValue({
      items: [{
        public_ref: "APT-1", slug: "bright-flat", owner: { public_ref: "AOP-1", slug: "bright-agency" },
      }],
      count: 1, total: 1, page: 1, page_size: 20, filters: { property_types: ["apartment"] },
    });
    publicHotelPage.mockResolvedValue({ items: [], count: 0 });
    getWenzeStores.mockResolvedValue({ items: [{ public_ref: "WNZ-1", slug: "mado-fashion" }], count: 1 });
    getServices.mockResolvedValue({ items: [{ public_ref: "SVC-1", slug: "consultation", provider: { slug: "patrick" } }], count: 1, total: 1, page: 1, page_size: 20 });
    getJobs.mockResolvedValue({ items: [{ public_ref: "JOB-1", slug: "it-support", lifecycle_state:"active", employer: { public_ref: "EMP-1", slug: "rawbank" } }], pagination: { page: 1, page_size: 50, total_items: 1, total_pages: 1 } });
    const { default: sitemap } = await import("../app/sitemap");
    const urls = (await sitemap()).map((item) => item.url);
    expect(urls).toContain("https://nihiloba.com/shida/appartements/");
    expect(urls).toContain("https://nihiloba.com/fr/shida/appartements/");
    expect(urls).toContain("https://nihiloba.com/shida/appartements/bright-flat/");
    expect(urls).toContain("https://nihiloba.com/fr/shida/appartements/bright-flat/");
    expect(urls).toContain("https://nihiloba.com/shida/appartements/proprietaires/bright-agency/");
    expect(urls).toContain("https://nihiloba.com/fr/shida/appartements/proprietaires/bright-agency/");
    expect(urls.some((url) => url.includes("?"))).toBe(false);
    expect(urls).toContain("https://nihiloba.com/shida/wenze/mado-fashion/");
    expect(urls).toContain("https://nihiloba.com/shida/services/consultation/");
    expect(urls).toContain("https://nihiloba.com/fr/shida/services/providers/patrick/");
    expect(urls).toContain("https://nihiloba.com/shida/emplois/");
    expect(urls).toContain("https://nihiloba.com/fr/shida/emplois/");
    expect(urls).toContain("https://nihiloba.com/shida/emplois/it-support/");
    expect(urls).toContain("https://nihiloba.com/fr/shida/organisations/EMP-1/");
    expect(urls).toContain("https://nihiloba.com/shida/terms/");
    expect(urls).toContain("https://nihiloba.com/shida/terms/1.0");
    expect(urls).toContain("https://nihiloba.com/fr/shida/confidentialite/1.0");
    expect(urls).toContain("https://nihiloba.com/fr/shida/business/conditions/");
  });

  it("uses reciprocal canonical language sets, cursors and sparse pages and isolates upstream failures",async()=>{
    getApartments.mockRejectedValue(Error());
    getServices.mockResolvedValue({items:[],total:0,page_size:50});
    getJobs.mockResolvedValue({items:[{slug:"old",employer:{},lifecycle_state:"closed"}],pagination:{total_pages:1}});
    publicHotelPage.mockResolvedValueOnce({items:[],has_more:true}).mockResolvedValueOnce({items:[{slug:"hotel-a"}],has_more:false});
    getWenzeStores.mockResolvedValueOnce({items:[],next_cursor:"next"}).mockResolvedValueOnce({items:[{slug:"boutique"}]});
    const profile_ref="PPR_"+"a".repeat(32);
    getWenzeProducts.mockResolvedValueOnce({items:[{slug:"demo-thing"},{slug:"hidden",is_private:true}],next_cursor:"products2"})
      .mockResolvedValueOnce({items:[{slug:"robe",store:{selling_mode:"individual"},seller_profile:{profile_ref}}]});
    medaPreviews.mockResolvedValue({items:[{reference:"MED_bb"}],has_more:false});
    getRestaurants.mockResolvedValue({items:[{public_ref:"RST_abc",name:"Chez Alice"}],total:1,page_size:50});
    const {default:sitemap}=await import("../app/sitemap");
    const pending=sitemap();
    expect(sitemap()).toBe(pending);
    const rows=await pending;
    expect(await sitemap()).toBe(rows);
    const urls=new Map(rows.map(row=>[row.url,row.alternates?.languages]));
    for(const route of ["fr/shida/wenze/produits/robe","sw/shida/wenze/products/robe","ln/shida/wenze/sellers/"+profile_ref,
      "shida/hotels/hotel-a","ln/shida/meda/MED_bb","fr/shida/restaurants/RST_abc","shida/wenze/boutique"])
      expect(urls.has("https://nihiloba.com/"+route+"/"),route).toBe(true);
    for(const [url,languages] of urls){
      expect(url).not.toMatch(/hidden|demo-thing|emplois\/old|\/(en|fr)\/(ln|sw)\//);
      expect(languages?.["x-default"]).toBe(languages?.en);
      for(const to of Object.values(languages??{}))expect(urls.get(String(to))).toEqual(languages);
    }
    expect(getWenzeProducts).toHaveBeenLastCalledWith({cursor:"products2",sort:"newest"},20,"public");
  });
});

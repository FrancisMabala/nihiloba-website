import { publicSummary, searchTitle } from "../app/lib/marketplace-search";
import { describe, expect, it } from "vitest";
import { SOCIAL_LINKS, SHIDA_SLOGAN } from "../app/lib/brand";
import { medaMetadata } from "../app/lib/meda-metadata";
import { collectionMetadata, outsideJobPages, jobCollectionMetadata } from "../app/lib/public-collection-metadata";
import { pageMetadata } from "../app/lib/i18n";
import { metadata as preview } from "../app/(preview)/layout";

describe("public indexing boundaries", () => {
  it("describes public markets locally and omits missing facts",()=>{
    expect(pageMetadata("fr","home").title).toContain("Emplois, services et achats en RDC");
    for(const locale of ["fr","en","ln","sw"] as const){
      const titles=(["jobs","services","wenze","restaurants","hub"] as const).map(key=>searchTitle(locale,key));
      expect(new Set(titles).size).toBe(5);
    }
    expect(publicSummary("Atelier",null,"Goma")).toBe("Atelier · Goma");
    expect(publicSummary("A".repeat(220)).length).toBeLessThanOrEqual(165);
  });
  it("uses the approved brand and excludes ordinary search filters",()=>{
    expect(SHIDA_SLOGAN).toBe("Oza koluka nini? Tala na SHIDA!");
    expect(SOCIAL_LINKS.find(link=>link.label==="Facebook")?.href).toBe("https://www.facebook.com/profile.php?id=61597349213178");
    const market=medaMetadata("fr");
    expect(market.alternates?.canonical).toBe("/fr/shida/meda/");
    expect(collectionMetadata(market,{city:"Goma"}).robots).toEqual({index:false,follow:true});
    expect(collectionMetadata(market,{utm_source:"sample"})).toBe(market);
  });
  it("only keeps existing later pages, including when a collection becomes empty", () => {
    expect(outsideJobPages(1,0)).toBe(false);
    expect(outsideJobPages(2,0)).toBe(true);
    expect(outsideJobPages(3,2)).toBe(true);
    expect(outsideJobPages(2,2)).toBe(false);
  });
  it("uses the established corporate English and French canonicals", () => {
    expect(pageMetadata("en","home").alternates?.languages).toEqual({en:"/en",fr:"/fr","x-default":"/en"});
    expect(preview.robots).toMatchObject({index:false,follow:false,noarchive:true,nosnippet:true});
  });
  it("keeps crawlable pages distinct across available languages", () => {
    const data=jobCollectionMetadata({title:"Jobs"},"ln",{page:"2",utm_source:"x"});
    expect(data.alternates?.canonical).toBe("/ln/shida/emplois/?page=2");
    expect(data.alternates?.languages).toMatchObject({sw:"/sw/shida/emplois/?page=2","x-default":"/shida/emplois/?page=2"});
    expect(data.robots).toBeUndefined();
  });
  it("excludes filters and invalid pages from indexing without reflecting terms", () => {
    for(const search of [{q:"private"}, {page:["2","3"]}, {page:"0"}, {page:"100001"}, {offer:"private"}]){
      const data=jobCollectionMetadata({},"fr",search);
      expect(data.robots).toMatchObject({index:false,follow:true});
      expect(data.alternates?.canonical).toBe("/fr/shida/emplois/");
      expect(JSON.stringify(data)).not.toContain("private");
    }
  });
});

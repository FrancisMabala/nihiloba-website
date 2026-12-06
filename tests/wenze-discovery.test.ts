import {expect,it} from "vitest";
import {parseWenzeDiscovery,wenzeDiscoveryQuery} from "../app/lib/wenze-discovery";
it("preserves all catalog filters across continuation and removes only the cursor on reset",()=>{
 const search=parseWenzeDiscovery({category:"fashion_clothing",condition:"used",currency:"USD",
   min_price:"10",max_price:"20",price_type:"negotiable",seller_type:"individual",variant_type:"size",variant_option:"M",store:"WNZ_TEST",
   availability:"in_stock",cursor:"old",private_token:"never",query:["duplicate","query"]});
 const next=new URLSearchParams(wenzeDiscoveryQuery(search,"next"));
 expect(next.get("cursor")).toBe("next");expect(next.get("variant_option")).toBe("M");
 expect(next.get("currency")).toBe("USD");expect(next.get("store")).toBe("WNZ_TEST");
 expect(next.get("price_type")).toBe("negotiable");expect(next.get("seller_type")).toBe("individual");
 expect(next.has("private_token")).toBe(false);expect(next.has("query")).toBe(false);
 const first=new URLSearchParams(wenzeDiscoveryQuery(search,null));
 expect(first.has("cursor")).toBe(false);expect(first.get("condition")).toBe("used");
});
it("keeps price sorting paired with a selected currency",()=>{
 const cleared=parseWenzeDiscovery({sort:"price_asc",currency:"",min_price:"10",max_price:"20"});
 expect(cleared.sort).toBeUndefined();
 expect(cleared.min_price).toBeUndefined();expect(cleared.max_price).toBeUndefined();
 const orphan=new URLSearchParams(wenzeDiscoveryQuery({sort:"price_desc",min_price:"10",max_price:"20"}));
 expect(orphan.has("sort")).toBe(false);expect(orphan.has("min_price")).toBe(false);expect(orphan.has("max_price")).toBe(false);
 expect(new URLSearchParams(wenzeDiscoveryQuery({sort:"price_desc",currency:"CDF"})).get("sort")).toBe("price_desc");
});
it('keeps an implicit discovery rotation pinned when returning to the catalogue',()=>{
 const search=parseWenzeDiscovery({rotation_window:'42',rotation_ceiling:'WNP_123'});
 expect(search.sort).toBe('discover');
 expect(new URLSearchParams(wenzeDiscoveryQuery(search)).get('rotation_window')).toBe('42');
});

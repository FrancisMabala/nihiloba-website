import { describe, expect, it } from "vitest";
import { safeOrganizationProfileMediaUrl, safePublicActionUrl, safePublicExternalUrl, safePublicImageUrl, safePublicWebsiteUrl } from "../app/lib/safe-public-url";
import {organizationProfileFields} from "../app/lib/organization-profile-fields";

describe("public URL allowlists", () => {
  it("preserves approved action URLs exactly", () => {
    const value = "https://wa.me/46769709059?text=aB_123-xyz";
    expect(safePublicActionUrl(value)).toBe(value);
    expect(safePublicActionUrl("https://api.nihiloba.com/go/aB_123-xyz")).toBe("https://api.nihiloba.com/go/aB_123-xyz");
  });

  it("rejects unsafe schemes and lookalike hosts", () => {
    expect(safePublicActionUrl("javascript:alert(1)")).toBeNull();
    expect(safePublicActionUrl("http://wa.me/123")).toBeNull();
    expect(safePublicActionUrl("https://wa.me.evil.example/123")).toBeNull();
    expect(safePublicActionUrl("https://api.nihiloba.com/admin")).toBeNull();
    expect(safePublicActionUrl("https://api.nihiloba.com/go/a/b")).toBeNull();
    expect(safePublicActionUrl("https://api.nihiloba.com/go/abc?token=extra")).toBeNull();
    expect(safePublicActionUrl("https://user:pass@api.nihiloba.com/go/abc")).toBeNull();
    expect(safePublicActionUrl("https://wa.me/123?redirect=https://example.com")).toBeNull();
  });

  it("accepts only the configured Cloudinary account path", () => {
    expect(safePublicImageUrl("https://res.cloudinary.com/dbrxpvmzp/image/upload/v1/shida/apartments/a.jpg")).toBeTruthy();
    expect(safePublicImageUrl("https://res.cloudinary.com/another/image/upload/a.jpg")).toBeNull();
    expect(safePublicImageUrl("https://example.com/a.jpg")).toBeNull();
    expect(safePublicImageUrl("https://user:pass@res.cloudinary.com/dbrxpvmzp/image/upload/a.jpg")).toBeNull();
    expect(safePublicImageUrl("https://res.cloudinary.com/dbrxpvmzp/image/upload/a.jpg#fragment")).toBeNull();
  });

  it("keeps canonical published Organization photos while rejecting private and forged media paths",()=>{
    const logo="https://api.nihiloba.com/api/public/shida/businesses/BUS_example/media/logo/OPM_0123456789abcdef0123456789abcdef";
    const cover=logo.replace("/logo/","/cover/");
    expect(safeOrganizationProfileMediaUrl(logo)).toBe(logo);
    expect(safePublicImageUrl(cover)).toBe(cover);
    expect(organizationProfileFields({profile_image:{url:logo,alt:"Example"},cover_image:{url:cover,alt:"Example"}})).toMatchObject({
      profile_image:{url:logo},cover_image:{url:cover},
    });
    for(const unsafe of [logo.replace("/api/public/","/api/dashboard/"),logo+"?token=private",
      logo.replace("api.nihiloba.com","api.nihiloba.com.evil.example"),logo.replace("BUS_example","BUS_example/other")]){
      expect(safePublicImageUrl(unsafe)).toBeNull();
    }
  });

  it("allows only credential-free HTTPS provider links", () => {
    expect(safePublicExternalUrl("https://example.com/provider")).toBe("https://example.com/provider");
    expect(safePublicExternalUrl("http://example.com/provider")).toBeNull();
    expect(safePublicExternalUrl("https://user:pass@example.com/provider")).toBeNull();
  });

  it("accepts only canonical NIHILOBA marketplace detail URLs", () => {
    expect(safePublicWebsiteUrl("https://nihiloba.com/shida/services/SVC_123")).toBe("https://nihiloba.com/shida/services/SVC_123");
    expect(safePublicWebsiteUrl("/fr/shida/wenze/boutique")).toBe("/fr/shida/wenze/boutique");
    expect(safePublicWebsiteUrl("https://evil.example/shida/services/SVC_123")).toBeNull();
    expect(safePublicWebsiteUrl("https://nihiloba.com/shida/services/x?token=private")).toBeNull();
  });
});

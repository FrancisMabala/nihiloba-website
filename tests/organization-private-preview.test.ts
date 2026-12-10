import { expect, it } from "vitest";
import { projectPrivateOrganizationPreview } from "../app/lib/organization-private-preview";

const profile = { public_ref: "BUS_fixture", name: " Example Careers ", city: "Kinshasa", public_email: "public@example.com",
  website_url: "https://example.com", private_address: "Secret street", owner_phone: "+243000000000" };

it("projects only published-field shapes from an in-memory draft preview", () => {
  const value = projectPrivateOrganizationPreview(profile);
  expect(value?.name).toBe("Example Careers");
  expect(value?.city).toBe("Kinshasa");
  expect(value?.public_email).toBe("public@example.com");
  expect(value).not.toHaveProperty("private_address");
  expect(value).not.toHaveProperty("owner_phone");
});

it("rejects malformed identities and unsafe links or media", () => {
  expect(projectPrivateOrganizationPreview({ ...profile, public_ref: "USR_private" })).toBeNull();
  expect(projectPrivateOrganizationPreview({ ...profile, name: " " })).toBeNull();
  expect(projectPrivateOrganizationPreview({ ...profile, website_url: "javascript:alert(1)", profile_image: {url: "https://example.com/private.png"} })).toMatchObject({
    website_url: null, profile_image: null,
  });
});

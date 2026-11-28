import {renderToStaticMarkup} from "react-dom/server";
import {expect, it} from "vitest";
import {SharedProfileIdentity} from "../app/components/shida/shared-public-profile";
import {PRIVATE_AVATAR_PREFIX, PUBLIC_AVATAR_PREFIX, profileAvatar, sharedPublicProfile, wenzeSellerPath} from "../app/lib/shared-public-profile";
import {sharedProfileCopy} from "../app/lib/shared-public-profile-copy";

const ppr = "PPR_" + "a".repeat(32);
const qualifier = "b".repeat(64);
const shared = {profile_ref: ppr, display_name: "Published Name", introduction: "Public text", public_city: "Kinshasa",
  member_since: "2026-05", verification: {phone_verified: true, email_verified: true}, avatar: null};
const publicAvatar = PUBLIC_AVATAR_PREFIX + ppr + "/avatar/" + qualifier;
const listing = {kind: "meda_listing", reference: "MED_fixture"} as const;
const privateAvatar = PRIVATE_AVATAR_PREFIX + listing.kind + "/" + listing.reference + "/" + ppr + "/" + qualifier;

it("picks the public identity and drops extra fields and the reserved email badge", () => {
  const value = sharedPublicProfile({...shared, account_ref: "USR_private", phone: "+00000", internal_id: 123});
  expect(value).toEqual({...shared, verification: {phone_verified: true}});
  expect(sharedPublicProfile({...shared, profile_ref: "USR_fixture"})).toBeNull();
  expect(sharedPublicProfile({...shared, display_name: "   "})).toBeNull();
  expect(sharedPublicProfile({...shared, verification: {phone_verified: "true"}})?.verification).toEqual({});
});

it("allows exact local paths only and separates every audience and source", () => {
  expect(wenzeSellerPath("fr", ppr)).toBe("/fr/shida/wenze/sellers/" + ppr + "/");
  expect(profileAvatar(publicAvatar, ppr, "public")?.url).toBe("/api/shida/wenze-seller-avatar/" + ppr + "/" + qualifier + "/");
  expect(profileAvatar(privateAvatar, ppr, "private", listing)?.url).toBe("/api/shida/personal/shared-profile-avatar/meda_listing/MED_fixture/" + ppr + "/" + qualifier + "/");
  expect(profileAvatar(privateAvatar, ppr, "public")).toBeNull();
  expect(profileAvatar(publicAvatar, ppr, "private", listing)).toBeNull();
  expect(profileAvatar(privateAvatar, ppr, "private", {kind: "meda_listing", reference: "MED_other"})).toBeNull();
  for (const value of ["https://provider.invalid/avatar", publicAvatar + "?raw=1", publicAvatar + "#foo", publicAvatar + "/../other"]) {
    expect(profileAvatar(value, ppr, "public")).toBeNull();
  }
});

it.each(["en", "fr", "ln", "sw"] as const)("renders neutral fallback and a public unoptimized portrait (%s)", locale => {
  const fallback = sharedProfileCopy[locale].seller;
  const neutral = renderToStaticMarkup(<SharedProfileIdentity value={{phone: "private-identifier"}} locale={locale} fallback={fallback}/>);
  expect(neutral).toContain(fallback);
  expect(neutral).not.toContain("private-identifier");
  expect(neutral).not.toContain("<img");
  const html = renderToStaticMarkup(<SharedProfileIdentity value={{...shared, avatar: {url: publicAvatar}}} locale={locale} fallback={fallback} expanded/>);
  expect(html).toContain("Published Name");
  expect(html).toContain("/api/shida/wenze-seller-avatar/");
  expect(html).not.toContain("/_next/image");
  const privateHtml = renderToStaticMarkup(<SharedProfileIdentity value={{...shared, avatar: {url: privateAvatar}}} locale={locale} fallback={fallback} source={listing}/>);
  expect(privateHtml).not.toContain("Published Name");
  expect(privateHtml).not.toContain(privateAvatar);
});

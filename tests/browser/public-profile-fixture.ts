import type {PublicProfileOwner} from "../../app/lib/public-profile-browser";

export function completePublicProfile(accountRef = "USR_SELLER_FIXTURE"): PublicProfileOwner {
  return {
    account_ref: accountRef,
    profile_ref: "PPR_" + "a".repeat(32),
    revision: 1,
    display_name: "Synthetic public seller",
    introduction: null,
    public_city: null,
    avatar: {asset_ref: "PAV_" + "a".repeat(32), url: "/api/shida/personal/public-profile/avatar/PAV_" + "a".repeat(32) + "/"},
    consent_version: "personal-public-profile-v1",
    consented: true,
    phone_verified: true,
    email_verified: null,
    member_since: "2026-05",
    missing_requirements: [],
    preview: null,
  };
}

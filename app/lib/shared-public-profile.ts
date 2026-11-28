import {publicProfileRef} from "./public-profile-browser";
import type {PublicProfileLocale} from "./public-profile-copy";

const privateKinds = {
  wenze_thread: /^MSG_[A-Za-z0-9_-]{1,64}$/,
  wenze_proposal: /^WNR_[A-Za-z0-9_-]{1,60}$/,
  wenze_buyer_order: /^SH-SO-[A-F0-9]{10}$/,
  wenze_seller_order: /^SH-SO-[A-F0-9]{10}$/,
  meda_listing: /^MED_[A-Za-z0-9_-]{1,60}$/,
  meda_exchange: /^MEQ_[A-Za-z0-9_-]{1,60}$/,
};
export type PrivateProfileSourceKind = keyof typeof privateKinds;
export type ProfileSource = {kind: PrivateProfileSourceKind | "wenze_product" | "wenze_seller"; reference: string};
export type SharedPublicProfile = {
  profile_ref: string;
  display_name: string;
  introduction: string | null;
  public_city: string | null;
  avatar: {url: string} | null;
  member_since: string | null;
  verification: {phone_verified?: true};
};
export const PUBLIC_AVATAR_PREFIX = "/api/public/shida/wenze/sellers/";
export const PRIVATE_AVATAR_PREFIX = "/api/dashboard/personal/shared-profile/avatar/";
const publicRelay = "/api/shida/wenze-seller-avatar/";
const privateRelay = "/api/shida/personal/shared-profile-avatar/";
const qualifierPattern = /^[a-f0-9]{64}$/;

export function parseProfileAvatarParts(parts: string[], audience: "public" | "private") {
  const [kind, reference, profileRef, qualifier] = audience === "public" ? [undefined, undefined, ...parts] : parts;
  if (parts.length !== (audience === "public" ? 2 : 4) ||
      !publicProfileRef.test(profileRef ?? "") || !qualifierPattern.test(qualifier ?? "")) return null;
  if (audience === "public") return {profileRef, qualifier, source: null};
  const key = kind as PrivateProfileSourceKind;
  if (!Object.hasOwn(privateKinds, key) || !reference || !privateKinds[key].test(reference)) return null;
  return {profileRef, qualifier, source: {kind: key, reference}};
}

export function profileAvatar(value: unknown, profileRef: string, audience: "public" | "private", source?: ProfileSource) {
  const prefix = audience === "public" ? PUBLIC_AVATAR_PREFIX : PRIVATE_AVATAR_PREFIX;
  if (typeof value !== "string" || !value.startsWith(prefix)) return null;
  const input = value.slice(prefix.length).split("/");
  if (audience === "public" && (input.length !== 3 || input[1] !== "avatar")) return null;
  const parts = audience === "public" ? [input[0], input[2]] : input;
  const parsed = parseProfileAvatarParts(parts, audience);
  if (!parsed || parsed.profileRef !== profileRef) return null;
  if (audience === "private" && (!source || parsed.source?.kind !== source.kind || parsed.source.reference !== source.reference)) return null;
  return {url: (audience === "public" ? publicRelay : privateRelay) + parts.join("/") + "/", qualifier: parsed.qualifier};
}

/** Pick public fields explicitly. A malformed identity cannot trigger a private name fallback. */
export function sharedPublicProfile(value: unknown): SharedPublicProfile | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Partial<SharedPublicProfile>;
  if (typeof p.profile_ref !== "string" || !publicProfileRef.test(p.profile_ref) ||
      typeof p.display_name !== "string" || !p.display_name.trim() || Array.from(p.display_name).length > 80) return null;
  const text = (input: unknown, max: number) => typeof input === "string" && Array.from(input).length <= max ? input : null;
  return {
    profile_ref: p.profile_ref, display_name: p.display_name, introduction: text(p.introduction, 320),
    public_city: text(p.public_city, 100),
    avatar: typeof p.avatar?.url === "string" ? {url: p.avatar.url} : null,
    member_since: typeof p.member_since === "string" && /^\d{4}-(?:0[1-9]|1[0-2])$/.test(p.member_since) ? p.member_since : null,
    verification: p.verification?.phone_verified === true ? {phone_verified: true} : {},
  };
}

export function wenzeSellerPath(locale: PublicProfileLocale, profileRef: string) {
  return (locale === "en" ? "" : "/" + locale) + "/shida/wenze/sellers/" + profileRef + "/";
}

export function profileOrderSource(reference: string, role: "buyer" | "seller"): ProfileSource {
  return {reference, kind: privateKinds.wenze_proposal.test(reference) ? "wenze_proposal"
    : role === "buyer" ? "wenze_buyer_order" : "wenze_seller_order"};
}

export function usesSharedCounterparty(value: {
  counterparty_profile?: SharedPublicProfile | null;
  individual_proposal?: boolean;
  conversation_available?: boolean;
}) {
  return Object.hasOwn(value, "counterparty_profile") ||
    value.individual_proposal === true || value.conversation_available === true;
}

export const PUBLIC_PROFILE_PATH = "/api/shida/personal/public-profile";
export const PUBLIC_PROFILE_CONSENT = "personal-public-profile-v1";
export const PUBLIC_PROFILE_IMAGE_LIMIT = 5 * 1024 * 1024;
export const PUBLIC_PROFILE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const publicProfileRef = /^PPR_[a-f0-9]{32}$/;
export const publicProfileAssetRef = /^PAV_[a-f0-9]{32}$/;
export const publicProfileRequirements = ["display_name", "avatar", "verified_phone"] as const;
export type ProfileRequirement = typeof publicProfileRequirements[number];

export function profileIncompleteRequirements(detail: unknown): ProfileRequirement[] | null {
  if (!detail || typeof detail !== "object" || !("code" in detail) || detail.code !== "public_profile_incomplete" ||
      !("missing_requirements" in detail) || !Array.isArray(detail.missing_requirements) ||
      !detail.missing_requirements.length) return null;
  const missing = detail.missing_requirements;
  if (missing.length > publicProfileRequirements.length || missing.some(key => !publicProfileRequirements.includes(key))) return null;
  return publicProfileRequirements.filter(key => missing.includes(key));
}

type ProfileContent = {
  profile_ref: string | null;
  display_name: string | null;
  introduction: string | null;
  public_city: string | null;
  member_since: string | null;
};
type Avatar = {asset_ref: string; url: string};
export type PublicProfileOwner = ProfileContent & {
  account_ref: string;
  revision: number;
  avatar: Avatar | null;
  consent_version: string | null;
  consented: boolean;
  phone_verified: boolean;
  email_verified: boolean | null;
  missing_requirements: ProfileRequirement[];
  preview: (ProfileContent & {
    avatar: {url: string} | null;
    verification: {phone_verified?: true; email_verified?: true};
  }) | null;
};
export class PublicProfileError extends Error {
  constructor(public readonly code: string, public readonly status: number) {
    super(code);
  }
}
export async function publicProfileRequest(binding: string, path: "" | `/avatar?${string}` | `/avatar/${string}`, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  headers.set("X-Shida-Session", binding);
  const [pathname, query] = path.split("?");
  const response = await fetch(PUBLIC_PROFILE_PATH + pathname + "/" + (query ? "?" + query : ""), {
    ...options, headers, redirect: "error", cache: "no-store", credentials: "same-origin",
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new PublicProfileError(error?.detail?.code ?? "public_profile_unavailable", response.status);
  }
  return response;
}
export function publicProfileAvatarPath(assetRef: string) {
  return PUBLIC_PROFILE_PATH + "/avatar/" + assetRef + "/";
}

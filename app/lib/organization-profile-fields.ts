import { safePublicImageUrl } from "./safe-public-url";

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function image(value: unknown) {
  if (!value || typeof value !== "object" || !("url" in value)) return null;
  const url = safePublicImageUrl(text(value.url));
  return url ? { url, alt: "alt" in value ? text(value.alt) : null } : null;
}

function link(value: unknown, host?: string) {
  const raw = text(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash) return null;
    if (host && url.hostname !== host && !url.hostname.endsWith("." + host)) return null;
    return url.href;
  } catch {
    return null;
  }
}

// Both public endpoints expose only explicitly published fields.
export function organizationProfileFields(data: Record<string, unknown>) {
  const email = text(data.public_email), phone = text(data.public_phone);
  const count = data.follower_count;
  return {
    industry: text(data.industry),
    city: text(data.city),
    area: text(data.area),
    description: text(data.description),
    profile_image: image(data.profile_image),
    cover_image: image(data.cover_image),
    follower_count: typeof count === "number" && Number.isSafeInteger(count) && count >= 0 ? count : null,
    verification_status: data.verification_status === "verified" ? "verified" as const : "unverified" as const,
    public_email: email && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? email : null,
    public_phone: phone && /^\+?[0-9 .()\-]{6,32}$/.test(phone) && /[0-9]{6}/.test(phone.replace(/\D/g, "")) ? phone : null,
    website_url: link(data.website_url),
    linkedin_url: link(data.linkedin_url, "linkedin.com"),
    facebook_url: link(data.facebook_url, "facebook.com"),
    instagram_url: link(data.instagram_url, "instagram.com"),
    other_url: link(data.other_url),
  };
}

export type OrganizationProfileFields = ReturnType<typeof organizationProfileFields>;

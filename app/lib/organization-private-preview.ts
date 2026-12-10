import { organizationProfileFields } from "./organization-profile-fields";

export function projectPrivateOrganizationPreview(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  if (typeof source.public_ref !== "string" || !/^BUS_[A-Za-z0-9_-]+$/.test(source.public_ref) ||
      typeof source.name !== "string" || !source.name.trim() || source.name.length > 160) return null;
  return { ...organizationProfileFields(source), name: source.name.trim() };
}

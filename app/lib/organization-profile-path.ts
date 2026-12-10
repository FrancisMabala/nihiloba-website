import type { ServiceLocale } from "./services-i18n";

export type OrganizationSearch = Record<string, string | string[] | undefined>;

export function organizationPath(locale: ServiceLocale, reference?: string) {
  const base = `${locale === "en" ? "" : `/${locale}`}/shida/organisations`;
  return reference === undefined ? base : `${base}/${encodeURIComponent(reference)}`;
}

export function organizationHref(locale: ServiceLocale, reference: string, search: OrganizationSearch, fromJobs = false) {
  const params = new URLSearchParams();
  for (const [key, values] of Object.entries(search)) {
    for (const value of typeof values === "string" ? [values] : values ?? []) params.append(key, value);
  }
  if (fromJobs) params.set("from", "jobs");
  return organizationPath(locale, reference) + (params.size ? `?${params}` : "");
}

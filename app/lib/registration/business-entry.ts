import type { RegistrationLocale } from "./copy";

/** Existing directory-claim drafts still use their established recovery flow. */
export function directBusinessRegistration(locale: RegistrationLocale, employer: string | null): string | null {
  if (employer && /^ORGDIR_[A-Za-z0-9_-]{1,64}$/.test(employer)) return null;
  const url = new URL("https://business.nihiloba.com/create-organization");
  url.searchParams.set("lang", locale);
  return url.toString();
}

import { notFound, permanentRedirect } from "next/navigation";
import { organizationHref, type OrganizationSearch } from "@/app/lib/organization-profile-path";
import { isServiceLocale } from "@/app/lib/services-i18n";

type Props = { params: Promise<{ lang: string; employer: string }>; searchParams: Promise<OrganizationSearch> };

export default async function Page({ params, searchParams }: Props) {
  const { lang, employer } = await params;
  if (!isServiceLocale(lang)) notFound();
  permanentRedirect(organizationHref(lang, employer, await searchParams, true));
}

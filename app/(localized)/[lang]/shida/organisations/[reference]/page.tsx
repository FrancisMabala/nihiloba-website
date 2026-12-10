import { notFound } from "next/navigation";
import { OrganizationPage, organizationMetadata } from "@/app/components/shida/organization-page";
import type { OrganizationSearch } from "@/app/lib/organization-profile-path";
import { isServiceLocale } from "@/app/lib/services-i18n";

type Props = { params: Promise<{ lang: string; reference: string }>; searchParams: Promise<OrganizationSearch> };

export async function generateMetadata({ params }: Props) {
  const { lang, reference } = await params;
  if (!isServiceLocale(lang)) notFound();
  return organizationMetadata(lang, reference);
}

export default async function Page({ params, searchParams }: Props) {
  const { lang, reference } = await params;
  if (!isServiceLocale(lang)) notFound();
  return <OrganizationPage locale={lang} reference={reference} search={await searchParams}/>;
}

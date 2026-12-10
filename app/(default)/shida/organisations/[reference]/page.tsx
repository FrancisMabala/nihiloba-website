import { OrganizationPage, organizationMetadata } from "@/app/components/shida/organization-page";
import type { OrganizationSearch } from "@/app/lib/organization-profile-path";

type Props = { params: Promise<{ reference: string }>; searchParams: Promise<OrganizationSearch> };

export async function generateMetadata({ params }: Props) {
  return organizationMetadata("en", (await params).reference);
}

export default async function Page({ params, searchParams }: Props) {
  return <OrganizationPage locale="en" reference={(await params).reference} search={await searchParams}/>;
}

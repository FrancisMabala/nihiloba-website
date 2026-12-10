import { permanentRedirect } from "next/navigation";
import { organizationHref, type OrganizationSearch } from "@/app/lib/organization-profile-path";

type Props = { params: Promise<{ business: string }>; searchParams: Promise<OrganizationSearch> };

export default async function Page({ params, searchParams }: Props) {
  permanentRedirect(organizationHref("en", (await params).business, await searchParams));
}

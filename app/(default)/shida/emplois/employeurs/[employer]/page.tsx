import { permanentRedirect } from "next/navigation";
import { organizationHref, type OrganizationSearch } from "@/app/lib/organization-profile-path";

type Props = { params: Promise<{ employer: string }>; searchParams: Promise<OrganizationSearch> };

export default async function Page({ params, searchParams }: Props) {
  permanentRedirect(organizationHref("en", (await params).employer, await searchParams, true));
}

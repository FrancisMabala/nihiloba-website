import type { Metadata } from "next";
import { OrganizationPrivatePreview } from "@/app/components/shida/organization-private-preview";

export const metadata: Metadata = { title: "Organization preview | SHIDA", robots: { index: false, follow: false } };
export default function Page() { return <OrganizationPrivatePreview locale="en"/>; }

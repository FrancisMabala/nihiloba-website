import {WenzeSellerPage} from "../../../../../components/shida/wenze";

export const dynamic = "force-dynamic";

export default async function Page({params, searchParams}: {
  params: Promise<{profile: string}>;
  searchParams: Promise<{cursor?: string | string[]}>;
}) {
  return <WenzeSellerPage l="en" id={(await params).profile} cursor={(await searchParams).cursor}/>;
}

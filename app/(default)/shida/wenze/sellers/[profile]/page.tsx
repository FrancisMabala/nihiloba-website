import {WenzeSellerPage,sellerMetadata} from "../../../../../components/shida/wenze";

export const dynamic = "force-dynamic";

export async function generateMetadata({params,searchParams}: {
  params: Promise<{profile:string}>;
  searchParams: Promise<{cursor?:string|string[]}>;
}){
  const route=await params;

  return sellerMetadata("en",route.profile,(await searchParams).cursor);
}

export default async function Page({params, searchParams}: {
  params: Promise<{profile: string}>;
  searchParams: Promise<{cursor?: string | string[]}>;
}) {
  return <WenzeSellerPage l="en" id={(await params).profile} cursor={(await searchParams).cursor}/>;
}

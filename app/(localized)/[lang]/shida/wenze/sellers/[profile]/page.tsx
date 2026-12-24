import {notFound} from "next/navigation";
import {WenzeSellerPage,sellerMetadata} from "../../../../../../components/shida/wenze";
import {isServiceLocale} from "../../../../../../lib/services-i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata({params,searchParams}: {
  params: Promise<{lang:string;profile:string}>;
  searchParams: Promise<{cursor?:string|string[]}>;
}){
  const route=await params;
  if(!isServiceLocale(route.lang))notFound();
  return sellerMetadata(route.lang,route.profile,(await searchParams).cursor);
}

export default async function Page({params, searchParams}: {
  params: Promise<{lang: string; profile: string}>;
  searchParams: Promise<{cursor?: string | string[]}>;
}) {
  const {lang, profile} = await params;
  if (!isServiceLocale(lang)) notFound();
  return <WenzeSellerPage l={lang} id={profile} cursor={(await searchParams).cursor}/>;
}

import {notFound} from "next/navigation";
import {WenzeSellerPage} from "../../../../../../components/shida/wenze";
import {isServiceLocale} from "../../../../../../lib/services-i18n";

export const dynamic = "force-dynamic";

export default async function Page({params, searchParams}: {
  params: Promise<{lang: string; profile: string}>;
  searchParams: Promise<{cursor?: string | string[]}>;
}) {
  const {lang, profile} = await params;
  if (!isServiceLocale(lang)) notFound();
  return <WenzeSellerPage l={lang} id={profile} cursor={(await searchParams).cursor}/>;
}

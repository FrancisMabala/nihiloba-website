import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import {notFound} from "next/navigation";
import { parseHotelSearch } from "../../../../lib/hotel-search";
import { HotelCollectionPage, hotelCollectionMetadata } from "../../../../components/shida/marketplace-pages";
import { isServiceLocale } from "../../../../lib/services-i18n";
export const revalidate = 60;
export async function generateMetadata({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<Search>}){
  const {lang}=await params;
  if(!isServiceLocale(lang))notFound();
  return collectionMetadata(hotelCollectionMetadata(lang),await searchParams);
}
export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const [{lang},search] = await Promise.all([params,searchParams]);
  return <HotelCollectionPage locale={isServiceLocale(lang)?lang:"en"} search={parseHotelSearch(search)}/>;
}

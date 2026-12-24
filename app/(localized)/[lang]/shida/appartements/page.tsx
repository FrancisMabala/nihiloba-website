import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import {notFound} from "next/navigation";
import { ApartmentCollectionPage, apartmentCollectionMetadata } from "../../../../components/shida/marketplace-pages";
import { isServiceLocale } from "../../../../lib/services-i18n";
import { parseApartmentSearchParams, type ApartmentRawSearchParams } from "../../../../services/shida/public-client";
export const revalidate = 60;
export async function generateMetadata({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<Search>}){
  const {lang}=await params;
  if(!isServiceLocale(lang))notFound();
  return collectionMetadata(apartmentCollectionMetadata(lang),await searchParams);
}
export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<ApartmentRawSearchParams> }) {
  const { lang } = await params;
  return <ApartmentCollectionPage locale={isServiceLocale(lang) ? lang : "en"} search={parseApartmentSearchParams(await searchParams)}/>;
}

import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import {notFound} from "next/navigation";
import { ServiceCollectionPage, servicesMetadata } from "../../../../components/shida/services";
import { isServiceLocale } from "../../../../lib/services-i18n";
import { parseServiceSearchParams, type ApartmentRawSearchParams } from "../../../../services/shida/public-client";
export const revalidate=60;
export async function generateMetadata({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<Search>}){
  const {lang}=await params;
  if(!isServiceLocale(lang))notFound();
  return collectionMetadata(servicesMetadata(lang),await searchParams);
}
export default async function Page({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<ApartmentRawSearchParams>}){const lang=(await params).lang,locale=isServiceLocale(lang)?lang:"en";return <ServiceCollectionPage locale={locale} search={parseServiceSearchParams(await searchParams)}/>;}

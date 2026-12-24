import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import {notFound} from "next/navigation";
import {medaMetadata} from "@/app/lib/meda-metadata";

import {MedaMarketplace} from '../../../../components/shida/meda-marketplace';
import {isServiceLocale} from '../../../../lib/services-i18n';
export async function generateMetadata({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<Search>}){
  const {lang}=await params;
  if(!isServiceLocale(lang))notFound();
  return collectionMetadata(medaMetadata(lang),await searchParams);
}
export default async function Page({params}:{params:Promise<{lang:string}>}){const {lang}=await params;if(!isServiceLocale(lang))notFound();return <MedaMarketplace locale={lang}/>;}

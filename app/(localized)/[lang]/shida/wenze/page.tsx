import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import {notFound} from "next/navigation";
import {Suspense} from "react";import {WenzeLoading} from "../../../../components/shida/wenze-discovery-hero";import{WenzeCollection,wenzeMetadata}from"../../../../components/shida/wenze";import{isServiceLocale}from"../../../../lib/services-i18n";
export async function generateMetadata({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<Search>}){
  const {lang}=await params;
  if(!isServiceLocale(lang))notFound();
  return collectionMetadata(wenzeMetadata(lang),await searchParams);
}
export default async function Page({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<Record<string,string|undefined>>}){const l=(await params).lang;const locale=isServiceLocale(l)?l:"en",search=await searchParams;return <Suspense key={JSON.stringify(search)} fallback={<WenzeLoading locale={locale}/>}><WenzeCollection l={locale} search={search}/></Suspense>}

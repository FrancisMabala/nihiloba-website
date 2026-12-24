import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import {Suspense} from "react";import {WenzeLoading} from "../../../components/shida/wenze-discovery-hero";import{WenzeCollection,wenzeMetadata}from"../../../components/shida/wenze";
export async function generateMetadata({searchParams}:{searchParams:Promise<Search>}){
  return collectionMetadata(wenzeMetadata("en"),await searchParams);
}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){const search=await searchParams;return <Suspense key={JSON.stringify(search)} fallback={<WenzeLoading locale="en"/>}><WenzeCollection l="en" search={search}/></Suspense>}

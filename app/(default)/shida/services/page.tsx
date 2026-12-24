import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import { ServiceCollectionPage, servicesMetadata } from "../../../components/shida/services";
import { parseServiceSearchParams, type ApartmentRawSearchParams } from "../../../services/shida/public-client";
export const revalidate=60;
export async function generateMetadata({searchParams}:{searchParams:Promise<Search>}){
  return collectionMetadata(servicesMetadata("en"),await searchParams);
}
export default async function Page({searchParams}:{searchParams:Promise<ApartmentRawSearchParams>}){return <ServiceCollectionPage locale="en" search={parseServiceSearchParams(await searchParams)}/>;}

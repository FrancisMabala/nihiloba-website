import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import { ApartmentCollectionPage, apartmentCollectionMetadata } from "../../../components/shida/marketplace-pages";
import { parseApartmentSearchParams, type ApartmentRawSearchParams } from "../../../services/shida/public-client";
export const revalidate = 60;
export async function generateMetadata({searchParams}:{searchParams:Promise<Search>}){
  return collectionMetadata(apartmentCollectionMetadata("en"),await searchParams);
}
export default async function Page({ searchParams }: { searchParams: Promise<ApartmentRawSearchParams> }) {
  return <ApartmentCollectionPage locale="en" search={parseApartmentSearchParams(await searchParams)}/>;
}

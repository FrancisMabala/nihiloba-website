import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import { parseHotelSearch } from "../../../lib/hotel-search";
import { HotelCollectionPage, hotelCollectionMetadata } from "../../../components/shida/marketplace-pages";
export const revalidate = 60;
export async function generateMetadata({searchParams}:{searchParams:Promise<Search>}){
  return collectionMetadata(hotelCollectionMetadata("en"),await searchParams);
}
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  return <HotelCollectionPage locale="en" search={parseHotelSearch(await searchParams)}/>;
}

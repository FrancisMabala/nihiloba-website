import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import { RestaurantListPage, restaurantMetadata } from "@/app/components/shida/restaurants";
import type { RestaurantSearch } from "@/app/services/shida/restaurants-client";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<RestaurantSearch> };
export async function generateMetadata({searchParams}:{searchParams:Promise<Search>}){
  return collectionMetadata(restaurantMetadata("en"),await searchParams);
}
export default async function Page({ searchParams }: Props) {
 return RestaurantListPage({ locale: "en", search: await searchParams });
}

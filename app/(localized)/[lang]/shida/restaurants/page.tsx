import {collectionMetadata} from "@/app/lib/public-collection-metadata";
import { RestaurantListPage, restaurantMetadata } from "@/app/components/shida/restaurants";
import type { RestaurantSearch } from "@/app/services/shida/restaurants-client";
import { isRestaurantLocale } from "@/app/lib/restaurant-i18n";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ lang: string }>; searchParams: Promise<RestaurantSearch> };
export async function generateMetadata({params,searchParams}:Props){
  const {lang}=await params;
  if(!isRestaurantLocale(lang))notFound();
  return collectionMetadata(restaurantMetadata(lang),await searchParams);
}
export default async function Page({ params, searchParams }: Props) {
 const p = await params;
 if (!isRestaurantLocale(p.lang)) notFound();
 return RestaurantListPage({ locale: p.lang, search: await searchParams });
}

import {collectionMetadata,type Search} from "@/app/lib/public-collection-metadata";
import {medaMetadata} from "@/app/lib/meda-metadata";
import {MedaMarketplace} from '../../../components/shida/meda-marketplace';
export async function generateMetadata({searchParams}:{searchParams:Promise<Search>}){
  return collectionMetadata(medaMetadata("en"),await searchParams);
}
export default function Page(){return <MedaMarketplace locale="en"/>;}

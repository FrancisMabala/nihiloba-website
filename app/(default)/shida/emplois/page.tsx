import {Suspense} from "react";
import Loading from "./feed-loading";
import { jobCollectionMetadata } from "../../../lib/public-collection-metadata";
import { JobCollectionPage, jobsMetadata } from "../../../components/shida/jobs";
import { parseJobSearchParams, type ApartmentRawSearchParams } from "../../../services/shida/public-client";

export const revalidate=60;
export async function generateMetadata({searchParams}:{searchParams:Promise<ApartmentRawSearchParams>}) {
  return jobCollectionMetadata(jobsMetadata("en"), "en", await searchParams);
}
export default async function Page({searchParams}:{searchParams:Promise<ApartmentRawSearchParams>}){const raw=await searchParams;const content=<JobCollectionPage initialOffer={typeof raw.offer==="string"?raw.offer:undefined} locale="en" search={parseJobSearchParams(raw)}/>;return raw.page===undefined?<Suspense fallback={<Loading/>}>{content}</Suspense>:content;}

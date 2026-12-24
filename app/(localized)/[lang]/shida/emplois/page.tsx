import {Suspense} from "react";
import Loading from "./feed-loading";
import { jobCollectionMetadata } from "../../../../lib/public-collection-metadata";
import { JobCollectionPage, jobsMetadata } from "../../../../components/shida/jobs";
import { isServiceLocale } from "../../../../lib/services-i18n";
import { parseJobSearchParams, type ApartmentRawSearchParams } from "../../../../services/shida/public-client";

export const revalidate=60;
export async function generateMetadata({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<ApartmentRawSearchParams>}) {
  const {lang} = await params;
  if (!isServiceLocale(lang)) return { robots: { index: false } };
  return jobCollectionMetadata(jobsMetadata(lang), lang, await searchParams);
}
export default async function Page({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<ApartmentRawSearchParams>}){const lang=(await params).lang;const raw=await searchParams;const content=<JobCollectionPage initialOffer={typeof raw.offer==="string"?raw.offer:undefined} locale={isServiceLocale(lang)?lang:"en"} search={parseJobSearchParams(raw)}/>;return raw.page===undefined?<Suspense fallback={<Loading/>}>{content}</Suspense>:content;}

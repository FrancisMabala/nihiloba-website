import {previewMetadata,MedaPreviewPage} from "@/app/components/shida/meda-preview-page";
import {isServiceLocale} from "@/app/lib/services-i18n";
import {notFound} from "next/navigation";
type Props={params:Promise<{reference:string;lang:string}>};
export async function generateMetadata({params}:Props){
  const {lang,reference}=await params;
  if(!isServiceLocale(lang)||lang==="en")notFound();
  return previewMetadata(lang,reference);
}
export default async function Page({params}:Props){
  const {lang,reference}=await params;
  if(!isServiceLocale(lang)||lang==="en")notFound();
  return <MedaPreviewPage locale={lang} reference={reference}/>;
}

import Link from "next/link";
import {notFound} from "next/navigation";
import {medaPreview} from "../../services/shida/meda-preview";
import {alternatives} from "../../lib/public-discovery";
import {medaCopy,type MedaLocale} from "../../lib/meda-copy";
import {medaIntentionCopy} from "../../lib/meda-intention-copy";
import {discoveryPath} from "../../lib/discovery-copy";
import {MarketplaceBreadcrumb} from "./marketplace-primitives";

async function preview(locale:MedaLocale,reference:string){
  const item=await medaPreview(reference);
  if(!item)notFound();
  const copy=medaIntentionCopy[locale];
  const heading=item.from+" → "+item.to;
  const summary=[copy[item.side],copy[item.category],item.date].filter(Boolean).join(" · ");
  return {heading,summary};
}
export async function previewMetadata(locale:MedaLocale,reference:string){
  const {heading,summary}=await preview(locale,reference);
  const title=heading+" | SHIDA Meda";
  const alternates=alternatives(locale,"/shida/meda/"+reference);
  return {title,description:summary,alternates,openGraph:{title,description:summary,url:alternates.canonical}};
}
export async function MedaPreviewPage({locale,reference}:{locale:MedaLocale;reference:string}){
  const {heading,summary}=await preview(locale,reference);
  const path=discoveryPath(locale,"/shida/meda/");
  return <section className="section container" lang={locale}>
    <MarketplaceBreadcrumb structured label="SHIDA Meda" items={[{label:"SHIDA",href:discoveryPath(locale,"/shida/")},{label:"Meda",href:path},{label:heading}]}/>
    <h1>{heading}</h1><p>{summary}</p>
    <Link className="button button-primary" href={path+"?view=detail&ref="+reference}>{medaCopy[locale].details}</Link>
  </section>;
}

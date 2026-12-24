import {previewMetadata,MedaPreviewPage} from "@/app/components/shida/meda-preview-page";
type Props={params:Promise<{reference:string}>};
export async function generateMetadata({params}:Props){return previewMetadata("en",(await params).reference)}
export default async function Page({params}:Props){return <MedaPreviewPage locale="en" reference={(await params).reference}/>}

"use client";
import {useParams} from "next/navigation";
import {isServiceLocale} from "../../../../lib/services-i18n";
import {businessPublicCopy} from "../../../../lib/business-public-copy";
export default function Loading(){
 const {lang}=useParams<{lang:string}>();
 return <section className="section"><div className="container" role="status" aria-busy="true">{businessPublicCopy[isServiceLocale(lang)?lang:"en"].loading}</div></section>;
}

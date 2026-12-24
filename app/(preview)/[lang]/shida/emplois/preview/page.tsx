import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {EmploymentPrivatePreview} from '@/app/components/shida/employment-private-preview';
import {isServiceLocale} from '@/app/lib/services-i18n';

export const metadata:Metadata={title:'Job offer preview | SHIDA',robots: { index: false, follow: false, noarchive: true, nosnippet: true }};
export default async function Page({params}:{params:Promise<{lang:string}>}){
 const {lang}=await params;
 if(!isServiceLocale(lang))notFound();
 return <EmploymentPrivatePreview locale={lang}/>;
}

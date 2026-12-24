import type {Metadata} from 'next';
import {EmploymentPrivatePreview} from '@/app/components/shida/employment-private-preview';

export const metadata:Metadata={title:'Job offer preview | SHIDA',robots: { index: false, follow: false, noarchive: true, nosnippet: true }};
export default function Page(){return <EmploymentPrivatePreview locale="en"/>;}

import {WenzeBuyerOrderPage} from '../../../../../../components/shida/wenze-buyer-orders';
import {isLocale} from '../../../../../../lib/i18n';

export const metadata={title:'Wenze | NIHILOBA',robots:{index:false,follow:false}};
export default async function Page({params,searchParams}:{params:Promise<{lang:string;reference:string}>;searchParams:Promise<{back?:string}>}){
 const [{lang,reference},{back}]=await Promise.all([params,searchParams]);
 const locale=lang==='ln'||lang==='sw'?lang:isLocale(lang)?lang:'en';
 return <WenzeBuyerOrderPage locale={locale} reference={reference} back={typeof back==='string'?back:undefined}/>;
}

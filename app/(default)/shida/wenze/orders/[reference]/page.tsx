import {WenzeBuyerOrderPage} from '../../../../../components/shida/wenze-buyer-orders';

export const metadata={title:'Wenze order | NIHILOBA',robots:{index:false,follow:false}};
export default async function Page({params,searchParams}:{params:Promise<{reference:string}>;searchParams:Promise<{back?:string}>}){
 const [{reference},{back}]=await Promise.all([params,searchParams]);
 return <WenzeBuyerOrderPage locale="en" reference={reference} back={typeof back==='string'?back:undefined}/>;
}

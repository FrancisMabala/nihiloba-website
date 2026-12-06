import type {MarketplaceLocale} from '../components/shida/marketplace-account-copy';

const modules=new Set(['all','wenze','restaurants','services','meda','accommodation','transport']);
const types=new Set(['all','orders','requests']);
const statuses=new Set(['all','ongoing','finished','cancelled_group']);

export function wenzeOrderReturnHref(locale:MarketplaceLocale,back?:string){
 const prefix=locale==='en'?'':`/${locale}`;
 const result=new URLSearchParams({view:'customer-activity',module:'wenze',type:'orders'});
 if(back&&back.length<=250){
  const parsed=new URLSearchParams(back);
  if(parsed.get('view')==='customer-activity'&&[...parsed.keys()].every(key=>['view','module','type','status','sort','page'].includes(key)&&parsed.getAll(key).length===1)){
   if(modules.has(parsed.get('module')??''))result.set('module',parsed.get('module')!);
   if(types.has(parsed.get('type')??''))result.set('type',parsed.get('type')!);
   if(statuses.has(parsed.get('status')??''))result.set('status',parsed.get('status')!);
   if(['recent','oldest'].includes(parsed.get('sort')??''))result.set('sort',parsed.get('sort')!);
   const page=Number(parsed.get('page'));
   if(Number.isSafeInteger(page)&&page>=1&&page<=10000)result.set('page',String(page));
  }
 }
 return `${prefix}/shida/space?${result}`;
}

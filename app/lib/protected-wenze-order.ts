import type {WenzeLocale} from './wenze-copy';

export type ProtectedWenzeOrder={role:'customer';reference:string}|{role:'seller';reference:string;store:string};
export const isProtectedSellerOrderRef=(value:unknown):value is string=>typeof value==='string'&&/^SH-SO-[A-Za-z0-9_-]{1,58}$/.test(value);
const isStoreRef=(value:unknown):value is string=>typeof value==='string'&&/^WN[ZS]_[A-Za-z0-9_-]{1,120}$/.test(value);

// An invalid detail link stays a detail error. It never selects a store-wide list.
export function readProtectedWenzeOrder(query:Pick<URLSearchParams,'has'|'get'|'getAll'>):ProtectedWenzeOrder|null|undefined{
 if(!query.has('order_ref'))return;
 const role=query.get('role'),reference=query.get('order_ref'),store=query.get('store_ref');
 if(query.getAll('order_ref').length!==1||query.getAll('role').length!==1||!isProtectedSellerOrderRef(reference))return null;
 if(role==='customer'&&!query.has('store_ref'))return {role,reference};
 if(role==='seller'&&query.getAll('store_ref').length===1&&isStoreRef(store))return {role,reference,store};
 return null;
}
export function protectedWenzeOrderHref(locale:WenzeLocale,order:ProtectedWenzeOrder){
 const query=new URLSearchParams({view:'transactions',role:order.role});
 if(order.role==='seller')query.set('store_ref',order.store);
 query.set('order_ref',order.reference);
 return `${locale==='en'?'':'/'+locale}/shida/space/?${query}`;
}

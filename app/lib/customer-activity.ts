import type {MarketplaceLocale} from '../components/shida/marketplace-account-copy';
import {medaDestination} from './meda-navigation';
import {transactionLink,type Transaction} from './personal-transactions';
import {buyerProposalHref} from './wenze-individual-proposal';
import {conversationHref} from './wenze-conversation';

export const activityModules=['all','wenze','restaurants','services','meda','accommodation','transport'] as const;
export type ActivityModule=typeof activityModules[number];
export type ActivitySection='all'|'payments'|'income'|'documents';
export type ActivityRow=Omit<Transaction,'kind'>&{kind:Transaction['kind']|'inquiry'|'meda_enquiry'|'meda_proposal';module:Exclude<ActivityModule,'all'>;destination_kind:string;thumbnail_url?:string|null;item_count?:number|null;section?:Exclude<ActivitySection,'all'>;payment_method?:'cash'|'external_mobile_money'|'external_card'|null;document_kind?:string|null;document_url?:string|null};
export type ActivityEnvelope={items:ActivityRow[];page:number;page_size:number;total:number;has_more:boolean;statuses?:string[]};
const kinds=new Set(['wenze','negotiated','inquiry','food','food_receipt','reservation','posted','service','booking','bill','hotel','transport','housing','visit','meda_enquiry','meda_proposal']);
const moduleForKind:Record<string,Exclude<ActivityModule,'all'>>={wenze:'wenze',negotiated:'wenze',inquiry:'wenze',food:'restaurants',food_receipt:'restaurants',reservation:'restaurants',posted:'services',service:'services',booking:'services',bill:'services',hotel:'accommodation',housing:'accommodation',visit:'accommodation',transport:'transport',meda_enquiry:'meda',meda_proposal:'meda'};
const ref=(value:unknown)=>value===null||typeof value==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(value);
export function isActivityEnvelope(value:unknown,mode:'activity'|'financial-history'):value is ActivityEnvelope{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const v=value as ActivityEnvelope;
 if(!Array.isArray(v.items)||!Number.isSafeInteger(v.page)||v.page<1||!Number.isSafeInteger(v.page_size)||v.page_size<1||v.page_size>20||v.items.length>v.page_size||!Number.isSafeInteger(v.total)||v.total<0||typeof v.has_more!=='boolean')return false;
 if(mode==='activity'&&v.statuses!==undefined&&(!Array.isArray(v.statuses)||v.statuses.length>100||!v.statuses.every(status=>typeof status==='string'&&/^[a-z][a-z0-9_]{0,63}$/.test(status))))return false;
 if(new Set(v.items.map(item=>item.id)).size!==v.items.length)return false;
 return v.items.every(item=>!!item&&typeof item==='object'&&typeof item.id==='string'&&item.id.length>0&&kinds.has(item.kind)
  &&moduleForKind[item.kind]===item.module&&typeof item.destination_kind==='string'&&/^[a-z][a-z0-9_]{0,63}$/.test(item.destination_kind)
  &&ref(item.reference)&&ref(item.related_reference)&&typeof item.title==='string'&&item.title.length<=200
  &&typeof item.status==='string'&&/^[a-z][a-z0-9_]{0,63}$/.test(item.status)
  &&(item.date===null||typeof item.date==='string'&&Number.isFinite(Date.parse(item.date)))
  &&(item.amount===null||typeof item.amount==='string'&&/^\d+(?:\.\d+)?$/.test(item.amount))
  &&(item.currency===null||typeof item.currency==='string'&&/^[A-Z]{3}$/.test(item.currency))
  &&(item.thumbnail_url==null||typeof item.thumbnail_url==='string'&&/^https:\/\/[^\s?#]+$/.test(item.thumbnail_url))
  &&(item.item_count==null||Number.isSafeInteger(item.item_count)&&item.item_count>0)
  &&(item.role==='customer'||mode==='financial-history'&&item.role==='seller')
  &&(item.details===undefined||!!item.details&&typeof item.details==='object'&&!Array.isArray(item.details)&&Object.entries(item.details).every(([name,detail])=>['check_in','check_out','guests','rooms','visit_date','visit_time'].includes(name)&&(typeof detail==='string'||typeof detail==='number'&&Number.isFinite(detail))))
  &&(mode==='activity'||(item.section==='payments'||item.section==='income'||item.section==='documents')
    &&(item.payment_method==null||['cash','external_mobile_money','external_card'].includes(item.payment_method))
    &&(item.document_url==null||typeof item.document_url==='string'&&item.document_url.startsWith('/api/dashboard/'))));
}
export function activityHref(item:ActivityRow,locale:MarketplaceLocale):string|null{
 const prefix=locale==='en'?'':`/${locale}`;
 if(item.destination_kind==='wenze_transaction'&&/^SH-SO-[0-9A-F]{10}$/.test(item.reference??''))return `${prefix}/shida/wenze/transaction?ref=${encodeURIComponent(item.reference!)}`;
 if(item.kind==='inquiry')return item.destination_kind==='wenze_inquiry'&&/^MSG_[A-Za-z0-9_-]{1,64}$/.test(item.reference??'')?conversationHref(locale,'buyer',item.reference!,'requests'):null;
 if(item.kind==='meda_enquiry'||item.kind==='meda_proposal')return item.reference&&/^MEQ_[A-Za-z0-9_-]{1,60}$/.test(item.reference)?medaDestination(locale,'conversation',item.reference):null;
 if(item.kind==='negotiated'&&item.individual_proposal===true&&item.reference&&/^WNR_[A-Za-z0-9_-]{1,60}$/.test(item.reference))return buyerProposalHref(locale,item.reference);
 if(['hotel','transport','housing','visit'].includes(item.kind))return null;
 return item.reference?transactionLink(item as Transaction,locale):null;
}
export function financialDocumentHref(item:ActivityRow,locale:MarketplaceLocale):string|null{
 const prefix=locale==='en'?'':`/${locale}`;
 const path=item.document_url;
 if(!path)return null;
 const wenze=/^\/api\/dashboard\/personal\/wenze-buyer\/transactions\/(SH-SO-[0-9A-F]{10})\/documents\/(order-confirmation|payment-receipt|transaction-summary)\?language=(fr|en|ln|sw)$/.exec(path);
 // The private PDF gateway needs the bound session header, which a browser
 // navigation cannot send. The canonical transaction page owns that fetch.
 if(wenze&&wenze[3]===locale)return `${prefix}/shida/wenze/transaction?ref=${wenze[1]}`;
 const food=/^\/api\/dashboard\/personal\/restaurant-orders\/([A-Za-z0-9_-]{1,64})\/receipt$/.exec(path);
 if(food)return `${prefix}/shida/restaurant-orders/${encodeURIComponent(food[1])}/receipt`;
 const bill=/^\/api\/dashboard\/services\/customer\/reservations\/([A-Za-z0-9_-]{1,100})\/bills$/.exec(path);
 if(bill&&item.kind==='bill'&&item.related_reference===bill[1])return `${prefix}/shida/service-bills/${encodeURIComponent(bill[1])}`;
 return null;
}

import type {SharedPublicProfile} from "./shared-public-profile";
import {isProposalProduct,isProposalRef,isProposalStore,proposalMoney,type ProposalMoney} from './wenze-individual-proposal';
import {isProtectedSellerOrderRef} from './protected-wenze-order';
import type {WenzeLocale} from './wenze-copy';
import {transactionReference} from './wenze-individual-transaction-copy';

export type ConversationRole='buyer'|'seller';
export type ConversationSection='inquiries'|'orders'|'all';
export type ConversationBucket='all'|'pending'|'processed';
export type ConversationSummary={
 counterparty_profile?:SharedPublicProfile|null;
 thread_ref:string;role:ConversationRole;kind:'inquiry'|'negotiation'|'order';product_ref:string|null;product_title:string|null;store_ref:string;
 inquiry_ref:string|null;proposal_ref:string|null;order_ref:string|null;status:string;can_send:boolean;last_activity_at:string;preview:string|null;
 follow_up?:boolean;unread_count:number;current_amount:ProposalMoney|null;can_handoff?:boolean;
};
export type ConversationItem={
 reference:string;type:'message'|'proposal_event'|'order_event';actor_role:ConversationRole|'system';created_at:string;
 body:string|null;event:string|null;amount:ProposalMoney|null;
};
export type ConversationDetail=ConversationSummary&{timeline:ConversationItem[];next_cursor:string|null;read_through:string|null};
export const paymentReceiptFragment='payment-receipt';
export const isReceiptConversation=(summary:Pick<ConversationSummary,'kind'|'order_ref'>)=>summary.kind==='order'
 &&summary.order_ref!==null&&transactionReference.test(summary.order_ref);
export type ConversationScope={role:ConversationRole;product?:string;store?:string;thread?:string;source?:{kind:'inquiry'|'proposal'|'order';reference:string}};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown):v is string=>typeof v==='string';
const date=(v:unknown):v is string=>text(v)&&Number.isFinite(Date.parse(v));
const key=(v:unknown,prefix:string):v is string=>text(v)&&new RegExp('^'+prefix+'_[A-Za-z0-9_-]{1,64}$').test(v);
export const isConversationRef=(v:unknown):v is string=>key(v,'MSG');
export const isInquiryRef=(v:unknown):v is string=>key(v,'WNI');
export const isMessageRef=(v:unknown):v is string=>key(v,'WMS');
const cursor=(v:unknown):v is string=>text(v)&&/^[A-Za-z0-9_.~-]{1,600}$/.test(v);
const count=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const proposalStatuses=['pending','counter_offered','accepted_unreserved','declined','cancelled','expired'];
const nullableText=(v:unknown)=>v===null||text(v);
export function isConversationSummary(v:unknown,scope:ConversationScope):v is ConversationSummary{
 if(!record(v)||!isConversationRef(v.thread_ref)||v.role!==scope.role||!isProposalStore(v.store_ref)
  ||scope.thread!==undefined&&scope.thread!==v.thread_ref||scope.product!==undefined&&scope.product!==v.product_ref||scope.store!==undefined&&scope.store!==v.store_ref
  ||!(v.product_ref===null?v.product_title===null:isProposalProduct(v.product_ref)&&text(v.product_title))
  ||!(v.inquiry_ref===null||isInquiryRef(v.inquiry_ref))||!(v.proposal_ref===null||isProposalRef(v.proposal_ref))
  ||!(v.current_amount===null||proposalMoney(v.current_amount)))return false;
 const sources={inquiry:v.inquiry_ref,proposal:v.proposal_ref,order:v.order_ref};
 if(scope.source&&sources[scope.source.kind]!==scope.source.reference)return false;
 const sourceShape=v.kind==='order'?isProtectedSellerOrderRef(v.order_ref)
  :v.order_ref===null&&isProposalProduct(v.product_ref)
   &&(v.kind==='negotiation'?isProposalRef(v.proposal_ref)&&text(v.status)&&proposalStatuses.includes(v.status)&&proposalMoney(v.current_amount):v.kind==='inquiry'&&isInquiryRef(v.inquiry_ref)&&v.proposal_ref===null&&v.status==='open'&&v.current_amount===null);
 return sourceShape&&text(v.status)&&date(v.last_activity_at)&&typeof v.can_send==='boolean'
  &&(v.can_handoff===undefined||typeof v.can_handoff==='boolean')&&(v.follow_up===undefined||typeof v.follow_up==="boolean")&&nullableText(v.preview)&&count(v.unread_count);
}
function compareTimes(first:string,second:string){
 const millisecond=Date.parse(first)-Date.parse(second);
 if(millisecond)return millisecond;
 const fractional=(value:string)=>(/\.(\d+)/.exec(value)?.[1]??'').padEnd(9,'0').slice(0,9);
 return Number(fractional(first))-Number(fractional(second));
}
function isConversationItem(v:unknown,receiptRef?:string):v is ConversationItem{
 if(!record(v)||!date(v.created_at)||!nullableText(v.body)||!(v.amount===null||proposalMoney(v.amount)))return false;
 if(v.type==='message')return isMessageRef(v.reference)&&(v.actor_role==='buyer'||v.actor_role==='seller')&&text(v.body)&&v.event===null&&v.amount===null;
 if(v.type==='proposal_event')return key(v.reference,'WOF')&&(v.actor_role==='buyer'||v.actor_role==='seller'||v.actor_role==='system')
  &&text(v.event)&&['proposed','countered','accepted','declined','cancelled','expired','converted'].includes(v.event);
 if(v.type!=='order_event'||v.body!==null)return false;
 if(v.event==='payment_confirmed')return receiptRef!==undefined&&v.reference===receiptRef&&v.actor_role==='seller'
  &&proposalMoney(v.amount)&&/^[0-9]{1,16}\.[0-9]{2}$/.test(v.amount.amount)
  &&Object.keys(v.amount).length===2&&Object.keys(v).length===7;
 return isProtectedSellerOrderRef(v.reference)&&v.actor_role==='system'&&v.event==='registered';
}
export function isConversationDetail(v:unknown,scope:ConversationScope,includePaymentEvents=false):v is ConversationDetail{
 if(!record(v))return false;
 const {timeline,next_cursor:next,read_through:through}=v;
 if(!isConversationSummary(v,scope)||includePaymentEvents&&!isReceiptConversation(v))return false;
 const receiptRef=includePaymentEvents?'WRC_'+v.order_ref:undefined;
 if(!Array.isArray(timeline)||timeline.length>50
  ||!timeline.every((item,index)=>isConversationItem(item,receiptRef)
   &&(item.type!=='order_event'||item.event==='payment_confirmed'||item.reference===v.order_ref)
   &&(index===0||compareTimes(item.created_at,timeline[index-1].created_at)>=0))
  ||new Set(timeline.map(item=>item.reference)).size!==timeline.length||(next!==null&&!cursor(next)))return false;
 const newest=timeline.findLast(item=>item.type==='message');
 if(!newest)return through===null;
 return isMessageRef(through)&&timeline.some(item=>item.type==='message'&&item.reference===through&&compareTimes(item.created_at,newest.created_at)===0);
}
export function isConversationPage(v:unknown,scope:ConversationScope,section:ConversationSection):v is {items:ConversationSummary[];next_cursor:string|null}{
 return record(v)&&Array.isArray(v.items)&&v.items.length<=50&&v.items.every(row=>isConversationSummary(row,scope)
  &&(section==='all'||(section==='orders')===(row.kind==='order')))
  &&new Set(v.items.map(item=>item.thread_ref)).size===v.items.length&&(v.next_cursor===null||cursor(v.next_cursor));
}
export function isConversationSend(v:unknown,role:ConversationRole,thread:string,idempotencyKey:string):v is {created:boolean;message:ConversationItem;unread_count:number}{
 return record(v)&&v.thread_ref===thread&&isConversationRef(thread)&&v.idempotency_key===idempotencyKey&&/^[A-Za-z0-9_-]{8,120}$/.test(idempotencyKey)
  &&typeof v.created==='boolean'&&isConversationItem(v.message)&&v.message.type==='message'&&v.message.actor_role===role
  &&typeof v.message.body==='string'&&count(v.unread_count);
}
export const isConversationRead=(v:unknown):v is {unread_count:number}=>record(v)&&count(v.unread_count);
export const conversationBody=(value:string)=>{const body=value.trim();return body&&Array.from(body).length<=1000?body:null;};
export function conversationHref(locale:WenzeLocale,role:ConversationRole,thread?:string,category?:'orders'|'requests',list=false){
 const query=new URLSearchParams({view:'transactions',role:role==='buyer'?'customer':'seller'});
 if(category)query.set('category',category);
 if(thread)query.set('thread_ref',thread);
 if(list)query.set('conversation_list','1');
 return (locale==='en'?'':'/'+locale)+'/shida/space/?'+query;
}
export function exactQueryRef(query:Pick<URLSearchParams,'has'|'get'|'getAll'>,key:string,guard:(value:unknown)=>value is string){
 if(!query.has(key))return;
 const value=query.get(key);
 return query.getAll(key).length===1&&guard(value)?value:null;
}

export function conversationRouteAllowed(path:string,method:string,query:URLSearchParams){
 const [name,operation,...rest]=path.split('/');
 if(rest.length||path!==''&&path.split('/').some(part=>!part))return false;
 if(operation==='follow-up')return method==='POST'&&isConversationRef(name)&&query.size===0;
 if(operation==='whatsapp')return method==='POST'&&isConversationRef(name)&&query.size===0;
 const mode=method==='GET'
  ?name===''?'list':name==='resolve'?'resolve':isConversationRef(name)&&!operation?'detail':null
  :method==='POST'&&(name==='inquiries'||name==='open-order'||isConversationRef(name)&&['messages','read'].includes(operation))?'write':null;
 if(!mode||operation&&!(mode==='write'&&isConversationRef(name)))return false;
 const valid=[...query].every(([field,value])=>{
  if(query.getAll(field).length!==1)return false;
  if(field==='language')return ['fr','en','ln','sw'].includes(value);
  if(field==='include_payment_events')return mode==='detail'&&value==='true';
  if(mode==='list'||mode==='detail'){
   if(field==='before')return cursor(value);
   if(field==='product_ref')return isProposalProduct(value);
   if(field==='limit')return /^[0-9]{1,2}$/.test(value)&&Number(value)>0&&Number(value)<=50;
  }
  if(mode==='list'){
   if(query.get('role')==='seller'){
    if(field==='q')return value.trim().length>0&&value.length<=180;
    if(field==='unread'||field==='follow_up')return value==='true';
   }
   if(field==='role')return value==='buyer'||value==='seller';
   if(field==='section')return ['all','inquiries','orders'].includes(value);
   if(field==='bucket')return ['all','pending','processed'].includes(value);
  }
  return mode==='resolve'&&(field==='source'||field==='reference');
 });
 if(!valid)return false;
 if(mode==='list')return query.has('role');
 if(mode==='resolve')return query.get('source')==='inquiry'?isInquiryRef(query.get('reference')):query.get('source')==='proposal'&&isProposalRef(query.get('reference'));
 return true;
}

export function conversationWhatsAppUrl(value:unknown,now=Date.now()):string|null{
 if(!record(value)||Object.keys(value).length!==2||!text(value.whatsapp_url)||!text(value.expires_at)
  ||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(value.expires_at))return null;
 const expiry=Date.parse(value.expires_at);
 // Allow 30 seconds of clock skew beyond the Backend's 15-minute TTL.
 if(!(expiry>now&&expiry<=now+930_000)||new Date(expiry).toISOString().slice(0,19)!==value.expires_at.slice(0,19))return null;
 if(!/^https:\/\/wa\.me\/[1-9][0-9]{6,14}\?text=[A-Za-z0-9_%+-]+$/.test(value.whatsapp_url))return null;
 const url=new URL(value.whatsapp_url),command=url.searchParams.get('text');
 return command&&/^SHIDA WENZE WCH_[A-Za-z0-9_-]{32}$/.test(command)?url.href:null;
}

export function orderConversationHref(locale:WenzeLocale,role:ConversationRole,reference:string,store?:string){
 const query=new URLSearchParams({view:'transactions',role:role==='buyer'?'customer':'seller',category:'orders',conversation_order:reference});
 if(store)query.set('store_ref',store);
 return (locale==='en'?'':'/'+locale)+'/shida/space/?'+query;
}

export function inquiryContextHash(thread:string,product:string){
 return '#'+new URLSearchParams({inquiry_thread:thread,inquiry_product:product});
}
export type InquiryContext={thread:string;product:string};
// undefined is an ordinary route; null is an explicit but invalid inquiry.
export function readInquiryContextHash(hash:string):InquiryContext|null|undefined{
 const query=new URLSearchParams(hash.replace(/^#/,''));
 if(!query.has('inquiry_thread')&&!query.has('inquiry_product'))return;
 const thread=exactQueryRef(query,'inquiry_thread',isConversationRef),product=exactQueryRef(query,'inquiry_product',isProposalProduct);
 return thread&&product&&query.size===2?{thread,product}:null;
}
export function matchingInquiryContext(hash:string,product:string,thread?:string){
 const context=readInquiryContextHash(hash);
 return thread?context?.thread===thread&&context.product===product:context===undefined;
}
export type InquiryCheckoutScope={binding:string;cart:string;version:number;product:string;store?:string;thread?:string};
export function sameInquiryCheckoutScope(expected:InquiryCheckoutScope,current:InquiryCheckoutScope,hash:string){
 return expected.binding===current.binding&&expected.cart===current.cart&&expected.version===current.version
  &&expected.product===current.product&&expected.store===current.store&&matchingInquiryContext(hash,expected.product,expected.thread);
}

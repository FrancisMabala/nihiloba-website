import type {SharedPublicProfile} from "./shared-public-profile";
import {exactQueryRef,isConversationRef,type ConversationBucket} from './wenze-conversation';
import {isProtectedSellerOrderRef} from './protected-wenze-order';
import {readArticleFilter,type ArticleFilter} from './quick-sell-listing';
import {isProposalRef} from './wenze-individual-proposal';
import type {WenzeLocale} from './wenze-copy';

export const articleSections=['overview','orders','inquiries'] as const;
export type ArticleSection=(typeof articleSections)[number];
export type ArticleLocation={section:ArticleSection;offset:number;order:string|null;proposal?:string|null;thread?:string|null;conversationOrder?:string|null;bucket?:ConversationBucket};
export type ArticleListLocation={filter:ArticleFilter;page:number};
export const articlePageSize=20;
export const isArticleRef=(value:string|null):value is string=>!!value&&/^WNP_[A-Za-z0-9_-]{1,120}$/.test(value);
export const isSellerOrderRef=(value:unknown):value is string=>typeof value==='string'&&/^(?:SH-SO-|WNR_)[A-Za-z0-9_-]{1,100}$/.test(value);
function index(raw:string|null,maximum:number){
 const number=raw&&/^\d{1,6}$/.test(raw)?Number(raw):0;
 return number<=maximum?number:0;
}
export function readArticleLocation(query:URLSearchParams):ArticleLocation{
 const section=articleSections.find(value=>value===query.get('article_section'))??'overview';
 const raw=query.get('article_order');
 const offset=section==='overview'?0:index(query.get('article_offset'),10000);
 const bucket=query.get('article_bucket');
 const filter:Pick<ArticleLocation,'bucket'>=bucket==='pending'||bucket==='processed'?{bucket}:{};
 const contextual=section!=='overview';
 const thread=exactQueryRef(query,'article_thread',isConversationRef);
 const chatOrder=exactQueryRef(query,'article_chat_order',isProtectedSellerOrderRef);
 if(thread!==undefined||chatOrder!==undefined){
  const exactOrder=exactQueryRef(query,'article_order',isProtectedSellerOrderRef);
  const exactProposal=exactQueryRef(query,'article_proposal',isProposalRef);
  const valid=contextual&&!(thread!==undefined&&chatOrder!==undefined)&&!(exactOrder!==undefined&&exactProposal!==undefined)
   &&exactOrder!==null&&exactProposal!==null&&(thread!==undefined||exactOrder===undefined&&exactProposal===undefined);
  return {section,offset,order:exactOrder??null,...filter,
   ...(exactProposal!==undefined?{proposal:exactProposal}:{}),
   ...(thread!==undefined?{thread:valid?thread:null}:{conversationOrder:valid?chatOrder:null})};
 }
 if(query.has('article_proposal')){
  const proposal=query.get('article_proposal');
  return {section,offset,order:null,...filter,
   proposal:query.getAll('article_proposal').length===1&&!query.has('article_order')&&isProposalRef(proposal)?proposal:null};
 }
 return {section,offset,order:isSellerOrderRef(raw)?raw:null,...filter};
}
export function readArticleListLocation(query:URLSearchParams):ArticleListLocation{
 return {filter:readArticleFilter(query.get('article_status')),page:index(query.get('article_page'),500)};
}
export function articleWorkspaceHref(locale:WenzeLocale,list:ArticleListLocation,product?:string,position?:ArticleLocation){
 const query=new URLSearchParams({view:'listings',tab:'article'});
 if(list.filter!=='all')query.set('article_status',list.filter);
 if(list.page)query.set('article_page',String(list.page));
 if(product){
  query.set('item',product);
  if(position?.section&&position.section!=='overview')query.set('article_section',position.section);
  if(position?.offset&&position.section!=='overview')query.set('article_offset',String(position.offset));
  if(position?.bucket&&position.bucket!=='all')query.set('article_bucket',position.bucket);
  if(position?.thread)query.set('article_thread',position.thread);
  if(position?.conversationOrder)query.set('article_chat_order',position.conversationOrder);
  if(position?.proposal)query.set('article_proposal',position.proposal);
  else if(position?.order)query.set('article_order',position.order);
 }
 return `${locale==='en'?'':'/'+locale}/shida/space/?${query}`;
}
export function articleActivityQuery(locale:WenzeLocale,{section,offset}:ArticleLocation){
 const params=new URLSearchParams({section,language:locale});
 if(section!=='overview'){params.set('offset',String(offset));params.set('limit',String(articlePageSize));}
 return params.toString();
}

export type ArticleMoney={amount:string;currency:'CDF'|'USD'};
type ActivityEntry={
 counterparty_profile?:SharedPublicProfile|null;
 reference:string|null;source:'fixed'|'negotiable';status:string;status_label:string;
 created_at:string|null;updated_at:string|null;buyer_public_name:string|null;
};
export type ArticleAttention={kind:'order'|'price_proposal';reference:string|null;status_label:string;activity_at:string|null;individual_proposal?:true};
const countFields=['orders','orders_in_progress','orders_action_required','price_proposals','price_proposals_open','price_proposals_action_required'] as const;
export type ArticleOverview={section:'overview';product_ref:string;counts:Record<(typeof countFields)[number],number>;attention:ArticleAttention[]};
type ArticlePage<K extends ArticleSection,T>={section:K;product_ref:string;items:T[];total:number;offset:number;limit:number;next_offset:number|null};
export type ArticleOrder=ActivityEntry&{
 conversation_available?:true;fulfillment_method:'pickup'|'delivery';article_quantity:number;article_amount:ArticleMoney|null;
 article_amount_basis:'matching_lines'|'negotiated_agreed';seller_order_total:ArticleMoney|null;
};
export type ArticleInquiry=ActivityEntry&{
 individual_proposal?:true;source:'negotiable';inquiry_type:'price_proposal';advertised_amount:ArticleMoney|null;
 buyer_proposed_amount:ArticleMoney|null;seller_counter_amount:ArticleMoney|null;
};
export type ArticleActivity=ArticleOverview|ArticlePage<'orders',ArticleOrder>|ArticlePage<'inquiries',ArticleInquiry>;

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
export function isMatchingArticleOrder(value:unknown,orderRef?:string,storeRef?:string){
 return !!orderRef&&!!storeRef&&record(value)&&value.reference===orderRef&&value.shop_reference===storeRef;
}
const count=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
const text=(value:unknown):value is string=>typeof value==='string'&&value.length>0;
const nullableText=(value:unknown)=>value===null||text(value);
const reference=(value:unknown)=>value===null||isSellerOrderRef(value);
const date=(value:unknown)=>value===null||text(value)&&Number.isFinite(Date.parse(value));
const money=(value:unknown)=>value===null||record(value)&&typeof value.amount==='string'&&/^\d+(?:\.\d+)?$/.test(value.amount)&&(value.currency==='CDF'||value.currency==='USD');
const entry=(value:unknown):value is Record<string,unknown>=>record(value)&&reference(value.reference)&&(value.source==='fixed'||value.source==='negotiable')&&text(value.status)&&text(value.status_label)&&date(value.created_at)&&date(value.updated_at)&&nullableText(value.buyer_public_name);
const proposalMarker=(value:Record<string,unknown>,allowed=true)=>value.individual_proposal===undefined||(allowed&&value.individual_proposal===true&&isProposalRef(value.reference));
const attention=(value:unknown)=>record(value)&&(value.kind==='order'||value.kind==='price_proposal')&&reference(value.reference)&&text(value.status_label)&&date(value.activity_at)&&proposalMarker(value,value.kind==='price_proposal');
const order=(value:unknown)=>entry(value)&&(value.conversation_available===undefined||value.conversation_available===true&&isProtectedSellerOrderRef(value.reference))&&(value.fulfillment_method==='pickup'||value.fulfillment_method==='delivery')&&count(value.article_quantity)&&value.article_quantity>0&&money(value.article_amount)&&money(value.seller_order_total)&&(value.source==='fixed'?value.article_amount_basis==='matching_lines':value.article_amount_basis==='negotiated_agreed');
const inquiry=(value:unknown)=>entry(value)&&value.source==='negotiable'&&value.inquiry_type==='price_proposal'&&money(value.advertised_amount)&&money(value.buyer_proposed_amount)&&money(value.seller_counter_amount)&&proposalMarker(value);

export function isArticleActivity(value:unknown,product:string,position:ArticleLocation):value is ArticleActivity{
 if(!record(value)||value.product_ref!==product||value.section!==position.section)return false;
 if(value.section==='overview'){
  const counts=value.counts;
  return record(counts)&&countFields.every(key=>count(counts[key]))&&Array.isArray(value.attention)&&value.attention.length<=5&&value.attention.every(attention);
 }
 return Array.isArray(value.items)&&value.items.length<=articlePageSize&&value.items.every(value.section==='orders'?order:inquiry)
  &&count(value.total)&&value.offset===position.offset&&value.limit===articlePageSize
  &&(value.next_offset===null||value.next_offset===position.offset+articlePageSize&&value.next_offset<=10000&&value.next_offset<value.total);
}
export function canOpenArticleOrder(data:ArticleActivity,reference:string){
 if(data.section==='overview')return data.attention.some(row=>row.reference===reference&&!row.individual_proposal);
 if(data.section==='inquiries')return data.items.some(row=>row.reference===reference&&!row.individual_proposal);
 return data.items.some(row=>row.reference===reference);
}

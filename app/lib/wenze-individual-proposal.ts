import type {SharedPublicProfile} from "./shared-public-profile";
import {isProtectedSellerOrderRef} from './protected-wenze-order';
import type {WenzeLocale} from './wenze-copy';

export type ProposalRole='buyer'|'seller';
export type ProposalDecision='accept'|'decline'|'counter';
export type ProposalMethod='pickup'|'delivery';
export type ProposalStatus='pending'|'counter_offered'|'accepted_unreserved'|'declined'|'cancelled'|'expired'|'converted';
export type ProposalMoney={amount:string;currency:'CDF'|'USD'};
export type ProposalEvent={
 reference:string;revision:number;kind:'proposed'|'countered'|'accepted'|'declined'|'cancelled'|'expired'|'converted';
 actor:ProposalRole|'system';source_channel:'web'|'whatsapp'|'system';advertised_amount:ProposalMoney;current_amount:ProposalMoney;
 agreed_amount:ProposalMoney|null;note:string|null;created_at:string;
};
export type ProposalSummary={
 counterparty_profile?:SharedPublicProfile|null;
 reference:string;product_ref:string;variant_ref:string|null;store_ref:string;thread_ref:string;
 status:ProposalStatus;status_label:string;viewer_role:ProposalRole;revision:number;
 pending_offer_by:ProposalRole|null;current_event_ref:string;
 advertised_amount:ProposalMoney;current_amount:ProposalMoney;agreed_amount:ProposalMoney|null;
 available_fulfillment_methods:ProposalMethod[];allowed_actions:(ProposalDecision|'finalize')[];
 order_ref:string|null;created_at:string;updated_at:string;
};
export type ProposalDetail=ProposalSummary&{events:ProposalEvent[];next_before_revision:number|null};
export type ProposalMutation={replayed:boolean;event_reference:string;event_revision:number;proposal:ProposalSummary};
export type ProposalReview={
 review_ref:string;proposal_reference:string;proposal_revision:number;fulfillment_method:ProposalMethod;payment_method:'cash';
 item_amount:ProposalMoney;delivery_fee_status:'known'|'pending';delivery_fee:ProposalMoney|null;total:ProposalMoney|null;
};
export type ProposalConversion={created:boolean;proposal_reference:string;thread_ref:string;order_ref:string;master_reference:string;status:'confirmed'};
export type ProposalScope={role:ProposalRole;reference?:string;thread?:string;product?:string;store?:string;variant?:string|null};
const statuses=['pending','counter_offered','accepted_unreserved','declined','cancelled','expired','converted'] as const;
const latestKind={
 pending:'proposed',counter_offered:'countered',accepted_unreserved:'accepted',declined:'declined',
 cancelled:'cancelled',expired:'expired',converted:'converted',
} satisfies Record<ProposalStatus,ProposalEvent['kind']>;
const decisions=['accept','decline','counter'] as const;
const events=['proposed','countered','accepted','declined','cancelled','expired','converted'] as const;
const isRecord=(input:unknown):input is Record<string,unknown>=>!!input&&typeof input==='object'&&!Array.isArray(input);
const isText=(input:unknown):input is string=>typeof input==='string';
const opaque=(input:unknown):input is string=>isText(input)&&/^[A-Za-z0-9_-]{4,120}$/.test(input);
export const isProposalRef=(input:unknown):input is string=>isText(input)&&/^WNR_[A-Za-z0-9_-]{1,60}$/.test(input);
export const isProposalProduct=(input:unknown):input is string=>isText(input)&&/^WNP_[A-Za-z0-9_-]{1,120}$/.test(input);
export const isProposalVariant=(input:unknown):input is string=>isText(input)&&/^WNV_[A-Za-z0-9_-]{1,120}$/.test(input);
export const isProposalStore=(input:unknown):input is string=>isText(input)&&/^WN[ZS]_[A-Za-z0-9_-]{1,120}$/.test(input);
const reviewRef=(input:unknown):input is string=>isText(input)&&/^WOR_[A-Za-z0-9_-]{1,116}$/.test(input);
const revision=(input:unknown):input is number=>typeof input==='number'&&Number.isSafeInteger(input)&&input>0;
const date=(input:unknown)=>isText(input)&&Number.isFinite(Date.parse(input));
const method=(input:unknown):input is ProposalMethod=>input==='pickup'||input==='delivery';
const role=(input:unknown):input is ProposalRole=>input==='buyer'||input==='seller';
const oneOf=(values:readonly string[],input:unknown)=>isText(input)&&values.includes(input);
export const proposalMoney=(input:unknown):input is ProposalMoney=>isRecord(input)&&isText(input.amount)&&/^\d{1,30}(?:\.\d{1,10})?$/.test(input.amount)&&(input.currency==='CDF'||input.currency==='USD');
const sameCurrency=(value:unknown,currency:ProposalMoney['currency']):value is ProposalMoney=>proposalMoney(value)&&value.currency===currency;
const optionalMoney=(value:unknown,currency:ProposalMoney['currency'])=>value===null||sameCurrency(value,currency);
export const proposalAmount=(input:string)=>{
 const value=input.trim().replace(',','.');
 return /^\d{1,12}(?:\.\d{1,2})?$/.test(value)&&/[1-9]/.test(value)?value:null;
};
export function displayProposalMoney(value:ProposalMoney,locale?:WenzeLocale){
 const [whole,fraction]=value.amount.split('.');
 if(!locale)return value.amount+' '+value.currency;
 const formatter=new Intl.NumberFormat(locale==='ln'?'fr-CD':locale);
 const separator=formatter.formatToParts(1.1).find(part=>part.type==='decimal')?.value??'.';
 return formatter.format(BigInt(whole))+(fraction?separator+fraction:'')+' '+value.currency;
}

function isProposalSummary(input:unknown,scope:ProposalScope):input is ProposalSummary{
 if(!isRecord(input)||!isProposalRef(input.reference)||!isProposalProduct(input.product_ref)||!isProposalStore(input.store_ref)
  ||input.viewer_role!==scope.role||scope.reference!==undefined&&input.reference!==scope.reference
  ||scope.thread!==undefined&&input.thread_ref!==scope.thread||scope.product!==undefined&&input.product_ref!==scope.product||scope.store!==undefined&&input.store_ref!==scope.store
  ||scope.variant!==undefined&&input.variant_ref!==scope.variant)return false;
 const advertised=input.advertised_amount,current=input.current_amount,agreed=input.agreed_amount,status=input.status;
 if(!proposalMoney(advertised)||!sameCurrency(current,advertised.currency)||!optionalMoney(agreed,advertised.currency))return false;
 const decided=status==='converted'||status==='accepted_unreserved';
 const open=status==='pending'||status==='counter_offered';
 if(decided&&(!sameCurrency(agreed,advertised.currency)||!sameDecimal(agreed.amount,current.amount)||sameDecimal(agreed.amount,'0')))return false;
 if((open||status==='declined')&&agreed!==null)return false;
 if(status==='converted'?!isProtectedSellerOrderRef(input.order_ref):input.order_ref!==null)return false;
 return (input.variant_ref===null||isProposalVariant(input.variant_ref))&&opaque(input.thread_ref)&&opaque(input.current_event_ref)
  &&revision(input.revision)&&oneOf(statuses,input.status)&&isText(input.status_label)
  &&(open?role(input.pending_offer_by):input.pending_offer_by===null)
  &&Array.isArray(input.available_fulfillment_methods)&&input.available_fulfillment_methods.every(method)
  &&Array.isArray(input.allowed_actions)&&input.allowed_actions.every(action=>action==='finalize'||oneOf(decisions,action))
  &&date(input.created_at)&&date(input.updated_at);
}
function isProposalEvent(input:unknown,max:number,currency:ProposalMoney['currency']):input is ProposalEvent{
 return isRecord(input)&&opaque(input.reference)&&revision(input.revision)&&input.revision<=max&&oneOf(events,input.kind)
  &&(input.actor==='system'||role(input.actor))&&oneOf(['web','whatsapp','system'],input.source_channel)
  &&sameCurrency(input.advertised_amount,currency)&&sameCurrency(input.current_amount,currency)&&optionalMoney(input.agreed_amount,currency)
  &&(input.note===null||isText(input.note)&&input.note.length<=500)&&date(input.created_at);
}
export function isProposalDetail(input:unknown,scope:ProposalScope,before?:number):input is ProposalDetail{
 if(!isRecord(input))return false;
 const {events:history,next_before_revision:next}=input;
 if(!isProposalSummary(input,scope)||!Array.isArray(history)||history.length>50)return false;
 const max=before===undefined?input.revision:Math.min(before-1,input.revision);
 if(!history.every((event,index)=>isProposalEvent(event,max,input.advertised_amount.currency)
  &&(index===0||event.revision<history[index-1].revision)))return false;
 if(before===undefined){
  const latest:ProposalEvent|undefined=history[0];
  if(!latest||latest.revision!==input.revision||latest.reference!==input.current_event_ref
   ||latest.kind!==latestKind[input.status]||input.pending_offer_by!==null&&latest.actor!==input.pending_offer_by
   ||!sameDecimal(latest.advertised_amount.amount,input.advertised_amount.amount)
   ||!sameDecimal(latest.current_amount.amount,input.current_amount.amount)
   ||!sameOptionalAmount(latest.agreed_amount,input.agreed_amount))return false;
 }
 return next===null||revision(next)&&next===history.at(-1)?.revision;
}
export function isProposalMutation(input:unknown,scope:ProposalScope):input is ProposalMutation{
 return isRecord(input)&&typeof input.replayed==='boolean'&&opaque(input.event_reference)&&revision(input.event_revision)
  &&isProposalSummary(input.proposal,scope)
  &&(input.replayed&&input.event_revision<input.proposal.revision
   ||input.event_revision===input.proposal.revision&&input.event_reference===input.proposal.current_event_ref);
}
export function isProposalReview(input:unknown,proposal:ProposalSummary,chosen:ProposalMethod):input is ProposalReview{
 const agreed=proposal.agreed_amount;
 return !!agreed&&isRecord(input)&&reviewRef(input.review_ref)&&input.proposal_reference===proposal.reference
  &&input.proposal_revision===proposal.revision&&input.fulfillment_method===chosen&&input.payment_method==='cash'
  &&proposalMoney(input.item_amount)&&input.item_amount.currency===agreed.currency&&sameDecimal(input.item_amount.amount,agreed.amount)
  &&(input.delivery_fee_status==='known'
   ?sameCurrency(input.delivery_fee,agreed.currency)&&sameCurrency(input.total,agreed.currency)
    &&matchesTotal(input.item_amount.amount,input.delivery_fee.amount,input.total.amount,chosen)
   :chosen==='delivery'&&input.delivery_fee_status==='pending'&&input.delivery_fee===null&&input.total===null);
}
function sameDecimal(first:string,second:string){
 const canonical=(value:string)=>value.replace(/^0+(?=\d)/,'').replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');
 return canonical(first)===canonical(second);
}
function sameOptionalAmount(first:ProposalMoney|null,second:ProposalMoney|null){
 return first&&second?sameDecimal(first.amount,second.amount):first===second;
}
function matchesTotal(item:string,fee:string,total:string,method:ProposalMethod){
 const scale=Math.max(...[item,fee,total].map(value=>value.split('.')[1]?.length??0));
 const units=(value:string)=>{
  const [whole,fraction='']=value.split('.');
  return BigInt(whole+fraction.padEnd(scale,'0'));
 };
 const feeUnits=units(fee);
 return (method==='delivery'||feeUnits===BigInt(0))&&units(item)+feeUnits===units(total);
}
export function isProposalConversion(input:unknown,proposal:ProposalSummary):input is ProposalConversion{
 return isRecord(input)&&typeof input.created==='boolean'&&input.proposal_reference===proposal.reference
  &&input.thread_ref===proposal.thread_ref&&isProtectedSellerOrderRef(input.order_ref)&&opaque(input.master_reference)&&input.status==='confirmed';
}
export function proposalDecisions(proposal:ProposalSummary):ProposalDecision[]{
 if((proposal.status!=='pending'&&proposal.status!=='counter_offered')||!proposal.pending_offer_by||proposal.pending_offer_by===proposal.viewer_role)return [];
 return decisions.filter(action=>proposal.allowed_actions.includes(action));
}
export function validProposalQuery(query:URLSearchParams,mode:'read'|'localized'|'none'){
 return [...query].every(([key,value])=>{
  if(query.getAll(key).length!==1||mode==='none')return false;
  if(key==='language')return ['fr','en','ln','sw'].includes(value);
  if(mode!=='read'||!/^\d{1,16}$/.test(value))return false;
  const number=Number(value);
  return Number.isSafeInteger(number)&&number>0&&(key==='before_revision'||key==='event_limit'&&number<=50);
 });
}
export function buyerProposalHref(locale:WenzeLocale,reference:string){
 return `${locale==='en'?'':'/'+locale}/shida/space/?${new URLSearchParams({view:'transactions',role:'customer',proposal_ref:reference})}`;
}
export function readBuyerProposal(query:Pick<URLSearchParams,'has'|'get'|'getAll'>){
 if(!query.has('proposal_ref'))return;
 const reference=query.get('proposal_ref');
 return query.getAll('proposal_ref').length===1&&query.getAll('role').length===1&&query.get('role')==='customer'
  &&!query.has('order_ref')&&!query.has('store_ref')&&isProposalRef(reference)?reference:null;
}

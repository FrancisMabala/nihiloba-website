"use client";
import {SharedProfileIdentity} from "./shared-public-profile";
import {PublicProfileReport} from "./public-profile-report";
import {profileOrderSource,usesSharedCounterparty,type SharedPublicProfile} from "../../lib/shared-public-profile";
import {isProtectedSellerOrderRef} from '@/app/lib/protected-wenze-order';
import {paymentText} from '@/app/lib/wenze-payment-copy';
import Link from 'next/link';
import {transactionCopy,transactionReference,wenzeTransactionHref} from '@/app/lib/wenze-individual-transaction-copy';
import {useState,type ReactNode} from 'react';
import {CheckoutDialog} from './wenze-checkout-dialog';
import {SellerWorkspaceIcon} from './seller-workspace';
import {ManagementRefreshButton,ManagementStatusBadge} from './management-dashboard-controls';
import {ManagementSecondaryTabs} from './management-secondary-tabs';
import {ManagementSearchField} from './management-search-field';
import {BusinessFullscreen} from './connected-business-workspace';
import {WenzeReceipt,type Receipt} from './wenze-pos';
import {progressText,type Timeline} from './wenze-order-timeline';
import {DeliveryDetails,deliveryLabels} from './delivery-details';
import {ordersText,orderDate} from '@/app/lib/wenze-orders-copy';
import {sellerText} from '@/app/lib/wenze-seller-copy';
import {r6Text} from '@/app/lib/wenze-r6-copy';
import {posText} from '@/app/lib/wenze-pos-copy';
import {wenzeCopy,type WenzeLocale} from '@/app/lib/wenze-copy';
import './wenze-orders-design.css';

export type SellerOrder={individual_proposal?:true;counterparty_profile?:SharedPublicProfile|null;conversation_available?:true;payment_method?:'cash';timeline?:Timeline;estimates?:{preparation:string|null;delivery:string|null}|null;bucket:string;shop_reference:string;reference:string;source:string;shop_name:string|null;buyer_name:string|null;status_label:string;total:string;currency:string;fulfillment_method:string;payment_verified:boolean;recorded_payment?:'seller_recorded_cash'|'seller_recorded_card'|'seller_recorded_mobile';created_at:string;updated_at:string;delivery_details:Record<string,string>|null;delivery_fee?:string|null;delivery_fee_status?:string;items:{name:string;variant:string;quantity:number;unit_price:string;line_total?:string|null}[];allowed_actions:string[];action_revision:string};
const supported=new Set(['ready','out_for_delivery','completed','cancelled','preparing','accept','decline','counter','verify_handoff','delivery_timeframe']);
type Props={personalBinding?:string;conversationLink?:(order:SellerOrder)=>ReactNode;orderingUnavailable?:boolean;noOrderHistory?:boolean;onCheckout?:()=>void;onShop?:()=>void;locale:WenzeLocale;orders:SellerOrder[];order:SellerOrder|null;counts:Record<string,number>;bucket:string;search:string;searched:string;busy:boolean;error:string;action:string;receipt:Receipt|null;pages:ReactNode;updates:ReactNode;actionForm:ReactNode;onFilter:(bucket:string)=>void;onSearch:()=>void;onSearchChange:(value:string)=>void;onClear:()=>void;onOpen:(order:SellerOrder)=>void;onBack:()=>void;onAction:(action:string)=>void;onCancelAction:()=>void;onReceipt:()=>void;onCloseReceipt:()=>void;onRetry:()=>void};

export function WenzeOrdersView(p:Props){
 const {locale,order,busy,personalBinding}=p,c=(key:string)=>ordersText(locale,key),t=(key:string)=>r6Text(locale,key);
 const [menu,setMenu]=useState(false),[info,setInfo]=useState(false);
 const amount=(value:string)=>Number.isFinite(Number(value))?new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(Number(value)):'—';
 const badge=(row:SellerOrder)=><ManagementStatusBadge tone={row.bucket==='action_required'?'danger':row.bucket==='in_progress'?'warning':row.bucket==='completed'?'success':'neutral'}>{row.status_label}</ManagementStatusBadge>;
 const actionLabel=(key:string)=>key==='completed'?c('complete'):key==='cancelled'?t('cancelOrder'):key==='preparing'?progressText(locale,key):t(key);
 const individualTransaction=order?.payment_method==='cash'&&transactionReference.test(order.reference);
 const actions=order?.allowed_actions.filter(key=>supported.has(key)&&(!individualTransaction||!['cancelled','completed'].includes(key)))??[];
 const controls=<div className="wo-action-buttons">{actions.map(key=><button disabled={busy} className={key==='cancelled'||key==='decline'?'wo-destructive':key==='completed'?'wo-primary':''} key={key} onClick={()=>{setMenu(false);p.onAction(key);}}>{actionLabel(key)}</button>)}{!actions.length&&<p className="wo-muted">{c('noActions')}</p>}{order?.bucket==='completed'&&!individualTransaction&&<button disabled={busy} onClick={()=>{setMenu(false);p.onReceipt();}}><SellerWorkspaceIcon name="document"/>{posText(locale,'receipt')}</button>}</div>;
 if(!order&&!busy&&!p.error&&p.orderingUnavailable&&p.noOrderHistory&&!p.orders.length&&p.counts.all===0)return <div className="wo-orders"><div className="wo-empty wo-unavailable"><span className="wo-empty-icon"><SellerWorkspaceIcon name="catalog"/></span><h3>{c('notReady')}</h3><p>{c('notReadyHelp')}</p>{p.onCheckout&&<button className="wo-primary" onClick={p.onCheckout}>{c('checkout')}</button>}{p.onShop&&<button className="wo-settings-link" onClick={p.onShop}>{c('shopSettings')} →</button>}</div></div>;
 return <div className="wo-orders">
 {!order?<><div className="wo-intro"><span>{c('intro')}</span><button type="button" className="wo-information" aria-label={c('about')} onClick={()=>setInfo(true)}>ⓘ</button></div>
 {info&&<CheckoutDialog title={c('about')} locale={locale} onClose={()=>setInfo(false)}><div className="wo-explanation"><p>{c('onlineNotice')}</p>{p.onCheckout&&<p>{c('salesNotice')}</p>}</div></CheckoutDialog>}
 {p.orderingUnavailable&&<p className="wo-readiness" role="status">{c('historyNotice')}</p>}
 <ManagementSecondaryTabs label={c('status')} tabs={(['all','action_required','in_progress','completed','cancelled'] as const).map(key=>({key,label:`${t(key)} (${p.counts[key]??0})`,disabled:busy}))} active={p.bucket} onNavigate={p.onFilter} className="wo-status-tabs"/>
 <div className="wo-toolbar"><ManagementSearchField label={c('search')} clearLabel={c('clear')} value={p.search} onChange={p.onSearchChange} onClear={p.onClear} onSubmit={p.onSearch} className="wo-search-field"/><ManagementRefreshButton label={sellerText(locale,'refresh')} busy={busy} onClick={p.onRetry}/><BusinessFullscreen locale={locale}/></div>
 {busy?<p role="status" className="wo-loading">{t('loading')}</p>:p.error?<div className="wo-error"><p role="alert">{t(p.error)}</p><button onClick={p.onRetry}>{c('retry')}</button></div>:p.orders.length?<><div className="wo-list" role="list"><div className="wo-list-heading" aria-hidden="true"><span>{c('order')} / {c('items')}</span><span>{c('customer')}</span><span>{c('total')}</span><span>{c('fulfillment')}</span><span>{c('payment')}</span><span>{c('status')}</span><span>{c('date')}</span></div>{p.orders.map(row=><div role="listitem" key={row.reference}><button className="wo-row" onClick={()=>p.onOpen(row)} aria-label={`${c('view')} ${row.reference}`}><span className="wo-order-item"><span className="wo-product-icon"><SellerWorkspaceIcon name="catalog"/></span><span><strong>{row.reference}</strong><small>{row.items.map(item=>`${item.name}${item.variant?' · '+item.variant:''} × ${item.quantity}`).join(' · ')}</small></span></span><span className="wo-customer">{usesSharedCounterparty(row)
  ?<SharedProfileIdentity value={row.counterparty_profile} locale={locale} fallback={c("customer")} binding={personalBinding} source={profileOrderSource(row.reference,"seller")}/>
  :row.buyer_name}</span><strong className="wo-amount">{amount(row.total)} {row.currency}</strong><span className="wo-fulfillment"><small className="wo-mobile-label">{c('fulfillment')}</small>{t(row.fulfillment_method)}</span><span className="wo-payment"><small className="wo-mobile-label">{c('payment')}</small>{t(row.payment_verified?'paid':'unverified')}</span><span className="wo-row-status">{badge(row)}</span><time className="wo-date" dateTime={row.created_at}>{orderDate(row.created_at,locale)}</time></button></div>)}</div>{p.pages}</>:<div className="wo-empty"><span className="wo-empty-icon"><SellerWorkspaceIcon name="catalog"/></span><h3>{c(p.searched?'noSearch':'empty_'+p.bucket)}</h3>{!p.searched&&['all','action_required'].includes(p.bucket)&&<p>{c(p.bucket==='all'?'newOrders':'upToDate')}</p>}{p.searched&&<button onClick={p.onClear}>{c('clear')}</button>}</div>}</>:<>
 <button className="wo-back" disabled={busy} onClick={p.onBack}>← {c('back')}</button><header className="wo-detail-heading"><div><h2>{c('order')} {order.reference}</h2><time dateTime={order.created_at}>{orderDate(order.created_at,locale)}</time></div>{badge(order)}</header>
 {order.conversation_available===true&&isProtectedSellerOrderRef(order.reference)&&p.conversationLink?.(order)}
 {individualTransaction&&<Link className="button button-secondary" href={wenzeTransactionHref(locale,order.reference)}>{transactionCopy[locale].title}</Link>}
 {p.error&&<p role="alert">{t(p.error)}</p>}{busy&&<p role="status">{t('loading')}</p>}
 <div className="wo-detail-grid"><div className="wo-panel wo-detail-main"><h3>{c('items')}</h3>{order.items.map((item,index)=><div className="wo-detail-item" key={index}><span className="wo-product-icon"><SellerWorkspaceIcon name="catalog"/></span><div><strong>{item.name}</strong>{item.variant&&<small>{item.variant}</small>}<small>{c('quantity')}: {item.quantity}</small>{order.source==='fixed'&&<small>{c('unit')}: {amount(item.unit_price)} {order.currency}</small>}</div>{item.line_total!=null&&<strong>{amount(item.line_total)} {order.currency}</strong>}</div>)}<p className="wo-total"><span>{c(order.source==='negotiable'?'agreed':'total')}</span><strong>{amount(order.total)} {order.currency}</strong></p>
 {usesSharedCounterparty(order)?<section className="wo-detail-section"><h3>{c("customer")}</h3>
  <SharedProfileIdentity value={order.counterparty_profile} locale={locale} fallback={c("customer")} binding={personalBinding} source={profileOrderSource(order.reference,"seller")}/>
  <PublicProfileReport value={order.counterparty_profile} locale={locale} binding={personalBinding} source={profileOrderSource(order.reference,"seller")}/>
 </section>:order.buyer_name&&order.buyer_name!=='-'&&<section className="wo-detail-section"><h3>{c('customer')}</h3><p className="wo-icon-line"><SellerWorkspaceIcon name="profile"/>{order.buyer_name}</p></section>}
 <section className="wo-detail-section"><h3>{c('fulfillment')}</h3><p className="wo-icon-line"><SellerWorkspaceIcon name="stock"/><strong>{t(order.fulfillment_method)}</strong></p>{order.fulfillment_method==='pickup'&&<p>{c('pickupHelp')}</p>}{order.estimates?.preparation&&<p>{wenzeCopy[locale].preparation_estimate}: {order.estimates.preparation}</p>}{order.estimates?.delivery&&<p>{wenzeCopy[locale].delivery_estimate}: {order.estimates.delivery}</p>}{order.delivery_details&&<><DeliveryDetails locale={locale} fields={order.delivery_details}/><p>{deliveryLabels[locale].fee}: {order.delivery_fee_status==='pending'?deliveryLabels[locale].pending:`${order.delivery_fee??'—'} ${order.currency}`}</p></>}</section>
 <section className="wo-detail-section wo-payment-detail"><h3>{c('payment')}</h3>{order.payment_method==="cash"&&<p>{paymentText(locale,"cash")}</p>}<p className="wo-icon-line"><SellerWorkspaceIcon name="finance"/><strong>{order.recorded_payment?posText(locale,order.recorded_payment):t(order.payment_verified?'paid':'unverified')}</strong></p>{!order.recorded_payment&&<p className="wo-muted">{c('paymentHelp')}</p>}</section></div>
 <aside className="wo-detail-side"><section className="wo-panel wo-desktop-actions"><h3>{c('actions')}</h3>{controls}</section><section className="wo-panel wo-history"><h3>{progressText(locale,'progress')}</h3><ol><li><strong>{c('created')}</strong><time>{orderDate(order.created_at,locale)}</time></li>{order.timeline&&<li aria-current="step"><strong>{progressText(locale,order.timeline.current)}</strong><small>{c('updated')}: {orderDate(order.updated_at,locale)}</small></li>}</ol>{p.updates}</section></aside></div>
 <button className="wo-mobile-actions wo-primary" onClick={()=>setMenu(true)} disabled={busy}>{c('actions')}</button>
 {menu&&<CheckoutDialog title={c('actions')} locale={locale} onClose={()=>setMenu(false)}><div className="wo-orders wo-action-sheet"><p>{order.reference}</p>{controls}<button onClick={()=>setMenu(false)}>{c('cancel')}</button></div></CheckoutDialog>}
 {p.action&&<CheckoutDialog title={actionLabel(p.action)} locale={locale} onClose={()=>{if(!busy)p.onCancelAction();}}><div className="wo-orders wo-action-confirm"><p>{order.reference}</p>{p.action==='completed'&&<p>{c('completionHelp')}</p>}{p.error&&<p role="alert">{t(p.error)}</p>}{p.actionForm}<button disabled={busy} onClick={p.onCancelAction}>{c('cancel')}</button></div></CheckoutDialog>}
 {p.receipt&&<CheckoutDialog title={posText(locale,'receipt')} locale={locale} onClose={p.onCloseReceipt}><WenzeReceipt key={p.receipt.receipt_ref} receipt={p.receipt} locale={locale} onClose={p.onCloseReceipt}/></CheckoutDialog>}
 </>}
 </div>;
}

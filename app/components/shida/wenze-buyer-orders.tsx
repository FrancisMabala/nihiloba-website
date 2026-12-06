"use client";
import {SharedProfileIdentity} from "./shared-public-profile";
import {PublicProfileReport} from "./public-profile-report";
import {profileOrderSource,sharedPublicProfile,usesSharedCounterparty,type SharedPublicProfile} from "../../lib/shared-public-profile";
import {sharedProfileCopy} from "../../lib/shared-public-profile-copy";
import {orderConversationHref} from '../../lib/wenze-conversation';
import {isProtectedSellerOrderRef} from '../../lib/protected-wenze-order';
import {wenzeConversationCopy} from '../../lib/wenze-conversation-copy';
import {hasProtectedBuyerOrderPayload} from '../../lib/wenze-protected-order-payload';
import {paymentText} from "../../lib/wenze-payment-copy";
import {transactionCopy,transactionReference,wenzeTransactionHref} from "../../lib/wenze-individual-transaction-copy";
import {useEffect,useState} from "react";
import Link from "next/link";
type Locale = "en"|"fr"|"ln"|"sw";
import {WenzeBuyerProvider,useWenzeBuyer} from "./wenze-buyer";
import {WenzeOrderTimeline,progressText,type Timeline} from "./wenze-order-timeline";
import {WenzeOrderUpdates} from "./wenze-order-updates";
import {buyerRequest} from "./wenze-buyer";
import {DeliveryDetails,deliveryLabels} from "./delivery-details";
import {orderDetailCopy} from "../../lib/order-detail-copy";
import {dateText} from "../../lib/restaurant-work";
import {wenzeOrderReturnHref} from '../../lib/wenze-order-return';
import styles from "./wenze-buyer-orders.module.css";
type Order={individual_proposal?:true;counterparty_profile?:SharedPublicProfile|null;conversation_available?:true;payment_method?:"cash";payment_status?:'pending'|'confirmed'|'cancelled'|'unrecorded';created_at?:string;fulfillment_method?:string;delivery_details?:Record<string,string|null>|null;delivery_fee?:string|null;delivery_fee_status?:string;reference:string;store_name:string|null;total:string|null;currency:string;timeline:Timeline;items:{name:string;quantity:number;variant:string|null}[];estimates?:{preparation:string|null;delivery:string|null}|null};
const copy={
 en:{title:"My Wenze orders",login:"Sign in to see your orders",empty:"No orders yet. Explore the boutiques to find something you like.",failed:"We couldn’t load your orders. Please try again.",refresh:"Refresh",loading:"Loading your orders…",back:"Browse boutiques",previous:"Previous",next:"Next",amount:"Order total",unknown:"Total to be agreed",note:"Order progress does not confirm payment.",prepare:"Preparation",delivery:"Delivery"},
 fr:{title:"Mes commandes Wenze",login:"Connectez-vous pour voir vos commandes",empty:"Aucune commande pour le moment. Découvrez les boutiques.",failed:"Impossible de charger vos commandes. Réessayez.",refresh:"Actualiser",loading:"Chargement des commandes…",back:"Découvrir les boutiques",previous:"Précédent",next:"Suivant",amount:"Total de la commande",unknown:"Total à convenir",note:"Le suivi de commande ne confirme pas le paiement.",prepare:"Préparation",delivery:"Livraison"} ,ln:{"title": "Bacommande Wenze na ngai", "login": "Kota mpo na kotala bacommande", "empty": "Commande ezali naino te. Tala baboutique.", "failed": "Tokoki kotala bacommande te. Meka lisusu.", "refresh": "Zongisa", "loading": "Tozali koluka bacommande…", "back": "Tala baboutique", "previous": "Ya liboso", "next": "Ya nsima", "amount": "Mbongo nyonso", "unknown": "Mbongo esengeli koyokana", "note": "Kokende liboso ya commande elakisi kofuta te.", "prepare": "Kobongisa", "delivery": "Livraison"},sw:{"title": "Maagizo yangu ya Wenze", "login": "Ingia kuona maagizo", "empty": "Hakuna maagizo bado. Angalia maduka.", "failed": "Hatukuweza kupakia maagizo. Jaribu tena.", "refresh": "Pakua upya", "loading": "Inapakia maagizo…", "back": "Angalia maduka", "previous": "Iliyotangulia", "next": "Inayofuata", "amount": "Jumla ya agizo", "unknown": "Jumla bado kujadiliwa", "note": "Maendeleo ya agizo hayathibitishi malipo.", "prepare": "Maandalizi", "delivery": "Kupeleka"}
};
const paymentHeading:Record<Locale,string>={en:'Payment',fr:'Paiement',ln:'Kofuta',sw:'Malipo'};
export function WenzeBuyerOrdersPage({locale}:{locale:Locale}){
 return <LegacyOrderEntry locale={locale}/>;
}
function LegacyOrderEntry({locale}:{locale:Locale}){
 const list=wenzeOrderReturnHref(locale);
 useEffect(()=>{
  let hash='';try{hash=decodeURIComponent(window.location.hash.slice(1));}catch{/* Fall back to the unified list. */}
  const prefix=locale==='en'?'':`/${locale}`;
  window.location.replace(/^[A-Za-z0-9_-]{1,100}$/.test(hash)?`${prefix}/shida/wenze/orders/${encodeURIComponent(hash)}`:list);
 },[locale,list]);
 return <main className={`container ${styles.page}`}><p role="status">{copy[locale].loading}</p><Link href={list}>{copy[locale].title}</Link></main>;
}
export function WenzeBuyerOrderPage({locale,reference,back}:{locale:Locale;reference:string;back?:string}){
 return <WenzeBuyerProvider locale={locale}><SelectedOrderBoundary locale={locale} reference={reference} back={back}/></WenzeBuyerProvider>;
}
function SelectedOrderBoundary({locale,reference,back}:{locale:Locale;reference:string;back?:string}){
 const buyer=useWenzeBuyer(),t=copy[locale],list=wenzeOrderReturnHref(locale,back);
 return <main className={`container space-transactions ${styles.page}`} style={{paddingBlock:'1.5rem',minHeight:'55vh'}}>
  <Link href={list}>← {t.title}</Link>
  {!/^[A-Za-z0-9_-]{1,100}$/.test(reference)?<p role="alert">{t.failed}</p>
   :buyer.checking?<p role="status">{t.loading}</p>
   :!buyer.binding?<p><button className="btn" onClick={buyer.login}>{t.login}</button></p>
   :<WenzeSelectedOrder key={`${buyer.binding}:${reference}`} binding={buyer.binding} reference={reference} locale={locale} exactReference/>}
 </main>;
}

/** Used both by the full order page and the transaction selection panel. */
export function WenzeOrderDetail({binding,order,locale,detailLoaded=false}:{binding:string;order:Order;locale:Locale;detailLoaded?:boolean}){
 const t=copy[locale],labels=orderDetailCopy[locale], fallback=sharedProfileCopy[locale].seller;
 const profile=sharedPublicProfile(order.counterparty_profile),source=profileOrderSource(order.reference,"buyer");
 const individual=usesSharedCounterparty(order);
 const name=profile?.display_name??(individual?null:order.store_name)??fallback;
 const transaction=transactionReference.test(order.reference)&&(order.payment_method==='cash'||order.conversation_available===true);
 return <article id={order.reference} className={styles.detail}>
 <header className={styles.detailHeader}><div><small>{order.reference} · {dateText(order.created_at,locale)}</small><h1>{order.items[0]?.name??name}</h1><p>{name}</p></div><strong>{progressText(locale,order.timeline.current)}</strong></header>
 <section><h2>{labels.summary}</h2><ul>{order.items.map((item,i)=><li key={i}>{item.name} {item.variant} × {item.quantity}</li>)}</ul></section>
 <section className={styles.total}><span>{t.amount}</span><strong>{order.total===null?t.unknown:`${new Intl.NumberFormat(locale==='ln'?'fr':locale).format(Number(order.total))} ${order.currency}`}</strong></section>
 <WenzeOrderTimeline locale={locale} timeline={order.timeline}/>
 <section><h2>{paymentHeading[locale]}</h2>{order.payment_method==='cash'&&<p>{paymentText(locale,'cash')}</p>}{order.payment_status&&<p><strong>{transactionCopy[locale][order.payment_status]}</strong></p>}<p>{t.note}</p>
  {transaction&&<Link className="button button-secondary" href={wenzeTransactionHref(locale,order.reference)}>{transactionCopy[locale].title}</Link>}
 </section>
 <section><h2>{deliveryLabels[locale].open}</h2><p>{order.fulfillment_method==='delivery'?deliveryLabels[locale].delivery:deliveryLabels[locale].pickup}</p>
  {detailLoaded&&order.fulfillment_method==='delivery'&&order.delivery_details&&Object.values(order.delivery_details).some(Boolean)&&<DeliveryDetails locale={locale} fields={order.delivery_details}/>}
  {order.fulfillment_method==='delivery'&&(order.delivery_fee_status==='pending'||order.delivery_fee!=null)&&<p>{deliveryLabels[locale].fee}: {order.delivery_fee_status==='pending'?deliveryLabels[locale].pending:`${new Intl.NumberFormat(locale==='ln'?'fr':locale).format(Number(order.delivery_fee))} ${order.currency}`}</p>}
  {order.estimates?.preparation&&<p>{t.prepare}: {order.estimates.preparation}</p>}{order.estimates?.delivery&&<p>{t.delivery}: {order.estimates.delivery}</p>}
 </section>
 {individual&&profile&&<section>
  <SharedProfileIdentity value={profile} locale={locale} fallback={fallback} binding={binding} source={source}/>
  <PublicProfileReport value={profile} locale={locale} binding={binding} source={source}/>
 </section>}
 {order.conversation_available===true&&isProtectedSellerOrderRef(order.reference)&&<Link className="button button-secondary" href={orderConversationHref(locale,'buyer',order.reference)}>{wenzeConversationCopy[locale].title}</Link>}
 <WenzeOrderUpdates key={`${binding}:${order.reference}`} locale={locale} identity={`${binding}:${order.reference}`} autoRead load={()=>buyerRequest(`orders/${order.reference}/updates`,binding)} read={()=>buyerRequest(`orders/${order.reference}/updates/read`,binding,"POST",{})}/>
 </article>;
}
export function WenzeSelectedOrder({binding,reference,locale,exactReference=false}:{binding:string;reference:string;locale:Locale;exactReference?:boolean}){
 const [result,setResult]=useState<{key:string;order:Order}|null>(null),[failure,setFailure]=useState(''),[attempt,setAttempt]=useState(0);
 const key=`${binding}:${reference}:${attempt}`,t=copy[locale];
 useEffect(()=>{let active=true;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);
 fetch(`/api/shida/personal/wenze-buyer/orders/${encodeURIComponent(reference)}/`,{headers:{'X-Shida-Session':binding},credentials:'same-origin',cache:'no-store',signal:controller.signal})
 .then(async response=>{if(!response.ok)throw Error();return response.json();}).then(order=>{if(exactReference&&!hasProtectedBuyerOrderPayload(order,reference))throw Error();if(active)setResult({key,order});}).catch(()=>{if(active)setFailure(key);}).finally(()=>clearTimeout(timer));
 return()=>{active=false;clearTimeout(timer);controller.abort();};},[binding,reference,key,exactReference]);
 return failure===key?<div role="alert"><p>{t.failed}</p><button onClick={()=>setAttempt(value=>value+1)}>{t.refresh}</button></div>:result?.key===key?<WenzeOrderDetail key={key} binding={binding} order={result.order} locale={locale} detailLoaded/>:<p role="status">{t.loading}</p>;
}

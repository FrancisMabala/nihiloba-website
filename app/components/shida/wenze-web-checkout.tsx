"use client";
import {WenzeBuyerSafety} from "./wenze-shop-report";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {ProfileLocationPrefill} from "./profile-location-prefill";
import {wenzeProfileDestination} from "../../lib/profile-delivery";
type Locale = "en"|"fr"|"ln"|"sw";
import {conversationHref,inquiryContextHash,readInquiryContextHash,sameInquiryCheckoutScope,type InquiryCheckoutScope} from '../../lib/wenze-conversation';
import {wenzeConversationCopy} from '../../lib/wenze-conversation-copy';
import {replaceInquiryHash,useInquiryHash,useWenzeInquiryContext,verifyWenzeInquiry} from './wenze-inquiry-context';
import type {CommerceCart,CommerceCartValidation,CommerceCheckoutConfirmation,CommerceSellerGroup} from "../../types/shida-commerce";
import {CartClientError,checkoutRequiresNewReview,confirmCartCheckout} from "../../services/shida/cart-browser-client";
import {commerceErrorMessage} from "./wenze-cart-copy";
import {paymentText} from "../../lib/wenze-payment-copy";
import {WenzeBuyerProvider,useWenzeBuyer} from "./wenze-buyer";
const copy={
 en:{title:"Order on the website",pickup:"Pickup",delivery:"Delivery",city:"City",commune:"Commune",address:"Street, compound or precise delivery description",quartier:"Neighbourhood (optional)",landmark:"Landmark (optional)",instructions:"Delivery instructions (optional)",fee:"Delivery fee",save:"Save choice",choose:"Choose pickup or delivery",login:"Sign in to place your order",confirm:"Place order",busy:"Please wait…",error:"We couldn’t complete this step. Refresh your cart and try again.",note:"Placing an order does not make a payment. Arrange payment with the seller.",pending:"Delivery price is still to be agreed with the seller.",saved:"Choice saved"},
 fr:{title:"Commander sur le site",pickup:"Retrait",delivery:"Livraison",city:"Ville",commune:"Commune",address:"Avenue, parcelle ou description précise",quartier:"Quartier (facultatif)",landmark:"Repère (facultatif)",instructions:"Instructions de livraison (facultatif)",fee:"Frais de livraison",save:"Enregistrer le choix",choose:"Choisissez le retrait ou la livraison",login:"Connectez-vous pour commander",confirm:"Passer commande",busy:"Veuillez patienter…",error:"Impossible de terminer cette étape. Actualisez votre panier et réessayez.",note:"Passer commande ne déclenche aucun paiement. Convenez du paiement avec le vendeur.",pending:"Le prix de livraison reste à convenir avec le vendeur.",saved:"Choix enregistré"} ,ln:{"title": "Somba na site", "pickup": "Kozwa na esika", "delivery": "Livraison", "city": "Engumba", "commune": "Commune / zone", "address": "Balabala, lopango to esika ya sikisiki", "quartier": "Quartier (soki olingi)", "landmark": "Repère (soki olingi)", "instructions": "Malako ya livraison (soki olingi)", "fee": "Mbongo ya livraison", "save": "Bomba boponi", "choose": "Pona kozwa na esika to livraison", "login": "Kota mpo na kosomba", "confirm": "Tinda commande", "busy": "Zela…", "error": "Tokoki kosilisa te. Zongisa kitunga mpe meka lisusu.", "note": "Commande efutami naino te. Yokana na moteki mpo na kofuta.", "pending": "Mbongo ya livraison esengeli koyokana na moteki.", "saved": "Boponi ebombami"},sw:{"title": "Agiza kwenye tovuti", "pickup": "Kuchukua", "delivery": "Kupeleka", "city": "Mji", "commune": "Manispaa / eneo", "address": "Barabara, kiwanja au maelezo sahihi", "quartier": "Mtaa (si lazima)", "landmark": "Alama ya eneo (si lazima)", "instructions": "Maelekezo ya kupeleka (si lazima)", "fee": "Ada ya kupeleka", "save": "Hifadhi chaguo", "choose": "Chagua kuchukua au kupelekwa", "login": "Ingia ili kuagiza", "confirm": "Tuma agizo", "busy": "Subiri…", "error": "Hatukuweza kukamilisha. Pakua kikapu upya na ujaribu tena.", "note": "Kuagiza hakufanyi malipo. Kubaliana na muuzaji kuhusu malipo.", "pending": "Ada ya kupeleka bado kujadiliwa na muuzaji.", "saved": "Chaguo limehifadhiwa"}
};
const cashCheckoutNote={
 en:"Pay the seller in cash. Placing the order does not make a payment.",
 fr:"Payez le vendeur en espèces. Passer commande ne déclenche aucun paiement.",
 ln:"Futá motɛki na mbongo ya maboko. Kotinda komande ezali kofuta te.",
 sw:"Mlipe muuzaji kwa taslimu. Kutuma agizo hakufanyi malipo.",
};
async function send(path:string,method:string,body:unknown,binding?:string){
 const r=await fetch(`/api/shida/cart/${path}/`,{method,credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(15000),headers:{"Content-Type":"application/json",...(binding?{"X-Shida-Session":binding}:{})},body:JSON.stringify(body)});
 if(!r.ok)throw Object.assign(new Error(),{status:r.status});return r.json();
}
export function WenzeWebCheckout(props:{locale:Locale;cart:CommerceCart;replace:(cart:CommerceCart)=>void;onComplete:(result:CommerceCheckoutConfirmation,inquiryThread?:string)=>void;disabled:boolean;onBusy:(value:boolean)=>void;onConflict:()=>Promise<CommerceCartValidation|null>}){
 return <WenzeBuyerProvider locale={props.locale} loginMessage={copy[props.locale].login}><CheckoutBoundary {...props}/></WenzeBuyerProvider>;
}
function CheckoutBoundary(props:Parameters<typeof WenzeWebCheckout>[0]){const buyer=useWenzeBuyer();return <Checkout key={buyer.binding??"guest"} {...props}/>;}
function Checkout({locale,cart,replace,onComplete,disabled,onBusy,onConflict}:{locale:Locale;cart:CommerceCart;replace:(cart:CommerceCart)=>void;onComplete:(result:CommerceCheckoutConfirmation,inquiryThread?:string)=>void;disabled:boolean;onBusy:(value:boolean)=>void;onConflict:()=>Promise<CommerceCartValidation|null>}){
 const buyer=useWenzeBuyer(),t=copy[locale],chat=wenzeConversationCopy[locale];
 const [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 const [editing,setEditing]=useState<string[]>(cart.seller_groups.map(g=>g.store_reference));
 const [attempt,setAttempt]=useState<{key:string;scope:InquiryCheckoutScope}|null>(null);
 const [reviewRequired,setReviewRequired]=useState(false);
 const lock=useRef(false),alive=useRef(true);
 useEffect(()=>{onBusy(busy);return()=>onBusy(false);},[busy,onBusy]);
 useLayoutEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);

 const hash=useInquiryHash(),group=cart.seller_groups.length===1?cart.seller_groups[0]:undefined;
 const product=group?.items.length===1?group.items[0].product_reference:'';
 const inquiry=useWenzeInquiryContext(locale,buyer.binding,product,group?.store_reference);
 const scope:InquiryCheckoutScope={binding:buyer.binding??'',cart:cart.reference,version:cart.version,product,store:group?.store_reference};
 const liveScope=useRef(scope);
 useLayoutEffect(()=>{liveScope.current=scope;});
 const observedHash=hash===undefined?'':hash===null?'#inquiry_thread=':inquiryContextHash(hash.thread,hash.product);
 const originalHash=attempt?.scope.thread?inquiryContextHash(attempt.scope.thread,attempt.scope.product):'';
 const changed=!!attempt&&!sameInquiryCheckoutScope(attempt.scope,scope,observedHash);
 const reviewScope=attempt&&reviewRequired?{...attempt.scope,version:scope.version}:null;
 const canRestore=!!attempt&&sameInquiryCheckoutScope(reviewScope??attempt.scope,scope,originalHash);
 const sameReviewSource=!!reviewScope&&sameInquiryCheckoutScope(reviewScope,scope,observedHash);
 const contextPending=!attempt&&inquiry.requested&&!inquiry.thread;
 const chosen=cart.seller_groups.every(g=>g.fulfillment_method&&!editing.includes(g.store_reference));
 async function reviewAgain(){
  if(!reviewScope||!chosen||disabled||busy||lock.current||!sameInquiryCheckoutScope(reviewScope,liveScope.current,window.location.hash))return;
  const current=()=>alive.current&&sameInquiryCheckoutScope(reviewScope,liveScope.current,window.location.hash);
  lock.current=true;setBusy(true);setError(null);
  try{
   const result=await onConflict();
   if(!result?.valid||result.conflicts.length||result.cart.reference!==reviewScope.cart||result.cart.version!==reviewScope.version||!current())return;
   const thread=reviewScope.thread;
   if(thread&&!await verifyWenzeInquiry(locale,reviewScope.binding,reviewScope.product,reviewScope.store,thread)){
    if(current())setError(chat.unavailable);
    return;
   }
   if(current()){setAttempt(null);setReviewRequired(false);}
  }catch{if(current())setError(t.error);}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 async function confirm(){
  if(!buyer.binding||busy||disabled||lock.current||reviewRequired)return;
  const hashNow=window.location.hash,explicit=readInquiryContextHash(hashNow);
  if(!attempt&&(explicit===null||explicit&&(!inquiry.thread||explicit.thread!==inquiry.thread||explicit.product!==product)))return;
  const operation=attempt??{key:crypto.randomUUID(),scope:{...scope,thread:explicit?.thread}};
  if(!sameInquiryCheckoutScope(operation.scope,liveScope.current,hashNow))return;
  const current=()=>alive.current&&sameInquiryCheckoutScope(operation.scope,liveScope.current,window.location.hash);
  const thread=operation.scope.thread;
  const bound=thread?{inquiry_thread_ref:thread,inquiry_cart_version:operation.scope.version}:undefined;
  lock.current=true;setAttempt(operation);setBusy(true);setError(null);
  try{
   const result=await confirmCartCheckout(operation.scope.binding,operation.key,bound);
   if(current()){
    if(bound)replaceInquiryHash();
    onComplete(result,thread);
   }
  }catch(error){
   if(!current())return;
   const code=error instanceof CartClientError?(error.conflicts?.[0]?.code??error.code):'';
   setError(['cash_not_available','personal_checkout_required','self_purchase'].includes(code)?commerceErrorMessage(locale,code):t.error);
   if(checkoutRequiresNewReview(error)){setReviewRequired(true);await onConflict();}
  }finally{lock.current=false;if(alive.current)setBusy(false);}
 }

 return <section className="wenze-web-checkout"><h3>{t.title}</h3>
 {cart.seller_groups.map(group=><Fulfillment key={group.store_reference} group={group} version={cart.version} locale={locale} replace={replace} onBusy={setBusy} disabled={disabled||busy||buyer.checking} onEditing={value=>setEditing(current=>value?[...new Set([...current,group.store_reference])]:current.filter(ref=>ref!==group.store_reference))}/>)}
 <WenzeBuyerSafety locale={locale} shops={cart.seller_groups.map(g=>({reference:g.store_reference,name:g.store_name}))}/><p>{cart.seller_groups.every(group=>group.payment_method==="cash")?cashCheckoutNote[locale]:t.note}</p>{cart.seller_groups.some(g=>g.delivery_fee_status==="pending")&&<p>{t.pending}</p>}
 {reviewRequired&&sameReviewSource&&<div role="status"><p>{chat.checkoutReviewRequired}</p>
  <button type="button" disabled={!chosen||disabled||busy} onClick={()=>void reviewAgain()}>{chat.reviewCheckoutAgain}</button>
 </div>}
 {changed&&!sameReviewSource&&<div role="alert"><p>{chat.checkoutChanged}</p>
  {canRestore&&<button type="button" onClick={()=>replaceInquiryHash(originalHash)}>{chat.restoreCheckout}</button>}
  <a href={conversationHref(locale,'buyer',undefined,'orders')}>{chat.checkOrders}</a>
 </div>}
 {!attempt&&inquiry.invalid&&<div role="alert"><p>{chat.unavailable}</p><button type="button" onClick={()=>replaceInquiryHash()}>{chat.clearInquiry}</button></div>}
 {!!inquiry.thread&&<p>{wenzeConversationCopy[locale].title}</p>}
 {error&&<p role="alert">{error}</p>}
 {!buyer.binding?<button className="button button-primary" disabled={buyer.checking||disabled||busy} onClick={buyer.login}>{t.login}</button>:<button className="button button-primary" disabled={!chosen||disabled||busy||contextPending||changed||reviewRequired} onClick={()=>void confirm()}>{busy?t.busy:t.confirm}</button>}
 </section>;
}
function Fulfillment({group,version,locale,replace,disabled,onEditing,onBusy}:{group:CommerceSellerGroup;version:number;locale:Locale;replace:(cart:CommerceCart)=>void;disabled:boolean;onEditing:(value:boolean)=>void;onBusy:(value:boolean)=>void}){
 const buyer=useWenzeBuyer();
 const alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const t=copy[locale],[method,setMethod]=useState(group.fulfillment_method??""),[fields,setFields]=useState({city:"",commune:"",quartier:"",address:"",landmark:"",instructions:""}),[busy,setBusy]=useState(false),[error,setError]=useState(false),[saved,setSaved]=useState(false);
 async function save(){if(disabled||busy)return;onBusy(true);setBusy(true);setError(false);try{const result=await send("fulfillment","PUT",{store_reference:group.store_reference,method,expected_version:version,...(method==="delivery"?fields:{})});if(alive.current){replace(result.cart);setSaved(true);onEditing(false);}}catch{setError(true);}finally{setBusy(false);onBusy(false);}}
 return <form onSubmit={e=>{e.preventDefault();void save();}}><strong>{group.store_name}</strong>{group.payment_method==="cash"&&<p>{paymentText(locale,"cash")}</p>}<label>{t.choose}<select required value={method} disabled={disabled||busy} onChange={e=>{setMethod(e.target.value as typeof method);setSaved(false);onEditing(true);}}><option value="">—</option>{group.available_methods?.map(value=><option key={value} value={value}>{t[value]}</option>)}</select></label>
 {method==="delivery"&&buyer.binding&&<ProfileLocationPrefill binding={buyer.binding} locale={locale} disabled={disabled||busy} onApply={values=>{const suggestion=wenzeProfileDestination(values);if(!suggestion)return false;setFields(previous=>({...previous,...suggestion}));setSaved(false);onEditing(true);return true;}}/>}
 {method==="delivery"&&(["city","commune","quartier","address","landmark","instructions"] as const).map(field=><label key={field}>{t[field]}<input required={["city","commune","address"].includes(field)} disabled={disabled||busy} maxLength={["address","landmark","instructions"].includes(field)?500:120} value={fields[field]} onChange={e=>{setFields({...fields,[field]:e.target.value});setSaved(false);onEditing(true);}}/></label>)}
 {method==="delivery"&&Boolean(group.delivery_areas?.length)&&<p>{group.delivery_areas!.join(" · ")}</p>}
 {saved&&method==="delivery"&&<p>{t.fee}: {group.delivery_fee_status==="pending"?t.pending:`${group.delivery_fee??"—"} ${group.currency}`}</p>}
 <button className="button button-secondary" disabled={!method||disabled||busy}>{t.save}</button>{saved&&<p role="status">{t.saved}</p>}{error&&<p role="alert">{t.error}</p>}
 </form>;
}

"use client";
import {useEffect,useState} from "react";
import {financialRequest,useFinancialCommand,type FinancialCommand} from "../../lib/services-financial-state";
import {serviceLocalInput} from "../../lib/service-time";

type Locale="fr"|"en"|"ln"|"sw";
type Offer={public_ref:string;service_name:string;enabled:boolean};
type Product={product_ref:string;name:string;stock:number;unit_price:string;currency:string};
type Target={store_ref:string;product_ref:string;variant_ref?:string;store_name:string;product_name:string;variant_name?:string;currency:string;stock:number};
type Visit={reservation_ref:string;customer_name:string;service_name:string;requested_date:string;requested_start_time:string;outstanding:string;advances:{ref:string;remaining:string}[]};
type Result={products?:Product[];options?:{can_link_wenze:boolean;can_edit_products:boolean};targets?:Target[];appointments?:Visit[];next_offset?:number|null;offerings?:Offer[];can_edit?:boolean};
type Props={base:string;binding:string;locale:Locale;personal?:Offer[]};
const words={
 fr:["Vente sur place","Service","Activer","Désactiver","Produits","Ajouter un produit","Nom","Prix unitaire","Stock initial","Enregistrer","Rendez-vous","Avance","Espèces","Vérifier","Confirmer","Annuler","Réessayer","Opération indisponible","Enregistré","Précédent","Suivant","Encaissement déclaré, sans transfert automatique.","Contrepasser la vente","Aucun produit","Aucun service éligible","Fermer"],
 en:["In-person sales","Service","Enable","Disable","Products","Add a product","Name","Unit price","Opening stock","Save","Appointment","Advance","Cash","Review","Confirm","Cancel","Retry","Unavailable","Saved","Previous","Next","Recorded receipt only. No automatic transfer.","Reverse sale","No products","No eligible services","Close"],
 ln:["Kotɛka na esika ya mosala","Mosala","Kofungola","Kokanga","Biloko","Kobakisa eloko","Nkombo","Ntalo ya moko","Biloko na ebandeli","Kobomba","Rendez-vous","Avance","Mbongo","Kotala","Kondima","Kotika","Komeka lisusu","Esimbi te","Ebombami","Liboso","Oyo elandi","Kokoma lifuti kaka. Mbongo ekotindama yango moko te.","Kozongisa vente","Eloko moko te","Mosala moko te","Kokanga"],
 sw:["Mauzo ya moja kwa moja","Huduma","Washa","Zima","Bidhaa","Ongeza bidhaa","Jina","Bei ya moja","Akiba ya awali","Hifadhi","Miadi","Malipo ya awali","Fedha taslimu","Kagua","Thibitisha","Ghairi","Jaribu tena","Haipatikani","Imehifadhiwa","Nyuma","Mbele","Rekodi tu. Hakuna uhamisho wa pesa moja kwa moja.","Batilisha mauzo","Hakuna bidhaa","Hakuna huduma inayofaa","Funga"]
};
const cents=(v:string)=>{const [a,b=""]=v.replace(",",".").split(".");return BigInt(a)*BigInt(100)+BigInt(b.padEnd(2,"0"));};
const exact=(n:bigint)=>String(n/BigInt(100))+"."+String(n%BigInt(100)).padStart(2,"0");
const today=()=>serviceLocalInput(new Date().toISOString()).slice(0,10);

function useRows(binding:string,path:string,cycle:number){
 const [result,set]=useState<{key:string;data?:Result;error?:boolean}>();
 const key=JSON.stringify([binding,path,cycle]);
 useEffect(()=>{
  let alive=true;
  if(path)financialRequest<Result>(binding,path).then(data=>{if(alive)set({key,data});},()=>{if(alive)set({key,error:true});});
  return ()=>{alive=false;};
 },[binding,key,path]);
 return result?.key===key?result:undefined;
}

export function RetailDesk(props:Props){
 return <BoundDesk key={props.base+props.binding} {...props}/>;
}
function BoundDesk({base,binding,locale,personal}:Props){
 const t=words[locale],root=base+"/transactions/finance",retail=root+"/retail";
 const [open,show]=useState(false),[ref,pick]=useState(""),[cycle,bump]=useState(0);
 const [qty,change]=useState<Record<string,number>>({}),[visit,book]=useState(""),[advance,apply]=useState("");
 const [method,pay]=useState("cash"),[adding,edit]=useState(false),[target,link]=useState(""),[offset,page]=useState(0);
 const [unit,currency]=useState("CDF"),[price,rate]=useState(""),[stock,count]=useState(""),[name,title]=useState("");
 const [review,check]=useState<{command:FinancialCommand;detail:string}>();
 const [sale,receipt]=useState<{sale_ref:string;revision:number;currency:string;total:string;settlement?:{total_received:string}}>();
 const cmd=useFinancialCommand(binding);
 const options=useRows(binding,!personal&&open?retail:"",cycle);
 const offers=personal??options?.data?.offerings??[],selected=offers.find(v=>v.public_ref===ref);
 const path=selected&&open?retail+"/"+selected.public_ref:"";
 const catalog=useRows(binding,path&&selected?.enabled?path:"",cycle);
 const items=catalog?.data?.products??[], rights=catalog?.data?.options;
 const cart=items.filter(p=>qty[p.product_ref]>0),code=cart[0]?.currency??unit;
 const more=useRows(binding,!path?"":adding&&rights?.can_link_wenze?path+"/wenze-targets?offset="+offset:
  !adding&&cart.length?path+"/appointments?currency="+code+"&offset="+offset:"",cycle);
 const source=more?.data?.targets?.[Number(target)-1],appointment=more?.data?.appointments?.find(v=>v.reservation_ref===visit);
 const balance=cents(appointment?.outstanding??"0"),credit=cents(appointment?.advances.find(v=>v.ref===advance)?.remaining??"0");
 const use=credit>balance?balance:credit;
 const products=cart.reduce((sum,p)=>sum+cents(p.unit_price)*BigInt(qty[p.product_ref]),BigInt(0));
 const due=products+balance-use;
 const clear=()=>{change({});book("");apply("");link("");page(0);title("");rate("");count("");edit(false);receipt(undefined);check(undefined);cmd.clear();};
 const scroll=(v:number)=>{book("");apply("");link("");page(v);};
 function prepare(path:string,body:object,detail:string,verb="POST"){
  check({command:{path,body:JSON.stringify(body),key:crypto.randomUUID(),method:verb},detail});
 }
 async function confirm(){
  const data=await cmd.run<NonNullable<typeof sale>>(review?.command);
  if(data){
   const charged=review?.command.path===root+"/counter";
   clear();if(charged)receipt(data);
   bump(v=>v+1);
   window.dispatchEvent(new Event('services:counter-refresh'));
  }
 }
 if(personal&&!personal.length)return null;
 const denied=cmd.status==="denied",failed=options?.error||catalog?.error||more?.error;
 if(denied)return <p role="alert">{t[17]}</p>;
 return <section className="svc-financial-panel" aria-label={t[0]}>
 <button type="button" aria-expanded={open} disabled={!!cmd.pending||!!review} onClick={()=>{clear();pick("");show(!open);}}>{open?t[25]:t[0]}</button>
 {open&&<>
 {(failed||["invalid","stale","offline","uncertain"].includes(cmd.status))&&<p role="alert">{t[17]} {!cmd.pending&&<button type="button" onClick={()=>{clear();bump(v=>v+1);}}>{t[16]}</button>}</p>}
 {review?<section aria-live="polite">
 <h3>{t[13]}</h3><p>{selected?.service_name} · {review.detail}</p><p>{t[21]}</p>
 <button type="button" disabled={cmd.busy||!!cmd.pending} onClick={()=>{check(undefined);cmd.clear();}}>{t[15]}</button>
 <button type="button" disabled={cmd.busy||denied||(!cmd.pending&&!!cmd.status)} onClick={()=>void confirm()}>{cmd.pending?t[16]:t[14]}</button>
 </section>:<>
 {sale&&<p role="status">{t[18]} · {sale.settlement?.total_received??sale.total} {sale.currency} <button type="button" onClick={()=>prepare(root+"/counter/"+sale.sale_ref+"/reversal",{expected_revision:sale.revision,method,effective_date:today(),reason_code:"customer_refund"},t[22]+" · "+(sale.settlement?.total_received??sale.total)+" "+sale.currency)}>{t[22]}</button></p>}
 {!offers.length&&options?.data&&<p>{t[24]}</p>}
 <label>{t[1]}<select value={ref} onChange={e=>{clear();pick(e.target.value);}}><option value="">—</option>{offers.map(o=><option key={o.public_ref} value={o.public_ref}>{o.service_name}</option>)}</select></label>
 {selected&&options?.data?.can_edit&&<button type="button" onClick={()=>prepare(path+"/settings",{enabled:!selected.enabled},selected.enabled?t[3]:t[2],"PUT")}>{selected.enabled?t[3]:t[2]}</button>}
 {rights&&<>
 {rights.can_edit_products&&<button type="button" disabled={!!cart.length} onClick={()=>{clear();edit(!adding);}}>{adding?t[15]:t[5]}</button>}
 {adding?<fieldset>
 <legend>{t[5]}</legend>
 {rights.can_link_wenze&&<label>Wenze<select value={target} onChange={e=>{link(e.target.value);const p=more?.data?.targets?.[Number(e.target.value)-1];title(p?[p.product_name,p.variant_name].filter(Boolean).join(" · "):"");rate("");}}>
 <option value="">—</option>{more?.data?.targets?.map((v,i)=><option value={i+1} key={i}>{v.store_name} · {v.product_name} {v.variant_name} · {v.stock} · {v.currency}</option>)}</select></label>}
 <label>{t[6]}<input maxLength={120} value={name} onChange={e=>title(e.target.value)}/></label>
 {!source&&<><select aria-label="CDF / USD" value={unit} onChange={e=>currency(e.target.value)}><option>CDF</option><option>USD</option></select>
 <label>{t[8]}<input inputMode="numeric" value={stock} onChange={e=>count(e.target.value)}/></label></>}
 <label>{t[7]} · {source?.currency??unit}<input inputMode="decimal" value={price} onChange={e=>rate(e.target.value)}/></label>
 <button type="button" disabled={!name.trim()||!/^\d{1,16}([.,]\d{1,2})?$/.test(price)||!cents(price)||(!source&&!/^\d{1,9}$/.test(stock))} onClick={()=>prepare(path,{name:name.trim(),unit_price:price.replace(",","."),currency:source?.currency??unit,opening_stock:source?0:Number(stock),...(source?{wenze_binding:{store_ref:source.store_ref,product_ref:source.product_ref,variant_ref:source.variant_ref??null}}:{})},[source?.store_name,name,price,source?.currency??unit].filter(Boolean).join(" · "))}>{t[9]}</button>
 </fieldset>:<fieldset>
 <legend>{t[4]}</legend>
 {!items.length&&<p>{t[23]}</p>}
 {items.map(p=><label key={p.product_ref}>{p.name} · {p.unit_price} {p.currency} · {p.stock}
 <input aria-label={p.name} type="number" min={0} max={Math.min(100,p.stock)} disabled={cart.length>0&&code!==p.currency} value={qty[p.product_ref]??0} onChange={e=>{
  const n=Number(e.target.value);if(Number.isInteger(n)&&n>=0&&n<=Math.min(100,p.stock)){receipt(undefined);change({...qty,[p.product_ref]:n});scroll(0);}
 }}/></label>)}
 {!!cart.length&&<>
 <label>{t[10]}<select value={visit} onChange={e=>{book(e.target.value);apply("");}}><option value="">—</option>{more?.data?.appointments?.map(v=><option key={v.reservation_ref} value={v.reservation_ref}>{v.customer_name||v.service_name} · {v.requested_date} {v.requested_start_time} · {v.outstanding} {code}</option>)}</select></label>
 {balance>BigInt(0)&&!!appointment?.advances.length&&<label>{t[11]}<select value={advance} onChange={e=>apply(e.target.value)}><option value="">—</option>{appointment.advances.map(v=><option key={v.ref} value={v.ref}>{v.remaining} {code}</option>)}</select></label>}
 <select aria-label={t[13]} value={method} onChange={e=>pay(e.target.value)}><option value="cash">{t[12]}</option><option value="mobile_money">Mobile Money</option></select>
 <p>{t[4]} · {exact(products)} {code}</p>
 {appointment&&<p>{t[10]} · {exact(balance)} {code} − {t[11]} · {exact(use)} {code}</p>}
 <strong>Total · {exact(due)} {code}</strong>
 <button type="button" disabled={!!visit&&!appointment||cart.length>30} onClick={()=>prepare(root+"/counter",{
  payment_method:method,paid_amount:exact(products),currency:code,effective_date:today(),
  ...(appointment?{reservation_ref:visit,appointment_paid_amount:exact(balance-use),...(advance&&use>BigInt(0)?{advance_ref:advance,advance_amount:exact(use)}:{})}:{}),
  lines:cart.map(p=>({product_ref:p.product_ref,unit_price:p.unit_price,quantity:qty[p.product_ref]}))
 },[...cart.map(p=>p.name+" × "+qty[p.product_ref]),appointment?.customer_name,method==="cash"?t[12]:"Mobile Money",exact(due)+" "+code].filter(Boolean).join(" · "))}>{t[13]}</button>
 </>}
 </fieldset>}
 {offset>0&&<button type="button" onClick={()=>scroll(offset-20)}>{t[19]}</button>}
 {!!more?.data?.next_offset&&<button type="button" onClick={()=>scroll(Number(more.data?.next_offset))}>{t[20]}</button>}
 </>}
 </>}
 </>}
 </section>;
}

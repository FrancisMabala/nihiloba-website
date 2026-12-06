"use client";
import {useEffect,useRef,useState} from "react";
import {wenzeConversationCopy} from "../../lib/wenze-conversation-copy";
import './wenze-order-updates.css';
type Data={unread_count:number;updates:{event:string;created_at:string}[]};
const words={
 en:["Order history","Unread","Mark as read","No updates yet.","Couldn’t load updates. Try again.","Retry","Order received","Preparing your order","Ready for pickup","Out for delivery","Order completed","Order cancelled","Order updated","Order expired","Order declined"],
 fr:["Historique de la commande","Non lus","Marquer comme lu","Aucun événement pour le moment.","Impossible de charger l’historique. Réessayez.","Réessayer","Commande reçue","Préparation de la commande","Prête pour le retrait","En cours de livraison","Commande terminée","Commande annulée","Commande mise à jour","Commande expirée","Commande refusée"],
 ln:["Lisolo ya komande","Etangami naino te","Tyá ete etangami","Nsango ezali naino te.","Nsango ekoki kofungwama te. Meká lisusu.","Meka lisusu","Commande eyambami","Bazali kobongisa commande","Ekoki kozwama","Bazali komema commande","Commande esili","Commande elongolami","Commande ebongwani","Ntango ya komande esili","Commande eboyami"],
 sw:["Historia ya agizo","Hazijasomwa","Weka kuwa imesomwa","Hakuna taarifa bado.","Taarifa hazikupatikana. Jaribu tena.","Jaribu tena","Agizo limepokelewa","Agizo linaandaliwa","Tayari kuchukuliwa","Linasafirishwa","Agizo limekamilika","Agizo limeghairiwa","Agizo limesasishwa","Muda wa agizo umeisha","Agizo limekataliwa"],
};
function label(event:string,t:string[]){
 if(event==="web_order_received"||event==="new_order")return t[6];
 if(event==="web_preparing")return t[7];
 if(["web_ready","fixed_order_ready"].includes(event))return t[8];
 if(["web_out_for_delivery","fixed_order_out_for_delivery"].includes(event))return t[9];
 if(["fixed_order_completed","picked_up","delivered"].includes(event))return t[10];
 if(/expired/.test(event))return t[13];
 if(/declin|reject/.test(event))return t[14];
 if(/cancel/.test(event))return t[11];
 return t[12];
}
export function WenzeOrderUpdates({locale,identity,load,read,autoRead=false}:{locale:keyof typeof words;identity:string;load:()=>Promise<unknown>;read:()=>Promise<unknown>;autoRead?:boolean}){
 const t=words[locale],[data,setData]=useState<Data|null>(null),[error,setError]=useState(false),[refresh,setRefresh]=useState(0),[busy,setBusy]=useState(false);
 const section=useRef<HTMLElement>(null),readStarted=useRef(false);
 const callbacks=useRef({load,read});useEffect(()=>{callbacks.current={load,read};},[load,read]);
 useEffect(()=>{let active=true;readStarted.current=false;callbacks.current.load().then(value=>{if(active){setData(value as Data);setError(false);}}).catch(()=>{if(active){setError(true);setData(null);}});return()=>{active=false;};},[identity,refresh]);
 useEffect(()=>{
  if(!autoRead||!data?.unread_count||!data.updates.length||readStarted.current||!section.current)return;
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting)||readStarted.current)return;
   readStarted.current=true;observer.disconnect();
   void callbacks.current.read().then(value=>setData(value as Data)).catch(()=>setError(true));
  },{threshold:0.2});
  observer.observe(section.current);return()=>observer.disconnect();
 },[autoRead,data]);
 const updates=data?.updates?.slice().sort((a,b)=>a.created_at.localeCompare(b.created_at))??[];
 return <section ref={section} className="wenze-order-history" aria-label={t[0]}>
 <h3>{t[0]} {Boolean(data?.unread_count)&&<span>· {t[1]} ({data!.unread_count})</span>}</h3>
 {error&&<p role="alert">{t[4]}</p>}
 {updates.length?<ol>{updates.map((item,i)=><li key={`${item.created_at}-${i}`}><span>{item.event==="fixed_order_payment_receipt"?wenzeConversationCopy[locale].paymentReceipt:label(item.event,t)}</span><time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString(locale==='ln'?'fr':locale,{dateStyle:'medium',timeStyle:'short'})}</time></li>)}</ol>:data&&<p>{t[3]}</p>}
 {error&&<button type="button" onClick={()=>setRefresh(v=>v+1)}>{t[5]}</button>}
 {!autoRead&&Boolean(data?.unread_count)&&<button type="button" disabled={busy} onClick={()=>{setBusy(true);void callbacks.current.read().then(value=>{setData(value as Data);setError(false);}).catch(()=>{setError(true);}).finally(()=>setBusy(false));}}>{t[2]}</button>}
 </section>;
}

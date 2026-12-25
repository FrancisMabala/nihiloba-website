"use client";
import { useEffect, useRef, useState } from "react";
import { safePublicImageUrl } from "../../lib/safe-public-url";
import { MarketplaceImage } from "./marketplace-image";
import { ShidaWordmark } from "../shida-wordmark";
import "./advice.css";

const copy = {
  fr:["Votre avis","Prénom (facultatif)","Commentaire (facultatif)","Envoyer mon avis","Avis enregistré","Ce lien est indisponible.","Réponse déjà envoyée ou produit indisponible.","Seule la personne qui a créé le lien voit votre réponse. Un vote par navigateur, sans vérification d’identité. Pour répondre sur WhatsApp, revenez à la conversation. Votre message ne sera pas compté ici et peut être vu par le groupe.","Indisponible","Veuillez patienter…"],
  en:["Your pick","First name (optional)","Comment (optional)","Send my choice","Response recorded","This link is unavailable.","Already submitted or product unavailable.","Only the requester sees your response. One vote per browser, without identity verification. Return to the WhatsApp chat to reply there. Chat replies do not count here and group members may see them.","Unavailable","Please wait…"],
  ln:["Likanisi na yo","Nkombo (soki olingi)","Likanisi (soki olingi)","Tinda likanisi","Toyambi likanisi","Lien oyo ezali kosala te.","Osilá kopona to eloko ezali lisusu te.","Kaka moto oyo asɛngi nde akomona eyano. Pona mbala moko na navigateur, tozali kotala identité te. Zongá na WhatsApp mpo na koyanola kuna. Eyano wana etángami awa te mpe bato ya etuluku bakoki komona yango.","Ezali te","Zelá…"],
  sw:["Chaguo lako","Jina (si lazima)","Maoni (si lazima)","Tuma chaguo","Jibu limehifadhiwa","Kiungo hakipatikani.","Umeshajibu au bidhaa haipatikani.","Aliyeomba pekee ataona jibu lako. Kura moja kwa kivinjari bila kuthibitisha utambulisho. Rudi kwenye mazungumzo kujibu kwa WhatsApp. Jibu huko halihesabiwi hapa na washiriki wa kikundi wanaweza kuliona.","Haipatikani","Subiri…"],
};
type Item = {reference:string;number:number;title:string|null;image_url:string|null;price:number|null;currency:string|null;available:boolean};
type Poll = {question:string|null;products:Item[];expires_at:string};
const guidance = {
  fr:["Réessayer","Connexion interrompue. Vérifiez votre connexion.","Aucun article disponible pour le moment.","Langue","Envoi non confirmé. Rouvrez le lien avant de réessayer."],
  en:["Try again","Connection interrupted. Check your connection.","No products available right now.","Language","Submission unconfirmed. Reopen the link before retrying."],
  ln:["Meká lisusu","Connexion ekatani. Talá connexion na yo.","Eloko moko te ezali sikoyo.","Lokota","Toyebi te soki eyano ekómi. Fungolá lisusu lien liboso ya komeka."],
  sw:["Jaribu tena","Muunganisho umekatika. Angalia mtandao wako.","Hakuna bidhaa zinazopatikana kwa sasa.","Lugha","Hatukuweza kuthibitisha jibu. Fungua kiungo tena kabla ya kujaribu."],
};
async function send(action:string, payload:object, signal:AbortSignal) {
  const r = await fetch("/api/shida/advice/"+action+"/",{method:"POST",headers:{"Content-Type":"application/json"},
    signal,cache:"no-store",redirect:"error",body:JSON.stringify(payload)});
  if (!r.ok) throw r.status;
  return r.json();
}
export function Advice({labOrigin}:{labOrigin?:string}={}) {
  function photo(item:Item) {
    if (labOrigin) {
      const prefix=labOrigin+'/api/discover/photo/';
      const asset=item.image_url?.startsWith(prefix)?item.image_url.slice(prefix.length):'';
      if (/^WCU_[a-zA-Z0-9_-]{1,70}$/.test(asset)) {
        // A lab-only, same-origin gateway rechecks the public product on each read.
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={'/photo/'+asset} alt={item.title||''} width={120} height={120} style={{objectFit:'cover'}}/>;
      }
      return 'SHIDA';
    }
    return <MarketplaceImage src={safePublicImageUrl(item.image_url)} alt={item.title||""} fallback="SHIDA"/>;
  }
  const token = useRef("");
  const active = useRef<AbortController|null>(null);
  const [locale, language] = useState<keyof typeof copy>("fr");
  const [poll, set] = useState<Poll>();
  const [status, show] = useState<"opening"|"ready"|"sending"|"sent"|"unavailable"|"conflict"|"retry"|"unknown">("opening");
  const [selected, choose] = useState("");
  const [attempt, retry]=useState(0);
  useEffect(()=>{
    const secret=location.hash.slice(1);
    if(location.hash || location.search) {
      token.current=location.search ? "" : secret;
      history.replaceState(history.state,"",location.pathname);
    }
    const controller=new AbortController();
    active.current=controller;
    const {signal}=controller;
    const clear=()=>{
      controller.abort();
      token.current="";
      set(undefined); choose(""); show("unavailable");
    };
    const replace=()=>{
      clear();
      retry(n=>n+1);
    };
    window.addEventListener("pagehide",clear);
    window.addEventListener("hashchange",replace);
    void Promise.resolve().then(async()=>{
      if(signal.aborted)return;
      const lang=navigator.language.slice(0,2);
      if(!attempt && (lang==="en"||lang==="ln"||lang==="sw"))language(lang);
      if(!/^[A-Za-z0-9_-]{43}$/.test(token.current))return clear();
      show("opening");
      const data:Poll=await send("open",{token:token.current},signal);
      if(signal.aborted)return;
      if(!(Date.parse(data.expires_at)>Date.now()))return clear();
      set(data); show("ready");
    }).catch(error=>{
      if(!signal.aborted){
        if([400,403,404,422].includes(error))clear();
        else show("retry");
      }
    });
    return ()=>{
      controller.abort();
      window.removeEventListener("pagehide",clear);
      window.removeEventListener("hashchange",replace);
    };
  },[attempt]);
  useEffect(()=>{
    if(!poll)return;
    const expires=Date.parse(poll.expires_at);
    const expire=()=>{
      if(Date.now()>=expires){
        active.current?.abort();token.current="";set(undefined);choose("");show("unavailable");
      }
    };
    const timer=setTimeout(expire,Math.max(0,expires-Date.now())+10);
    document.addEventListener("visibilitychange",expire);
    return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",expire);};
  },[poll]);
  const t=copy[locale], g=guidance[locale];
  const waiting=status==="opening"||status==="sending";
  const message=waiting?t[9]:status==="sent"?t[4]:status==="conflict"?t[6]:status==="retry"?g[1]:
    status==="unknown"?g[4]:status==="unavailable"?t[5]:"";
  const home=locale==="en"?"/":"/"+locale+"/";
  return <main className="private-advice" lang={locale}>
    <div className="advice-head">
      {labOrigin?<strong>SHIDA</strong>:<ShidaWordmark home={home} shida={home+"shida/"}/>}
      <select aria-label={g[3]} value={locale} onChange={event=>language(event.target.value as keyof typeof copy)}>
        {Object.keys(copy).map(key=><option key={key} value={key}>{key.toUpperCase()}</option>)}
      </select>
    </div>
    <h1>{t[0]}</h1>
    <p role="status">{message}</p>
    {status==="retry"&&<button className="button" onClick={()=>retry(n=>n+1)}>{g[0]}</button>}
    {poll && <form onSubmit={async e=>{
      e.preventDefault();
      const controller=active.current;
      if (!controller || controller.signal.aborted || !selected || status!=="ready" ||
          !token.current || Date.parse(poll.expires_at)<=Date.now()) return;
      const secret=token.current;
      token.current=""; show("sending");
      const fields=new FormData(e.currentTarget);
      try {
        const response=await send("respond",{token:secret, product_ref:selected,
          display_name:fields.get("name")||null, comment:fields.get("comment")||null},controller.signal);
        if (response.accepted!==true) throw 503;
        if(!controller.signal.aborted) show("sent");
      } catch(error) {
        if(!controller.signal.aborted) show(error===409?"conflict":error===404?"unavailable":"unknown");
      } finally {
        if(!controller.signal.aborted){set(undefined);choose("");}
      }
    }}>
      {poll.question&&<p className="advice-question">{poll.question}</p>}
      <div className="advice-options">{poll.products.map(item=><label key={item.reference}>
        <input type="radio" name="choice" required disabled={waiting||!item.available} checked={selected===item.reference} onChange={()=>choose(item.reference)}/>
        {item.number} · {item.title || t[8]}
        {item.available&&<span>{photo(item)}</span>}
        {item.available && item.price!=null && item.currency && <b>{new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(item.price)} {item.currency}</b>}
      </label>)}</div>
      {poll.products.some(p=>p.available)?<>
        <label>{t[1]}<input name="name" disabled={waiting} maxLength={60} autoComplete="off"/></label>
        <label>{t[2]}<textarea name="comment" disabled={waiting} maxLength={400} autoComplete="off"/></label>
        <p>{t[7]}</p>
        <button className="button" disabled={!selected || waiting}>{t[3]}</button>
      </>:<p>{g[2]}</p>}
    </form>}
  </main>;
}

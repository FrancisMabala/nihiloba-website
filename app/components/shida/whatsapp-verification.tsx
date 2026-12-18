"use client";
import {useEffect,useRef,useState} from "react";
import {SpaceIcon} from "./account-space-icon";

import {VerificationInput} from "./verification-code";
import styles from "./whatsapp-verification.module.css";

export const verificationText={
 fr:["Connexion à SHIDA","Envoyez ce message à SHIDA sur WhatsApp pour recevoir votre code de connexion.","Numéro WhatsApp de SHIDA","Copier","Copié","Message à envoyer","Copier le message","Ouvrir WhatsApp","Code de connexion","Code de vérification","Saisissez les 6 chiffres ou collez le message reçu.","Sélectionnez le texte et copiez-le.","Vérifiez le numéro de votre organisation","Envoyez le message ci-dessous à SHIDA depuis le numéro WhatsApp de votre organisation.","Numéro à vérifier","WhatsApp indisponible. Réessayez."],
 en:["Sign in to SHIDA","Send this WhatsApp message to SHIDA to receive your sign-in code.","SHIDA WhatsApp number","Copy","Copied","Message to send","Copy message","Open WhatsApp","Sign-in code","Verification code","Enter the 6 digits or paste the message you received.","Select the text and copy it.","Verify your organization’s number","Send the message below to SHIDA from your organization’s WhatsApp number.","Number to verify","WhatsApp unavailable. Try again."],
 ln:["Kokɔta na SHIDA","Tindá nsango oyo na SHIDA na WhatsApp mpo na kozwa kode ya kokɔta.","Nimero ya WhatsApp ya SHIDA","Kopiá","Ekópiami","Nsango ya kotinda","Kopiá nsango","Fungolá WhatsApp","Kode ya kokɔta","Kode ya kondimisa","Komá mituya 6 to kangisá nsango oyo ozwi.","Poná makomi mpe kopiá yango.","Ndimisá nimero ya ebongiseli na yo","Tindá nsango oyo na SHIDA uta na WhatsApp ya ebongiseli na yo.","Nimero ya kondimisa","WhatsApp ezali kosala te. Meká lisusu."],
 sw:["Ingia kwenye SHIDA","Tuma ujumbe huu kwa SHIDA kwenye WhatsApp ili upate msimbo wa kuingia.","Nambari ya WhatsApp ya SHIDA","Nakili","Imenakiliwa","Ujumbe wa kutuma","Nakili ujumbe","Fungua WhatsApp","Msimbo wa kuingia","Msimbo wa uthibitishaji","Weka tarakimu 6 au ubandike ujumbe uliopokea.","Chagua maandishi na uyanakili.","Thibitisha nambari ya shirika lako","Tuma ujumbe huu kwa SHIDA kutoka nambari ya WhatsApp ya shirika lako.","Nambari ya kuthibitisha","WhatsApp haipatikani. Jaribu tena."]
};
export function destination(href:string,expected?:string){
 try{
  const url=new URL(href),message=url.searchParams.get("text");
  if(url.origin!=="https://wa.me"||url.username||url.password||url.hash||!/^\/[1-9]\d{7,14}$/.test(url.pathname)||
    url.searchParams.size!==1||!message?.trim()||message.length>4096||(expected!==undefined&&message!==expected))return null;
  return {number:"+"+url.pathname.slice(1),message};
 }catch{return null;}
}

function CopyValue({value,locale,phone=false}:{value:string;locale:keyof typeof verificationText;phone?:boolean}){
 const t=verificationText[locale],target=useRef<HTMLSpanElement>(null);
 const [status,setStatus]=useState<"idle"|"done"|"manual">("idle");
 useEffect(()=>{
  if(status!=="done")return;
  const timer=setTimeout(()=>setStatus("idle"),2000);
  return ()=>clearTimeout(timer);
 },[status]);
 async function copy(){
  try{await navigator.clipboard.writeText(value);setStatus("done");}
  catch{
   if(!target.current)return;
   setStatus("manual");
   const range=document.createRange(),selection=window.getSelection();
   range.selectNodeContents(target.current);selection?.removeAllRanges();selection?.addRange(range);
  }
 }
 return <div className={phone?styles.phone:styles.message}>
   {phone&&<SpaceIcon name="whatsapp"/>}
   <span dir={phone?"ltr":"auto"} ref={target}>{phone?value.replace(/(\d)(?=(\d{3})+$)/g,"$1 "):value}</span>
   <button type="button" onClick={copy} aria-live="polite">
    {status==="done"?<SpaceIcon name="check"/>:<SpaceIcon name="copy"/>}{status==="done"?t[4]:phone?t[3]:t[6]}
   </button>
   {status==="manual"&&<small role="status">{t[11]}</small>}
 </div>;
}

export function WhatsAppVerification({locale,href,message,login=false,id,value,onCode,disabled,errorId}:{
 locale:keyof typeof verificationText;href?:string;message?:string;login?:boolean;id:string;value:string;
 onCode:(code:string)=>void;disabled:boolean;errorId?:string
}){
 const t=verificationText[locale],payload=href?destination(href,message):null,label=t[login?8:9];
 return <div className={styles.flow}>
  {payload?<><HandoffFields locale={locale} payload={payload}/>
   <a className="button button-primary" href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
    <SpaceIcon name="whatsapp"/>{t[7]}<SpaceIcon name="external"/>
   </a></>:href?<p role="alert">{t[15]}</p>:null}
  <div><label htmlFor={id}>{label}</label>
   <VerificationInput locale={locale} id={id} label={label} value={value} onCode={onCode} disabled={disabled}
     invalid={!!errorId} errorId={errorId} hint={t[10]}/>
  </div>
 </div>;
}

function HandoffFields({locale,payload}:{locale:keyof typeof verificationText;payload:NonNullable<ReturnType<typeof destination>>}){
 const t=verificationText[locale];
 return <><div><strong>{t[2]}</strong><CopyValue value={payload.number} locale={locale} phone/></div>
   <div><strong>{t[5]}</strong><CopyValue value={payload.message} locale={locale}/></div>
 </>;
}

export function JobWhatsAppHandoff({locale,href,label}:{locale:keyof typeof verificationText;href:string;label:string}){
 const payload=destination(href);
 const [qr,setQr]=useState<{url:string;image:string}>();
 const url=payload?href:null;
 useEffect(()=>{
  if(!url)return;
  const screen=window.matchMedia("(min-width: 1024px)");
  let active=true;
  const generate=()=>{
   if(!screen.matches)return;
   void import("qrcode").then(q=>q.toDataURL(url,{width:224,margin:4,errorCorrectionLevel:"M"}))
    .then(image=>{if(active)setQr({url,image});}).catch(()=>{/* Manual copy remains available. */});
  };
  generate();
  screen.addEventListener("change",generate);
  return ()=>{active=false;screen.removeEventListener("change",generate);};
 },[url]);
 if(!payload)return null;
 return <div className={styles.desktop}>
  <div className={styles.flow}>
   <HandoffFields key={href} locale={locale} payload={payload}/>
   {qr?.url===href&&<img src={qr.image} width={224} height={224} alt={label+" · QR"}/>}
  </div>
 </div>;
}

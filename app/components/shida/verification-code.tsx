"use client";

// Portable source shared with nihiloba-website. Both apps build independently.
import {useLayoutEffect,useRef,useState} from "react";
import styles from "./verification-input.module.css";

const copy={
 fr:["Saisissez les 6 chiffres reçus sur WhatsApp ou collez le message entier.","Coller le code","Aucun code valide à 6 chiffres n’a été trouvé.","Plusieurs codes détectés. Collez uniquement le code à utiliser.","Collez le message directement dans le champ du code."],
 en:["Enter the 6 digits received on WhatsApp or paste the entire message.","Paste code","No valid 6-digit code was found.","Multiple codes detected. Paste only the code you want to use.","Paste the message directly into the code field."],
 ln:["Komá mituya 6 oyo ozwi na WhatsApp to kangisá nsango mobimba.","Kangisá kode","Kode ya mituya 6 ya malamu ezwami te.","Bakode mingi ezwami. Kangisá kaka kode oyo olingi kosalela.","Kangisá nsango mbala moko na esika ya kode."],
 sw:["Weka tarakimu 6 ulizopokea kwenye WhatsApp au ubandike ujumbe mzima.","Bandika msimbo","Hakuna msimbo sahihi wa tarakimu 6 uliopatikana.","Misimbo kadhaa imepatikana. Bandika msimbo mmoja tu.","Bandika ujumbe moja kwa moja kwenye sehemu ya msimbo."]
} as const;

// Accept a bare code or a recognized code label. Never strip separators between digits.
const labels=[
 /(?:votre code shida(?: business)?|code de vérification de votre organisation|création de votre compte shida|vérification de votre compte shida existant|vérification du contact scolaire)/iu,
 /(?:your shida(?: business)? code|your organization verification code|create your shida account|verify your existing shida account|verify the school contact)/iu,
 /(?:kode na yo ya shida(?: business)?|kode ya kondimisa ebongiseli na yo|kofungola konti na yo ya shida|kondimisa konti na yo ya shida oyo ezali|kondimisa nimero ya eteyelo)/iu,
 /(?:msimbo wako wa shida(?: business)?|msimbo wa kuthibitisha shirika lako|fungua akaunti yako ya shida|thibitisha akaunti yako ya shida iliyopo|thibitisha nambari ya shule)/iu,
 /(?:voici )?(?:votre )?code(?: de vérification(?: est)?| de connexion (?:à )?shida(?: business)?| pour continuer votre inscription| du contact scolaire)?/iu,
 /(?:here is )?(?:your )?(?:shida (?:business )?sign-in |verification |school contact )?code(?: is| to continue registration)?/iu,
 /(?:tala )?(?:code|kode)(?: ya contact ya eteyelo| na yo(?: ezali| ya kokɔta na shida(?: business)?| mpo na kokoba bokomisi nkombo| ya kondimisa)?| ya kondimisa)?/iu,
 /(?:huu hapa )?msimbo(?: wako(?: ni| wa kuingia kwenye shida(?: business)?| wa kuendelea kujisajili| wa uthibitishaji)?| wa mawasiliano ya shule| wa uthibitishaji)?/iu
].map(pattern=>new RegExp("(?:^|[.!?\\n]\\s*)"+pattern.source+"$","iu"));
export function extractVerificationCode(text:string){
 const clean=text.replace(/\r\n?/g,"\n").replace(/^[\u200e\u200f\ufeff\s]+|[\u200e\u200f\ufeff\s]+$/g,"").trim();
 if(clean.length>8192)return "invalid";
 const candidates=[...clean.matchAll(/(?<!\p{N})[0-9]{6}(?!\p{N})/gu)];
 const labeled:string[]=[],standalone:string[]=[];
 for(const match of candidates){
  const start=match.index!,code=match[0];
  const before=clean.slice(0,start).replace(/[*~]+$/,"").trimEnd();
  const after=clean.slice(start+6).replace(/^[*~]+(?=\s|[.!]|$)/,"");
  if(!/^(?:[.!]?(?:\s*$|\s*\n)|[.!]\s+\p{L})/u.test(after))continue;
  const prefix=before.replace(/[:：*_~\s]+$/,"").split("\n").pop()!.trim().replace(/^🔐\s*/u,"").replace(/^[*_~]+/,"");
  if(labels.some(pattern=>pattern.test(prefix)))labeled.push(code);
  else if(!before&&!after)standalone.push(code);
 }
 if(labeled.length===1)return labeled[0];
 if(labeled.length>1||candidates.length>1)return "ambiguous";
 return standalone[0]??"invalid";
}

type Props={hint?:string;readOnly?:boolean;inputRef?:{current:HTMLInputElement|null};locale:keyof typeof copy;id:string;label:string;value:string;onCode:(value:string)=>void;disabled?:boolean;invalid?:boolean;errorId?:string;autoFocus?:boolean};
export function VerificationInput({hint,readOnly,inputRef,locale,id,label,value,onCode,disabled,invalid,errorId,autoFocus}:Props){
 const [,paste,missing,multiple,manual]=copy[locale];
 const [error,setError]=useState("");
 const local=useRef<HTMLInputElement>(null),input=inputRef??local,version=useRef(0);
 useLayoutEffect(()=>{version.current++;},[value,disabled,readOnly]);
 function apply(text:string){
   version.current++;
   const result=extractVerificationCode(text);
   if(result==="invalid"||result==="ambiguous"){if(hint)onCode("");setError(result==="invalid"?missing:multiple);return;}
   setError("");onCode(result);
 }
 async function read(){
   const request=++version.current;
   try{
     const text=await navigator.clipboard.readText();
     if(request===version.current&&input.current&&!input.current.readOnly&&!input.current.matches(":disabled"))apply(text);
   }catch{
     if(request===version.current&&input.current){setError(manual);input.current.focus();}
   }
 }
 return <div className={styles.group}>
   <div className={styles.code}>
    <div aria-hidden className={styles.slots}>{Array.from({length:6},(_,i)=><span key={i} data-code-slot=""/>)}</div>
    <input ref={input} readOnly={readOnly} id={id} aria-label={label} name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required autoFocus={autoFocus} dir="ltr" spellCheck={false} value={value} disabled={disabled}
     aria-invalid={invalid||!!error} aria-describedby={[hint&&id+"-hint",error?id+"-paste":errorId].filter(Boolean).join(" ")||undefined}
     onPaste={event=>{event.preventDefault();if(!disabled&&!readOnly)apply(event.clipboardData.getData("text/plain"));}}
     onDrop={event=>event.preventDefault()}
     onChange={event=>{version.current++;const next=event.target.value;if(/^[0-9]{0,6}$/.test(next)){setError("");onCode(next);}else apply(next);}}/>
   </div>
   {hint?<p id={id+"-hint"} className={styles.hint}>{hint}</p>:<button type="button" className={styles.paste} disabled={disabled||readOnly} onClick={read}>
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="8" y="2" width="8" height="5" rx="2"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/></svg>{paste}
   </button>}
   {error&&<p id={id+"-paste"} role="alert" className={styles.error}>{error}</p>}
 </div>;
}
export function verificationHelp(locale:keyof typeof copy){return copy[locale][0];}

"use client";
import {useEffect,useRef,useState,useSyncExternalStore} from "react";

type Props={base:string;binding:string;locale:"fr"|"en"|"ln"|"sw";kind:"operational"|"financial";
 start:string;end:string;currency:string;service:string;previous?:string;disabled?:boolean};
const labels={
 fr:["Télécharger le PDF","Séparateur CSV","Point-virgule","Virgule","Téléchargement impossible. Réessayez.","Annuler"],
 en:["Download PDF","CSV separator","Semicolon","Comma","Unable to download. Try again.","Cancel"],
 ln:["Zwá PDF","Mokaboli CSV","Point-virgule","Virgule","Ekoki kozwama te. Meká lisusu.","Tika"],
 sw:["Pakua PDF","Kitenganishi cha CSV","Nukta mkato","Koma","Imeshindikana kupakua. Jaribu tena.","Ghairi"],
};
const storageKey="shida.services.csv.separator";
export function ServicesReportExports(p:Props){
 return <Downloads key={JSON.stringify(p)} {...p}/>;
}
function Downloads({base,binding,locale,kind,start,end,currency,service,previous,disabled}:Props){
 const text=labels[locale], controller=useRef<AbortController|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(false);
 const preferred=useSyncExternalStore(subscribe,regionalChoice,()=>locale==="en"?"comma":"semicolon");
 const [override,setSeparator]=useState("");
 const separator=override||preferred;
 useEffect(()=>()=>controller.current?.abort(),[]);
 async function download(ext:string){
   if(disabled||controller.current)return;
   const control=new AbortController();
   controller.current=control;
   setBusy(true);setError(false);
   const timer=setTimeout(()=>{setError(true);control.abort();},30000);
   try{
     const q=new URLSearchParams({start_date:start,end_date:end,language:locale==="en"?"en":"fr"});
     if(service)q.set("offering_ref",service);
     if(kind==="financial"){q.set("currency",currency);if(previous)q.set("previous",previous);}
     if(ext==="csv")q.set("separator",separator);
     const response=await fetch(base+"/transactions/reports/"+kind+"/local/"+ext+"?"+q,
       {credentials:"include",cache:"no-store",redirect:"error",signal:control.signal,headers:{"X-Shida-Session":binding}});
     if(!response.ok||!response.headers.get("content-disposition")?.startsWith("attachment;"))throw Error();
     const blob=await response.blob();
     if(!blob.size)throw Error();
     if(control.signal.aborted)return;
     const link=document.createElement("a"),url=URL.createObjectURL(blob);
     link.href=url;link.download=["services",kind,start,end,...(kind==="financial"?[currency]:[])].join("-")+"."+ext;
     try{link.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),2000);}
   }catch{if(!control.signal.aborted)setError(true);}
   finally{clearTimeout(timer);controller.current=null;setBusy(false);}
 }
 return <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}} aria-busy={busy}>
   {["pdf","xlsx","csv"].map((ext,i)=><button type="button" disabled={disabled||busy} key={ext}
     onClick={()=>void download(ext)}>{[text[0],"Excel (.xlsx)","CSV"][i]}</button>)}
   <label>{text[1]} <select disabled={busy} value={separator} onChange={event=>{
     setSeparator(event.target.value);
     try{localStorage.setItem(storageKey,event.target.value);}catch{/* Session only. */}
   }}><option value="semicolon">{text[2]} (1,50)</option><option value="comma">{text[3]} (1.50)</option></select></label>
   {busy&&<button type="button" onClick={()=>controller.current?.abort()}>{text[5]}</button>}
   {error&&<span role="alert">{text[4]}</span>}
 </div>;
}

function regionalChoice(){
 try{
   const choice=localStorage.getItem(storageKey);
   if(choice==="comma"||choice==="semicolon")return choice;
 }catch{/* Private browsing. */}
 return new Intl.NumberFormat(navigator.language).format(1.5).includes(",")?"semicolon":"comma";
}
function subscribe(update:()=>void){
 window.addEventListener("storage",update);
 return ()=>window.removeEventListener("storage",update);
}

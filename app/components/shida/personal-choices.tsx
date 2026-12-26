"use client";
import {useEffect,useRef,useState} from "react";
import {groups,readChoices} from "../../lib/personal-communication";
import {mySpaceCopy} from "../../lib/my-space-refinement-copy";
import {spaceSettingsCopy} from "../../lib/space-settings-copy";
import {securityText} from "../../lib/account-security-copy";

const configured={
 fr:"Seules les alertes choisies sont envoyées à votre e-mail vérifié. Les alertes de sécurité restent séparées.",
 en:"Only selected activity alerts go to your verified email. Security alerts stay separate.",
 ln:"Mayebisi oyo oponi nde ekokóma na e-mail oyo endimami. Mayebisi ya bokengi etikali ndenge ezalaki.",
 sw:"Arifa ulizochagua pekee ndizo zitatumwa kwa barua pepe yako iliyothibitishwa. Arifa za usalama zinabaki tofauti.",
};
const labels={
 fr:["E-mail et offres SHIDA","Offres dans ma boîte SHIDA uniquement","Recevoir les offres","Retirer mon accord","Préférences e-mail","Vérifiez votre e-mail de connexion pour choisir les catégories.","Enregistrer mon accord","Retirer mon accord","Ces choix ne changent pas les alertes de sécurité. L’envoi par e-mail n’est pas encore actif."],
 en:["Email and SHIDA offers","Offers in my SHIDA inbox only","Receive offers","Withdraw consent","Email preferences","Verify your sign-in email to choose categories.","Opt in","Opt out","These choices do not affect security alerts. Email delivery is not yet active."],
 ln:["E-mail mpe ba offres SHIDA","Ba offres kaka na boîte na ngai ya SHIDA","Kozwa ba offres","Kolongola ndingisa","Maponi ya e-mail","Ndima e-mail ya bokɔti mpo na kopona biteni.","Kopesa ndingisa","Kolongola ndingisa","Maponi oyo ebongoli mayebisi ya bokengi te. Kotinda e-mail ebandi naino te."],
 sw:["Barua pepe na ofa za SHIDA","Ofa katika kikasha changu cha SHIDA pekee","Pokea ofa","Ondoa idhini","Mapendeleo ya barua pepe","Thibitisha barua pepe ya kuingia ili uchague aina.","Kubali","Ondoa idhini","Chaguo hizi hazibadili arifa za usalama. Utumaji wa barua pepe bado haujaanza."],
};
const categories={
 fr:["Commandes","Achats","Rendez-vous","Services","Devis","Candidatures","Entretiens","Meda","Paiements","Reçus","Rapports","Avis","Messages","Malewa"],
 en:["Orders","Purchases","Appointments","Services","Quotes","Applications","Interviews","Meda","Payments","Receipts","Reports","Advice","Messages","Malewa"],
 ln:["Bakomande","Biloko nasombi","Bakutani","Misala","Devis","Ba candidatures","Masolo ya mosala","Meda","Bafutami","Ba reçus","Balapolo","Makanisi","Bansango","Malewa"],
 sw:["Maagizo","Manunuzi","Miadi","Huduma","Makadirio","Maombi","Mahojiano","Meda","Malipo","Risiti","Ripoti","Maoni","Ujumbe","Malewa"],
};
const base="/api/shida/personal/notifications/communication/preferences/";
type Props={binding:string;locale:keyof typeof labels};
export function PersonalChoices({binding,locale}:Props){
 const [open,setOpen]=useState(false);
 const t=labels[locale];
 return <details className="personal-choices" onToggle={e=>setOpen(e.currentTarget.open)}>
   <summary>{t[0]}</summary>
   {open&&<Editor key={binding} binding={binding} locale={locale}/>}
 </details>;
}
function Editor({binding,locale}:Props){
 const t=labels[locale],common=spaceSettingsCopy[locale];
 const [state,set]=useState<ReturnType<typeof readChoices>>(),[attempt,reload]=useState(0);
 const [failed,fail]=useState(false),[busy,wait]=useState(false),[saved,confirm]=useState(false);
 const [index,select]=useState(0);
 const operation=useRef<AbortController|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  operation.current=controller;
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]);
  void fetch(base,{cache:"no-store",headers:{"x-shida-session":binding},signal}).then(async r=>{
   if(!r.ok)throw Error();
   const next=readChoices(await r.json());
   if(!controller.signal.aborted)set(next);
  }).catch(()=>{if(!controller.signal.aborted){fail(true);confirm(false);}});
  return ()=>{controller.abort();operation.current?.abort();};
 },[binding,attempt]);
 async function save(kind:"offers"|"email",payload:object){
  if(!state||busy||!operation.current||operation.current.signal.aborted)return;
  operation.current.abort();
  const controller=operation.current=new AbortController();
  wait(true);confirm(false);
  try{
   const result=await fetch(base+kind+"/",{method:"PUT",cache:"no-store",redirect:"error",
    signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]),
    headers:{"content-type":"application/json","x-shida-session":binding},body:JSON.stringify(payload)});
   if(!result.ok||(await result.json()).saved!==true)throw Error();
   if(!controller.signal.aborted){confirm(true);reload(x=>x+1);}
  }catch{if(!controller.signal.aborted)fail(true);}
  finally{if(!controller.signal.aborted){set(undefined);wait(false);}}
 }
 if(failed)return <p role="alert">{common.error} <button type="button" onClick={()=>{fail(false);reload(x=>x+1);}}>{mySpaceCopy[locale].retry}</button></p>;
 if(!state)return <p role="status">{securityText(locale,"loading")}</p>;
 const category=groups[index],email=state.preferences.find(row=>row.category===category),offer=state.marketing;
 return <fieldset disabled={busy}>
  <legend>{t[1]}</legend>
  <button type="button" onClick={()=>void save("offers",{...offer,enabled:!offer.enabled})}>{t[offer.enabled?3:2]}</button>
  {state.email_available&&<p>{state.email_delivery_configured?configured[locale]:t[8]}</p>}
  {state.email_available?<><label>{t[4]}<select value={index} onChange={event=>{select(Number(event.target.value));confirm(false);}}>
    {categories[locale].map((label,i)=><option value={i} key={groups[i]}>{label}</option>)}
   </select></label>
   <button type="button" onClick={()=>void save("email",{category,revision:email?.revision??0,enabled:!email?.enabled,generation:state.generation})}>{t[email?.enabled?7:6]}</button>
  </>:<p>{t[5]}</p>}
  {saved&&<p role="status">{common.saved}</p>}
 </fieldset>;
}

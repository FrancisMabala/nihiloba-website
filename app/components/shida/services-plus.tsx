"use client";
import {connectedBusinessCopy} from "../../lib/connected-business-copy";
import {providerCopy,type ProviderLocale,type ProviderView} from "../../lib/services-provider-copy";
import {SellerWorkspaceIcon} from "./services-workspace-icon";
import "./services-plus.css";

export const plusCopy={
 fr:{plus:"Plus",profile:"Ma page professionnelle",preferences:"Mes préférences",management:"Gestion",documents:"Modèles et documents",clients:"Clients",public:"Page publique",private:"Page privée",publish:"Publiez un service dans Mes services pour rendre votre page publique.",work:"Demandes et missions",hints:["Profil et avis","Catalogue, tarifs et publication","Devis, rendez-vous et suivi","Opportunités et propositions","Devis, factures et apparence","Encaissements et dépenses","Activité et exports","Lieux, horaires et options"]},
 en:{plus:"More",profile:"My professional page",preferences:"My preferences",management:"Management",documents:"Templates and documents",clients:"Clients",public:"Public page",private:"Private page",publish:"Publish a service in My services to make your page public.",work:"Requests and jobs",hints:["Profile and reviews","Catalogue, prices and publishing","Quotes, bookings and follow-up","Opportunities and proposals","Quotes, bills and appearance","Receipts and expenses","Activity and exports","Locations, hours and options"]},
 ln:{plus:"Mosusu",profile:"Lokasa ya mosala na ngai",preferences:"Baponami na ngai",management:"Boyangeli",documents:"Modèles mpe mikanda",clients:"Bakiliya",public:"Lokasa ya bato nyonso",private:"Lokasa ya sekele",publish:"Bimisá mosala moko na Misala na ngai mpo bato bámona lokasa na yo.",work:"Masengi mpe misala",hints:["Profil mpe makanisi","Misala mpe ntalo","Devis, rendez-vous mpe bolandi","Mabaku mpe makanisi","Devis, bafaktire mpe lolenge","Mbongo ekɔti mpe ebimi","Mosala mpe kobimisa","Bisika, bangonga mpe baponami"]},
 sw:{plus:"Zaidi",profile:"Ukurasa wangu wa kazi",preferences:"Mapendeleo yangu",management:"Usimamizi",documents:"Violezo na hati",clients:"Wateja",public:"Ukurasa wa umma",private:"Ukurasa binafsi",publish:"Chapisha huduma katika Huduma zangu ili ukurasa wako uonekane.",work:"Maombi na kazi",hints:["Wasifu na maoni","Huduma, bei na uchapishaji","Makadirio, miadi na ufuatiliaji","Fursa na mapendekezo","Makadirio, ankara na mwonekano","Mapato na matumizi","Shughuli na upakuaji","Maeneo, saa na chaguo"]}
};
export function ServicesPlus({locale,items,onNavigate,reports}:{locale:ProviderLocale;items:ProviderView[];onNavigate:(key:ProviderView)=>void;reports:boolean}){
 const c=plusCopy[locale],t=providerCopy[locale],bc=connectedBusinessCopy[locale];
 const groups=[
  [bc.activity,[["profile",c.profile,"profile"],["services",t.services,"catalog"],["work",c.work,"work"],["available",bc.find,"work"]]],
  [c.management,[["templates",c.documents,"document"],["finance",t.finance,"finance"],["reports",t.reports,"reports"],["activity",c.preferences,"settings"]]]
 ] as const;
 return <div className="svc-plus">{groups.map(([label,rows],group)=>{
  const allowed=rows.filter(([key])=>key==="reports"?reports&&items.includes("finance"):items.includes(key));
  return !!allowed.length&&<section key={label}><h2>{label}</h2>{allowed.map(row=>{
   const [key,title,icon]=row;
   return <button type="button" key={key} onClick={()=>onNavigate(key)}><span><SellerWorkspaceIcon name={icon}/></span>
    <strong>{title}</strong><small>{c.hints[group*4+rows.findIndex(entry=>entry[0]===key)]}</small></button>;
  })}</section>;
 })}</div>;
}

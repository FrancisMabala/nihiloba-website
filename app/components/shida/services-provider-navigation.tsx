"use client";
import {SellerWorkspaceNavigation,type SellerNavigationItem} from "./seller-workspace";
import {ManagementMobileNavigation} from "./management-mobile-navigation";
import {providerCopy,type ProviderLocale,type ProviderView} from "../../lib/services-provider-copy";
import {plusCopy} from "./services-plus";

export function ServicesProviderNavigation({locale,items,current,onNavigate,counterShortcut=true}:{locale:ProviderLocale;items:ProviderView[];current:ProviderView;counterShortcut?:boolean;onNavigate:(view:ProviderView)=>void|boolean|Promise<void|boolean>}){
 const t=providerCopy[locale],c=plusCopy[locale];
 const destinations:SellerNavigationItem[]=[
  {key:"overview",icon:"overview",label:t.overview},
  {key:"calendar",icon:"calendar",label:t.calendar},
  {key:"counter",icon:"finance",label:t.counter},
  {key:"work",icon:"work",label:c.clients},
  {key:"plus",icon:"plus",label:c.plus}
 ].filter(item=>item.key==="plus"||items.includes(item.key as ProviderView)&&(item.key!=="counter"||counterShortcut)) as SellerNavigationItem[];
 const short={fr:["Accueil","Agenda","Caisse"],en:["Today","Plan","Till"],ln:["Lelo","Manáka","Kɛsi"],sw:["Leo","Ratiba","Kasha"]}[locale];
 const mobile=destinations.map(item=>({...item,shortLabel:short[["overview","calendar","counter"].indexOf(item.key)]}));
 const active=destinations.some(item=>item.key===current)?current:"plus";
 const choose=(key:string)=>onNavigate(key as ProviderView);
 return <><div className="management-desktop-navigation"><SellerWorkspaceNavigation label={t.navigation} items={destinations} current={active} onNavigate={choose}/></div>
 <ManagementMobileNavigation variant="services" locale={locale} items={mobile} primary={destinations.map(item=>item.key)} current={active} onNavigate={choose}/></>;
}

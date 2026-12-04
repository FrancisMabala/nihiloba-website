"use client";
import {BusinessFullscreen} from "./connected-business-workspace";
import {SellerWorkspaceIcon} from "./services-workspace-icon";
import type {ReactNode} from "react";
import {leaveWork} from "../../lib/restaurant-work";
import {servicesMobileCopy} from "../../lib/services-mobile-copy";
import {ManagementMobileNavigation} from "./management-mobile-navigation";
import {providerCopy,type ProviderLocale,type ProviderView} from "../../lib/services-provider-copy";
import {connectedBusinessCopy} from '../../lib/connected-business-copy';
import {SellerWorkspaceNavigation,type SellerNavigationItem} from './seller-workspace';
export function ServicesProviderNavigation({locale,items,current,onNavigate,identity,counterShortcut=true}:{identity?:ReactNode;locale:ProviderLocale;items:ProviderView[];current:ProviderView;counterShortcut?:boolean;onNavigate:(view:ProviderView)=>void|boolean|Promise<void|boolean>}){
 const t=providerCopy[locale],c=connectedBusinessCopy[locale];
 const keys:ProviderView[]=['overview','work','calendar','available','services','counter','finance','activity'];
 const mapped=current==='proposals'?'available':['templates','reports','documents'].includes(current)?'finance':current;
 const icon:Record<string,SellerNavigationItem['icon']>={overview:'overview',work:'work',calendar:'calendar',available:'work',services:'catalog',counter:'finance',finance:'reports',activity:'profile'};
 const visible=keys.filter(key=>(key!=="counter"||counterShortcut)&&(items.includes(key)||key==='finance'&&items.includes('templates')));
 const destinations=visible.map(key=>({key,label:key==='available'?c.find:key==='activity'?c.activity:t[key as keyof typeof t],icon:icon[key]}));
 const choose=(key:string)=>onNavigate((key==='finance'&&!items.includes('finance')?'templates':key) as ProviderView);
 return <><div className="management-desktop-navigation"><SellerWorkspaceNavigation label={t.navigation} items={destinations} current={mapped} onNavigate={choose}/>{["calendar","available","proposals"].includes(current)&&<div className="svc-work-desktop-options"><BusinessFullscreen locale={locale} menu/></div>}</div><ManagementMobileNavigation variant="services" identity={identity} locale={locale} items={destinations.filter(item=>item.key!=="activity")} primary={['overview','work','calendar']} current={mapped} onNavigate={choose} extra={<button type="button" className="svc-return-space" onClick={async()=>{if(!await leaveWork())return;window.location.assign(`${locale==="en"?"":"/"+locale}/shida/space`);}}><SellerWorkspaceIcon name="profile"/>{servicesMobileCopy(locale).back}<svg className="management-nav-chevron" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>}/></>;
}

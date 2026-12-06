"use client";

import {ShopIcon} from "./wenze-shop-icons";
import {servicesCatalogListCopy} from "../../lib/services-catalog-list-copy";
import {ManagementContextMenu} from "./management-dashboard-controls";

type Locale=keyof typeof servicesCatalogListCopy;

export function ServicesCatalogOptions({locale,name,publicHref,onShare,onPublication}:{locale:Locale;name:string;publicHref?:string;onShare?:()=>void;onPublication:()=>void}){
 const copy=servicesCatalogListCopy[locale];
 return <ManagementContextMenu label={copy.options} name={name} closeLabel={copy.close} className="svc-service-actions" actionsClassName="svc-service-menu">
   {publicHref&&<a href={publicHref}><ShopIcon name="eye"/>{copy.publicPage}</a>}
   {onShare&&<button type="button" onClick={onShare}><ShopIcon name="share"/>{copy.share}</button>}
   <button type="button" onClick={onPublication}><ShopIcon name="settings"/>{copy.publication}</button>
 </ManagementContextMenu>;
}

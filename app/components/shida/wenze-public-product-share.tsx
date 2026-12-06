"use client";

import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import {WenzeShareAction} from "./wenze-share-action";

export function WenzePublicProductShare({locale,title}:{locale:Locale;title:string}){
  return <div className="wzp-product-share"><WenzeShareAction locale={locale} title={title} url={()=>location.href} iconOnly/></div>;
}

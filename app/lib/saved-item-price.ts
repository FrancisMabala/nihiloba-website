import type {MarketplaceLocale} from '../components/shida/marketplace-account-copy';

export function savedItemPrice(price:string|null|undefined,currency:string|null|undefined,locale:MarketplaceLocale){
 if(!price||!currency||!/^\d+(?:\.\d+)?$/.test(price))return null;
 const amount=Number(price);if(!Number.isFinite(amount))return null;
 const decimalPlaces=Number.isInteger(amount)?0:Math.min(20,price.split('.')[1]?.length??0);
 try{return new Intl.NumberFormat(locale==='ln'?'fr':locale,{style:'currency',currency,minimumFractionDigits:0,maximumFractionDigits:decimalPlaces}).format(amount);}
 catch{return null;}
}

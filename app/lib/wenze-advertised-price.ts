import type {WenzeProduct} from '../types/shida-public';

export function advertisedPriceCapability(product:Pick<WenzeProduct,'store'|'price_negotiable'|'advertised_price_checkout_available'|'price'|'currency'>){
 const individual=product.store?.selling_mode==='individual';
 const flag=individual?product.advertised_price_checkout_available:undefined;
 const validPrice=Boolean(product.price&&/^\d+(?:\.\d+)?$/.test(product.price.trim()));
 const supportedCurrency=Boolean(product.currency&&['CDF','USD'].includes(product.currency.toUpperCase()));
 const canBuy=validPrice&&supportedCurrency&&flag!==false&&(!product.price_negotiable||flag===true);
 return {
  canBuy,
  variantCanBuy:flag===undefined?validPrice:canBuy,
  explicitlyUnavailable:flag===false,
 };
}

import {medaCopy,type MedaLocale} from '../../lib/meda-copy';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {luggageGoods,luggageHandovers,medaLuggageCopy} from '../../lib/meda-luggage-copy';
import type {MedaDetails} from './meda-listing-form';

export function MedaLuggageFacts({details,locale}:{details:MedaDetails;locale:MedaLocale}){
 const t=medaCopy[locale],c=medaIntentionCopy[locale],l=medaLuggageCopy[locale];
 const goods=luggageGoods.filter(kind=>details.accepted_objects?.includes(kind)).map(kind=>kind==='other'?details.other_goods||c.other:l[kind]);
 const handovers=luggageHandovers.filter(mode=>details.handover_modes?.includes(mode)).map(mode=>l[mode]);
 const dimensions=([['length_cm',c.length],['width_cm',c.width],['height_cm',c.height]] as const).flatMap(([key,label])=>{
  const value=details.size_dimensions?.[key];
  return value==null?[]:[`${label} ${Number(value).toLocaleString(locale)}`];
 });
 const pricing=details.pricing_mode==='paid'?l.paid:details.pricing_mode==='free'?c.free:t.negotiable;
 const timing=details.payment_timing==='handover'?l.handoverPayment:details.payment_timing==='destination'?l.destinationPayment:l.agreePayment;
 return <>
  <dt>{l.pricing}</dt><dd>{pricing}</dd>
  {goods.length>0&&<><dt>{c.accepted}</dt><dd>{goods.join(' · ')}</dd></>}
  {dimensions.length>0&&<><dt>{c.sizeLimits}</dt><dd>{dimensions.join(' · ')}</dd></>}
  {details.restrictions&&<><dt>{c.restrictions}</dt><dd>{details.restrictions}</dd></>}
  {details.conditions&&<><dt>{l.conditions}</dt><dd>{details.conditions}</dd></>}
  {details.pricing_mode!=='free'&&Boolean(details.payment_methods?.length)&&<><dt>{c.payments}</dt><dd>{details.payment_methods?.map(kind=>c[kind as keyof typeof c]).join(' · ')}</dd></>}
  {details.pricing_mode!=='free'&&details.payment_timing&&<><dt>{c.timing}</dt><dd>{timing}</dd></>}
  {handovers.length>0&&<><dt>{l.handover}</dt><dd>{handovers.join(' · ')}</dd></>}
  {details.luggage_handover_local&&<><dt>{l.deadline}</dt><dd>{details.luggage_handover_local.replace('T',' ')} · {details.timezone}</dd></>}
 </>;
}

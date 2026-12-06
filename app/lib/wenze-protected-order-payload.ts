const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const text=(value:unknown):value is string=>typeof value==='string';
const optionalText=(value:unknown)=>value==null||text(value);
const texts=(value:unknown):value is string[]=>Array.isArray(value)&&value.every(text);
const timeline=(value:unknown)=>record(value)&&text(value.current)&&texts(value.steps);
const item=(value:unknown):value is Record<string,unknown>=>record(value)&&text(value.name)&&optionalText(value.variant)
 &&typeof value.quantity==='number'&&Number.isSafeInteger(value.quantity)&&value.quantity>0;

function common(value:Record<string,unknown>){
 const {delivery_details:delivery,estimates}=value;
 return (delivery==null||record(delivery)&&Object.values(delivery).every(optionalText))
  &&(estimates==null||record(estimates)&&optionalText(estimates.preparation)&&optionalText(estimates.delivery))
  &&optionalText(value.delivery_fee)&&optionalText(value.delivery_fee_status)
  &&optionalText(value.fulfillment_method)&&optionalText(value.payment_method)
  &&(value.payment_status==null||['pending','confirmed','cancelled','unrecorded'].includes(String(value.payment_status)));
}

export function hasProtectedBuyerOrderPayload(value:unknown,reference:string){
 return record(value)&&value.reference===reference&&(value.store_name===null||text(value.store_name))&&timeline(value.timeline)
  &&Array.isArray(value.items)&&value.items.every(item)
  &&(value.total===null||text(value.total))&&optionalText(value.currency)&&optionalText(value.created_at)&&common(value);
}

export function hasScopedSellerOrderPayload(value:unknown){
 return record(value)&&text(value.bucket)&&text(value.status_label)&&text(value.source)
  &&optionalText(value.total)&&optionalText(value.currency)&&optionalText(value.created_at)&&optionalText(value.updated_at)
  &&(value.payment_verified==null||typeof value.payment_verified==='boolean')&&optionalText(value.recorded_payment)
  &&texts(value.allowed_actions)&&(!value.allowed_actions.length||text(value.action_revision)&&!!value.action_revision)
  &&Array.isArray(value.items)&&value.items.every(line=>item(line)&&optionalText(line.unit_price)&&optionalText(line.line_total))
  &&(value.timeline==null||timeline(value.timeline))&&common(value);
}

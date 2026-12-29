// Only a Personal account may turn off the extra prompt. This text is versioned by the API.
export const guardianWarning = "Toute personne ayant accès à votre compte SHIDA pourra consulter les informations scolaires et personnelles de vos enfants. Nous vous recommandons de conserver cette protection activée.";
export const idleOptions = [15,30,60,120];
export const relationships = ["confirm","decline","dispute","revoke"] as const;
export type Relationship = typeof relationships[number];
export type Access = {state:"locked"|"enroll"|"expired"} | {state:"protection_off"} |
  {state:"unlocked";expires_at:string;idle_minutes:number};
export function record(value:unknown):value is Record<string,unknown>{
  return !!value && typeof value==="object" && !Array.isArray(value);
}
export function accessStatus(value:unknown):Access {
  if(record(value)){
    const state=value.state;
    if(state==="locked"||state==="enroll"||state==="expired"||state==="protection_off")return {state};
    if(state==="unlocked" && typeof value.expires_at==="string" && Number.isFinite(Date.parse(value.expires_at))
      && typeof value.idle_minutes==="number" && idleOptions.includes(value.idle_minutes))
      return {state,expires_at:value.expires_at,idle_minutes:value.idle_minutes};
  }
  throw Error("Invalid status");
}
export function reference(value:unknown):value is string {
  return typeof value==="string" && /^SEC_[A-Za-z0-9_-]{1,60}$/.test(value);
}
export function assertionOptions(value:unknown) {
  if(!record(value)||!reference(value.reference)||!record(value.options))throw Error("Invalid challenge");
  const {challenge,rpId,userVerification,allowCredentials}=value.options;
  if(rpId!=="nihiloba.com"||userVerification!=="required"||typeof challenge!=="string"||
    !/^[A-Za-z0-9_-]{22,256}$/.test(challenge)||!Array.isArray(allowCredentials)||!allowCredentials.length)
    throw Error("Invalid challenge");
  return {reference:value.reference,options:{challenge,rpId,userVerification,timeout:60000,
    allowCredentials:allowCredentials.map(item=>{
      if(!record(item)||item.type!=="public-key"||typeof item.id!=="string"||!/^[A-Za-z0-9_-]{1,2048}$/.test(item.id))
        throw Error("Invalid credential");
      return {type:"public-key" as const,id:item.id};
    })}};
}

function label(value:unknown,max=256){
  if(typeof value!=="string"||!value.trim()||value.length>max)throw Error("Invalid text");
  return value;
}
function list(value:unknown,max:number):unknown[]{
  if(!Array.isArray(value)||value.length>max)throw Error("Invalid list");
  return value;
}
export function linkRef(value:unknown):value is string {
  return typeof value==="string" && /^SGL_[A-Za-z0-9_-]{1,76}$/.test(value);
}
export function familyLinks(value:unknown){
  if(!record(value))throw Error();
  return list(value.links,100).map(row=>{
    if(!record(row)||!linkRef(row.link_ref)||typeof row.revision!=="number"||
      !Number.isSafeInteger(row.revision)||row.revision<1)throw Error();
    const status=row.status;
    if(status!=="verified"&&status!=="invited"&&status!=="disputed")throw Error();
    return {link_ref:row.link_ref,school_name:label(row.school_name),revision:row.revision,
      status,child_name:status==="verified"?label(row.child_name,320):null};
  });
}
export function familyRequests(value:unknown){
  if(!record(value))throw Error();
  return list(value.requests,50).map(row=>{
    if(!record(row)||typeof row.request_ref!=="string"||!/^PSR_[A-Za-z0-9_-]{1,76}$/.test(row.request_ref)||
       (row.status!=="open"&&row.status!=="answered"&&row.status!=="closed"))throw Error();
    return {request_ref:row.request_ref,child_name:label(row.child_name,320),school_name:label(row.school_name),
      status:row.status,messages:list(row.messages,100).map(message=>{
        if(!record(message)||(message.from!=="guardian"&&message.from!=="school"))throw Error();
        return {from:message.from,body:label(message.body,4000)};
      })};
  });
}

export const paymentStates=["recorded_by_school","pending_verification","rejected","refunded","reversed"] as const;
export type PaymentState=typeof paymentStates[number];
function amount(value:unknown,currency:unknown) {
  if(typeof value!=="number"||!Number.isSafeInteger(value)||(currency!=="CDF"&&currency!=="USD"))throw Error();
  return {minor:value,currency};
}
export function familySummary(value:unknown){
  if(!record(value)||typeof value.page!=="number"||!Number.isSafeInteger(value.page)||value.page<1||
    value.page>10000||typeof value.has_next!=="boolean")throw Error();
  return {page:value.page,has_next:value.has_next,balances:list(value.balances,200).map(row=>{
    if(!record(row))throw Error();
    return {year:label(row.year_name),...amount(row.remaining_minor,row.currency)};
  }),payments:list(value.payments,5).map(row=>{
    if(!record(row)||!paymentStates.some(state=>state===row.status))throw Error();
    return {receipt:row.receipt_number===null?null:label(row.receipt_number),status:row.status as PaymentState,
      ...amount(row.child_amount_minor,row.currency)};
  })};
}

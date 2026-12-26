export const groups=["orders","purchases","appointments","services","quotes","applications","interviews",
 "meda","payments","receipts","reports","advice","messages","malewa"] as const;
type Group=typeof groups[number];
type Row={enabled:boolean;revision:number};
type Email=Row&{category:Group};
type Offers=Row&{policy:"inbox-offers-v1"};
type Choices={synthetic:false;email_available:boolean;email_delivery_configured?:true;generation:string|null;marketing:Offers;preferences:Email[]};

function row(raw:unknown):Row{
 if(!raw||typeof raw!=="object")throw Error();
 const {enabled,revision}=raw as Row;
 if(typeof enabled!=="boolean"||!Number.isSafeInteger(revision)||revision<0||revision>=2147483647)throw Error();
 return {enabled,revision};
}
function email(raw:Email):Email{
 const item=row(raw);
 if(!groups.includes(raw.category))throw Error();
 return {...item,category:raw.category};
}
function offers(raw:Offers):Offers{
 const item=row(raw);
 if(raw.policy!=="inbox-offers-v1")throw Error();
 return {...item,policy:raw.policy};
}
function version(value:unknown){
 if(typeof value!=="string"||!/^[a-f0-9]{64}$/.test(value))throw Error();
 return value;
}
export function readChoices(raw:unknown):Choices{
 const data=raw as Choices&{synthetic:boolean};
 if(data.synthetic!==false||typeof data.email_available!=="boolean"||!Array.isArray(data.preferences)||
   data.preferences.length>groups.length||(!data.email_available&&data.generation!==null))throw Error();
 const preferences=data.preferences.map(email);
 if(new Set(preferences.map(x=>x.category)).size!==preferences.length)throw Error();
 return {synthetic:false,email_available:data.email_available,generation:data.email_available?version(data.generation):null,
   ...(data.email_available&&data.email_delivery_configured===true?{email_delivery_configured:true as const}:{}),
   preferences,marketing:offers(data.marketing)};
}
export function editChoice(path:string,raw:unknown){
 const data=raw as Email&Offers&{generation:string};
 const edit=path==="communication/preferences/email"?{...email(data),generation:version(data.generation)}:offers(data);
 if(Object.keys(raw as object).length!==Object.keys(edit).length)throw Error();
 return edit;
}

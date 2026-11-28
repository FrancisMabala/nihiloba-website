import {DashboardApiError} from '../../lib/wenze-seller-api';
import type {WenzeLocale} from '../../lib/wenze-copy';

export async function requestConversation(binding:string,locale:WenzeLocale,path:string,query:Record<string,string>={},body?:object,signal?:AbortSignal):Promise<unknown>{
 const params=new URLSearchParams({...query,language:locale});
 const response=await fetch('/api/shida/personal/wenze-conversations/'+(path?path+'/':'')+'?'+params,{
  method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',signal:signal??AbortSignal.timeout(15000),
  headers:{Accept:'application/json','X-Shida-Session':binding,...(body?{'Content-Type':'application/json'}:{})},
  ...(body?{body:JSON.stringify(body)}:{}),
 });
 const value:unknown=await response.json().catch(()=>null);
 if(!response.ok)throw new DashboardApiError('conversation',response.status);
 return value;
}

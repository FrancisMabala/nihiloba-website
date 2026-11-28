import type {WenzeLocale} from '../../lib/wenze-copy';
import {DashboardApiError} from '../../lib/wenze-seller-api';

export async function requestBuyerProposal(binding:string,path:string,init:RequestInit={}):Promise<unknown>{
 const [pathname,query]=path.split('?');
 const headers=new Headers(init.headers);
 headers.set('X-Shida-Session',binding);
 headers.set('Accept','application/json');
 if(init.body)headers.set('Content-Type','application/json');
 const response=await fetch(`/api/shida/personal/wenze-buyer/proposals${pathname?'/'+pathname:''}/${query?'?'+query:''}`,{
  ...init,headers,credentials:'same-origin',cache:'no-store',signal:init.signal??AbortSignal.timeout(15000),
 });
 const value:unknown=await response.json().catch(()=>null);
 if(!response.ok){
  const detail=value&&typeof value==='object'&&'detail' in value&&typeof value.detail==='string'?value.detail:undefined;
  throw new DashboardApiError('proposal',response.status,detail);
 }
 return value;
}

export function proposalDetailQuery(locale:WenzeLocale,before?:number){
 const query=new URLSearchParams({language:locale});
 if(before)query.set('before_revision',String(before));
 return query.toString();
}

export function proposalCommand(body:object,key?:string):RequestInit{
 return {method:'POST',body:JSON.stringify(body),...(key?{headers:{'Idempotency-Key':key}}:{})};
}
export function proposalErrorCode(error:unknown){
 if(!(error instanceof DashboardApiError))return '';
 if([401,403,404].includes(error.status))return 'wenze_unavailable';
 if(error.status===422)return 'validation_error';
 return error.detail??'';
}

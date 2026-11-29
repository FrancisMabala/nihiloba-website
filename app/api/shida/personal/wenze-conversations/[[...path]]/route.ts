import {cookies} from 'next/headers';
import {conversationRouteAllowed,conversationWhatsAppUrl,isConversationDetail} from '../../../../../lib/wenze-conversation';
import {personalRequestOrigin} from '../../../../../lib/personal-request-origin';
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding,clearEmploymentToken} from '../../../employment/route-utils';
export const dynamic='force-dynamic';
const fail=(status:number,detail='wenze_conversation_unavailable')=>Response.json({detail},{status,headers:PRIVATE_HEADERS});
const errors=new Set(['wenze_conversation_unavailable','wenze_conversation_closed','wenze_idempotency_conflict','wenze_conversation_invalid']);
const handoffErrors=new Set(['personal_account_required','wenze_whatsapp_unavailable','rate_limit_exceeded']);
async function hasEmptyHandoffBody(request:Request){
 // Next can represent a bodyless POST as an empty stream. Reject the first byte.
 if(!request.body)return !request.signal.aborted;
 if(request.bodyUsed||request.body.locked)return false;
 const reader=request.body.getReader();
 const signal=AbortSignal.any([request.signal,AbortSignal.timeout(12000)]);
 const cancel=()=>{void reader.cancel().catch(()=>{});};
 signal.addEventListener('abort',cancel,{once:true});
 try{
  if(signal.aborted){cancel();return false;}
  while(!signal.aborted){
   const {done,value}=await reader.read();
   if(done)return !signal.aborted;
   if(value.byteLength){cancel();return false;}
  }
  return false;
 }catch{return false;}
 finally{signal.removeEventListener('abort',cancel);reader.releaseLock();}
}
async function handle(request:Request,context:{params:Promise<{path?:string[]}>}){
 const path=((await context.params).path??[]).join('/');
 const query=new URL(request.url).searchParams;
 if(!conversationRouteAllowed(path,request.method,query))return fail(404);
 if(request.headers.get('sec-fetch-site')==='cross-site')return fail(403);
 const origin=personalRequestOrigin(request);if(request.method!=='GET'&&!origin)return fail(403);
 const token=(await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
 if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('X-Shida-Session')!==personalSessionBinding(token))return fail(401);
 const handoff=path.endsWith('/whatsapp');
 const paymentEvents=query.get('include_payment_events')==='true';
 let body:string|undefined;
 if(handoff){
  if(!await hasEmptyHandoffBody(request))return fail(422);
 }else if(request.method!=='GET'){
  if(!request.headers.get('content-type')?.startsWith('application/json'))return fail(415);
  const reader=request.body?.getReader(),chunks:Uint8Array[]=[];let size=0;
  if(reader)for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>16384){await reader.cancel();return fail(413);}chunks.push(chunk.value);}
  body=Buffer.concat(chunks).toString('utf8');try{const value=JSON.parse(body);if(!value||typeof value!=='object'||Array.isArray(value))return fail(422);}catch{return fail(422);}
 }
 try{
  const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');if(base.protocol!=='https:'||base.username||base.password)return fail(503);
  const timeout=AbortSignal.timeout(12000);
  const signal=paymentEvents?AbortSignal.any([request.signal,timeout]):timeout;
  const response=await fetch(new URL(`/api/dashboard/personal/wenze-conversations${path?'/'+path:''}${query.size?'?'+query.toString():''}`,base.origin),{method:request.method,headers:{Accept:'application/json',Cookie:`shida_dashboard_session=${token}`,...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{})},body,cache:'no-store',redirect:'manual',signal});
  if(response.status===401)await clearEmploymentToken();
  if(!response.ok){
   const value=await response.json().catch(()=>null);
   const detail=typeof value?.detail==='string'&&(errors.has(value.detail)||handoff&&handoffErrors.has(value.detail))?value.detail:undefined;
   return fail(response.status>=400&&response.status<600?response.status:502,detail);
  }
  const value:unknown=await response.json();
  if(handoff&&(response.status!==200||!conversationWhatsAppUrl(value)))return fail(502);
  if(paymentEvents){
   const scope={thread:path,product:query.get('product_ref')??undefined};
   if(signal.aborted||response.status!==200
    ||!(isConversationDetail(value,{...scope,role:'buyer'},true)||isConversationDetail(value,{...scope,role:'seller'},true))
    ||value.next_cursor!==null&&value.next_cursor===query.get('before'))return fail(502);
  }
  return Response.json(value,{headers:PRIVATE_HEADERS,status:response.status});
 }catch{return fail(503);}
}
export const GET=handle,POST=handle;

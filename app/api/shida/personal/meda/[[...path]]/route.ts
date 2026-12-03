import {cookies} from 'next/headers';
import {personalRequestOrigin} from '../../../../../lib/personal-request-origin';
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding} from '../../../employment/route-utils';
export const dynamic='force-dynamic';
type Context={params:Promise<{path?:string[]}>};
const errors=new Set([
 'meda_contact','meda_expired','meda_stale','meda_closed','meda_invalid','meda_personal_required','meda_identity_required',
 'meda_photos_required','meda_photo_limit','meda_photo_too_large','meda_upload_failed',
 'meda_route_required','meda_title_required','meda_description_required','meda_sender_details_required',
 'meda_airport_details_required','meda_declaration_required','meda_container_terms_required',
 'meda_airport_time_ambiguous','meda_airport_time_nonexistent','meda_handover_before_departure','meda_capacity',
 'meda_transaction_unavailable','meda_transaction_state','meda_amendment_required','meda_inspection_required',
]);
async function handle(request:Request,context:Context){
 const path=((await context.params).path??[]).join('/'),url=new URL(request.url);
 const fail=(status:number,detail='meda_unavailable',rawRetryAfter:string|null=null)=>{
  const seconds=rawRetryAfter&&/^\d{1,6}$/.test(rawRetryAfter)?Number(rawRetryAfter):null;
  const retryAfter=seconds!==null&&seconds>0&&seconds<=86400?seconds:null;
  return Response.json({detail},{status,headers:{...PRIVATE_HEADERS,...(retryAfter!==null?{'Retry-After':String(retryAfter)}:{})}});
 };
 const read=request.method==='GET';
 const allowed=read?/^(identity|relay-preference|airports|discovery(?:\/MED_[A-Za-z0-9_-]{1,60})?|photos\/MPH_[A-Za-z0-9_-]{1,60}|listings(?:\/MED_[A-Za-z0-9_-]{1,60})?|enquiries(?:\/MEQ_[A-Za-z0-9_-]{1,60})?)$/:/^(identity|relay-preference|photos|reports\/(?:MED|MEQ)_[A-Za-z0-9_-]{1,60}|listings(?:\/MED_[A-Za-z0-9_-]{1,60}(?:\/(?:enquiries|proposals))?)?|enquiries\/MEQ_[A-Za-z0-9_-]{1,60}\/(messages|close|read|agreement|handover|proposal|transaction))$/;
 const initiation=request.method==='POST'&&/^listings\/MED_[A-Za-z0-9]{1,60}\/(questions|shipment-requests)$/.test(path);
 if(!allowed.test(path)&&!initiation)return fail(404);
 if([...url.searchParams.keys()].some(k=>!(read?['page','before','category','side','origin','destination','after','listing','status','member_preview','state']:[]).includes(k)||url.searchParams.getAll(k).length!==1)||url.search.length>700)return fail(422);
 if(url.searchParams.has('status')&&(path!=='listings'||!/^(draft|published|paused|expired|closed|withdrawn)$/.test(url.searchParams.get('status')??'')))return fail(422);
 if(url.searchParams.has('state')&&(path!=='enquiries'||!/^(activity|transaction)$/.test(url.searchParams.get('state')??'')))return fail(422);
 if(url.searchParams.has('member_preview')&&(!/^discovery\/MED_[A-Za-z0-9_-]{1,60}$/.test(path)||url.searchParams.get('member_preview')!=='1'))return fail(422);
 const origin=personalRequestOrigin(request);
 if(request.headers.get('sec-fetch-site')==='cross-site'||!read&&!origin)return fail(403);
 const token=(await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
 if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('x-shida-session')!==personalSessionBinding(token))return fail(401);
 let body:string|undefined;
 if(!read){
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail(415);
  const reader=request.body?.getReader(),chunks:Uint8Array[]=[];let size=0;
  if(reader)for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>(path==='photos'?7100000:24000)){await reader.cancel();return fail(413,path==='photos'?'meda_photo_too_large':undefined);}chunks.push(value);}
  body=Buffer.concat(chunks).toString();
  try{const value=JSON.parse(body);if(!value||typeof value!=='object'||Array.isArray(value))return fail(422);}catch{return fail(422);}
 }
 try{
  const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');
  if(base.protocol!=='https:'||base.username||base.password)return fail(503);
  const response=await fetch(new URL(`/api/dashboard/personal/meda/${path}${url.search}`,base.origin),{method:request.method,body,cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Cookie:`shida_dashboard_session=${token}`,Accept:'application/json',...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{})}});
  if(!response.ok){
   if(response.status===429)return fail(429,'meda_rate_limited',response.headers.get('retry-after'));
   const value=await response.json().catch(()=>null);
   const code=errors.has(value?.detail)?value.detail:'meda_unavailable';
   return fail(response.status>=400&&response.status<600?response.status:502,code,response.status===503?response.headers.get('retry-after'):null);
  }
  if(path.startsWith('photos/')&&read)return new Response(await response.arrayBuffer(),{headers:{...PRIVATE_HEADERS,'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff'}});
  return Response.json(await response.json(),{headers:PRIVATE_HEADERS});
 }catch{return fail(503);}
}
export const GET=handle;
export const POST=handle;

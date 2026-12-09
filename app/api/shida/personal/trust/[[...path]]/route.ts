import {cookies} from 'next/headers';
import {personalRequestOrigin} from '../../../../../lib/personal-request-origin';
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding} from '../../../employment/route-utils';

export const dynamic='force-dynamic';
type Context={params:Promise<{path?:string[]}>};
const activity=/^activities\/(wenze|meda|services|restaurant)\/[A-Za-z0-9_-]{1,100}\/review$/;
const withdraw=/^activities\/(wenze|meda|services|restaurant)\/[A-Za-z0-9_-]{1,100}\/review\/withdraw$/;
const completion=/^activities\/meda\/MEQ_[A-Za-z0-9_-]{1,100}\/completion$/;
const response=/^reviews\/[A-Za-z0-9_-]{1,100}\/response$/;
const report=/^reports(?:\/SCT_[A-Za-z0-9_-]{1,36})?$/;
const reportInformation=/^reports\/SCT_[A-Za-z0-9_-]{1,36}\/information$/;
const appeal=/^restrictions\/RST_[A-Za-z0-9_-]{1,36}\/appeal$/;
const block=/^blocks\/(wenze|meda|services|employment)\/[A-Za-z0-9_-]{1,100}$/;
const marketplaces=['wenze','meda','services','restaurant','employment'];
const reasons=['no_show','payment_missing','abusive_cancellation','unwanted_messages','harassment','fraud','payment_request','discrimination','abusive_conduct','off_platform_pressure','inappropriate','spam','safety','other','prohibited','misleading','dangerous','impersonation','inaccurate','privacy','suspicious_payment','not_as_described','item_not_received','transport_not_completed','service_not_completed','order_not_received'];
const medaTransactionReasons=['parcel_mismatch','prohibited_items','undeclared_items','missing_parcel','damaged_parcel','transport_delay','payment_dispute','cancellation_dispute'];
const validRef=(value:unknown)=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(value);
function validReportReason(value:Record<string,unknown>){
 if(value.marketplace==='employment')return ['publication','conversation','provider'].includes(String(value.target_type))&&
  ['fraud','payment_request','misleading','discrimination','abusive_conduct','other'].includes(String(value.reason));
 if(value.reason==='content_substitution'){
  return value.marketplace==='meda'&&value.target_type==='conversation'&&
   typeof value.target_ref==='string'&&/^MEQ_[A-Za-z0-9_-]{1,60}$/.test(value.target_ref);
 }
 return reasons.includes(String(value.reason))||
  (value.marketplace==='meda'&&value.target_type==='transaction'&&typeof value.target_ref==='string'&&
   /^MTX_[A-Za-z0-9_-]{1,60}$/.test(value.target_ref)&&medaTransactionReasons.includes(String(value.reason)));
}
function validBody(path:string,method:string,value:Record<string,unknown>){
 const keys=Object.keys(value);
 if(method==='DELETE')return keys.length===0;
 if(activity.test(path))return method==='PUT'&&keys.every(k=>['rating','criteria','comment','expected_revision'].includes(k))&&Number.isInteger(value.rating)&&Number(value.rating)>=1&&Number(value.rating)<=5&&
  (value.comment===undefined||(typeof value.comment==='string'&&value.comment.length<=(path.includes('/meda/')?500:1000)))&&
  (value.expected_revision===undefined||(Number.isInteger(value.expected_revision)&&Number(value.expected_revision)>=1))&&
  (value.criteria===undefined||typeof value.criteria==='object'&&value.criteria!==null&&!Array.isArray(value.criteria)&&Object.entries(value.criteria).length<=4&&Object.entries(value.criteria).every(([key,score])=>/^[a-z_]{1,50}$/.test(key)&&Number.isInteger(score)&&Number(score)>=1&&Number(score)<=5));
 if(completion.test(path))return method==='POST'&&keys.length===1&&Number.isInteger(value.expected_revision)&&Number(value.expected_revision)>=1;
 if(withdraw.test(path))return method==='POST'&&keys.length===2&&typeof value.review_ref==='string'&&/^RVW_[A-Za-z0-9_-]{1,100}$/.test(value.review_ref)&&Number.isInteger(value.expected_revision)&&Number(value.expected_revision)>=1;
 if(response.test(path))return method==='PUT'&&keys.every(k=>['response','expected_revision'].includes(k))&&typeof value.response==='string'&&!!value.response.trim()&&value.response.length<=1000&&Number.isInteger(value.expected_revision)&&Number(value.expected_revision)>=1;
 if(path==='reports')return method==='POST'&&keys.every(k=>['marketplace','target_type','target_ref','reason','message','channel','language','photo_refs'].includes(k))&&marketplaces.includes(String(value.marketplace))&&['buyer','customer','seller','provider','publication','boutique','review','conversation','transaction'].includes(String(value.target_type))&&validRef(value.target_ref)&&validReportReason(value)&&(value.message===undefined||typeof value.message==='string'&&value.message.length<=1000)&&(value.channel===undefined||['web','whatsapp','external'].includes(String(value.channel)))&&(value.language===undefined||['fr','en','ln','sw'].includes(String(value.language)))&&(value.photo_refs===undefined||(value.marketplace==='meda'&&Array.isArray(value.photo_refs)&&value.photo_refs.length<=5&&new Set(value.photo_refs).size===value.photo_refs.length&&value.photo_refs.every(ref=>typeof ref==='string'&&/^MPH_[A-Za-z0-9]{1,60}$/.test(ref))));
 if(appeal.test(path))return method==='POST'&&keys.every(k=>['message','language'].includes(k))&&typeof value.message==='string'&&!!value.message.trim()&&value.message.length<=1000&&(value.language===undefined||['fr','en','ln','sw'].includes(String(value.language)));
 if(reportInformation.test(path))return method==='POST'&&keys.length===2&&typeof value.message==='string'&&!!value.message.trim()&&value.message.length<=1000&&typeof value.request_id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.request_id);
 return block.test(path)&&method==='PUT'&&keys.length===0;
}
async function handle(request:Request,context:Context){
 const path=((await context.params).path??[]).join('/'),method=request.method,query=new URL(request.url).searchParams;
 const accepted=method==='GET'&&(activity.test(path)||response.test(path)||report.test(path)||path==='restrictions'||block.test(path))||method==='PUT'&&(activity.test(path)||response.test(path)||block.test(path))||method==='POST'&&(path==='reports'||completion.test(path)||withdraw.test(path)||appeal.test(path)||reportInformation.test(path))||method==='DELETE'&&block.test(path);
 const fail=(status:number,detail:string)=>Response.json({detail},{status,headers:PRIVATE_HEADERS});
 if(!accepted)return fail(404,'trust_unavailable');
 if([...query.keys()].some(key=>path!=='reports'||!['page','page_size'].includes(key)||query.getAll(key).length!==1)||(query.has('page')&&!/^[1-9][0-9]{0,5}$/.test(query.get('page')!))||(query.has('page_size')&&(!/^[1-9][0-9]?$/.test(query.get('page_size')!)||Number(query.get('page_size'))>50)))return fail(422,'trust_invalid_input');
 const origin=personalRequestOrigin(request);if(request.headers.get('sec-fetch-site')==='cross-site'||method!=='GET'&&!origin)return fail(403,'trust_origin_invalid');
 const token=(await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
 if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('x-shida-session')!==personalSessionBinding(token))return fail(401,'trust_authentication_required');
 let body:string|undefined;
 if(method!=='GET'){
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail(415,'trust_invalid_input');
  const reader=request.body?.getReader(),chunks:Uint8Array[]=[];let size=0;
  if(reader)for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return fail(413,'trust_invalid_input');}chunks.push(value);}
  body=Buffer.concat(chunks).toString();
  try{const value=JSON.parse(body);if(!value||typeof value!=='object'||Array.isArray(value)||!validBody(path,method,value))return fail(422,'trust_invalid_input');}catch{return fail(422,'trust_invalid_input');}
 }
 try{
  const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash)return fail(503,'trust_unavailable');
  const response=await fetch(new URL(`/api/dashboard/personal/trust/${path}${query.size?'?'+query:''}`,base.origin),{method,body,cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(12000),headers:{Cookie:`shida_dashboard_session=${token}`,Accept:'application/json',...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{})}});
  if(!response.ok)return fail(response.status>=400&&response.status<600?response.status:502,'trust_unavailable');
  if(response.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return fail(502,'trust_unavailable');
  const reader=response.body?.getReader();if(!reader)return fail(502,'trust_unavailable');const chunks:Uint8Array[]=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024*1024){await reader.cancel();return fail(502,'trust_unavailable');}chunks.push(value);}
  const value=JSON.parse(Buffer.concat(chunks).toString());if(!value||typeof value!=='object')return fail(502,'trust_unavailable');
  return Response.json(value,{headers:PRIVATE_HEADERS});
 }catch{return fail(503,'trust_unavailable');}
}
export const GET=handle;export const PUT=handle;export const POST=handle;export const DELETE=handle;

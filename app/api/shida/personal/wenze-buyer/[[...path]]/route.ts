import {validProposalQuery} from '../../../../../lib/wenze-individual-proposal';
import {cookies} from 'next/headers';
import {personalRequestOrigin} from '../../../../../lib/personal-request-origin';
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding,clearEmploymentToken} from '../../../employment/route-utils';
export const dynamic='force-dynamic';
const fail=(status:number,detail='wenze_buyer_unavailable')=>Response.json({detail},{status,headers:PRIVATE_HEADERS});
const ref='[A-Za-z0-9_-]{4,64}';
const proposalPath=/^proposals(\/WNR_[A-Za-z0-9_-]{1,60}(\/(actions|checkout-review|finalize))?)?$/;
const proposalErrors=new Set(['wenze_checkout_review_stale','wenze_proposal_stale','wenze_article_unavailable','wenze_cash_not_available','wenze_idempotency_conflict','wenze_unavailable']);
const documentPath = /^transactions\/(SH-SO-[0-9A-F]{10})\/documents\/(order-confirmation|payment-receipt|transaction-summary)$/;
const documentLimit = 1024 * 1024;

async function relayDocument(response: Response, language: string, disposition: string) {
 const length = response.headers.get('content-length');
 if (response.status !== 200 || response.headers.get('content-type') !== 'application/pdf'
   || response.headers.get('content-disposition') !== disposition
   || response.headers.get('content-language') !== language
   || response.headers.has('content-encoding') || !response.body
   || !length || !/^[1-9][0-9]{0,6}$/.test(length) || Number(length) > documentLimit) {
  await response.body?.cancel();
  return fail(502);
 }
 const bytes = Buffer.alloc(Number(length));
 const reader = response.body.getReader();
 let written = 0;
 for (;;) {
  const {done, value} = await reader.read();
  if (done) break;
  if (written + value.length > bytes.length) {
   await reader.cancel();
   return fail(502);
  }
  bytes.set(value, written);
  written += value.length;
 }
 if (written !== bytes.length || bytes.toString('ascii', 0, 5) !== '%PDF-') return fail(502);
 return new Response(bytes, {headers: {
  ...PRIVATE_HEADERS, 'Content-Type': 'application/pdf', 'Content-Disposition': disposition,
  'Content-Language': language, 'Content-Length': length, 'X-Content-Type-Options': 'nosniff',
 }});
}
function validProposalRoute(path:string,method:string,query:URLSearchParams){
 const matched=proposalPath.exec(path);
 if(!matched)return false;
 const operation=matched[3];
 const read=method==='GET'&&!!matched[1]&&!operation;
 const write=method==='POST'&&(!matched[1]||!!operation);
 if(!read&&!write)return false;
 return validProposalQuery(query,read?'read':operation&&operation!=='actions'?'none':'localized');
}
function buyerRouteAllowed(path:string,method:string){
 const transaction=/^transactions\/SH-SO-[0-9A-F]{10}(?:\/(qr|actions))?$/.exec(path);
 if(transaction)return method==='GET'&&transaction[1]!=='actions'||method==='POST'&&transaction[1]==='actions';
 if(method==='GET')return path==='saved'||path==='orders'||new RegExp(`^(orders/${ref}(/updates)?|relations/(wenze_store|wenze_product)/${ref}|stores/${ref}/review-eligibility)$`).test(path);
 if(method==='PUT')return new RegExp(`^(relations/(wenze_store|wenze_product)/${ref}|stores/${ref}/review)$`).test(path);
 if(method==='POST')return path==='relations/products/states'||new RegExp(`^(orders/${ref}/updates/read|stores/${ref}/(review/withdraw|reviews/${ref}/report))$`).test(path);
 return false;
}
async function handle(request:Request,context:{params:Promise<{path?:string[]}>}){
 const segments = (await context.params).path ?? [];
 const path = segments.join('/');
 const query=new URL(request.url).searchParams;
 const proposal=proposalPath.test(path);
 const document = documentPath.exec(path);
 const language = query.get('language') ?? 'fr';
 const disposition = query.get('disposition') ?? 'inline';
 if (document) {
  if (segments.length !== 4 || request.method !== 'GET' || [...query.keys()].some(key => key !== 'language' && key !== 'disposition')
    || query.getAll('language').length > 1 || query.getAll('disposition').length > 1
    || !['fr', 'en', 'ln', 'sw'].includes(language) || !['inline', 'attachment'].includes(disposition)) return fail(404);
 } else if (proposal ? !validProposalRoute(path,request.method,query) : !buyerRouteAllowed(path,request.method)) return fail(404);
 if(!document&&!proposal&&query.size&&(path!=='orders'||request.method!=='GET'||[...query.keys()].some(key=>!['offset','limit'].includes(key))||[...query].some(([key,value])=>! /^\d+$/.test(value)||Number(value)>(key==='limit'?50:10000)||(key==='limit'&&Number(value)<1))||query.getAll('offset').length>1||query.getAll('limit').length>1))return fail(404);
 if(request.headers.get('sec-fetch-site')==='cross-site')return fail(403);
 const origin=personalRequestOrigin(request);if(request.method!=='GET'&&!origin)return fail(403);
 const token=(await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
 if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('X-Shida-Session')!==personalSessionBinding(token))return fail(401);
 let body:string|undefined;
 if(request.method!=='GET'){
  if(!request.headers.get('content-type')?.startsWith('application/json'))return fail(415);
  const reader=request.body?.getReader(),chunks:Uint8Array[]=[];let size=0;
  if(reader)for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>16384){await reader.cancel();return fail(413);}chunks.push(chunk.value);}
  body=Buffer.concat(chunks).toString('utf8');try{const value=JSON.parse(body);if(!value||typeof value!=='object'||Array.isArray(value))return fail(422);}catch{return fail(422);}
 }
 try{
  const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');if(base.protocol!=='https:'||base.username||base.password)return fail(503);
  const qr=path.startsWith('transactions/')&&path.endsWith('/qr');
  const response=await fetch(new URL(`/api/dashboard/personal/wenze-buyer/${path}${query.size?'?'+query.toString():''}`,base.origin),{method:request.method,headers:{Accept:document?'application/pdf':qr?'image/png':'application/json',...(document?{'Accept-Encoding':'identity'}:{}),Cookie:`shida_dashboard_session=${token}`,...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{})},body,cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(12000)});
  if(response.status===401&&path!=='relations/products/states')await clearEmploymentToken();
  if(!response.ok){
   const status=response.status>=400&&response.status<600?response.status:502;
   if(proposal){
    const value=await response.json().catch(()=>null);
    const detail=typeof value?.detail==='string'&&proposalErrors.has(value.detail)?value.detail:undefined;
    return fail(status,detail);
   }
   if (document) {
    await response.body?.cancel();
    return fail(status);
   }
   return fail(status,response.status===409?'review_stale':undefined);
  }
  if (document) {
   const [, reference, kind] = document;
   return await relayDocument(response, language, `${disposition}; filename="wenze-${kind}-${reference}-${language}.pdf"`);
  }
  if(qr){
   if(response.headers.get('content-type')!=='image/png'||!response.body)return fail(502);
   return new Response(response.body,{headers:{...PRIVATE_HEADERS,'Content-Type':'image/png'}});
  }
  return Response.json(await response.json(),{headers:PRIVATE_HEADERS,...(proposal?{status:response.status}:{})});
 }catch{return fail(503);}
}
export const GET=handle,PUT=handle,POST=handle;

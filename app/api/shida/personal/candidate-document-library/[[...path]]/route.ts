import {cookies} from 'next/headers';
import {personalRequestOrigin} from '../../../../../lib/personal-request-origin';
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding,clearEmploymentToken} from '../../../employment/route-utils';

export const dynamic='force-dynamic';
const fail=(status:number)=>Response.json({detail:'candidate_library_unavailable'},{status,headers:PRIVATE_HEADERS});
const reference=/^CLD_[A-Za-z0-9_-]{1,60}$/;
const categories=new Set(['cv','cover_letter','diploma','certificate','other']);
async function boundedBody(stream:ReadableStream<Uint8Array>|null,limit:number){
 const reader=stream?.getReader(),chunks:Uint8Array[]=[];let size=0;
 if(reader)for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>limit){await reader.cancel();return null;}chunks.push(chunk.value);}
 return Buffer.concat(chunks);
}
async function handle(request:Request,context:{params:Promise<{path?:string[]}>}){
 const path=(await context.params).path??[],method=request.method,query=new URL(request.url).searchParams;
 const upload=method==='POST'&&path.length===1&&path[0]==='upload';
 const replace=method==='POST'&&path.length===2&&path[1]==='replace'&&reference.test(path[0]);
 const pdf=method==='GET'&&path.length===2&&path[1]==='pdf'&&reference.test(path[0]);
 const list=method==='GET'&&path.length===0;
 const command=method==='POST'&&path.length===0;
 if(!(upload||replace||pdf||list||command))return fail(404);
 const allowed=['language',...(list?['category','offset']:upload?['category']:replace?['expected_revision']:pdf?['download']:[])];
 if([...query.keys()].some(key=>!allowed.includes(key)||query.getAll(key).length!==1))return fail(404);
 if(query.has('language')&&!['fr','en','ln','sw'].includes(query.get('language')!))return fail(404);
 if(query.has('category')&&!categories.has(query.get('category')!))return fail(404);
 if(query.has('offset')&&(!/^\d{1,4}$/.test(query.get('offset')??'')||Number(query.get('offset'))>3000))return fail(404);
 if(query.has('expected_revision')&&!/^\d{1,10}$/.test(query.get('expected_revision')??''))return fail(404);
 if(query.has('download')&&!['true','false'].includes(query.get('download')!))return fail(404);
 const origin=personalRequestOrigin(request);
 if(request.headers.get('sec-fetch-site')==='cross-site'||method==='POST'&&!origin)return fail(403);
 const token=(await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
 if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('X-Shida-Session')!==personalSessionBinding(token))return fail(401);
 const binary=upload||replace,limit=binary?10*1024*1024:40000;
 let body:Buffer|undefined;
 if(method==='POST'){
  if(request.headers.get('content-type')?.split(';')[0]!=(binary?'application/pdf':'application/json'))return fail(415);
  if(Number(request.headers.get('content-length'))>limit)return fail(413);
  const bytes=await boundedBody(request.body,limit);if(!bytes||!bytes.length)return fail(413);body=bytes;
  if(!binary)try{const value=JSON.parse(bytes.toString());if(!value||typeof value!=='object'||Array.isArray(value))return fail(422);}catch{return fail(422);}
 }
 const idempotency=request.headers.get('Idempotency-Key');
 if(upload&&(!idempotency||!/^[A-Za-z0-9_-]{8,200}$/.test(idempotency)))return fail(422);
 try{
  const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');
  if(base.protocol!=='https:'||base.username||base.password)return fail(503);
  const url=new URL(`/api/dashboard/employment/candidate-document-library${path.length?'/'+path.join('/'):''}`,base.origin);
  url.search=query.toString();
  const response=await fetch(url,{method,body:body?new Uint8Array(body).buffer:undefined,cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(binary||pdf?30000:12000),headers:{Cookie:`shida_dashboard_session=${token}`,Accept:pdf?'application/pdf':'application/json',...(origin?{Origin:origin}:{}),...(body?{'Content-Type':binary?'application/pdf':'application/json'}:{}),...(upload?{'Idempotency-Key':idempotency!}:{})}});
  if(response.status===401)await clearEmploymentToken();
  if(!response.ok)return fail(response.status>=400&&response.status<600?response.status:502);
  if(pdf){
   if(response.headers.get('content-type')?.split(';')[0]!=='application/pdf')return fail(502);
   if(Number(response.headers.get('content-length'))>10*1024*1024){await response.body?.cancel();return fail(502);}
   const bytes=await boundedBody(response.body,10*1024*1024);if(!bytes||!bytes.length)return fail(502);
   return new Response(new Uint8Array(bytes).buffer,{headers:{...PRIVATE_HEADERS,'Content-Type':'application/pdf','X-Content-Type-Options':'nosniff','Content-Disposition':query.get('download')==='true'?'attachment; filename="SHIDA-document.pdf"':'inline; filename="SHIDA-document.pdf"'}});
  }
  return Response.json(await response.json(),{headers:PRIVATE_HEADERS});
 }catch{return fail(503);}
}
export const GET=handle;export const POST=handle;

import {cookies} from 'next/headers';
import {personalRequestOrigin} from '../../../../../lib/personal-request-origin';
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding,clearEmploymentToken} from '../../../employment/route-utils';

export const dynamic='force-dynamic';
const fail=(status:number)=>Response.json({detail:'candidate_documents_unavailable'},{status,headers:PRIVATE_HEADERS});
const documentRef=/^CDO_[A-Za-z0-9_-]{1,60}$/;
const versionRef=/^CDV_[A-Za-z0-9_-]{1,60}$/;

async function boundedBody(stream:ReadableStream<Uint8Array>|null,limit:number){
 const reader=stream?.getReader(),chunks:Uint8Array[]=[];let size=0;
 if(reader)for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>limit){await reader.cancel();return null;}chunks.push(chunk.value);}
 return Buffer.concat(chunks);
}
async function handle(request:Request,context:{params:Promise<{path?:string[]}>}){
 const path=(await context.params).path??[],method=request.method,query=new URL(request.url).searchParams;
 const pdf=path.length===2&&path[1]==='pdf'&&documentRef.test(path[0]);
 if(method==='POST'&&path.length||method==='GET'&&!(path.length===0||path.length===1&&documentRef.test(path[0])||pdf))return fail(404);
 const allowedQuery=['language',...(method==='POST'?[]:pdf?['version']:path.length===0?['offset']:['versions_offset'])];
 if([...query.keys()].some(key=>!allowedQuery.includes(key)||query.getAll(key).length!==1))return fail(404);
 if(query.has('language')&&!['fr','en','ln','sw'].includes(query.get('language')!))return fail(404);
 if(query.has('version')&&!versionRef.test(query.get('version')??''))return fail(404);
 for(const key of ['offset','versions_offset'])if(query.has(key)&&(!/^\d{1,4}$/.test(query.get(key)??'')||Number(query.get(key))>3000))return fail(404);
 const origin=personalRequestOrigin(request);
 if(request.headers.get('sec-fetch-site')==='cross-site'||method==='POST'&&!origin)return fail(403);
 const token=(await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
 if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('X-Shida-Session')!==personalSessionBinding(token))return fail(401);
 let body:Buffer|undefined;
 if(method==='POST'){
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail(415);
  if(Number(request.headers.get('content-length'))>40000)return fail(413);
  const bytes=await boundedBody(request.body,40000);if(!bytes)return fail(413);body=bytes;
  try{const value=JSON.parse(body.toString());if(!value||typeof value!=='object'||Array.isArray(value))return fail(422);}catch{return fail(422);}
 }
 try{
  const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');
  if(base.protocol!=='https:'||base.username||base.password)return fail(503);
  const url=new URL(`/api/dashboard/employment/candidate-documents${path.length?'/'+path.join('/'):''}`,base.origin);
  url.search=query.toString();
  const response=await fetch(url,{method,body:body?new Uint8Array(body).buffer:undefined,cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(pdf?30000:12000),headers:{Cookie:`shida_dashboard_session=${token}`,Accept:pdf?'application/pdf':'application/json',...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{})}});
  if(response.status===401)await clearEmploymentToken();
  if(!response.ok)return fail(response.status>=400&&response.status<600?response.status:502);
  if(pdf){
   if(response.headers.get('content-type')?.split(';')[0]!=='application/pdf')return fail(502);
   if(Number(response.headers.get('content-length'))>10*1024*1024){await response.body?.cancel();return fail(502);}
   const bytes=await boundedBody(response.body,10*1024*1024);if(!bytes||!bytes.length)return fail(502);
   return new Response(new Uint8Array(bytes).buffer,{headers:{...PRIVATE_HEADERS,'Content-Type':'application/pdf','X-Content-Type-Options':'nosniff','Content-Disposition':'inline'}});
  }
  return Response.json(await response.json(),{headers:PRIVATE_HEADERS});
 }catch{return fail(503);}
}
export const GET=handle;export const POST=handle;

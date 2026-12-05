import {cookies} from 'next/headers';
import {personalRequestOrigin} from '../../../../../lib/personal-request-origin';
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding,clearEmploymentToken} from '../../../employment/route-utils';

export const dynamic='force-dynamic';
const fail=(status:number)=>Response.json({detail:'saved_items_unavailable'},{status,headers:PRIVATE_HEADERS});

async function handle(request:Request,context:{params:Promise<{path?:string[]}>}){
 const path=(await context.params).path??[];
 const query=new URL(request.url).searchParams;
 const removal=request.method==='DELETE'&&path.length===1&&/^[a-f0-9]{64}$/.test(path[0]);
 const listing=request.method==='GET'&&path.length===0;
 if(!removal&&!listing)return fail(404);
 if(listing&&([...query.keys()].some(key=>!['page','page_size','target_type'].includes(key))||
  ['page','page_size','target_type'].some(key=>query.getAll(key).length>1)||
  ['page','page_size'].some(key=>query.has(key)&&!/^\d+$/.test(query.get(key)??''))||
  (query.has('page')&&(Number(query.get('page'))<1||Number(query.get('page'))>10000))||
  (query.has('page_size')&&(Number(query.get('page_size'))<1||Number(query.get('page_size'))>50))||
  (query.has('target_type')&&!['wenze','wenze_product','wenze_store','restaurant','service','job','apartment','hotel','education'].includes(query.get('target_type')??''))))return fail(404);
 if(removal&&query.size)return fail(404);
 if(request.headers.get('sec-fetch-site')==='cross-site')return fail(403);
 const origin=personalRequestOrigin(request);if(removal&&!origin)return fail(403);
 const token=(await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
 if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('X-Shida-Session')!==personalSessionBinding(token))return fail(401);
 try{
  const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');
  if(base.protocol!=='https:'||base.username||base.password)return fail(503);
  const target=`/api/dashboard/me/saved-items${removal?'/'+path[0]:''}${query.size?'?'+query.toString():''}`;
  const response=await fetch(new URL(target,base.origin),{method:request.method,headers:{Accept:'application/json',Cookie:`shida_dashboard_session=${token}`,...(origin?{Origin:origin}:{})},cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(12000)});
  if(response.status===401)await clearEmploymentToken();
  if(!response.ok)return fail(response.status>=400&&response.status<600?response.status:502);
  return Response.json(await response.json(),{headers:PRIVATE_HEADERS});
 }catch{return fail(503);}
}
export const GET=handle,DELETE=handle;

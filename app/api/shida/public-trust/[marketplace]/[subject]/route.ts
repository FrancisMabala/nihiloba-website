import {cookies} from 'next/headers';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../../../employment/route-utils';

export const dynamic='force-dynamic';
type Context={params:Promise<{marketplace:string;subject:string}>};
export async function GET(request:Request,{params}:Context){
 const {marketplace,subject}=await params,query=new URL(request.url).searchParams;
 const fail=(status:number)=>Response.json({detail:'reputation_unavailable'},{status,headers:{'Cache-Control':'private, no-store'}});
 if(!['wenze','meda','services','restaurant'].includes(marketplace)||!/^[A-Za-z0-9_-]{1,100}$/.test(subject)||[...query.keys()].some(key=>!['page','page_size'].includes(key)||query.getAll(key).length!==1)||
  (query.has('page')&&!/^[1-9][0-9]{0,5}$/.test(query.get('page')!))||(query.has('page_size')&&(!/^[1-9][0-9]?$/.test(query.get('page_size')!)||Number(query.get('page_size'))>20)))return fail(422);
 try{const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash)return fail(503);const target=new URL(`/api/public/trust/reputation/${marketplace}/${subject}`,base.origin);target.searchParams.set('page',query.get('page')??'1');target.searchParams.set('page_size',query.get('page_size')??'10');
  let cookie:string|undefined;if(marketplace==='meda'){const token=(await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('x-shida-session')!==personalSessionBinding(token))return fail(401);cookie=`shida_dashboard_session=${token}`;}
  const response=await fetch(target,{cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Accept:'application/json',...(cookie?{Cookie:cookie}:{})}});
  const value=await response.json().catch(()=>null);if(!response.ok||!value||typeof value!=='object')return fail(response.ok?502:response.status);
  return Response.json(value,{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(503);}
}

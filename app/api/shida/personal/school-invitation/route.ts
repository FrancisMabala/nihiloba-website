import {cookie,command} from '../../../../lib/private-school-command';
import {proposal,schoolDecision} from '../../../../lib/school-invitation';
import {personalRequestOrigin} from '../../../../lib/personal-request-origin';
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding} from '../../employment/route-utils';

export const dynamic='force-dynamic';
const fail=(status:number)=>Response.json({error:'unavailable'},{status,headers:PRIVATE_HEADERS});
export async function POST(request:Request){
  const origin=personalRequestOrigin(request);
  if(request.method!=='POST'||new URL(request.url).search||origin!=='https://nihiloba.com'||
    request.headers.has('sec-fetch-site')&&request.headers.get('sec-fetch-site')!=='same-origin')return fail(403);
  let token,body;
  try{
    token=cookie(request,PERSONAL_SESSION_COOKIE);
    if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('x-shida-session')!==personalSessionBinding(token))return fail(401);
  }catch{return fail(401);}
  try{body=schoolDecision(await command(request));}catch{return fail(422);}
  try{
    const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');
    if(base.protocol!=='https:'||base.username||base.password)return fail(503);
    const response=await fetch(new URL('/api/dashboard/parent-school-requests/setup-invitation',base.origin),{
      method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
      headers:{'Content-Type':'application/json',Accept:'application/json',Origin:origin,Cookie:'shida_dashboard_session='+token},
      cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(12000)
    });
    if(!response.ok)return fail([401,403,409,429].includes(response.status)?response.status:502);
    const data=await response.json();
    if(!body)return Response.json({invitation:proposal(data)},{headers:PRIVATE_HEADERS});
    const status=body.accepted?'accepted':'declined';
    if(data?.status!==status)return fail(502);
    return Response.json({status},{headers:PRIVATE_HEADERS});
  }catch{return fail(502);}
}

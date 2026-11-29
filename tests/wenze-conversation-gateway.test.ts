import {beforeEach,afterEach,it,expect,vi} from 'vitest';
const jar=new Map<string,string>();
vi.mock('next/headers',()=>({cookies:async()=>({get:(key:string)=>jar.has(key)?{value:jar.get(key)}:undefined,set:(key:string,value:string)=>{if(value)jar.set(key,value);else jar.delete(key);}})}));
import {GET,POST} from '../app/api/shida/personal/wenze-conversations/[[...path]]/route';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../app/api/shida/employment/route-utils';
const token='isolated_contextual_thread_session',fetcher=vi.fn<typeof fetch>();
const context=(path:string)=>({params:Promise.resolve({path:path?path.split('/'):undefined})});
function req(path:string,method='GET',body?:object,headers:Record<string,string>={}){
 return new Request('https://nihiloba.com/api/shida/personal/wenze-conversations/'+path,{method,headers:{Origin:'https://nihiloba.com','X-Shida-Session':personalSessionBinding(token),'Content-Type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})});
}
function streamedHandoff(body:ReadableStream<Uint8Array>,signal?:AbortSignal){
 const url='https://nihiloba.com/api/shida/personal/wenze-conversations/MSG_item/whatsapp/';
 const headers={Origin:'https://nihiloba.com','X-Shida-Session':personalSessionBinding(token)};
 const init={method:'POST',headers,body,duplex:'half' as const,signal};
 return new Request(url,init);
}
beforeEach(()=>{jar.set(PERSONAL_SESSION_COOKIE,token);vi.stubEnv('SHIDA_API_BASE_URL','https://backend.test');vi.stubGlobal('fetch',fetcher);fetcher.mockReset();fetcher.mockImplementation(async()=>Response.json({items:[],next_cursor:null}));});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();jar.clear();});

it('forwards exact bounded contextual list and detail under authenticated Personal cookie only',async()=>{
 const query='?role=seller&section=inquiries&product_ref=WNP_item&language=sw';
 const response=await GET(req(query),context(''));
 expect(response.headers.get('cache-control')).toContain('private, no-store');
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/personal/wenze-conversations'+query);
 expect(fetcher.mock.calls[0][1]?.headers).toMatchObject({Cookie:'shida_dashboard_session='+token});
 expect((await GET(req('MSG_item?before=opaque_page'),context('MSG_item'))).status).toBe(200);
});
it('accepts only true on a bound detail GET and preserves its mode and cursor',async()=>{
 const path='MSG_item';
 for(const [target,query] of [[path,'false'],[path,'1'],[path,'True'],
  [path,'true&include_payment_events=true'],['','true&role=buyer'],['resolve','true&source=inquiry&reference=WNI_item'],
  [path,'true&before=unsafe/cursor']]){
  expect((await GET(req(target+'?include_payment_events='+query),context(target))).status).toBe(404);
 }
 expect((await POST(req(path+'/read?include_payment_events=true','POST',{through:'WMS_one'}),context(path+'/read'))).status).toBe(404);
 const query='?include_payment_events=true&before=opaque_page&product_ref=WNP_item';
 expect((await GET(req(path+query,'GET',undefined,{'X-Shida-Session':'stale'}),context(path))).status).toBe(401);
 expect(fetcher).not.toHaveBeenCalled();
 const order_ref='SH-SO-012345ABCD',at='2026-11-28T10:30:00Z';
 const receipt={reference:'WRC_'+order_ref,type:'order_event',actor_role:'seller',created_at:at,event:'payment_confirmed',body:null,amount:{amount:'10.00',currency:'USD'}};
 const detail={thread_ref:path,role:'buyer',kind:'order',order_ref,product_ref:'WNP_item',product_title:'Item',store_ref:'WNZ_store',
  inquiry_ref:null,proposal_ref:null,status:'confirmed',can_send:true,last_activity_at:at,preview:null,unread_count:0,current_amount:null,
  next_cursor:'opaque_older',read_through:null,timeline:[receipt]};
 fetcher.mockResolvedValueOnce(Response.json(detail));
 const response=await GET(req(path+query),context(path));
 expect(response.status).toBe(200);
 expect(response.headers.get('cache-control')).toContain('private, no-store');
 expect(await response.json()).toEqual(detail);
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/personal/wenze-conversations/'+path+query);
 for(const altered of [{thread_ref:'MSG_other'},{product_ref:'WNP_other'},{next_cursor:'opaque_page'},
  {timeline:[{...receipt,reference:'WRC_SH-SO-FFFFFFFFFF'}]}]){
  fetcher.mockResolvedValueOnce(Response.json({...detail,...altered}));
  const denied=await GET(req(path+query),context(path));
  expect(denied.status).toBe(502);
  expect(await denied.json()).toEqual({detail:'wenze_conversation_unavailable'});
 }
});
it('denies stale bindings, forbidden actions, and cross-site writes without calling Backend',async()=>{
 expect((await GET(req('MSG_item','GET',undefined,{'X-Shida-Session':'stale'}),context('MSG_item'))).status).toBe(401);
 expect((await GET(req('MSG_item?actor_ref=USR_other'),context('MSG_item'))).status).toBe(404);
 expect((await POST(req('MSG_item/attachments','POST',{}),context('MSG_item/attachments'))).status).toBe(404);
 expect((await POST(req('MSG_item/read','POST',{through:'WMS_one'},{Origin:'https://other.test'}),context('MSG_item/read'))).status).toBe(403);
 expect(fetcher).not.toHaveBeenCalled();
});
it('preserves the send replay payload and hides unapproved upstream details',async()=>{
 const body={body:'Question',idempotency_key:'fixture_key'};
 fetcher.mockResolvedValueOnce(Response.json({created:true},{status:201}));
 expect((await POST(req('MSG_item/messages','POST',body),context('MSG_item/messages'))).status).toBe(201);
 expect(fetcher.mock.calls[0][1]?.body).toBe(JSON.stringify(body));
 fetcher.mockResolvedValueOnce(Response.json({detail:'private internal reference'},{status:404}));
 const response=await GET(req('MSG_item'),context('MSG_item'));
 expect(await response.json()).toEqual({detail:'wenze_conversation_unavailable'});
});

it('issues the handoff only for an exact same-origin authenticated bodyless POST',async()=>{
 const path='MSG_item/whatsapp';
 const payload={whatsapp_url:'https://wa.me/15550102030?text=SHIDA+WENZE+WCH_'+ 'a'.repeat(32),expires_at:new Date(Date.now()+60000).toISOString()};
 expect((await GET(req(path),context(path))).status).toBe(404);
 expect((await POST(req(path+'?role=buyer','POST'),context(path))).status).toBe(404);
 expect((await POST(req(path,'POST',{thread_ref:'MSG_other'}),context(path))).status).toBe(422);
 expect((await POST(req(path,'POST',undefined,{'X-Shida-Session':'stale'}),context(path))).status).toBe(401);
 expect((await POST(req(path,'POST',undefined,{Origin:'https://other.test'}),context(path))).status).toBe(403);
 expect(fetcher).not.toHaveBeenCalled();
 fetcher.mockResolvedValueOnce(Response.json(payload));
 const response=await POST(req(path,'POST'),context(path));
 expect(response.status).toBe(200);
 expect(await response.json()).toEqual(payload);
 expect(response.headers.get('cache-control')).toContain('private, no-store');
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/personal/wenze-conversations/'+path);
 expect(fetcher.mock.calls[0][1]).toMatchObject({method:'POST',body:undefined,redirect:'manual'});
});

it('fails closed on upstream redirects, unsafe destinations and private error details',async()=>{
 const path='MSG_item/whatsapp';
 fetcher.mockResolvedValueOnce(Response.redirect('https://unsafe.test',307));
 const redirect=await POST(req(path,'POST'),context(path));
 expect(redirect.status).toBe(502);
 expect(redirect.headers.get('location')).toBeNull();
 fetcher.mockResolvedValueOnce(Response.json({whatsapp_url:'https://unsafe.test',expires_at:new Date(Date.now()+60000).toISOString()}));
 expect((await POST(req(path,'POST'),context(path))).status).toBe(502);
 fetcher.mockResolvedValueOnce(Response.json({detail:'wenze_whatsapp_unavailable',private:'USR_other'},{status:503}));
 const failed=await POST(req(path,'POST'),context(path));
 expect(failed.status).toBe(503);
 expect(await failed.json()).toEqual({detail:'wenze_whatsapp_unavailable'});
});

it('forwards a non-null, zero-byte request stream as a bodyless handoff',async()=>{
 const stream=new ReadableStream<Uint8Array>({start(controller){controller.close();}});
 const request=streamedHandoff(stream);
 expect(request.body).not.toBeNull();
 fetcher.mockResolvedValueOnce(Response.json({
  whatsapp_url:'https://wa.me/15550102030?text=SHIDA+WENZE+WCH_'+'a'.repeat(32),
  expires_at:new Date(Date.now()+60000).toISOString(),
 }));
 const response=await POST(request,context('MSG_item/whatsapp'));
 expect(response.status).toBe(200);
 expect(response.headers.get('cache-control')).toContain('private, no-store');
 expect(fetcher).toHaveBeenCalledTimes(1);
 expect(fetcher.mock.calls[0][1]).toMatchObject({method:'POST',body:undefined,redirect:'manual'});
});

it.each(['{}',' ','\n'])('rejects any streamed handoff bytes without calling Backend (%j)',async body=>{
 const cancel=vi.fn();
 const stream=new ReadableStream<Uint8Array>({
  start(controller){
   controller.enqueue(new Uint8Array());
   controller.enqueue(new TextEncoder().encode(body));
  },
  cancel,
 });
 const response=await POST(streamedHandoff(stream),context('MSG_item/whatsapp'));
 expect(response.status).toBe(422);
 expect(cancel).toHaveBeenCalledOnce();
 expect(fetcher).not.toHaveBeenCalled();
});

it('rejects an interrupted handoff stream without calling Backend',async()=>{
 const abort=new AbortController(),cancel=vi.fn();
 let readStarted=()=>{};
 const reading=new Promise<void>(resolve=>{readStarted=resolve;});
 const stream=new ReadableStream<Uint8Array>({pull:readStarted,cancel},{highWaterMark:0});
 const respond=POST(streamedHandoff(stream,abort.signal),context('MSG_item/whatsapp'));
 await reading;
 abort.abort();
 expect((await respond).status).toBe(422);
 expect(cancel).toHaveBeenCalledOnce();
 expect(fetcher).not.toHaveBeenCalled();
});

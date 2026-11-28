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

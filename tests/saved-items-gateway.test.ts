import {beforeEach,afterEach,expect,it,vi} from 'vitest';
const jar=new Map<string,string>();
vi.mock('next/headers',()=>({cookies:async()=>({get:(key:string)=>jar.has(key)?{value:jar.get(key)}:undefined,set:(key:string,value:string)=>{if(value)jar.set(key,value);else jar.delete(key);}})}));
import {GET,DELETE} from '../app/api/shida/personal/saved-items/[[...path]]/route';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../app/api/shida/employment/route-utils';
const token='isolated_saved_items_session_fixture_12345',fetcher=vi.fn<typeof fetch>();
const context=(path?:string)=>({params:Promise.resolve({path:path?[path]:undefined})});
const request=(path:string,method='GET',headers:Record<string,string>={})=>new Request('https://nihiloba.com/api/shida/personal/saved-items/'+path,{method,headers:{Origin:'https://nihiloba.com','X-Shida-Session':personalSessionBinding(token),...headers}});
beforeEach(()=>{jar.set(PERSONAL_SESSION_COOKIE,token);vi.stubEnv('SHIDA_API_BASE_URL','https://backend.test');vi.stubGlobal('fetch',fetcher);fetcher.mockReset();fetcher.mockResolvedValue(Response.json({items:[],page:1,has_more:false}));});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();jar.clear();});
it('forwards only bounded filters with the current Personal cookie',async()=>{
 const response=await GET(request('?page=2&page_size=20&target_type=wenze'),context());
 expect(response.status).toBe(200);
 expect(response.headers.get('cache-control')).toContain('private, no-store');
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/me/saved-items?page=2&page_size=20&target_type=wenze');
 expect((fetcher.mock.calls[0][1]?.headers as Record<string,string>).Cookie).toBe('shida_dashboard_session='+token);
});
it.each(['?page=0','?page_size=51','?target_type=meda','?account_id=1','?page=1&page=2'])('rejects unsupported query %s before forwarding',async path=>{
 expect((await GET(request(path),context())).status).toBe(404);
 expect(fetcher).not.toHaveBeenCalled();
});
it('requires binding and same-origin deletion and hides upstream details',async()=>{
 const key='a'.repeat(64);
 expect((await DELETE(request(key,'DELETE',{'X-Shida-Session':'stale'}),context(key))).status).toBe(401);
 expect((await DELETE(request(key,'DELETE',{Origin:'https://attacker.test'}),context(key))).status).toBe(403);
 expect(fetcher).not.toHaveBeenCalled();
 fetcher.mockResolvedValueOnce(Response.json({detail:'private table'},{status:500}));
 const failed=await DELETE(request(key,'DELETE'),context(key));
 expect(failed.status).toBe(500);
 expect(await failed.text()).not.toContain('private table');
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/me/saved-items/'+key);
});

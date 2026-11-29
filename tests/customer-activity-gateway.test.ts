import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const jar=new Map<string,string>(),upstream=vi.fn();
vi.mock('next/headers',()=>({cookies:async()=>({get:(key:string)=>jar.has(key)?{value:jar.get(key)}:undefined})}));
import {GET} from '../app/api/shida/personal/transactions/[kind]/route';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../app/api/shida/employment/route-utils';
const token='t'.repeat(32);
const request=(kind:string,query='',headers:Record<string,string>={})=>new Request(`http://127.0.0.1:3000/api/shida/personal/transactions/${kind}/${query}`,{headers:{'sec-fetch-site':'same-origin','x-shida-session':personalSessionBinding(token),...headers}});
const context=(kind:string)=>({params:Promise.resolve({kind})});
beforeEach(()=>{jar.set(PERSONAL_SESSION_COOKIE,token);vi.stubEnv('SHIDA_API_BASE_URL','https://backend.test');vi.stubGlobal('fetch',upstream);upstream.mockReset().mockResolvedValue(Response.json({items:[],page:1,page_size:10,total:0,has_more:false}));});
afterEach(()=>{jar.clear();vi.unstubAllGlobals();vi.unstubAllEnvs();});

it('allows a bound same-origin browser GET without an Origin header and forwards only permitted query',async()=>{
 const response=await GET(request('activity','?module=meda&type=requests&page=2&language=fr'),context('activity'));
 expect(response.status).toBe(200);
 const target=upstream.mock.calls[0]?.[0] as URL;
 expect(target.origin).toBe('https://backend.test');
 expect(target.pathname).toBe('/api/dashboard/personal/transactions/activity');
 expect(target.searchParams.get('module')).toBe('meda');
 expect(target.searchParams.get('type')).toBe('requests');
 expect(response.headers.get('cache-control')).toContain('no-store');
});
it('denies cross-site, unbound, duplicate and cross-endpoint query requests before upstream access',async()=>{
 expect((await GET(request('activity','',{'sec-fetch-site':'cross-site'}),context('activity'))).status).toBe(403);
 expect((await GET(request('activity','',{origin:'https://evil.invalid'}),context('activity'))).status).toBe(403);
 expect((await GET(request('activity','',{'x-shida-session':'wrong'}),context('activity'))).status).toBe(401);
 expect((await GET(request('activity','?page=1&page=2'),context('activity'))).status).toBe(422);
 expect((await GET(request('activity','?toString=recent'),context('activity'))).status).toBe(422);
 expect((await GET(request('financial-history','?type=orders'),context('financial-history'))).status).toBe(422);
 expect((await GET(request('summary','?module=all'),context('summary'))).status).toBe(422);
 expect(upstream).not.toHaveBeenCalled();
});

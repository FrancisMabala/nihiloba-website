import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {POST} from '../app/api/shida/personal/school-invitation/route';
import {SchoolInvitation} from '../app/components/shida/school-invitation';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../app/api/shida/employment/route-utils';

const token='only_isolated_session_for_school';
const session=PERSONAL_SESSION_COOKIE+'='+token;
const fetcher=vi.fn<typeof fetch>();
const post=(body:unknown,headers:Record<string,string>={})=>POST(new Request(
 'https://nihiloba.com/api/shida/personal/school-invitation/',{method:'POST',
 headers:{Origin:'https://nihiloba.com',Cookie:session,'Content-Type':'application/json',
 'X-Shida-Session':personalSessionBinding(token),...headers},body:typeof body==='string'?body:JSON.stringify(body)}));
const key={invitation_ref:'SSI_'+'f'.repeat(32),revision:1};
const draft={...key,name:'École de test',institution_type:'public',public_management:'non_conventionne',
 offered_levels:['primary'],expires_at:'2099-01-01T10:00:00Z'};
const read={action:'inspect'};
beforeEach(()=>{
 vi.stubEnv('SHIDA_API_BASE_URL','https://backend.test');
 vi.stubGlobal('fetch',fetcher);fetcher.mockReset();
});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
it('limits inspection to a single bound session without guardian cookies',async()=>{
 const invalid:Record<string,string>[]=[{Cookie:''},{Cookie:session+'; '+session},{'X-Shida-Session':'stale'},{Origin:'https://other.test'}];
 for(const headers of invalid){
   expect((await post(read,headers)).ok).toBe(false);
 }
 expect(fetcher).not.toHaveBeenCalled();
 fetcher.mockResolvedValueOnce(Response.json({invitation:{...draft,account_ref:'not_returned'},phone:'not_returned'}));
 const response=await post(read);
 expect(response.headers.get('cache-control')).toContain('no-store');
 expect(await response.json()).toEqual({invitation:draft});
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/parent-school-requests/setup-invitation');
 expect(fetcher.mock.calls[0][1]).toMatchObject({method:'GET',cache:'no-store',redirect:'manual'});
});
it('rejects unsolicited fields, stale revisions and duplicate keys before forwarding',async()=>{
 for(const body of [{...read,account_ref:'USR_someone'},{...key,accepted:1},{...key,revision:0,accepted:true},
   {...key,accepted:false,name:'changed'},'{"action":"inspect","action":"inspect"}']){
   expect((await post(body)).status).toBe(422);
 }
 expect(fetcher).not.toHaveBeenCalled();
});
it('rejects expired drafts, mixed governance and unsound levels',async()=>{
 for(const bad of [{expires_at:'2020-01-01'},{institution_type:'private'},{offered_levels:['primary','primary']}]){
   fetcher.mockResolvedValueOnce(Response.json({invitation:{...draft,...bad}}));
   expect((await post(read)).status).toBe(502);
 }
});
it.each([true,false])('checks the exact decision echoed by the service (%s)',async accepted=>{
 const status=accepted?'accepted':'declined';
 fetcher.mockResolvedValueOnce(Response.json({status,phone:'hidden'}));
 expect(await (await post({...key,accepted})).json()).toEqual({status});
 expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({...key,accepted});
 fetcher.mockResolvedValueOnce(Response.json({status:'approved'}));
 expect((await post({...key,accepted})).status).toBe(502);
});
it('renders a private entry point in all four languages without prefetch',()=>{
 const labels=(['fr','en','ln','sw'] as const).map(locale=>renderToStaticMarkup(<SchoolInvitation binding={token} locale={locale}/>));
 expect(new Set(labels).size).toBe(4);
 expect(labels.join('')).not.toContain(token);
 expect(fetcher).not.toHaveBeenCalled();
});

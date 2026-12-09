import {beforeEach,expect,it,vi} from 'vitest';
const state=vi.hoisted(()=>({token:'synthetic-trust-session-token-123456'}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>({value:state.token})})}));
import {personalSessionBinding} from '../app/api/shida/employment/route-utils';
import {GET,PUT,POST,DELETE} from '../app/api/shida/personal/trust/[[...path]]/route';
import {GET as PUBLIC} from '../app/api/shida/public-trust/[marketplace]/[subject]/route';
const context=(path:string)=>({params:Promise.resolve({path:path.split('/')})});
const request=(path:string,method='GET',body?:unknown,headers:Record<string,string>={})=>new Request('https://nihiloba.com/api/shida/personal/trust/'+path,{method,headers:{'x-shida-session':personalSessionBinding(state.token),...(body?{'Content-Type':'application/json',Origin:'https://nihiloba.com'}:{}),...headers},body:body?JSON.stringify(body):undefined});
beforeEach(()=>{vi.stubEnv('SHIDA_API_BASE_URL','https://api.nihiloba.com');vi.stubGlobal('fetch',vi.fn(async()=>Response.json({eligible:true,criteria:[],existing_review:null})));});
it('requires bound personal session for eligible activity reads',async()=>{
 const path='activities/wenze/SH-SO-123456789A/review';expect((await GET(request(path),context(path))).status).toBe(200);
 vi.mocked(fetch).mockClear();expect((await GET(request(path,'GET',undefined,{'x-shida-session':'old'}),context(path))).status).toBe(401);expect(fetch).not.toHaveBeenCalled();
});
it('rejects arbitrary writes, cross origin and overposted reports',async()=>{
 const path='reports';expect((await POST(request(path,'POST',{marketplace:'wenze',target_type:'transaction',target_ref:'SH-SO-123456789A',reason:'harassment',extra:'private'}),context(path))).status).toBe(422);
 expect((await POST(request(path,'POST',{marketplace:'wenze',target_type:'transaction',target_ref:'SH-SO-123456789A',reason:'harassment'},{Origin:'https://evil.example'}),context(path))).status).toBe(403);
 expect((await PUT(request('activities/wenze/SH-SO-123456789A/review','PUT',{rating:6}),context('activities/wenze/SH-SO-123456789A/review'))).status).toBe(422);
 expect((await DELETE(request('reports/SCT_test','DELETE',{}),context('reports/SCT_test'))).status).toBe(404);expect(fetch).not.toHaveBeenCalled();
});
it('forwards only allowed private context and hides upstream private errors',async()=>{
 const path='reports';expect((await POST(request(path,'POST',{marketplace:'wenze',target_type:'transaction',target_ref:'SH-SO-123456789A',reason:'harassment',channel:'external'}),context(path))).status).toBe(200);
 const [url,init]=vi.mocked(fetch).mock.calls[0];expect(String(url)).toBe('https://api.nihiloba.com/api/dashboard/personal/trust/reports');expect((init?.headers as Record<string,string>).Cookie).toBe('shida_dashboard_session='+state.token);
 vi.mocked(fetch).mockResolvedValueOnce(Response.json({detail:'private user information'},{status:403}));const failure=await GET(request('reports'),context('reports'));expect(failure.status).toBe(403);expect(await failure.json()).toEqual({detail:'trust_unavailable'});
});
it('accepts Employment reports and blocks only through a bound Personal session',async()=>{
 const report={marketplace:'employment',target_type:'conversation',target_ref:'APP_owned',reason:'payment_request',message:'Asked me to pay',channel:'web',language:'sw'};
 expect((await POST(request('reports','POST',report),context('reports'))).status).toBe(200);
 expect((await POST(request('reports','POST',{...report,target_type:'provider',target_ref:'BUS_owned',reason:'discrimination'}),context('reports'))).status).toBe(200);
 const block='blocks/employment/APP_owned';
 expect((await PUT(request(block,'PUT',{}),context(block))).status).toBe(200);
 expect((await DELETE(request(block,'DELETE',{}),context(block))).status).toBe(200);
 vi.mocked(fetch).mockClear();
 expect((await POST(request('reports','POST',{...report,target_ref:'APP_../other'}),context('reports'))).status).toBe(422);
 expect(fetch).not.toHaveBeenCalled();
});
const substitution={marketplace:'meda',target_type:'conversation',target_ref:'MEQ_test',reason:'content_substitution',message:'The contents differed from the listing',channel:'web',language:'en'};
it('forwards a content substitution report for an exact Meda conversation through the bound session',async()=>{
 const response=await POST(request('reports','POST',substitution),context('reports'));
 expect(response.status).toBe(200);
 const [,init]=vi.mocked(fetch).mock.calls[0];
 expect(JSON.parse(String(init?.body))).toEqual(substitution);
 expect(response.headers.get('cache-control')).toContain('no-store');
});
it('allows Meda transaction safety reasons only for an exact transaction reference',async()=>{
 const body={marketplace:'meda',target_type:'transaction',target_ref:'MTX_test',reason:'parcel_mismatch',message:'Contents differ',language:'en'};
 expect((await POST(request('reports','POST',body),context('reports'))).status).toBe(200);
 expect(JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body))).toEqual(body);
 expect((await POST(request('reports','POST',{...body,photo_refs:['MPH_test']}),context('reports'))).status).toBe(200);
 vi.mocked(fetch).mockClear();
 for(const change of [{marketplace:'wenze'},{target_type:'conversation'},{target_ref:'MEQ_test'},{reason:'unknown_reason'},
  {photo_refs:['MPH_test','MPH_test']},{photo_refs:['foreign_ref']},{photo_refs:Array.from({length:6},(_,i)=>`MPH_${i}`)}]){
  expect((await POST(request('reports','POST',{...body,...change}),context('reports'))).status).toBe(422);
 }
 expect(fetch).not.toHaveBeenCalled();
 const review='activities/meda/MEQ_test/review';
 expect((await PUT(request(review,'PUT',{rating:5,comment:'x'.repeat(501)}),context(review))).status).toBe(422);
});
it.each([
 {marketplace:'wenze'},
 {target_type:'publication'},
 {target_type:'transaction'},
 {target_ref:'MED_test'},
 {target_ref:'MEQ_'},
])('rejects content substitution outside an exact Meda conversation (%j)',async overrides=>{
 const response=await POST(request('reports','POST',{...substitution,...overrides}),context('reports'));
 expect(response.status).toBe(422);
 expect(fetch).not.toHaveBeenCalled();
});
it('bounds public reputation queries and avoids private cookies',async()=>{
 const result=await PUBLIC(new Request('https://nihiloba.com/api/shida/public-trust/wenze/STO_test?page_size=10'),{params:Promise.resolve({marketplace:'wenze',subject:'STO_test'})});expect(result.status).toBe(200);
 const [,init]=vi.mocked(fetch).mock.calls[0];expect((init?.headers as Record<string,string>).Cookie).toBeUndefined();
 const invalid=await PUBLIC(new Request('https://nihiloba.com/api/shida/public-trust/wenze/STO_test?page_size=50'),{params:Promise.resolve({marketplace:'wenze',subject:'STO_test'})});expect(invalid.status).toBe(422);
});
it('keeps Meda reputation tied to the existing member session',async()=>{
 const url='https://nihiloba.com/api/shida/public-trust/meda/MED_test';const params={params:Promise.resolve({marketplace:'meda',subject:'MED_test'})};
 expect((await PUBLIC(new Request(url),params)).status).toBe(401);expect(fetch).not.toHaveBeenCalled();
 expect((await PUBLIC(new Request(url,{headers:{'x-shida-session':personalSessionBinding(state.token)}}),params)).status).toBe(200);
 const [,init]=vi.mocked(fetch).mock.calls[0];expect((init?.headers as Record<string,string>).Cookie).toBe('shida_dashboard_session='+state.token);
});
it('preserves support and appeal access while validating bounded writes',async()=>{
 expect((await GET(request('restrictions'),context('restrictions'))).status).toBe(200);
 expect((await POST(request('restrictions/RST_test/appeal','POST',{message:'Please review this decision',language:'en'}),context('restrictions/RST_test/appeal'))).status).toBe(200);
 expect((await POST(request('reports/SCT_test/information','POST',{message:'Additional context',request_id:'123e4567-e89b-42d3-a456-426614174000'}),context('reports/SCT_test/information'))).status).toBe(200);
 vi.mocked(fetch).mockClear();
 expect((await POST(request('restrictions/RST_test/appeal','POST',{message:' ',language:'en'}),context('restrictions/RST_test/appeal'))).status).toBe(422);
 expect((await POST(request('reports/SCT_test/information','POST',{message:'Answer',request_id:'not-a-uuid'}),context('reports/SCT_test/information'))).status).toBe(422);
 expect(fetch).not.toHaveBeenCalled();
});
it('blocks and unblocks only a bound Wenze, Meda or Services context',async()=>{
 const path='blocks/wenze/MSG_test';expect((await GET(request(path),context(path))).status).toBe(200);
 expect((await PUT(request(path,'PUT',{}),context(path))).status).toBe(200);
 expect((await DELETE(request(path,'DELETE',{}),context(path))).status).toBe(200);
 const service='blocks/services/MSG_test';expect((await PUT(request(service,'PUT',{}),context(service))).status).toBe(200);
 vi.mocked(fetch).mockClear();expect((await PUT(request('blocks/restaurant/MSG_test','PUT',{}),context('blocks/restaurant/MSG_test'))).status).toBe(404);expect(fetch).not.toHaveBeenCalled();
});
it('reads a provider review revision and bounds its public response',async()=>{
 const path='reviews/RVW_test/response';
 expect((await GET(request(path),context(path))).status).toBe(200);
 expect((await PUT(request(path,'PUT',{response:'Thank you',expected_revision:2}),context(path))).status).toBe(200);
 vi.mocked(fetch).mockClear();
 expect((await PUT(request(path,'PUT',{response:'x'.repeat(1001),expected_revision:2}),context(path))).status).toBe(422);
 expect((await PUT(request(path,'PUT',{response:'Thank you'}),context(path))).status).toBe(422);
 expect(fetch).not.toHaveBeenCalled();
});
it('withdraws only an exact authored activity review with a revision',async()=>{
 const path='activities/restaurant/RRS_test/review/withdraw';
 expect((await POST(request(path,'POST',{review_ref:'RVW_test',expected_revision:2}),context(path))).status).toBe(200);
 vi.mocked(fetch).mockClear();
 expect((await POST(request(path,'POST',{review_ref:'RVW_other'}),context(path))).status).toBe(422);
 expect(fetch).not.toHaveBeenCalled();
});

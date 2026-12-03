import {beforeEach,describe,expect,it,vi} from 'vitest';
const state=vi.hoisted(()=>({token:'synthetic-meda-session-token-123456'}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>({value:state.token})})}));
import {personalSessionBinding} from '../app/api/shida/employment/route-utils';
import {GET,POST} from '../app/api/shida/personal/meda/[[...path]]/route';
import {GET as PUBLIC} from '../app/api/shida/meda/[[...path]]/route';
import {medaCopy} from '../app/lib/meda-copy';
const context=(path:string)=>({params:Promise.resolve({path:path.split('/')})});
const request=(path:string,method='GET',headers:Record<string,string>={},body?:string)=>new Request('https://nihiloba.com/api/shida/personal/meda/'+path,{method,headers:{'x-shida-session':personalSessionBinding(state.token),...headers},body});
beforeEach(()=>{vi.stubGlobal('fetch',vi.fn(async()=>Response.json({items:[],page:1,has_more:false})));});
describe('Meda gateway',()=>{
 it('keeps WhatsApp text-relay consent behind Personal binding and same-origin mutation',async()=>{
  const path='relay-preference',body=JSON.stringify({whatsapp_text_relay:true});
  expect((await GET(request(path),context(path))).status).toBe(200);
  expect(String(vi.mocked(fetch).mock.calls[0][0])).toBe('https://api.nihiloba.com/api/dashboard/personal/meda/relay-preference');
  vi.mocked(fetch).mockClear();
  expect((await GET(request(path,'GET',{'x-shida-session':'wrong'}),context(path))).status).toBe(401);
  expect((await POST(request(path,'POST',{'Content-Type':'application/json',Origin:'https://evil.example'},body),context(path))).status).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
  expect((await POST(request(path,'POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},body),context(path))).status).toBe(200);
  expect(vi.mocked(fetch).mock.calls[0][1]).toMatchObject({method:'POST',body,redirect:'manual'});
 });
 it('keeps airport references behind the existing Personal binding',async()=>{
  expect((await GET(request('airports'),context('airports'))).status).toBe(200);
  vi.mocked(fetch).mockClear();expect((await GET(request('airports','GET',{'x-shida-session':'wrong'}),context('airports'))).status).toBe(401);expect(fetch).not.toHaveBeenCalled();
 });
 it.each(['listings/MED_synthetic/proposals','enquiries/MEQ_synthetic/proposal'])('allows only the bound proposal mutation path %s',async path=>{
  expect((await POST(request(path,'POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},'{}'),context(path))).status).toBe(200);
  vi.mocked(fetch).mockClear();expect((await POST(request(path,'POST',{'Content-Type':'application/json',Origin:'https://evil.example'},'{}'),context(path))).status).toBe(403);expect(fetch).not.toHaveBeenCalled();
 });
 it('forwards transaction actions only with the bound session and same-origin request',async()=>{
  const path='enquiries/MEQ_synthetic/transaction',body=JSON.stringify({action:'confirm_handover',revision:4,version:2,operation_key:'synthetic'});
  const headers={'Content-Type':'application/json',Origin:'https://nihiloba.com'};
  expect((await POST(request(path,'POST',headers,body),context(path))).status).toBe(200);
  expect(String(vi.mocked(fetch).mock.calls[0][0])).toBe(`https://api.nihiloba.com/api/dashboard/personal/meda/${path}`);
  vi.mocked(fetch).mockClear();
  expect((await POST(request(path,'POST',{...headers,'x-shida-session':'wrong'},body),context(path))).status).toBe(401);
  expect((await POST(request(path,'POST',{...headers,Origin:'https://evil.example'},body),context(path))).status).toBe(403);
  expect((await GET(request(path),context(path))).status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
 });
 it.each(['questions','shipment-requests'])('forwards only a bound POST for %s',async action=>{
  const path='listings/MED_synthetic/'+action,headers={'Content-Type':'application/json',Origin:'https://nihiloba.com'};
  const body=JSON.stringify({operation_key:'synthetic-replay',body:'Synthetic question'});
  const response=await POST(request(path,'POST',headers,body),context(path));
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toContain('no-store');
  const [url,init]=vi.mocked(fetch).mock.calls[0];
  expect(new URL(String(url)).pathname).toBe('/api/dashboard/personal/meda/'+path);
  expect(init).toMatchObject({method:'POST',body,redirect:'manual'});
  vi.mocked(fetch).mockClear();
  expect((await GET(request(path),context(path))).status).toBe(404);
  expect((await POST(request(path,'POST',{...headers,'x-shida-session':'wrong'},body),context(path))).status).toBe(401);
  expect((await POST(request(path,'POST',{...headers,Origin:'https://other.example'},body),context(path))).status).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
 });
 it('forwards the shipment capacity error with private response headers',async()=>{
  const path='listings/MED_synthetic/shipment-requests';
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({detail:'meda_capacity',private:'hidden'},{status:422}));
  const response=await POST(request(path,'POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},'{}'),context(path));
  expect(response.status).toBe(422);
  expect(await response.json()).toEqual({detail:'meda_capacity'});
  expect(response.headers.get('cache-control')).toContain('no-store');
 });
 it('requires the existing per-login binding before forwarding private reads',async()=>{
  const response=await GET(request('listings','GET',{'x-shida-session':'old-binding'}),context('listings'));
  expect(response.status).toBe(401);expect(fetch).not.toHaveBeenCalled();
 });
 it('forwards only the personal cookie and fixed upstream path',async()=>{
  const response=await GET(request('listings'),context('listings'));
  expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toContain('no-store');
  const [url,init]=vi.mocked(fetch).mock.calls[0];expect(String(url)).toBe('https://api.nihiloba.com/api/dashboard/personal/meda/listings');
  expect((init?.headers as Record<string,string>).Cookie).toBe('shida_dashboard_session='+state.token);
 });
 it('forwards only recognized owner status filters on the listings route',async()=>{
  expect((await GET(request('listings?status=expired&side=offer&page=2'),context('listings'))).status).toBe(200);
  expect(String(vi.mocked(fetch).mock.calls[0][0])).toBe('https://api.nihiloba.com/api/dashboard/personal/meda/listings?status=expired&side=offer&page=2');
  vi.mocked(fetch).mockClear();
  for(const path of ['listings?status=unknown','listings?status=draft&status=paused','enquiries?status=draft']){
   expect((await GET(request(path),context(path.split('?')[0]))).status).toBe(422);
  }
  expect(fetch).not.toHaveBeenCalled();
 });
 it('allows only bounded Meda activity and confirmed-transaction filters',async()=>{
  expect((await GET(request('enquiries?state=transaction&page=2'),context('enquiries'))).status).toBe(200);
  expect(String(vi.mocked(fetch).mock.calls[0][0])).toBe('https://api.nihiloba.com/api/dashboard/personal/meda/enquiries?state=transaction&page=2');
  vi.mocked(fetch).mockClear();
  for(const path of ['enquiries?state=unknown','enquiries?state=transaction&state=activity','listings?state=transaction']){
   expect((await GET(request(path),context(path.split('?')[0]))).status).toBe(422);
  }
  expect(fetch).not.toHaveBeenCalled();
 });
 it('allows the member-safe owner preview flag only for an exact discovery listing',async()=>{
  expect((await GET(request('discovery/MED_synthetic?member_preview=1'),context('discovery/MED_synthetic'))).status).toBe(200);
  expect(String(vi.mocked(fetch).mock.calls[0][0])).toBe('https://api.nihiloba.com/api/dashboard/personal/meda/discovery/MED_synthetic?member_preview=1');
  vi.mocked(fetch).mockClear();
  for(const path of ['listings/MED_synthetic?member_preview=1','discovery/MED_synthetic?member_preview=0','discovery/MED_synthetic?member_preview=1&member_preview=1']){
   expect((await GET(request(path),context(path.split('?')[0]))).status).toBe(422);
  }
  expect(fetch).not.toHaveBeenCalled();
 });
 it.each(['admin','listings/../../admin','enquiries/MEQ_test/read'])('rejects private GET outside the allowlist: %s',async path=>{
  expect((await GET(request('listings'),context(path))).status).toBe(404);expect(fetch).not.toHaveBeenCalled();
 });
 it.each([undefined,'https://evil.example'])('rejects mutations without a valid origin: %s',async origin=>{
  expect((await POST(request('listings','POST',{'Content-Type':'application/json',...(origin?{Origin:origin}:{})},'{}'),context('listings'))).status).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
 });
 it('rejects oversized bodies and duplicate query parameters',async()=>{
  expect((await POST(request('listings','POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},JSON.stringify({body:'x'.repeat(24001)})),context('listings'))).status).toBe(413);
  expect((await GET(request('listings?page=1&page=2'),context('listings'))).status).toBe(422);
 });
 it('preserves known validation errors and hides arbitrary backend details',async()=>{
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({detail:'meda_contact'},{status:422}));
  expect(await (await POST(request('listings','POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},'{}'),context('listings'))).json()).toEqual({detail:'meda_contact'});
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({detail:'private backend contents'},{status:500}));
  expect(await (await GET(request('listings'),context('listings'))).json()).toEqual({detail:'meda_unavailable'});
 });
 it.each(['meda_route_required','meda_title_required','meda_description_required','meda_sender_details_required',
  'meda_airport_details_required','meda_declaration_required','meda_airport_time_ambiguous',
  'meda_airport_time_nonexistent','meda_handover_before_departure','meda_container_terms_required'])('forwards the actionable authoring error %s',async detail=>{
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({detail,private:'hidden'},{status:422}));
  const response=await POST(request('listings/MED_synthetic','POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},'{}'),context('listings/MED_synthetic'));
  expect(response.status).toBe(422);
  expect(await response.json()).toEqual({detail});
  expect(response.headers.get('cache-control')).toContain('no-store');
 });
 it.each([
  ['listings/MED_synthetic',422,'meda_photos_required'],
  ['photos',422,'meda_photo_limit'],
  ['photos',413,'meda_photo_too_large'],
  ['photos',408,'meda_upload_failed'],
 ] as const)('preserves the photo error at %s (%d %s)',async (path,status,detail)=>{
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({detail,private:'hidden'},{status,headers:{'Set-Cookie':'untrusted=1'}}));
  const response=await POST(request(path,'POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},'{}'),context(path));
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({detail});
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(response.headers.get('set-cookie')).toBeNull();
 });
 it('labels oversized photo bodies rejected at the gateway',async()=>{
  const response=await POST(request('photos','POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},JSON.stringify({data:'x'.repeat(7100001)})),context('photos'));
  expect(response.status).toBe(413);
  expect(await response.json()).toEqual({detail:'meda_photo_too_large'});
  expect(fetch).not.toHaveBeenCalled();
 });
 it.each(['1','60','3600','86400','000060'])('preserves429 with only a bounded Retry-After value (%s)',async delay=>{
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({detail:{code:'rate_limited',private:'must not pass'}},{status:429,headers:{'Retry-After':delay,'Set-Cookie':'untrusted=1','X-Upstream-Private':'hidden'}}));
  const response=await POST(request('listings','POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},'{}'),context('listings'));
  expect(response.status).toBe(429);expect(await response.json()).toEqual({detail:'meda_rate_limited'});expect(response.headers.get('retry-after')).toBe(String(Number(delay)));
  expect(response.headers.get('set-cookie')).toBeNull();expect(response.headers.get('x-upstream-private')).toBeNull();expect(response.headers.get('cache-control')).toContain('no-store');expect(response.headers.get('vary')).toContain('Cookie');expect(fetch).toHaveBeenCalledTimes(1);
 });
 it.each(['0','-1','86401','999999999','1.5','1e3','Infinity','30,60','Sat, 21 Nov 2026 15:00:00 GMT','invalid'])('drops invalid or excessive Retry-After without hiding429 (%s)',async delay=>{
  vi.mocked(fetch).mockResolvedValueOnce(new Response('not-json',{status:429,headers:{'Retry-After':delay}}));
  const response=await GET(request('listings'),context('listings'));expect(response.status).toBe(429);expect(response.headers.get('retry-after')).toBeNull();expect(await response.json()).toEqual({detail:'meda_rate_limited'});expect(fetch).toHaveBeenCalledTimes(1);
 });
 it('retains fail-closed503 with a bounded availability delay and safe generic details',async()=>{
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({detail:{code:'temporarily_unavailable',private:'hidden'}},{status:503,headers:{'Retry-After':'60'}}));
  const response=await POST(request('listings','POST',{'Content-Type':'application/json',Origin:'https://nihiloba.com'},'{}'),context('listings'));
  expect(response.status).toBe(503);expect(await response.json()).toEqual({detail:'meda_unavailable'});expect(response.headers.get('retry-after')).toBe('60');expect(fetch).toHaveBeenCalledTimes(1);
 });
 it('does not forward Retry-After on unrelated errors',async()=>{
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({detail:'private'},{status:403,headers:{'Retry-After':'60'}}));
  const response=await GET(request('listings'),context('listings'));expect(response.status).toBe(403);expect(response.headers.get('retry-after')).toBeNull();
 });
 it('allows only anonymous listing previews and drops private fields',async()=>{
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({items:[{reference:'MED_synthetic',title:'Available space',category:'luggage',side:'offer',origin_city:'Paris',origin_country:'FR',destination_city:'Kinshasa',destination_country:'CD',departure_at:'2026-12-10',capacity:5,unit:'kg',price:15,currency:'EUR',price_basis:'kg',description:'private',details:{flight:'private'},publisher_profile:{display_name:'Amina M.',avatar:{url:'/api/meda/listings/MED_synthetic/avatar/abc'},phone:'private'}}],page:1,has_more:false,secret:'private'}));
  const result=await PUBLIC(request('listings?side=offer'),context('listings'));
  expect(result.status).toBe(200);
  expect(result.headers.get('cache-control')).toBe('no-store');
  const payload=await result.json();expect(payload.items[0].title).toBe('Available space');
  expect(JSON.stringify(payload)).not.toContain('private');
  expect(result.headers.get('set-cookie')).toBeNull();
  expect(String(vi.mocked(fetch).mock.calls[0][0])).toBe('https://api.nihiloba.com/api/meda/listings?side=offer');
  vi.mocked(fetch).mockClear();
  expect((await PUBLIC(request('listings/MED_synthetic'),context('listings/MED_synthetic'))).status).toBe(404);
  expect((await PUBLIC(request('listings?page=1&page=2'),context('listings'))).status).toBe(422);
  expect(fetch).not.toHaveBeenCalled();
 });
 it('serves only source-bound public avatars without shared caching',async()=>{
  vi.mocked(fetch).mockResolvedValueOnce(new Response(new Uint8Array([0xff,0xd8,0xff]),{headers:{'Content-Type':'image/jpeg','Set-Cookie':'untrusted=1'}}));
  const response=await PUBLIC(request('listings'),context('listings/MED_synthetic/avatar/abc'));
  expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toBe('no-store');
  expect(response.headers.get('set-cookie')).toBeNull();
  expect(String(vi.mocked(fetch).mock.calls[0][0])).toBe('https://api.nihiloba.com/api/meda/listings/MED_synthetic/avatar/abc');
  vi.mocked(fetch).mockClear();
  expect((await PUBLIC(request('listings'),context('listings/MED_synthetic/avatar/abc/extra'))).status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
 });
 it('has complete localized copy without raw error keys',()=>{
  const keys=Object.keys(medaCopy.en).sort();for(const copy of Object.values(medaCopy)){expect(Object.keys(copy).sort()).toEqual(keys);for(const [key,value] of Object.entries(copy)){expect(value.trim()).not.toBe('');if(key.startsWith('meda_'))expect(value).not.toBe(key);}}
 });
});

import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const jar=new Map<string,string>();
vi.mock('next/headers',()=>({cookies:async()=>({get:(key:string)=>jar.has(key)?{value:jar.get(key)}:undefined})}));
import {GET,PATCH} from '../app/api/shida/personal/restaurants/[[...path]]/route';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../app/api/shida/employment/route-utils';
import {allowedSellerRoute,validSellerBody} from '../app/lib/restaurant-seller-contract';
const token='isolated_restaurant_location_session_12345',fetcher=vi.fn<typeof fetch>();
const path=['RST_test','location'],context={params:Promise.resolve({path})};
const location={revision:'2026-12-05T00:00:00Z',country_code:'CD',city:'Kinshasa',commune:'Lemba',quartier:null,public_address:null,landmark:null,address_visibility:'broad',timezone_name:'Africa/Kinshasa',private_avenue:'Private street',private_number:'12',private_latitude:-4.3,private_longitude:15.3,location_confirmed:true};
const url='https://nihiloba.com/api/shida/personal/restaurants/RST_test/location?language=fr';
const headers=()=>({'x-shida-session':personalSessionBinding(token),Origin:'https://nihiloba.com','Content-Type':'application/json'});
const request=(method='GET',body?:unknown,extra:Record<string,string>={})=>new Request(url,{method,headers:{...headers(),...extra},body:body===undefined?undefined:JSON.stringify(body)});
beforeEach(()=>{jar.set(PERSONAL_SESSION_COOKIE,token);vi.stubGlobal('fetch',fetcher);fetcher.mockReset();fetcher.mockImplementation(async()=>Response.json({...location,internal_owner_id:99,secret_note:'never forward'}));});
afterEach(()=>{vi.unstubAllGlobals();jar.clear();});

it('allows only exact owner location reads and projects private fields with no-store',async()=>{
 expect(allowedSellerRoute('RST_test/location','GET')).toBe(true);
 expect(allowedSellerRoute('RST_test/location','POST')).toBe(false);
 expect((await GET(request('GET',undefined,{'x-shida-session':'stale'}),context)).status).toBe(401);
 const response=await GET(request(),context);
 expect(response.status).toBe(200);
 expect(response.headers.get('cache-control')).toContain('no-store');
 expect(await response.json()).toEqual(location);
 expect(String(fetcher.mock.calls[0][0])).toBe('https://api.nihiloba.com/api/dashboard/personal/restaurants/RST_test/location?language=fr');
});

it('bounds edited fields and forwards only the authenticated patch',async()=>{
 const body={expected_updated_at:location.revision,fields:{private_avenue:'New street'}};
 expect(validSellerBody('RST_test/location','PATCH',body)).toBe(true);
 expect((await PATCH(request('PATCH',body),context)).status).toBe(200);
 expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual(body);
 fetcher.mockClear();
 for(const fields of [{private_avenue:'New',owner_id:1},{private_latitude:1},{country_code:'US'},{confirm_location:false,city:'Kinshasa'},{address_visibility:['public']}])
  expect((await PATCH(request('PATCH',{...body,fields}),context)).status).toBe(422);
 expect((await PATCH(request('PATCH',body,{Origin:'https://evil.test'}),context)).status).toBe(403);
 expect(fetcher).not.toHaveBeenCalled();
});

it('does not disclose malformed upstream location responses',async()=>{
 fetcher.mockResolvedValueOnce(Response.json({...location,private_avenue:{unexpected:'value'}}));
 expect((await GET(request(),context)).status).toBe(502);
 fetcher.mockResolvedValueOnce(Response.json({...location,address_visibility:['public']}));
 expect((await GET(request(),context)).status).toBe(502);
});

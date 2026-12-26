import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const token='isolated_notification_session_123456';
const jar=new Map<string,string>();
vi.mock('next/headers',()=>({cookies:async()=>({get:(key:string)=>jar.has(key)?{value:jar.get(key)}:undefined})}));
import {GET,POST,PUT} from '../app/api/shida/personal/notifications/[[...path]]/route';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../app/api/shida/employment/route-utils';
const upstream=vi.fn<typeof fetch>();
const context=(path='')=>({params:Promise.resolve({path:path?path.split('/'):[]})});
const request=(path='',method='GET',headers:Record<string,string>={},body='{}')=>new Request('https://nihiloba.com/api/shida/personal/notifications/'+path,{method,headers:{Origin:'https://nihiloba.com','X-Shida-Session':personalSessionBinding(token),'Content-Type':'application/json',...headers},...(method==='GET'?{}:{body})});
beforeEach(()=>{jar.set(PERSONAL_SESSION_COOKIE,token);vi.stubEnv('SHIDA_API_BASE_URL','https://backend.test');vi.stubGlobal('fetch',upstream);upstream.mockReset().mockImplementation(async()=>Response.json({items:[],next_cursor:null}));});
afterEach(()=>{jar.clear();vi.unstubAllGlobals();vi.unstubAllEnvs();});
it('requires the current session binding, same-site requests and valid operations',async()=>{
 expect((await GET(request('count','GET',{'X-Shida-Session':'old'}),context('count'))).status).toBe(401);
 expect((await POST(request('actions','POST',{Origin:'https://foreign.test'}),context('actions'))).status).toBe(403);
 expect((await GET(request('?context_ref=BUS_other'),context())).status).toBe(404);
 expect((await GET(request('?limit=10&limit=20'),context())).status).toBe(404);
 expect((await POST(request('NTF_test/delete','POST'),context('NTF_test/delete'))).status).toBe(404);
 expect(upstream).not.toHaveBeenCalled();
});
it('forwards the fixed context, bounded query and private session cookie',async()=>{
 const response=await GET(request('?language=sw&mode=unread'),context());
 expect(response.headers.get('cache-control')).toContain('no-store');
 expect(String(upstream.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/notifications/personal?language=sw&mode=unread');
 expect(upstream.mock.calls[0][1]?.redirect).toBe('manual');
 expect((upstream.mock.calls[0][1]?.headers as Record<string,string>).Cookie).toBe('shida_dashboard_session='+token);
});
it('bounds writes and redacts upstream errors',async()=>{
 expect((await PUT(request('preferences','PUT',{},'x'.repeat(21000)),context('preferences'))).status).toBe(413);
 upstream.mockResolvedValue(Response.json({detail:'private backend data'},{status:403}));
 const response=await POST(request('NTF_test/handoff','POST'),context('NTF_test/handoff'));
 expect(response.status).toBe(403);expect(await response.text()).not.toContain('private backend data');
});

it('uses the canonical personal delivery-preference endpoints for reads and writes',async()=>{
 await GET(request('delivery-preferences'),context('delivery-preferences'));
 expect(String(upstream.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/notifications/personal/delivery-preferences');
 const body=JSON.stringify({mode:'daily',daily_time:'08:30',timezone_name:'Africa/Kinshasa'});
 expect((await PUT(request('delivery-preferences','PUT',{},body),context('delivery-preferences'))).status).toBe(200);
 expect(upstream.mock.calls[1][1]?.body).toBe(body);
 expect((await PUT(request('delivery-preferences','PUT',{'X-Shida-Session':'old'},body),context('delivery-preferences'))).status).toBe(401);
});
it("limits communication to the bound Personal session with exact consent changes",async()=>{
 const root="communication/preferences";
 const generation="a".repeat(64);
 const choices={synthetic:false,email_available:true,preferences:[],generation,
  marketing:{revision:0,enabled:false,policy:"inbox-offers-v1"}};
 upstream.mockImplementation(async()=>Response.json({...choices,login_email:"never",other:"hidden"}));
 expect((await GET(request(root,"GET",{"X-Shida-Session":"other"}),context(root))).status).toBe(401);
 expect((await GET(request(root+"?language=en"),context(root))).status).toBe(404);
 expect((await GET(request(root+"/device"),context(root+"/device"))).status).toBe(404);
 expect((await GET(request(root),context(root))).status).toBe(200);
 expect(await (await GET(request(root),context(root))).json()).toEqual(choices);
 expect(String(upstream.mock.calls[0][0])).toBe("https://backend.test/api/dashboard/notifications/personal/"+root);
 const put=(key:string,data:object,origin="https://nihiloba.com")=>PUT(request(root+"/"+key,"PUT",{Origin:origin},JSON.stringify(data)),context(root+"/"+key));
 const email={category:"orders",revision:0,enabled:true,generation};
 for(const value of [{...email,category:"security"},{...email,enabled:1},{...email,account_id:2},{...email,generation:null}])
  expect((await put("email",value)).status).toBe(422);
 expect((await put("offers",{...choices.marketing,policy:"other"})).status).toBe(422);
 expect((await put("email",email,"https://outside.invalid")).status).toBe(403);
 expect(upstream).toHaveBeenCalledTimes(2);
 upstream.mockImplementation(async()=>Response.json({saved:true,secret:"hidden"}));
 expect(await (await put("offers",choices.marketing)).json()).toEqual({saved:true});
 expect(await (await put("email",email)).json()).toEqual({saved:true});
 upstream.mockResolvedValueOnce(Response.json({private:"hidden"},{status:409}));
 const conflict=await put("email",email);
 expect(conflict.status).toBe(409);
 expect(await conflict.json()).toEqual({detail:"notification_unavailable"});
 upstream.mockResolvedValueOnce(Response.json({...choices,synthetic:true}));
 expect((await GET(request(root),context(root))).status).toBe(503);
 upstream.mockImplementationOnce(async()=>Response.json({...choices,email_delivery_configured:true,login_email:"never"}));
 expect(await (await GET(request(root),context(root))).json()).toEqual({...choices,email_delivery_configured:true});
 upstream.mockImplementationOnce(async()=>Response.json({...choices,email_delivery_configured:"true"}));
 expect(await (await GET(request(root),context(root))).json()).toEqual(choices);
});

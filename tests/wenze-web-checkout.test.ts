import {beforeEach,afterEach,it,expect,vi} from 'vitest';
const jar=new Map<string,string>();
vi.mock('next/headers',()=>({cookies:async()=>({get:(key:string)=>jar.has(key)?{value:jar.get(key)}:undefined})}));
import {POST} from '../app/api/shida/cart/confirm/route';
import {PUT} from '../app/api/shida/cart/fulfillment/route';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../app/api/shida/employment/route-utils';
const session='isolated_checkout_session_fixture_12345',fetcher=vi.fn<typeof fetch>();
function request(body:object,headers:Record<string,string>={},method='POST'){return new Request('https://nihiloba.com/api/shida/cart/confirm/',{method,headers:{Origin:'https://nihiloba.com','Content-Type':'application/json','X-Shida-Session':personalSessionBinding(session),...headers},body:JSON.stringify(body)});}
beforeEach(()=>{jar.set(PERSONAL_SESSION_COOKIE,session);jar.set('nihiloba_shida_cart','isolated_cart');vi.stubEnv('SHIDA_API_BASE_URL','https://backend.test');vi.stubGlobal('fetch',fetcher);fetcher.mockReset();fetcher.mockResolvedValue(Response.json({reference:'WNO_test',created:true,private_address:'not for browser'}));});
afterEach(()=>{jar.clear();vi.unstubAllGlobals();vi.unstubAllEnvs();});
it('binds cookie authority, forwards idempotency and returns only the confirmation',async()=>{const response=await POST(request({idempotency_key:'checkout-test-key'}));expect(response.status).toBe(201);expect(response.headers.get('cache-control')).toContain('private, no-store');expect(await response.json()).toEqual({reference:'WNO_test',created:true,whatsapp_url:null});expect(String(fetcher.mock.calls[0][0])).toContain('/api/v1/carts/isolated_cart/confirm-web');expect((fetcher.mock.calls[0][1]?.headers as Record<string,string>).Cookie).toBe('shida_dashboard_session='+session);});
it.each([{buyer_id:1,idempotency_key:'checkout-test-key'},{idempotency_key:'bad'},{}])('rejects unbounded or injected authority %j',async body=>{expect((await POST(request(body))).status).toBe(422);expect(fetcher).not.toHaveBeenCalled();});
it('rejects stale session and cross-site requests',async()=>{expect((await POST(request({idempotency_key:'checkout-test-key'},{'X-Shida-Session':'stale'}))).status).toBe(401);expect((await POST(request({idempotency_key:'checkout-test-key'},{Origin:'https://attacker.test'}))).status).toBe(403);expect(fetcher).not.toHaveBeenCalled();});
it('requires cart and hides upstream diagnostics',async()=>{jar.delete('nihiloba_shida_cart');expect((await POST(request({idempotency_key:'checkout-test-key'}))).status).toBe(404);jar.set('nihiloba_shida_cart','isolated_cart');fetcher.mockResolvedValue(Response.json({detail:'private database string'},{status:500}));const response=await POST(request({idempotency_key:'checkout-test-key'}));expect(await response.text()).not.toContain('database');});
it('rejects fulfillment owner injection and unsupported choices',async()=>{expect((await PUT(request({store_reference:'WNZ_test',method:'pickup',user_id:1},{},'PUT'))).status).toBe(422);expect((await PUT(request({store_reference:'WNZ_test',method:'unsupported'},{},'PUT'))).status).toBe(422);expect(fetcher).not.toHaveBeenCalled();});

it('returns only opaque seller references and no bearer access from new individual confirmation',async()=>{
 fetcher.mockResolvedValue(Response.json({reference:'SH-ORDER_fixture',created:true,seller_references:['SH-SO-first','https://other.test/token','SH-SO-first','SH-SO-second'],whatsapp_url:null,order_token:'private-fixture',order_url:'https://other.test/token'}));
 const response=await POST(request({idempotency_key:'checkout-test-key'}));
 expect(response.status).toBe(201);
 expect(await response.json()).toEqual({reference:'SH-ORDER_fixture',created:true,whatsapp_url:null,seller_references:['SH-SO-first','SH-SO-second']});
 expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({idempotency_key:'checkout-test-key'});
});

it.each(['cash_not_available','personal_checkout_required','self_purchase'])('preserves the guarded checkout conflict %s',async code=>{
 fetcher.mockResolvedValue(Response.json({detail:{code:'cart_conflict',conflicts:[{code,item_reference:null,current_value:null}]}},{status:409}));
 const response=await POST(request({idempotency_key:'checkout-test-key'}));
 expect(response.status).toBe(409);
 expect(await response.json()).toEqual({error:{code:'cart_conflict',conflicts:[{code,item_reference:null,current_value:null}]}});
});

it('forwards the paired inquiry binding and exact reviewed cart version only on authenticated final confirm',async()=>{
 const body={idempotency_key:'checkout-test-key',inquiry_thread_ref:'MSG_inquiry',inquiry_cart_version:7};
 expect((await POST(request(body))).status).toBe(201);
 expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual(body);
});
it.each([{inquiry_thread_ref:'MSG_inquiry'},{inquiry_cart_version:7},{inquiry_thread_ref:'WNR_bad',inquiry_cart_version:7},{inquiry_thread_ref:'MSG_inquiry',inquiry_cart_version:'7'},{inquiry_thread_ref:'MSG_inquiry',inquiry_cart_version:0}])('rejects partial or invalid inquiry checkout binding %j',async input=>{
 expect((await POST(request({idempotency_key:'checkout-test-key',...input}))).status).toBe(422);
 expect(fetcher).not.toHaveBeenCalled();
});

import {CartClientError,checkoutRequiresNewReview} from '../app/services/shida/cart-browser-client';
it('requires a renewed review only for definite confirm-web noncommit conflicts',()=>{
 const conflict=(code:string)=>({code,item_reference:null,current_value:null});
 expect(checkoutRequiresNewReview(new CartClientError('cart_conflict',[conflict('price_changed')],409))).toBe(true);
 expect(checkoutRequiresNewReview(new CartClientError('cart_conflict',[conflict('stale_cart_version'),conflict('fulfillment_required')],409))).toBe(true);
 for(const error of [
  new CartClientError('api_unavailable'),new CartClientError('cart_conflict',[conflict('price_changed')],503),
  new CartClientError('wenze_conversation_binding_conflict',[],409),new CartClientError('wenze_idempotency_conflict',[],409),
  new CartClientError('cart_conflict',[],409),new CartClientError('cart_conflict',[conflict('price_changed'),conflict('unknown')],409),
 ])expect(checkoutRequiresNewReview(error)).toBe(false);
});

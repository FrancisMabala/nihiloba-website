import {beforeEach,afterEach,it,expect,vi} from 'vitest';
const jar=new Map<string,string>();
vi.mock('next/headers',()=>({cookies:async()=>({get:(key:string)=>jar.has(key)?{value:jar.get(key)}:undefined,set:(key:string,value:string)=>{if(value)jar.set(key,value);else jar.delete(key);}})}));
import {GET,PUT,POST} from '../app/api/shida/personal/wenze-buyer/[[...path]]/route';
import {GET as publicReviews} from '../app/api/shida/wenze-reviews/[store]/route';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../app/api/shida/employment/route-utils';
const token='isolated_buyer_session_fixture_12345',fetcher=vi.fn<typeof fetch>();
const context=(path:string)=>({params:Promise.resolve({path:path.split('/')})});
function req(path:string,method='GET',body?:object,headers:Record<string,string>={}){return new Request('https://nihiloba.com/api/shida/personal/wenze-buyer/'+path,{method,headers:{Origin:'https://nihiloba.com','X-Shida-Session':personalSessionBinding(token),'Content-Type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})});}
beforeEach(()=>{jar.set(PERSONAL_SESSION_COOKIE,token);vi.stubEnv('SHIDA_API_BASE_URL','https://backend.test');vi.stubGlobal('fetch',fetcher);fetcher.mockReset();fetcher.mockResolvedValue(Response.json({saved:true}));});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();jar.clear();});
it('forwards bounded order pagination without buyer identity parameters',async()=>{
 const response=await GET(req('orders?offset=20&limit=20'),context('orders'));
 expect(response.status).toBe(200);
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/personal/wenze-buyer/orders?offset=20&limit=20');
});
it('allows only read-only order updates and explicit read markers',async()=>{
 fetcher.mockImplementation(async()=>Response.json({updates:[],unread_count:0}));
 expect((await GET(req('orders/SO_fixture/updates'),context('orders/SO_fixture/updates'))).status).toBe(200);
 expect((await POST(req('orders/SO_fixture/updates/read','POST',{}),context('orders/SO_fixture/updates/read'))).status).toBe(200);
 expect((await POST(req('orders/SO_fixture/updates/send','POST',{body:'unsupported'}),context('orders/SO_fixture/updates/send'))).status).toBe(404);
 expect((await GET(req('orders/SO_fixture/updates?buyer_id=1'),context('orders/SO_fixture/updates'))).status).toBe(404);
});
it.each(['orders?user_id=1','orders?limit=51','orders?offset=-1','orders?limit=1&limit=2'])('rejects invalid order query %s',async path=>{
 expect((await GET(req(path),context('orders'))).status).toBe(404);
 expect(fetcher).not.toHaveBeenCalled();
});
it('forwards only cookie authority to the exact buyer target',async()=>{const path='relations/wenze_product/WNP_fixture';const result=await PUT(req(path,'PUT',{relation:'saved',enabled:true}),context(path));expect(result.status).toBe(200);expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/personal/wenze-buyer/'+path);expect(result.headers.get('cache-control')).toContain('private, no-store');expect((fetcher.mock.calls[0][1]?.headers as Record<string,string>).Cookie).toBe('shida_dashboard_session='+token);});
it('forwards only the bounded product state batch with cookie authority',async()=>{const path='relations/products/states',body={references:['WNP_fixture']};const response=await POST(req(path,'POST',body),context(path));expect(response.status).toBe(200);expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/personal/wenze-buyer/'+path);expect(fetcher.mock.calls[0][1]?.body).toBe(JSON.stringify(body));expect((fetcher.mock.calls[0][1]?.headers as Record<string,string>).Cookie).toBe('shida_dashboard_session='+token);expect(response.headers.get('cache-control')).toContain('private, no-store');expect((await GET(req(path),context(path))).status).toBe(404);expect((await POST(req(path+'?user_id=7','POST',body),context(path))).status).toBe(404);});
it('does not clear a newer session for a delayed background batch 401',async()=>{const path='relations/products/states';fetcher.mockResolvedValue(Response.json({},{status:401}));const response=await POST(req(path,'POST',{references:['WNP_fixture']}),context(path));expect(response.status).toBe(401);expect(jar.get(PERSONAL_SESSION_COOKIE)).toBe(token);});
it.each(['saved?user_id=123','relations/restaurant/RST_fixture','stores/WNZ_fixture/reviews/RVW_fixture/moderate','stores/../admin'])('rejects authority injection and unsupported paths: %s',async path=>{expect((await GET(req(path),context(path.split('?')[0]))).status).toBe(404);expect(fetcher).not.toHaveBeenCalled();});
it('rejects cross-site requests and stale session bindings',async()=>{expect((await GET(req('saved','GET',undefined,{'X-Shida-Session':'old'}),context('saved'))).status).toBe(401);const path='stores/WNZ_fixture/review';expect((await PUT(req(path,'PUT',{}, {Origin:'https://attacker.test'}),context(path))).status).toBe(403);expect((await GET(req('saved','GET',undefined,{'sec-fetch-site':'cross-site'}),context('saved'))).status).toBe(403);expect(fetcher).not.toHaveBeenCalled();});
it('bounds bodies and hides upstream diagnostic errors',async()=>{const path='stores/WNZ_fixture/review';expect((await PUT(req(path,'PUT',{comment:'x'.repeat(17000)}),context(path))).status).toBe(413);fetcher.mockResolvedValue(Response.json({detail:'private database path'},{status:500}));const response=await POST(req(path+'/withdraw','POST',{expected_revision:2}),context(path+'/withdraw'));expect(response.status).toBe(500);expect(await response.text()).not.toContain('database');});
it('clears expired cookies',async()=>{fetcher.mockResolvedValue(Response.json({},{status:401}));expect((await GET(req('saved'),context('saved'))).status).toBe(401);expect(jar.size).toBe(0);});
it('public reviews never forward buyer credentials and validate pagination',async()=>{const ctx={params:Promise.resolve({store:'WNZ_fixture'})};await publicReviews(new Request('https://nihiloba.com/api/shida/wenze-reviews/WNZ_fixture?page=2',{headers:{Cookie:'private=secret'}}),ctx);expect(fetcher.mock.calls[0][1]?.headers).toBeUndefined();expect(String(fetcher.mock.calls[0][0])).toContain('/api/public/shida/wenze/stores/WNZ_fixture/reviews?page=2');expect((await publicReviews(new Request('https://nihiloba.com/api/shida/wenze-reviews/WNZ_fixture?page=1&page=2'),ctx)).status).toBe(400);});

it('requires the Personal binding and forwards an exact participant-order detail read',async()=>{
 const path='orders/SH-SO-SYNTHETIC';
 expect((await GET(req(path,'GET',undefined,{'X-Shida-Session':'stale'}),context(path))).status).toBe(401);
 expect(fetcher).not.toHaveBeenCalled();
 fetcher.mockResolvedValueOnce(Response.json({detail:'private'}, {status:404}));
 const response=await GET(req(path),context(path));
 expect(response.status).toBe(404);
 expect(response.headers.get('cache-control')).toContain('private, no-store');
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/personal/wenze-buyer/'+path);
 expect(await response.json()).toEqual({detail:'wenze_buyer_unavailable'});
});

const proposal='proposals/WNR_fixture';
const transaction='transactions/SH-SO-123456ABCD';
it('streams only the authorized transaction QR response as private PNG',async()=>{
 const path=transaction+'/qr';
 expect((await GET(req(path,'GET',undefined,{'X-Shida-Session':'stale'}),context(path))).status).toBe(401);
 expect((await GET(req(path+'?action=confirm_cash'),context(path))).status).toBe(404);
 expect(fetcher).not.toHaveBeenCalled();
 const bytes=new Uint8Array([137,80,78,71]);
 fetcher.mockResolvedValueOnce(new Response(bytes,{headers:{'Content-Type':'image/png'}}));
 const response=await GET(req(path),context(path));
 expect(response.status).toBe(200);
 expect(response.headers.get('Content-Type')).toBe('image/png');
 expect(response.headers.get('Cache-Control')).toContain('private, no-store');
 expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/personal/wenze-buyer/'+path);
 expect((await GET(req(path),context(path))).status).toBe(502);
});
it('keeps transaction scans read only and requires origin for explicit actions',async()=>{
 const path=transaction+'/actions';
 expect((await GET(req(path),context(path))).status).toBe(404);
 expect((await POST(req(transaction+'/qr','POST',{}),context(transaction+'/qr'))).status).toBe(404);
 expect((await POST(req(path,'POST',{}, {Origin:''}),context(path))).status).toBe(403);
 expect((await GET(req('transactions/WNR_fixture'),context('transactions/WNR_fixture'))).status).toBe(404);
 expect(fetcher).not.toHaveBeenCalled();
 const body={action:'confirm_article'};
 expect((await POST(req(path,'POST',body),context(path))).status).toBe(200);
 expect(fetcher.mock.calls[0][1]?.body).toBe(JSON.stringify(body));
});
it('uses exact buyer proposal reads and preserves private status and bounded conflict codes',async()=>{
 const result=await GET(req(proposal+'?language=ln&before_revision=8&event_limit=20'),context(proposal));
 expect(result.headers.get('cache-control')).toContain('private, no-store');
 expect(String(fetcher.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/personal/wenze-buyer/'+proposal+'?language=ln&before_revision=8&event_limit=20');
 fetcher.mockResolvedValueOnce(Response.json({proposal:{}},{status:201}));
 expect((await POST(req('proposals?language=fr','POST',{product_ref:'WNP_fixture',amount:'15',idempotency_key:'proposal_fixture'}),context('proposals'))).status).toBe(201);
 fetcher.mockResolvedValueOnce(Response.json({detail:'wenze_checkout_review_stale'},{status:409}));
 const command={expected_revision:4,review_ref:'WOR_fixture',idempotency_key:'finalize_fixture'};
 const response=await POST(req(proposal+'/finalize','POST',command),context(proposal+'/finalize'));
 expect(response.status).toBe(409);
 expect(await response.json()).toEqual({detail:'wenze_checkout_review_stale'});
 expect(fetcher.mock.calls.at(-1)?.[1]?.body).toBe(JSON.stringify(command));
});
it('bounds proposal routes and denies stale authentication before any forwarding',async()=>{
 expect((await GET(req(proposal+'?language=fr&language=en'),context(proposal))).status).toBe(404);
 expect((await GET(req(proposal+'?buyer_ref=USR_other'),context(proposal))).status).toBe(404);
 expect((await GET(req(proposal,'GET',undefined,{'X-Shida-Session':'old'}),context(proposal))).status).toBe(401);
 expect((await POST(req(proposal+'/messages','POST',{}),context(proposal+'/messages'))).status).toBe(404);
 expect((await POST(req(proposal+'/finalize?language=en','POST',{}),context(proposal+'/finalize'))).status).toBe(404);
 expect((await POST(req(proposal+'/actions','POST',{}, {Origin:'https://other.test'}),context(proposal+'/actions'))).status).toBe(403);
 expect(fetcher).not.toHaveBeenCalled();
});

it.each(['?language=de','?before_revision=0','?before_revision=-1','?before_revision=9007199254740992','?event_limit=0','?event_limit=51','?event_limit=1.9'])('rejects invalid proposal query %s at the gateway',async query=>{
 expect((await GET(req(proposal+query),context(proposal))).status).toBe(404);
 expect(fetcher).not.toHaveBeenCalled();
});

const documentPath = transaction + '/documents/order-confirmation';
const pdf = '%PDF-1.4\nsynthetic document\n%%EOF';
function pdfResponse(language = 'fr', disposition = 'inline', overrides: Record<string,string> = {}, body: BodyInit = pdf) {
 return new Response(body, {headers: {
  'Content-Type': 'application/pdf',
  'Content-Language': language,
  'Content-Disposition': disposition + '; filename="wenze-order-confirmation-SH-SO-123456ABCD-' + language + '.pdf"',
  'Content-Length': String(pdf.length),
  ...overrides,
 }});
}

it.each(['fr', 'en', 'ln', 'sw'])('relays a private PDF with exact %s metadata and the browser binding', async language => {
 const query = '?language=' + language + '&disposition=attachment';
 fetcher.mockResolvedValueOnce(pdfResponse(language, 'attachment', {'Set-Cookie': 'discard=1'}));
 const result = await GET(req(documentPath + query), context(documentPath));
 expect(result.status).toBe(200);
 expect(result.headers.get('Content-Type')).toBe('application/pdf');
 expect(result.headers.get('Content-Language')).toBe(language);
 expect(result.headers.get('Content-Disposition')).toBe('attachment; filename="wenze-order-confirmation-SH-SO-123456ABCD-' + language + '.pdf"');
 expect(result.headers.get('Cache-Control')).toContain('private, no-store');
 expect(result.headers.get('X-Content-Type-Options')).toBe('nosniff');
 expect(result.headers.has('Set-Cookie')).toBe(false);
 expect(await result.text()).toBe(pdf);
 const [url, init] = fetcher.mock.calls[0];
 expect(String(url)).toBe('https://backend.test/api/dashboard/personal/wenze-buyer/' + documentPath + query);
 expect(init).toMatchObject({method: 'GET', redirect: 'manual', cache: 'no-store',
  headers: {Accept: 'application/pdf', Cookie: 'shida_dashboard_session=' + token}});
});

it.each(['?language=', '?language=de', '?language=en&language=fr', '?disposition=inline&disposition=attachment',
 '?disposition=download', '?buyer_ref=OTHER'])('rejects unsupported document query %s', async query => {
 expect((await GET(req(documentPath + query), context(documentPath))).status).toBe(404);
 expect(fetcher).not.toHaveBeenCalled();
});

it('rejects unsupported kinds, paths, methods, non-Personal sessions and cross-site access', async () => {
 for (const path of [transaction + '/documents/invoice', transaction + '/documents/order-confirmation/other',
  'transactions/SH-SO-invalid/documents/order-confirmation']) {
  expect((await GET(req(path), context(path))).status).toBe(404);
 }
 expect((await GET(req(transaction + '/documents%2Forder-confirmation'), {
  params: Promise.resolve({path: ['transactions', 'SH-SO-123456ABCD', 'documents/order-confirmation']}),
 })).status).toBe(404);
 expect((await POST(req(documentPath, 'POST', {}), context(documentPath))).status).toBe(404);
 expect((await GET(req(documentPath, 'GET', undefined, {'X-Shida-Session': 'stale'}), context(documentPath))).status).toBe(401);
 expect((await GET(req(documentPath, 'GET', undefined, {'sec-fetch-site': 'cross-site'}), context(documentPath))).status).toBe(403);
 jar.clear();
 expect((await GET(req(documentPath), context(documentPath))).status).toBe(401);
 expect(fetcher).not.toHaveBeenCalled();
});

const invalidPdfHeaders: Record<string, string>[] = [
 {'Content-Type': 'text/html'}, {'Content-Type': 'application/pdf; charset=utf-8'},
 {'Content-Disposition': 'inline; filename="unsafe.pdf"'}, {'Content-Language': 'de'},
 {'Content-Length': '1048577'}, {'Content-Length': '4'}, {'Content-Length': '44'},
 {'Content-Length': ''}, {'Content-Encoding': 'gzip'},
];
it.each(invalidPdfHeaders)('rejects PDF responses with invalid headers or body length %j', async overrides => {
 fetcher.mockResolvedValueOnce(pdfResponse('fr', 'inline', overrides));
 const result = await GET(req(documentPath), context(documentPath));
 expect(result.status).toBe(502);
 expect(await result.json()).toEqual({detail: 'wenze_buyer_unavailable'});
});

it('rejects non-PDF bytes and cancels a body that overruns its declared length', async () => {
 fetcher.mockResolvedValueOnce(pdfResponse('fr', 'inline', {}, 'x'.repeat(pdf.length)));
 expect((await GET(req(documentPath), context(documentPath))).status).toBe(502);
 const cancel = vi.fn();
 const body = new ReadableStream<Uint8Array>({
  start(controller) {controller.enqueue(new Uint8Array(1024 * 1024 + 1));},
  cancel,
 });
 fetcher.mockResolvedValueOnce(pdfResponse('fr', 'inline', {'Content-Length': String(1024 * 1024)}, body));
 expect((await GET(req(documentPath), context(documentPath))).status).toBe(502);
 expect(cancel).toHaveBeenCalledOnce();
});

it.each([302, 401, 403, 404, 409, 503])('sanitizes upstream PDF response %s', async status => {
 fetcher.mockResolvedValueOnce(new Response('private upstream diagnostic', {
  status, headers: {Location: 'https://backend.test/private'},
 }));
 const result = await GET(req(documentPath), context(documentPath));
 expect(result.status).toBe(status === 302 ? 502 : status);
 expect(result.headers.has('Location')).toBe(false);
 expect(result.headers.get('Cache-Control')).toContain('private, no-store');
 expect(await result.json()).toEqual({detail: 'wenze_buyer_unavailable'});
 if (status === 401) expect(jar.size).toBe(0);
});

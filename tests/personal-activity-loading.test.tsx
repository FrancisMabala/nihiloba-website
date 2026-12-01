import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {usePersonalActivityData,type ActivityData} from '../app/lib/use-personal-activity-data';
import {ActivityOverview} from '../app/components/shida/activity-overview';
import {accountSpaceCopy} from '../app/lib/account-space-copy';
const lifecycle=vi.hoisted(()=>({effects:[] as Array<()=>void|(()=>void)>,set:vi.fn(),data:null as ActivityData|null,current:null as ActivityData|null}));
vi.mock('react',async original=>({...await original<typeof import('react')>(),useEffect:(effect:()=>void|(()=>void))=>lifecycle.effects.push(effect),useState:(initial:unknown)=>[initial===null?lifecycle.data:initial,lifecycle.set]}));
const binding='a'.repeat(64);
let stops:Array<()=>void>=[];
beforeEach(()=>{lifecycle.effects=[];lifecycle.data=null;lifecycle.current=null;lifecycle.set.mockReset().mockImplementation(value=>{lifecycle.data=value;});stops=[];});
afterEach(()=>{for(const stop of stops)stop();vi.unstubAllGlobals();});
function mockReads(){
 const reads=new Map<string,Array<(response:Response)=>void>>();
 const ready=new Map<string,Response[]>();
 const key=(path:string,token=binding)=>`${token}:${path}`;
 const fetcher=vi.fn((url:unknown,options?:RequestInit)=>new Promise<Response>((resolve,reject)=>{
  const path=String(url).replace('/api/shida/personal/',''),token=new Headers(options?.headers).get('X-Shida-Session')??'',request=key(path,token),seen=reads.get(request)??[],index=seen.length;
  reads.set(request,[...seen,resolve]);
  const response=ready.get(request)?.[index];if(response)resolve(response);
  const abort=()=>reject(options?.signal?.reason??new DOMException('Aborted','AbortError'));
  options?.signal?.addEventListener('abort',abort,{once:true});if(options?.signal?.aborted)abort();
 }));vi.stubGlobal('fetch',fetcher);
 const release=(path:string,data:unknown,status=200,index=0,token=binding)=>{
  const request=key(path,token),response=Response.json(data,{status}),responses=ready.get(request)??[];
  responses[index]??=response;ready.set(request,responses);
  reads.get(request)?.[index]?.(responses[index]);
 };
 return {reads,fetcher,release,has:(path:string,token=binding)=>reads.has(key(path,token)),count:(path:string,token=binding)=>reads.get(key(path,token))?.length??0};
}
function Harness({progressive,token,revision}:{progressive:boolean;token:string|null;revision:number}){const data=usePersonalActivityData(token,1,revision,true,false,progressive);return <span>{data?'READY':'PENDING'}</span>;}
function mount(progressive=true,token:string|null=binding,revision=lifecycle.effects.length){const html=renderToStaticMarkup(<Harness progressive={progressive} token={token} revision={revision}/>);lifecycle.current=html.includes('READY')?lifecycle.data:null;const stop=lifecycle.effects.at(-1)!();if(stop)stops.push(stop);return stop;}
function finish(p:ReturnType<typeof mockReads>,index=0,token=binding){
 p.release('wenze/stores/?archived=false',{stores:[]},200,index,token);p.release('wenze/stores/?archived=true',{stores:[]},200,index,token);
 p.release('restaurants/?page=1&page_size=20',{items:[],total:0,actions:[]},200,index,token);p.release('services/',{profiles:[]},200,index,token);p.release('services/capabilities/',{capabilities:['profile']},200,index,token);
 p.release('security/navigation/',{can_manage:false,markets:[],organization_management:false,travel_profiles:[]},200,index,token);
 p.release('apartments/manage/?page=1',{items:[],has_more:false},200,index,token);
}
it('publishes a complete fast section while unrelated sections remain held',async()=>{
 const p=mockReads();mount();await vi.waitFor(()=>expect(p.has('wenze/stores/?archived=false')&&p.has('wenze/stores/?archived=true')).toBe(true));
 expect([...p.reads.keys()].filter(path=>!path.endsWith(':security/navigation/')).map(path=>path.slice(binding.length+1))).toEqual(['wenze/stores/?archived=false','wenze/stores/?archived=true']);
 p.release('wenze/stores/?archived=false',{stores:[{public_ref:'WZ_shop',name:'Synthetic shop'}]});await Promise.resolve();expect(lifecycle.data).toBeNull();
 p.release('wenze/stores/?archived=true',{stores:[]});await vi.waitFor(()=>expect(lifecycle.data?.items[0]?.name).toBe('Synthetic shop'));
 expect(lifecycle.data).toMatchObject({pending:true,failed:false,loaded:['wenze']});
 const html=renderToStaticMarkup(<ActivityOverview locale="en" current={lifecycle.data} creation="CREATE" onRetry={()=>{}}/>);expect(html).toContain('Synthetic shop');expect(html).toContain('role="status"');expect(html).not.toContain('overview-welcome');
 finish(p);await vi.waitFor(()=>expect(lifecycle.data?.pending).toBe(false));
});
it('lets another market load while an earlier detail read is held',async()=>{
 const p=mockReads();mount();
 await vi.waitFor(()=>expect(p.has('wenze/stores/?archived=false')&&p.has('wenze/stores/?archived=true')).toBe(true));
 p.release('wenze/stores/?archived=true',{stores:[]});
 await vi.waitFor(()=>expect(p.has('restaurants/?page=1&page_size=20')).toBe(true));
 p.release('restaurants/?page=1&page_size=20',{items:[],total:0,actions:[]});
 await vi.waitFor(()=>expect(p.has('services/')).toBe(true));
 p.release('services/',{profiles:[]});
 await vi.waitFor(()=>expect(p.has('services/capabilities/')).toBe(true));
 p.release('services/capabilities/',{capabilities:['profile']});
 await vi.waitFor(()=>expect(lifecycle.data?.loaded).toContain('services'));
 expect(lifecycle.data?.pending).toBe(true);
 expect(p.has('apartments/manage/?page=1')).toBe(true);
 finish(p);await vi.waitFor(()=>expect(lifecycle.data?.pending).toBe(false));
});
it('times out a held detail read and still completes fast sections',async()=>{
 vi.useFakeTimers();
 try{
  const p=mockReads();
  p.release('wenze/stores/?archived=true',{stores:[]});
  p.release('restaurants/?page=1&page_size=20',{items:[],total:0,actions:[]});
  p.release('services/',{profiles:[]});p.release('services/capabilities/',{capabilities:['profile']});
  p.release('security/navigation/',{can_manage:false,markets:[],organization_management:false,travel_profiles:[]});
  p.release('apartments/manage/?page=1',{items:[],has_more:false});
  mount();
  await vi.advanceTimersByTimeAsync(8000);
  expect(lifecycle.data).toMatchObject({pending:false,failed:true});
  expect(lifecycle.data?.loaded).toContain('restaurants');
  expect(lifecycle.data?.loaded).toContain('services');
 }finally{vi.useRealTimers();}
});
it('does not require AbortSignal.any to drain the queue',async()=>{
 const any=vi.spyOn(AbortSignal,'any').mockImplementation(()=>{throw Error('Unavailable browser API');});
 try{
  const p=mockReads();mount();finish(p);
  await vi.waitFor(()=>expect(lifecycle.data).toMatchObject({pending:false,failed:false}));
  expect(any).not.toHaveBeenCalled();
 }finally{any.mockRestore();}
});
it('retains complete-context behavior for management consumers',async()=>{
 const p=mockReads();mount(false);await vi.waitFor(()=>expect(p.has('wenze/stores/?archived=false')).toBe(true));p.release('restaurants/?page=1&page_size=20',{items:[],total:0,actions:[]});await new Promise(resolve=>setTimeout(resolve,0));expect(lifecycle.data).toBeNull();
 finish(p);await vi.waitFor(()=>expect(lifecycle.data).toMatchObject({pending:false,failed:false}));
});
it('keeps failures partial and permits a fresh retry',async()=>{
 const p=mockReads();const stop=mount();await vi.waitFor(()=>expect(p.has('wenze/stores/?archived=false')).toBe(true));p.release('services/',{},503);finish(p);await vi.waitFor(()=>expect(lifecycle.data).toMatchObject({pending:false,failed:true}));expect(lifecycle.data?.loaded).not.toContain('services');
 stop?.();mount();expect(lifecycle.current).toBeNull();await vi.waitFor(()=>expect(p.count('security/navigation/')).toBe(2));finish(p,1);await vi.waitFor(()=>expect(lifecycle.data).toMatchObject({pending:false,failed:false}));
});
it('does not publish aborted old-account data after a new account mounts',async()=>{
 const next='b'.repeat(64),p=mockReads(),stop=mount();await vi.waitFor(()=>expect(p.has('wenze/stores/?archived=false')).toBe(true));stop?.();mount(true,next);await vi.waitFor(()=>expect(p.count('security/navigation/',next)).toBe(1));finish(p);await new Promise(resolve=>setTimeout(resolve,0));expect(lifecycle.data).toBeNull();expect(p.has('restaurants/?page=1&page_size=20')).toBe(false);finish(p,0,next);await vi.waitFor(()=>expect(lifecycle.data?.binding).toBe(next));
});
it('clears activity data while a page that does not consume it is open',async()=>{
 const p=mockReads(),revision=0,stop=mount(true,binding,revision);finish(p);await vi.waitFor(()=>expect(lifecycle.data).toMatchObject({binding}));
 stop?.();const before=p.fetcher.mock.calls.length;mount(true,null,revision);
 expect(lifecycle.data).toBeNull();expect(p.fetcher).toHaveBeenCalledTimes(before);
 mount(true,binding,revision);expect(lifecycle.current).toBeNull();
});
it.each(['en','fr','ln','sw'] as const)('does not show a false empty welcome while %s sections are pending',locale=>{
 const current:ActivityData={binding,items:[],options:[],failed:false,loaded:[],more:false,markets:[],business:false,pending:true,overview:{listings:[],properties:[],travel:[],seeker:undefined}};
 const pending=renderToStaticMarkup(<ActivityOverview locale={locale} current={current} creation="CREATE" onRetry={()=>{}}/>);expect(pending).toContain(accountSpaceCopy[locale].loading);expect(pending).not.toContain('overview-welcome');
 const complete=renderToStaticMarkup(<ActivityOverview locale={locale} current={{...current,pending:false}} creation="CREATE" onRetry={()=>{}}/>);expect(complete).toContain('overview-welcome');
});

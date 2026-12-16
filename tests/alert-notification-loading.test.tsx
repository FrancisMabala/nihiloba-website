import {beforeEach,afterEach,expect,it,vi} from 'vitest';
const h=vi.hoisted(()=>({initialData:null as unknown,initialIndex:2,effects:[] as Array<()=>void|(()=>void)>,callbacks:[] as Array<(...args:never[])=>unknown>,setters:[] as Array<ReturnType<typeof vi.fn>>}));
vi.mock('react',async original=>({...await original<typeof import('react')>(),useEffect:(effect:()=>void|(()=>void))=>h.effects.push(effect),useCallback:(fn:(...args:never[])=>unknown)=>{h.callbacks.push(fn);return fn;},useId:()=>':loading:',useRef:(value:unknown)=>({current:value}),useState:(value:unknown)=>{const setter=vi.fn();const state=h.setters.length===h.initialIndex&&h.initialData!==null?h.initialData:value;h.setters.push(setter);return [state,setter];},useSyncExternalStore:()=>null}));
import NotificationCenter from '../app/components/shida/notification-center';
import {CandidatePrivacySettings} from '../app/components/shida/candidate-privacy-settings';
import {EmployerAlerts} from '../app/components/shida/employer-alerts';
beforeEach(()=>{h.initialData=null;h.initialIndex=2;h.effects=[];h.callbacks=[];h.setters=[];});afterEach(()=>vi.unstubAllGlobals());
function deferred(){let resolve!:(value:Response)=>void;const promise=new Promise<Response>(r=>resolve=r);return {promise,resolve};}
it('clears notification loading when the list is ready while count is still pending',async()=>{
 const count=deferred();const fetcher=vi.fn((url:unknown)=>String(url).includes('/count')?count.promise:Promise.resolve(Response.json({items:[],next_cursor:null})));
 vi.stubGlobal('fetch',fetcher);NotificationCenter({inline:true,locale:'en',binding:'loading-session',apiBase:'/api/shida/personal/notifications'});
 await h.callbacks[2]();expect(h.setters[7]).toHaveBeenLastCalledWith(false);
 expect(fetcher).toHaveBeenCalledTimes(2);count.resolve(Response.json({unread_count:0}));await Promise.resolve();
});
it('loads saved searches and followed organisations together without provider traffic',async()=>{
 const saved={searches:[],categories:[],contracts:[]},following={items:[{relation_ref:'REL_test',reference:'ORG_test',kind:'company',name:'School',available:true,notifications:true}],page:1,total:1,has_more:false};
 const late=deferred(),fetcher=vi.fn((url:unknown)=>String(url).includes('/following')?late.promise:Promise.resolve(Response.json(saved)));
 vi.stubGlobal('fetch',fetcher);EmployerAlerts({locale:'en',binding:'alert-session',unauthorized:vi.fn(),revision:0});
 const cleanup=h.effects[1]();expect(h.setters[0]).not.toHaveBeenCalled();late.resolve(Response.json(following));
 await vi.waitFor(()=>expect(h.setters[0]).toHaveBeenCalledWith({searches:saved,following}));
 expect(fetcher).toHaveBeenCalledTimes(2);if(cleanup)cleanup();
});
it('ignores late saved-search responses after leaving the account',async()=>{
 const late=deferred(),following={items:[],page:1,total:0,has_more:false};
 vi.stubGlobal('fetch',vi.fn((url:unknown)=>String(url).includes('/saved-searches')?late.promise:Promise.resolve(Response.json(following))));
 EmployerAlerts({locale:'en',binding:'old-session',unauthorized:vi.fn(),revision:0});
 const cleanup=h.effects[1]();if(cleanup)cleanup();
 late.resolve(Response.json({searches:[]}));await new Promise(resolve=>setTimeout(resolve,0));
 expect(h.setters[0]).not.toHaveBeenCalled();
});
it.each([503,401])('keeps failures local and delegates only %s to authentication',async status=>{
 const unauthorized=vi.fn();vi.stubGlobal('fetch',vi.fn(()=>Promise.resolve(Response.json({detail:'unavailable'},{status}))));
 EmployerAlerts({locale:'en',binding:'failure-session',unauthorized,revision:0});const cleanup=h.effects[1]();
 await vi.waitFor(()=>status===401?expect(unauthorized).toHaveBeenCalledTimes(1):expect(h.setters[6]).toHaveBeenCalled());
 expect(unauthorized).toHaveBeenCalledTimes(status===401?1:0);if(cleanup)cleanup();
});
it('changes only the selected followed-organisation alert preference',async()=>{
 const following={items:[{relation_ref:'REL_toggle',reference:'ORG_toggle',kind:'company',name:'School',available:true,notifications:true}],page:1,total:1,has_more:false};
 h.initialData={searches:{searches:[]},following};h.initialIndex=0;
 const fetcher=vi.fn((url:unknown,init?:RequestInit)=>{void url;void init;return Promise.resolve(Response.json({enabled:false}))});vi.stubGlobal('fetch',fetcher);
 const tree=EmployerAlerts({locale:'en',binding:'toggle-session',unauthorized:vi.fn(),revision:0});

 const toggle=switchAction(tree);expect(toggle).toBeTypeOf('function');toggle!();
 await vi.waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(1));
 expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({enabled:false});
 expect(String(fetcher.mock.calls[0][0])).toContain('relations/REL_toggle/notifications');
});
it.each(['single','bulk'])('refreshes only the matching badge after a late %s read succeeds',async action=>{
 const post=deferred();
 const api='/synthetic/notifications',binding='held-session';
 const notice={reference:'NTF_late',marketplace:'services',title:'Late read',description:'',created_at:'2026-11-10T12:00:00Z',read:false,action_required:false,expired:false,acknowledged:false,action_url:null};
 const fetcher=vi.fn((url:unknown,init?:RequestInit)=>{
  if(init?.method==='POST')return post.promise;
  return Promise.resolve(Response.json(String(url).includes('/count')?{unread_count:1}:{items:[notice],next_cursor:null}));
 });
 vi.stubGlobal('fetch',fetcher);
 vi.stubGlobal('window',new EventTarget());
 vi.stubGlobal('document',Object.assign(new EventTarget(),{visibilityState:'visible',activeElement:null}));
 const cleanups:Array<()=>void>=[];
 function mount(apiBase:string,session:string,inline=false){
  h.initialData=inline?[notice]:null;
  h.effects=[];h.setters=[];
  const tree=NotificationCenter({apiBase,binding:session,locale:'en',inline,destination:inline?undefined:'/synthetic/messages'});
  const cleanup=h.effects[1]();
  if(!cleanup)throw Error('Notification count effect did not mount');
  cleanups.push(cleanup);
  return {tree,cleanup,count:h.setters[1],items:h.setters[2]};
 }
 function actionControl(node:unknown):{onAction?:(label:string)=>void;onClick?:()=>void;actions?:string[]}|undefined{
  if(Array.isArray(node)){
   for(const child of node){const control=actionControl(child);if(control)return control;}
  }else if(node&&typeof node==='object'){
   const props=(node as {props?:{onAction?:(label:string)=>void;onClick?:()=>void;actions?:string[];className?:string;children?:unknown}}).props;
   if(action==='single'?props?.onAction:props?.className==='notice-bulk')return props;
   return actionControl(props?.children);
  }
 }
 try{
  const header=mount(api,binding);
  const otherAccount=mount(api,'different-session');
  const otherApi=mount('/synthetic/other-notifications',binding);
  const panel=mount(api,binding,true);
  for(const reader of [header,otherAccount,otherApi,panel])await vi.waitFor(()=>expect(reader.count).toHaveBeenCalledWith(1));
  fetcher.mockClear();
  const control=actionControl(panel.tree);
  expect(control).toBeDefined();
  if(action==='single')control!.onAction!(control!.actions![0]);
  else control!.onClick!();
  await vi.waitFor(()=>expect(fetcher.mock.calls.filter(([,init])=>init?.method==='POST')).toHaveLength(1));
  panel.cleanup();
  fetcher.mockImplementationOnce(()=>Promise.resolve(Response.json({unread_count:0})));
  post.resolve(Response.json({updated:1}));
  await vi.waitFor(()=>expect(header.count).toHaveBeenLastCalledWith(0));
  const countReads=fetcher.mock.calls.filter(([url])=>String(url).includes('/count'));
  expect(countReads).toHaveLength(1);
  expect(countReads[0]).toEqual([api+'/count/',expect.objectContaining({headers:{'X-Shida-Session':binding}})]);
  expect(panel.items).not.toHaveBeenCalled();
  expect(otherAccount.count).toHaveBeenCalledTimes(1);
  expect(otherApi.count).toHaveBeenCalledTimes(1);
 }finally{
  for(const cleanup of cleanups.reverse())cleanup();
 }
});

function switchAction(node:unknown):(()=>void)|undefined{if(Array.isArray(node)){for(const child of node){const found=switchAction(child);if(found)return found;}}else if(node&&typeof node==='object'){const props=(node as {props?:{role?:string;onClick?:()=>void;children?:unknown}}).props;if(props?.role==='switch')return props.onClick;return switchAction(props?.children);}return undefined;}
it('ignores a late company alert 401 after the account workspace unmounts',async()=>{
 const pending=deferred(),unauthorized=vi.fn();
 h.initialIndex=0;
 h.initialData={searches:{searches:[]},following:{items:[{relation_ref:'REL_late',name:'Test',available:true,notifications:false}]}};
 const fetcher=vi.fn((_url:unknown,init?:RequestInit)=>init?.method==='PUT'?pending.promise:Promise.resolve(Response.json({items:[],searches:[]})));
 vi.stubGlobal('fetch',fetcher);
 const tree=EmployerAlerts({locale:'en',binding:'original-session',unauthorized,revision:0});
 const cleanup=h.effects[1]();
 switchAction(tree)!();
 expect(fetcher.mock.calls.filter(([,init])=>init?.method==='PUT')).toHaveLength(1);
 if(cleanup)cleanup();
 pending.resolve(Response.json({detail:'expired'},{status:401}));
 await new Promise(resolve=>setTimeout(resolve,0));
 expect(unauthorized).not.toHaveBeenCalled();
});

it.each(['DELETE','GET'])('ignores a stale unblock %s after the original workspace closes',async method=>{
 const pending=deferred(),onUnauthorized=vi.fn();
 h.initialIndex=0;
 h.initialData={profiles:[],blocked_organizations:[{reference:'BUS_fixture',name:'Synthetic'}]};
 vi.stubGlobal('document',Object.assign(new EventTarget(),{hidden:false}));
 let deleting=false;
 const fetcher=vi.fn((_url:unknown,init?:RequestInit)=>{
  if(init?.method==='DELETE')deleting=true;
  return deleting&&init?.method===method?pending.promise:Promise.resolve(Response.json(h.initialData));
 });
 vi.stubGlobal('fetch',fetcher);
 const tree=CandidatePrivacySettings({locale:'en',binding:'original-session',onUnauthorized});
 const cleanup=h.effects[1]();
 await new Promise(resolve=>setTimeout(resolve,0));
 function find(node:unknown):(()=>void)|undefined{
  if(Array.isArray(node)){for(const child of node){const fn=find(child);if(fn)return fn;}}
  else if(node&&typeof node==='object'){
   const props=(node as {props?:{children?:unknown;onClick?:()=>void}}).props;
   if(props?.children==='Unblock')return props.onClick;
   return find(props?.children);
  }
 }
 find(tree)!();
 await new Promise(resolve=>setTimeout(resolve,0));
 const request=fetcher.mock.calls.at(-1)?.[1];
 expect(request?.method).toBe(method);
 if(cleanup)cleanup();
 expect(request?.signal?.aborted).toBe(true);
 pending.resolve(Response.json({detail:'expired'},{status:401}));
 await new Promise(resolve=>setTimeout(resolve,0));
 expect(onUnauthorized).not.toHaveBeenCalled();
});

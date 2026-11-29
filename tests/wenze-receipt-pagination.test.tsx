import {Children,isValidElement,type ReactNode} from 'react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {WenzeConversationView} from '../app/components/shida/wenze-conversation-view';
import {wenzeConversationCopy} from '../app/lib/wenze-conversation-copy';
import {DashboardApiError} from '../app/lib/wenze-seller-api';

const hooks=vi.hoisted(()=>({
 state:[] as unknown[],refs:[] as {current:unknown}[],stateIndex:0,refIndex:0,
 effects:[] as (()=>(()=>void)|undefined)[],
 layouts:[] as (()=>(()=>void)|undefined)[],
 request:vi.fn(),
}));
vi.mock('../app/services/shida/wenze-conversation-client',()=>({requestConversation:hooks.request,requestConversationWhatsApp:vi.fn()}));
vi.mock('react',async original=>({
 ...await original<typeof import('react')>(),
 useState:(initial:unknown)=>{
  const index=hooks.stateIndex++;
  if(!(index in hooks.state))hooks.state[index]=initial;
  return [hooks.state[index],(next:unknown)=>{
   hooks.state[index]=typeof next==='function'?next(hooks.state[index]):next;
  }];
 },
 useRef:(initial:unknown)=>{
  const index=hooks.refIndex++;
  return hooks.refs[index]??(hooks.refs[index]={current:initial});
 },
 useId:()=> 'handoff-help',
 useCallback:(callback:unknown)=>callback,
 useMemo:(compute:()=>unknown)=>compute(),
 useEffect:(effect:typeof hooks.effects[number])=>{hooks.effects.push(effect);},
 useLayoutEffect:(effect:typeof hooks.layouts[number])=>{hooks.layouts.push(effect);},
}));

const t=wenzeConversationCopy.en, order_ref='SH-SO-012345ABCD', at='2026-11-29T12:00:00Z';
const legacy={thread_ref:'MSG_receipt',role:'buyer',kind:'order',order_ref,product_ref:'WNP_item',product_title:'Item',
 store_ref:'WNZ_store',inquiry_ref:null,proposal_ref:null,status:'confirmed',can_send:false,last_activity_at:at,
 preview:null,unread_count:0,current_amount:null,read_through:null,next_cursor:'opaque.legacy',timeline:[]};
const paid={...legacy,next_cursor:'opaque.receipt',timeline:[{reference:'WRC_'+order_ref,type:'order_event',
 actor_role:'seller',created_at:at,body:null,event:'payment_confirmed',amount:{amount:'40.00',currency:'USD'}}]};
const inquiry={...legacy,thread_ref:'MSG_other',kind:'inquiry',order_ref:null,inquiry_ref:'WNI_other',status:'open'};

function render(thread=legacy.thread_ref,binding='synthetic'){
 hooks.stateIndex=0;hooks.refIndex=0;hooks.effects=[];hooks.layouts=[];
 return WenzeConversationView({thread,binding,locale:'en',role:'buyer'});
}

function button(node:ReactNode,label:string):(()=>void)|undefined{
 if(!isValidElement<{children?:ReactNode;onClick?:()=>void}>(node))return;
 if(node.type==='button'&&node.props.children===label)return node.props.onClick;
 for(const child of Children.toArray(node.props.children)){
  const click=button(child,label);
  if(click)return click;
 }
}

async function load(detail:unknown){
 hooks.effects[2]();
 await vi.waitFor(()=>expect(hooks.state[0]).toEqual(detail));
}

beforeEach(()=>{
 hooks.state=[];hooks.refs=[];hooks.request.mockReset();
});
afterEach(()=>vi.unstubAllGlobals());

it.each([401,403,404,503])('handles current receipt pagination status %i',async status=>{
 hooks.request.mockResolvedValueOnce(legacy).mockResolvedValueOnce(paid)
  .mockRejectedValueOnce(new DashboardApiError('conversation',status));
 render();
 await load(paid);
 button(render(),t.older)?.();
 await vi.waitFor(()=>expect(hooks.state[3]).toBe(false));
 expect(hooks.request).toHaveBeenLastCalledWith('synthetic','en',legacy.thread_ref,
  {before:'opaque.receipt',include_payment_events:'true'},undefined,expect.any(AbortSignal));
 expect(hooks.state[0]).toEqual(status===503?paid:null);
 expect(hooks.state[1]).toBe(status===503?'':t.unavailable);
 expect(hooks.state[4]).toBe(status===503);
});

it('keeps an inquiry visible after a legacy pagination denial',async()=>{
 hooks.request.mockResolvedValueOnce(inquiry).mockRejectedValueOnce(new DashboardApiError('conversation',403));
 render(inquiry.thread_ref);
 await load(inquiry);
 button(render(inquiry.thread_ref),t.older)?.();
 await vi.waitFor(()=>expect(hooks.state[4]).toBe(true));
 expect(hooks.state[0]).toEqual(inquiry);
 expect(hooks.request).toHaveBeenLastCalledWith('synthetic','en',inquiry.thread_ref,
  {before:'opaque.legacy'},undefined,expect.any(AbortSignal));
});

it('keeps the receipt visible after a pagination timeout',async()=>{
 hooks.request.mockResolvedValueOnce(legacy).mockResolvedValueOnce(paid)
  .mockRejectedValueOnce(new DOMException('Timed out','TimeoutError'));
 render();
 await load(paid);
 button(render(),t.older)?.();
 await vi.waitFor(()=>expect(hooks.state[4]).toBe(true));
 expect(hooks.state[0]).toEqual(paid);
 expect(hooks.state[1]).toBe('');
});

it('ignores a delayed denial after the scoped detail and binding change',async()=>{
 let reject:(reason:unknown)=>void=()=>{};
 const delayed=new Promise((_resolve,fail)=>{reject=fail;});
 hooks.request.mockResolvedValueOnce(legacy).mockResolvedValueOnce(paid).mockReturnValueOnce(delayed)
  .mockResolvedValueOnce(inquiry);
 render();
 const cleanup=hooks.effects[2]();
 await vi.waitFor(()=>expect(hooks.state[0]).toEqual(paid));
 button(render(),t.older)?.();
 const previousSignal=hooks.request.mock.lastCall?.[5] as AbortSignal;
 cleanup?.();
 render(inquiry.thread_ref,'another-binding');
 await load(inquiry);
 expect(previousSignal.aborted).toBe(true);
 reject(new DashboardApiError('conversation',404));
 await vi.waitFor(()=>expect(hooks.state[3]).toBe(false));
 expect(hooks.state[0]).toEqual(inquiry);
 expect(hooks.state[1]).toBe('');
 expect(hooks.state[4]).toBe(false);
});

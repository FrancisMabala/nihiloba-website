import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {WenzeR6Workspace} from '../app/components/shida/wenze-r6-workspace';

const fixtures=vi.hoisted(()=>({effects:[] as (()=>unknown)[],request:vi.fn()}));
vi.mock('react',async original=>({
 ...await original<typeof import('react')>(),
 useEffect:(callback:()=>void)=>{fixtures.effects.push(callback);},
 useState:(seed:unknown)=>[typeof seed==='function'?seed():seed,vi.fn()],
 useRef:(current:unknown)=>({current}),
}));
vi.mock('../app/lib/wenze-seller-api',async original=>({
 ...await original<typeof import('../app/lib/wenze-seller-api')>(),
 useWenzeApi:()=>({request:fixtures.request}),
}));
const props={context:'personal',locale:'en',initialView:'orders',initialStore:'WNZ_fixture',initialOrder:'SH-SO-fixture',ordersOnly:true} as const;
const root='wenze/contexts/personal';
const detail=root+'/orders/SH-SO-fixture?language=en';
beforeEach(()=>{
 fixtures.effects=[];
 const location=new URL('https://example.test/shida/space/?view=listings');
 vi.stubGlobal('location',location);
 vi.stubGlobal('window',{location});
 fixtures.request.mockReset().mockImplementation(async (path:string)=>{
  if(path===detail)return {shop_reference:'WNZ_fixture',reference:'SH-SO-fixture',source:'fixed',bucket:'in_progress',status_label:'Confirmed',allowed_actions:[],items:[]};
  if(path.includes('catalog-imports/options'))return {stores:[],currencies:[]};
  if(path.includes('/orders?'))return {orders:[],total:0,counts:{}};
  throw Error('unexpected path');
 });
});
afterEach(()=>vi.unstubAllGlobals());

it('opens the exact existing order without store-wide startup reads in article detail mode',async()=>{
 WenzeR6Workspace({...props,detailBack:vi.fn()});
 fixtures.effects.forEach(effect=>effect());
 await vi.waitFor(()=>expect(fixtures.request).toHaveBeenCalledExactlyOnceWith(detail));
});

it('keeps the legacy workspace startup behavior for ordinary seller activity',async()=>{
 WenzeR6Workspace(props);
 fixtures.effects.forEach(effect=>effect());
 await vi.waitFor(()=>expect(fixtures.request).toHaveBeenCalledTimes(3));
 expect(fixtures.request.mock.calls.map(([path])=>String(path))).toEqual([
  root+'/catalog-imports/options?language=en',
  expect.stringMatching(/\/orders\?language=en&bucket=all&store_ref=WNZ_fixture/),
  detail,
 ]);
});

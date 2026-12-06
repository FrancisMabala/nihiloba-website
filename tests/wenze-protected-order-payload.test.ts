import {expect,it} from 'vitest';
import {hasProtectedBuyerOrderPayload,hasScopedSellerOrderPayload} from '../app/lib/wenze-protected-order-payload';

const reference='SH-SO-synthetic';
const items=[{name:'Synthetic item',quantity:1,variant:null}];
const buyer={reference,store_name:'Synthetic store',items,total:null,timeline:{current:'processing',steps:['processing','ready']}};
const seller={reference,shop_reference:'WNZ_synthetic',status_label:'Confirmed',source:'fixed',bucket:'in_progress',items,allowed_actions:[]};

it('keeps historical optional data compatible in both protected payloads',()=>{
 expect(hasProtectedBuyerOrderPayload(buyer,reference)).toBe(true);
 expect(hasProtectedBuyerOrderPayload({...buyer,store_name:null,counterparty_profile:{display_name:'Public seller'}},reference)).toBe(true);
 expect(hasProtectedBuyerOrderPayload({...buyer,store_name:undefined},reference)).toBe(false);
 expect(hasProtectedBuyerOrderPayload({...buyer,store_name:{private:'bad'}},reference)).toBe(false);
 expect(hasProtectedBuyerOrderPayload({...buyer,estimates:{preparation:null},delivery_details:null},reference)).toBe(true);
 expect(hasProtectedBuyerOrderPayload({...buyer,payment_status:'pending'},reference)).toBe(true);
 expect(hasProtectedBuyerOrderPayload({...buyer,payment_status:'unknown'},reference)).toBe(false);
 expect(hasScopedSellerOrderPayload(seller)).toBe(true);
 expect(hasScopedSellerOrderPayload({...seller,timeline:null,delivery_details:null,total:null})).toBe(true);
});

it('rejects identity-correct buyer payloads with invalid required render fields',()=>{
 for(const change of [{timeline:undefined},{timeline:{steps:[]}},{timeline:{current:'processing',steps:[{}]}},{items:undefined},{items:[{}]},{items:[{...items[0],variant:{private:'bad'}}]},{total:undefined}]){
  expect(hasProtectedBuyerOrderPayload({...buyer,...change},reference)).toBe(false);
 }
 expect(hasProtectedBuyerOrderPayload(buyer,'SH-SO-other')).toBe(false);
});

it('rejects scoped seller payloads that cannot render or submit correctly',()=>{
 for(const change of [{items:null},{items:[{...items[0],quantity:'1'}]},{allowed_actions:null},{allowed_actions:[{}]},{allowed_actions:['ready']},{timeline:{steps:null}},{status_label:{private:'bad'}},{payment_verified:'false'},{delivery_details:{city:{private:'bad'}}}]){
  expect(hasScopedSellerOrderPayload({...seller,...change})).toBe(false);
 }
 expect(hasScopedSellerOrderPayload({...seller,allowed_actions:['ready'],action_revision:'revision'})).toBe(true);
});

import {describe,expect,it} from 'vitest';
import {activityHref,financialDocumentHref,isActivityEnvelope,type ActivityRow} from '../app/lib/customer-activity';
import {transactionAmount} from '../app/lib/personal-transactions';

const row:ActivityRow={id:'wenze:SH-SO-123456789A',kind:'wenze',module:'wenze',destination_kind:'wenze_transaction',category:'orders',reference:'SH-SO-123456789A',related_reference:null,title:'Shoes',status:'processing',date:'2026-11-29T10:00:00Z',amount:'45.00',currency:'USD',role:'customer',details:{}};
const envelope=(items:unknown[])=>({items,page:1,page_size:10,total:items.length,has_more:false,statuses:['processing']});

describe('customer activity contract',()=>{
 it('omits empty decimal zeros while keeping fractional currency precision when requested',()=>{
  expect(transactionAmount(row as Parameters<typeof transactionAmount>[0],'en',true)).toBe('$45');
  expect(transactionAmount({...row,amount:'45.25'} as Parameters<typeof transactionAmount>[0],'en',true)).toBe('$45.25');
  expect(transactionAmount(row as Parameters<typeof transactionAmount>[0],'en')).toBe('$45.00');
 });
 it('keeps a marked order on its canonical transaction page in every locale',()=>{
  for(const locale of ['en','fr','ln','sw'] as const){
   const prefix=locale==='en'?'':`/${locale}`;
   expect(activityHref(row,locale)).toBe(`${prefix}/shida/wenze/transaction?ref=SH-SO-123456789A`);
  }
 });
 it('does not treat unsupported travel details as working destinations',()=>{
  expect(activityHref({...row,id:'transport:1',kind:'transport',module:'transport',destination_kind:'shida'},'en')).toBeNull();
 });
 it('separates individual proposals from historical Wenze negotiations',()=>{
  const proposal={...row,id:'negotiated:WNR_test',kind:'negotiated' as const,reference:'WNR_test',destination_kind:'negotiated',category:'requests' as const,individual_proposal:true as const};
  expect(activityHref(proposal,'en')).toContain('WNR_test');
  expect(activityHref({...proposal,individual_proposal:undefined,category:'orders'},'en')).toBe('/shida/wenze/orders/WNR_test');
 });
 it('opens a canonical Wenze article inquiry in its existing contextual conversation',()=>{
  const inquiry={...row,id:'inquiry:MSG_test',kind:'inquiry' as const,destination_kind:'wenze_inquiry',reference:'MSG_test',related_reference:'WNI_test',category:'requests' as const,amount:null,currency:null};
  expect(isActivityEnvelope(envelope([inquiry]),'activity')).toBe(true);
  expect(activityHref(inquiry,'fr')).toContain('thread_ref=MSG_test');
  expect(activityHref({...inquiry,reference:'WNI_test'},'fr')).toBeNull();
 });
 it('rejects private detail fields and mismatched marketplace identities',()=>{
  expect(isActivityEnvelope(envelope([row]),'activity')).toBe(true);
  expect(isActivityEnvelope(envelope([{...row,thumbnail_url:'https://images.example.test/order.jpg',item_count:2}]),'activity')).toBe(true);
  expect(isActivityEnvelope(envelope([{...row,thumbnail_url:'https://images.example.test/order.jpg?token=private'}]),'activity')).toBe(false);
  expect(isActivityEnvelope(envelope([{...row,item_count:0}]),'activity')).toBe(false);
  expect(isActivityEnvelope(envelope([{...row,details:{private_address:'hidden'}}]),'activity')).toBe(false);
  expect(isActivityEnvelope(envelope([{...row,module:'restaurants'}]),'activity')).toBe(false);
  expect(isActivityEnvelope(envelope([{...row,role:'seller'}]),'activity')).toBe(false);
 });
 it('requires a recorded financial section and maps only canonical document paths',()=>{
  const receipt={...row,section:'documents' as const,document_url:'/api/dashboard/personal/wenze-buyer/transactions/SH-SO-123456789A/documents/payment-receipt?language=fr'};
  expect(isActivityEnvelope(envelope([receipt]),'financial-history')).toBe(true);
  expect(financialDocumentHref(receipt,'fr')).toBe('/fr/shida/wenze/transaction?ref=SH-SO-123456789A');
  expect(financialDocumentHref(receipt,'en')).toBeNull();
  expect(financialDocumentHref({...receipt,document_url:'https://evil.invalid/receipt'},'fr')).toBeNull();
  const bill={...receipt,id:'bill:1',kind:'bill' as const,module:'services' as const,related_reference:'RSV_123',document_url:'/api/dashboard/services/customer/reservations/RSV_123/bills'};
  expect(financialDocumentHref(bill,'en')).toBe('/shida/service-bills/RSV_123');
  expect(financialDocumentHref({...bill,related_reference:'RSV_other'},'en')).toBeNull();
 });
});

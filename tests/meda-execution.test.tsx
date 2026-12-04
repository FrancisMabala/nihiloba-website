import {describe,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {MedaTransportExecution} from '../app/components/shida/meda-transport-execution';
import {medaTransactionPresentation} from '../app/components/shida/meda-confirmed-transactions';
import {medaExecutionCopy} from '../app/lib/meda-execution-copy';
import type {MedaEnquiry,MedaTransaction} from '../app/components/shida/meda-participation';

const values={objects:{contents:'Children’s clothes',photos:['MPH_test'],weight_kg:'3',packages:1,dimensions_cm:''},
 price:'39',currency:'EUR',free_transport:false,collection:'Airport counter',destination:'At arrival',conditions:'Inspect contents'};
const transaction:MedaTransaction={reference:'MDT_test',status:'reserved',role:'provider',agreement_version:2,
 actions:['confirm_custody','report_mismatch'],capacity:{unit:'kg',mode:'measured',offered:'5',originally_offered:'5',
  allocated:'3',reserved:'3',remaining:'2'},
 snapshot:{values,pricing:{basis:'kg',quantity:'3',unit_amount:'13',currency:'EUR',subtotal:'39',total:'39',fees:[]},
  route:{category:'luggage',origin_city:'Stockholm',destination_city:'Kinshasa'},proposal_version:2,agreement_version:2,
  accommodation_confirmed:false},timeline:[{kind:'agreement_confirmed',at:'2026-12-03T10:00:00Z',role:'sender',version:2}]};
const enquiry={reference:'MEQ_test',revision:7,status:'open',role:'owner',can_reply:true,unread:0,
 listing:{category:'luggage'},agreement:{protocol:2,version:2,mutual:true},transaction} as MedaEnquiry;

describe('Meda transport execution presentation',()=>{
 it('projects distinct next steps for provider departure and sender receipt, but none for restricted participants',()=>{
  expect(medaTransactionPresentation('fr',{status:'handover_confirmed',actions:['depart']}).next).toContain(medaExecutionCopy.fr.depart);
  expect(medaTransactionPresentation('fr',{status:'delivery_pending',actions:['confirm_receipt']}).next).toContain(medaExecutionCopy.fr.confirm_receipt);
  expect(medaTransactionPresentation('fr',{status:'reserved',actions:[]}).status).toBe(medaExecutionCopy.fr.reservedStatus);
  expect(medaTransactionPresentation('fr',{status:'reserved',actions:[]}).next).toBeNull();
  expect(medaTransactionPresentation('fr',{status:'reserved',actions:['report_safety','confirm_handover']}).next).toContain(medaExecutionCopy.fr.confirm_handover);
  expect(medaTransactionPresentation('fr',{status:'discrepancy',actions:[],recovery:'support_resolved'}).recovery).toBe(medaExecutionCopy.fr.supportResolved);
 });
 it.each(['en','fr','ln','sw'] as const)('shows recorded capacity, physical inspection and no invented milestones in %s',locale=>{
  const html=renderToStaticMarkup(<MedaTransportExecution locale={locale} conversation={enquiry} call={vi.fn()} binding="synthetic"/>);
  const t=medaExecutionCopy[locale];
  expect(html).toContain(t.capacity);
  expect(html).toContain(t.confirm_custody);
  expect(html).toContain(t.inspection);
  expect(html).toContain(t.noTracking);
  expect(html).toContain(t.agreement);
  expect(html).not.toContain('GPS coordinates');
  expect(html.match(/<li/g)).toHaveLength(1);
  expect(html).not.toContain(t.declare_delivery);
  expect(html).not.toContain('SHIDA verified');
 });
 it('only offers sender receipt when the server allows it and keeps designation optional',()=>{
  const data:MedaEnquiry={...enquiry,transaction:{...transaction,role:'sender',status:'delivery_pending',actions:['confirm_receipt'],timeline:[]}};
  const html=renderToStaticMarkup(<MedaTransportExecution locale="en" conversation={data} call={vi.fn()} binding="synthetic"/>);
  expect(html).toContain(medaExecutionCopy.en.confirm_receipt);
  expect(html).toContain(medaExecutionCopy.en.designated_recipient);
  expect(html).not.toContain(medaExecutionCopy.en.confirm_custody);
  expect(html).toContain(medaExecutionCopy.en.noTimeline);
 });
 it('requires explicit accommodation acknowledgement for an unmeasured container proposal',()=>{
  const data:MedaEnquiry={...enquiry,transaction:null,agreement:{version:2,protocol:2,confirmation_available:true,
   accommodation_required:true,acknowledged:true,confirmed:false,values}};
  const html=renderToStaticMarkup(<MedaTransportExecution locale="en" conversation={data} call={vi.fn()} binding="synthetic"/>);
  expect(html).toContain(medaExecutionCopy.en.quoteAccommodation);
  expect(html).toMatch(/disabled=""[^>]*>Confirm this agreement/);
 });
 it.each(['en','fr','ln','sw'] as const)('shows support-only disposition without execution actions in %s',locale=>{
  const data:MedaEnquiry={...enquiry,transaction:{...transaction,status:'discrepancy',actions:[],recovery:'support_required'}};
  const html=renderToStaticMarkup(<MedaTransportExecution locale={locale} conversation={data} call={vi.fn()} binding="synthetic"/>);
  expect(html).toContain(medaExecutionCopy[locale].supportDisposition);
  expect(html).not.toContain(`<button type="button" class="button button-primary">${medaExecutionCopy[locale].confirm_custody}`);
 });
 it.each(['en','fr','ln','sw'] as const)('keeps a requested withdrawal pending and its capacity visible in %s',locale=>{
  const data:MedaEnquiry={...enquiry,transaction:{...transaction,status:'cancellation_pending',actions:['confirm_cancellation','dispute_cancellation'],cancellation:{requested_by:'sender',requested_at:'2026-12-03T11:00:00Z',reason:'Change of plans'}}};
  const html=renderToStaticMarkup(<MedaTransportExecution locale={locale} conversation={data} call={vi.fn()} binding="synthetic"/>);
  expect(html).toContain(medaExecutionCopy[locale].cancellation_pending);
  expect(html).toContain(medaExecutionCopy[locale].cancellationHeld);
  expect(html).toContain(medaExecutionCopy[locale].confirm_cancellation);
  expect(html).toContain(medaExecutionCopy[locale].dispute_cancellation);
  expect(html).toContain('Change of plans');
  expect(html).toContain('3 kg');
  expect(medaTransactionPresentation(locale,{status:'cancellation_pending',actions:['confirm_cancellation']}).status).toBe(medaExecutionCopy[locale].cancellation_pending);
 });
 it('asks for a reason before submitting withdrawal and never offers the legacy cancel action',()=>{
  const data:MedaEnquiry={...enquiry,transaction:{...transaction,actions:['request_cancellation','cancel','report_safety']}};
  const html=renderToStaticMarkup(<MedaTransportExecution locale="en" conversation={data} call={vi.fn()} binding="synthetic"/>);
  expect(html).toContain('name="reason"');
  expect(html).toContain(medaExecutionCopy.en.request_cancellation);
  expect(html).toContain(medaExecutionCopy.en.report_safety);
  expect(html).not.toContain(`<button type="button">${medaExecutionCopy.en.cancel}</button>`);
 });
});

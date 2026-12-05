import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {RestaurantInvoiceDocument,type InvoiceDocumentData} from '../app/components/shida/restaurant-invoice-document';

const base:InvoiceDocumentData={
 group_ref:'RSG_test',original_rounds:[{order_ref:'RTO_test',state:'completed',submitted_at:'2026-12-02T10:00:00Z',currency:'CDF',amount:'50000.00',customer_receipt:{restaurant:'Amina Beauty Studio',number:'RTO_test',date:'2026-12-02T10:00:00Z',currency:'CDF',total:'50000.00',paid:false,standalone:[],plates:[],payments:[],url:null,food_subtotal:'45000.00',delivery_fee:'5000.00'},immutable_terms:{food_subtotal:'45000.00',delivery_fee:'5000.00',order_total:'50000.00',food:{standalone:[{name:'Menu',quantity:2,unit_price:'22500.00',subtotal:'45000.00'}],plates:[]}}}],
 entries:[],currencies:{CDF:{chargeable:'50000.00',net_allocated:'0.00',balance_due:'50000.00',refund_owed:'0.00'},USD:{chargeable:'0.00',net_allocated:'0.00',balance_due:'0.00',refund_owed:'0.00'}}
};
describe('protected invoice document',()=>{
 it('labels an unpaid order as a payment note and retains historical item prices',()=>{
  const html=renderToStaticMarkup(<RestaurantInvoiceDocument value={base} locale="fr"/>);
  expect(html).toContain('Note à payer');expect(html).toContain('Amina Beauty Studio');expect(html).toContain('22');expect(html).toContain('Menu');expect(html).not.toContain('Reçu de paiement');
 });
 it('shows partial and paid titles only from recorded allocations',()=>{
  const partial={...base,entries:[{entry_ref:'PAY_one',kind:'receipt',currency:'CDF' as const,net_amount:'20000.00',method:{label:'Espèces'}}],currencies:{...base.currencies,CDF:{...base.currencies.CDF,net_allocated:'20000.00',balance_due:'30000.00'}}};
  expect(renderToStaticMarkup(<RestaurantInvoiceDocument value={partial} locale="fr"/>)).toContain('Note partiellement réglée');
  const paid={...partial,currencies:{...partial.currencies,CDF:{...partial.currencies.CDF,net_allocated:'50000.00',balance_due:'0.00'}}};
  expect(renderToStaticMarkup(<RestaurantInvoiceDocument value={paid} locale="fr"/>)).toContain('Reçu de paiement');
 });
 it('separates cancelled history and signs refunds with its recorded time',()=>{
  const cancelled={...base.original_rounds[0],order_ref:'RTO_cancelled',state:'cancelled',immutable_terms:{...base.original_rounds[0].immutable_terms,food:{standalone:[{name:'Cancelled item',quantity:1,subtotal:'10000.00'}],plates:[]}}};
  const value={...base,original_rounds:[...base.original_rounds,cancelled],entries:[{entry_ref:'PAY_one',kind:'receipt',currency:'CDF' as const,net_amount:'50000.00',method:{label:'Espèces'}},{entry_ref:'REF_one',kind:'refund',currency:'CDF' as const,net_amount:'10000.00',created_at:'2026-12-03T10:00:00Z',method:{label:'Espèces'}}],currencies:{...base.currencies,CDF:{...base.currencies.CDF,net_allocated:'50000.00',balance_due:'0.00'}},statement:'Not provider verified',settlement_statement:'Recorded by restaurant'};
  const html=renderToStaticMarkup(<RestaurantInvoiceDocument value={value} locale="fr"/>);
  expect(html).toContain('Commandes historiques hors du solde actuel');expect(html).not.toContain('Cancelled item');
  expect(html).toContain('Remboursement');expect(html).toContain('− ');expect(html).toContain('Not provider verified');expect(html).toContain('Recorded by restaurant');
 });
 it('uses a neutral title when there is no charge or payment',()=>{
  const value={...base,currencies:{...base.currencies,CDF:{chargeable:'0.00',net_allocated:'0.00',balance_due:'0.00',refund_owed:'0.00'}}};
  const html=renderToStaticMarkup(<RestaurantInvoiceDocument value={value} locale="fr"/>);
  expect(html).toContain('Sans montant à régler');expect(html).not.toContain('Note à payer');
 });
});

import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {emptyObjects} from '../app/components/shida/meda-participation';
import {MedaQuestionForm,MedaShipmentForm,medaShipmentDimensions,medaShipmentEstimate} from '../app/components/shida/meda-initiation';
import {MedaTransportInitiation,medaProposalAirportInstant} from '../app/components/shida/meda-transport-proposal';
import type {MedaListing} from '../app/components/shida/meda-listing-form';
import {medaInitiationCopy} from '../app/lib/meda-initiation-copy';

const offer:MedaListing={reference:'MED_Synthetic',revision:4,status:'published',title:'Synthetic offer',
 side:'offer',category:'luggage',origin_city:'Paris',origin_country:'FR',destination_city:'Kinshasa',destination_country:'CD',
 departure_at:null,deadline_at:null,description:'Synthetic',capacity:'5',unit:'kg',price:'12.50',currency:'EUR',price_basis:'kg'};
const props={binding:'synthetic',call:vi.fn(),onRefresh:vi.fn(),onSaved:vi.fn()};

it('converts private airport proposal times in the departure airport zone',()=>{
 expect(new Date(medaProposalAirportInstant('2027-07-01T10:00','Europe/Paris')!).toISOString()).toBe('2027-07-01T08:00:00.000Z');
 expect(new Date(medaProposalAirportInstant('2027-07-01T10:00','Africa/Kinshasa')!).toISOString()).toBe('2027-07-01T09:00:00.000Z');
 expect(medaProposalAirportInstant('2027-03-28T02:30','Europe/Paris')).toBeUndefined();
 expect(medaProposalAirportInstant('2027-10-31T02:30','Europe/Paris')).toBeUndefined();
 expect(medaProposalAirportInstant('2027-10-31T02:30','Europe/Paris','0')).toBeLessThan(
  medaProposalAirportInstant('2027-10-31T02:30','Europe/Paris','1')!);
});

it('parses exact shipment dimension fields with decimal input',()=>{
 expect(medaShipmentDimensions(' 12,25 × 22 x 35 ')).toEqual({length_cm:'12.25',width_cm:'22',height_cm:'35'});
 for(const value of ['0 x 2 x 3','1 x 2','1.123 x 2 x 3','10001 x 2 x 3']){
  expect(medaShipmentDimensions(value)).toBeNull();
 }
});

it('estimates weighted and per-parcel transport and applies the capacity limit',()=>{
 const values={...emptyObjects,weight_kg:'3.2',packages:2};
 expect(medaShipmentEstimate(offer,values,null,'')).toMatchObject({estimate:40,currency:'EUR',overCapacity:false});
 expect(medaShipmentEstimate({...offer,price_basis:'package'},values,null,'')).toMatchObject({estimate:25});
 expect(medaShipmentEstimate(offer,{...values,weight_kg:'5.001'},null,'').overCapacity).toBe(true);
 expect(medaShipmentEstimate({...offer,details:{pricing_mode:'free'}},values,null,'').free).toBe(true);
});

it('estimates carton prices and packaging separately and checks size, weight and volume',()=>{
 const container:MedaListing={...offer,category:'container',capacity:'0.3',unit:'m3',details:{
  cartons:[{name:'Standard',length_cm:50,width_cm:50,height_cm:50,price:25,currency:'USD',supplied:true,packaging_charge:3,max_weight_kg:7}],
  bulky:{basis:'quote',price:null,currency:null},
 }};
 const values={...emptyObjects,weight_kg:'12',packages:2};
 expect(medaShipmentEstimate(container,values,null,'0')).toMatchObject({estimate:50,packaging:6,currency:'USD',overCapacity:false});
 expect(medaShipmentEstimate(container,{...values,packages:3},null,'0').overCapacity).toBe(true);
 expect(medaShipmentEstimate(container,{...values,weight_kg:'14.001'},null,'0').overCapacity).toBe(true);
 expect(medaShipmentEstimate(container,values,medaShipmentDimensions('51 x 10 x 10'),'0').overCapacity).toBe(true);
 expect(medaShipmentEstimate(container,values,medaShipmentDimensions('40 x 10 x 10'),'quote').estimate).toBeNull();
 expect(medaShipmentEstimate({...container,capacity:'0.2'},
  {...values,packages:2},medaShipmentDimensions('10 x 10 x 10'),'0').overCapacity).toBe(true);
});

it.each(['en','fr','ln','sw'] as const)('renders separate localized shipment and question forms (%s)',locale=>{
 const request=renderToStaticMarkup(<MedaShipmentForm locale={locale} listing={offer} {...props}/>);
 const question=renderToStaticMarkup(<MedaQuestionForm locale={locale} listing={offer} {...props}/>);
 expect(request).toContain(medaInitiationCopy[locale].request);
 expect(request).toContain(medaInitiationCopy[locale].declaration);
 expect(request).toMatch(/type="file"[^>]*accept="image\/jpeg,image\/png,image\/webp"/);
 expect(request).toMatch(/<button[^>]*class="button button-primary"[^>]*disabled=""/);
 expect(question).toContain(medaInitiationCopy[locale].question);
 expect(question).toContain('name="body"');
 expect(question).not.toContain('type="file"');
 expect(question).not.toContain('type="checkbox"');
});

it.each(['luggage','airport','container'] as const)('renders the private proposal schedule for %s',category=>{
 const request=renderToStaticMarkup(<MedaTransportInitiation locale="en" listing={{...offer,side:'request',category}} {...props}/>);
 expect(request).toContain('name="estimated_arrival"');
 expect(request).toContain('name="currency"');
 expect(request).toContain(medaInitiationCopy.en.providerDeclaration);
 expect(request.includes('name="deadline_at"')).toBe(category==='airport');
 expect(request.includes('name="arrival_airport_code"')).toBe(category==='airport');
 expect(request.includes('name="collection_from"')).toBe(category==='container');
 expect(request.includes('name="capacity_m3"')).toBe(category==='container');
 expect(request).not.toContain('type="file"');
});

import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {MedaListingForm,localMedaDate,medaCivilDate,isMedaWallTimeAmbiguous,isMedaLuggageDeadlineUnclear,type MedaListing} from '../app/components/shida/meda-listing-form';
import {ContainerTermsFacts} from '../app/components/shida/meda-container-offer';
import {MedaProviderRecap} from '../app/components/shida/meda-provider-recap';
import {MedaListingRow,MedaPublicCard,MedaResultCard} from '../app/components/shida/meda-discovery';
import {ApplicationForm,MedaAgreement,MedaReport,type MedaEnquiry} from '../app/components/shida/meda-participation';
import {MedaProposalReview} from '../app/components/shida/meda-transport-proposal';
import {medaIntentionCopy} from '../app/lib/meda-intention-copy';
import {medaOfferCopy} from '../app/lib/meda-offer-copy';
import {medaProviderReviewCopy} from '../app/lib/meda-provider-review-copy';
import {medaContainerCopy} from '../app/lib/meda-container-copy';
import {medaSenderCopy} from '../app/lib/meda-sender-copy';
import {medaLuggageCopy} from '../app/lib/meda-luggage-copy';
import {MedaPublication} from '../app/lib/meda-publication';
import {medaPublicationCopy} from '../app/lib/meda-publication-copy';
const listing:MedaListing={reference:'MED_synthetic',revision:1,status:'draft',title:'Books for Kinshasa',side:'request',category:'luggage',origin_country:'FR',origin_city:'Paris',destination_country:'CD',destination_city:'Kinshasa',departure_at:null,deadline_at:null,capacity:null,unit:'kg',description:'School books',price:null,currency:null,price_basis:'discuss',details:{objects:{photos:[],contents:'School books',weight_kg:null,packages:null,dimensions_cm:''}}};
const props={busy:false,onSave:vi.fn(),onCancel:vi.fn(),call:vi.fn(),binding:'synthetic'};
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('’','’').replaceAll("'",'&#x27;').replaceAll('"','&quot;');
describe('Meda conditional authoring',()=>{
 it.each(['fr','en','ln','sw'] as const)('reuses structured airport offer terms with no duplicate route fields (%s)',locale=>{
  const offer={...listing,side:'offer' as const,category:'airport' as const,details:{pricing_mode:'paid' as const}};
  const html=renderToStaticMarkup(<MedaListingForm {...props} locale={locale} initial={offer}/>);
  const step2=html.split('data-step="1"')[1].split('data-step="2"')[0];
  expect(step2).toContain(escape(medaOfferCopy[locale].airWarning));
  expect(step2).toContain(escape(medaLuggageCopy[locale].luggagePhoto));
  expect(step2).toContain(escape(medaLuggageCopy[locale].identity));
  expect(step2).toMatch(/<details class="meda-luggage-dimensions meda-form-wide">/);
  expect(step2.match(/<input[^>]*name="accepted_objects"/g)).toHaveLength(6);
  expect(step2).not.toMatch(/<input[^>]*name="accepted_objects"[^>]*checked=""/);
  expect(step2).not.toMatch(/name="(departure_local|handover_local|luggage_handover_local|collection_from|included_costs|excluded_costs)"/);
  expect(step2).not.toContain('value="before_departure"');
 });
 it('requires an explicit rate unit when editing an airport offer with a saved total price',()=>{
  const legacy={...listing,side:'offer' as const,category:'airport' as const,price:'15',currency:'USD',price_basis:'total' as const};
  const html=renderToStaticMarkup(<MedaListingForm {...props} locale="en" initial={legacy}/>);
  const priceBasis=html.match(/<select name="luggage_price_basis"[\s\S]*?<\/select>/)?.[0];
  expect(priceBasis).toContain('<option value="" disabled="" selected="">');
  expect(html).toMatch(/<input[^>]+name="price"[^>]+value="15"/);
 });
 it.each(['fr','en','ln','sw'] as const)('renders structured luggage offer controls and the public free price (%s)',locale=>{
  const offer={...listing,side:'offer' as const,description:'',capacity:'2.5',details:{pricing_mode:'paid' as const}};
  const html=renderToStaticMarkup(<MedaListingForm {...props} locale={locale} initial={offer}/>);
  expect(html).toContain(escape(medaLuggageCopy[locale].luggagePhoto));
  expect(html).toContain(escape(medaLuggageCopy[locale].identity));
  expect(html.match(/<input[^>]*name="accepted_objects"/g)).toHaveLength(6);
  expect(html).not.toMatch(/<input[^>]*name="accepted_objects"[^>]*checked=""/);
  expect(html).toMatch(/<details class="meda-luggage-dimensions meda-form-wide">/);
  expect(html).toContain('name="size_length_cm"');
  expect(html).toContain('name="luggage_handover_local"');
  expect(html).not.toContain('name="included_costs"');
  expect(html).not.toContain(escape(medaSenderCopy[locale].confirmation));
  const free=renderToStaticMarkup(<MedaListingForm {...props} locale={locale} initial={{...offer,details:{pricing_mode:'free',payment_methods:['cash'],payment_timing:'handover'}}}/>);
  expect(free).not.toContain('name="payment_methods"');
  expect(free).not.toContain('name="payment_timing"');
  expect(free).toMatch(/<fieldset[^>]*meda-luggage-price[^>]*hidden=""[^>]*disabled=""/);
  const preview=renderToStaticMarkup(<MedaPublicCard row={{...offer,price:null,price_basis:'free'}} locale={locale} onOpen={vi.fn()}/>);
  expect(preview).toContain(escape(medaIntentionCopy[locale].free));
  const signedIn=renderToStaticMarkup(<MedaResultCard row={{...offer,price:null,price_basis:'free',details:undefined}} locale={locale} onOpen={vi.fn()} busy={false}/>);
  expect(signedIn).toContain(escape(medaIntentionCopy[locale].free));
 });
 for(const locale of ['fr','en','ln','sw'] as const)for(const side of ['request','offer'] as const)for(const category of ['luggage','airport','container'] as const){
  it(`${locale} ${side} ${category} shows only its relevant fields`,()=>{
   const html=renderToStaticMarkup(<MedaListingForm {...props} locale={locale} initial={{...listing,side,category}}/>);
   expect(html).toContain(escape(medaIntentionCopy[locale][side]));
   expect(html.includes('type="file"')).toBe(side==='request'||category!=='luggage');
   expect(html.includes('name="capacity"')).toBe(side==='offer'&&category!=='container');
   expect(html.includes('name="collection_from"')).toBe(side==='offer'&&category==='container');
   expect(html.includes('name="departure_local"')).toBe(category==='airport');
   expect(html.includes('name="handover_local"')).toBe(side==='offer'&&category==='airport');
   expect(html.includes('name="journey_date"')).toBe(side==='offer'&&category!=='airport');
   expect(html.includes('name="departure_at"')).toBe(false);
   expect(html.includes('name="payment_timing"')).toBe(side==='offer');
   expect(html.includes('name="container_timing"')).toBe(false);
   expect(html.includes('name="budget"')).toBe(side==='request');
   expect(html.includes('name="departure_certainty"')).toBe(false);
   expect(html).toMatch(/<button[^>]*value="publish"[^>]*disabled=""/);
   if(side==='offer'){
    for(const label of [medaPublicationCopy[locale].route,medaPublicationCopy[locale].details,medaPublicationCopy[locale].review])expect(html).toContain(escape(label));
    expect(html.includes('name="airline"')).toBe(category!=='container');
    expect(html.includes('name="flight"')).toBe(category!=='container');
    expect(html.includes(escape(medaOfferCopy[locale].airWarning))).toBe(category!=='container');
   }
   if(side==='request'){
    const route=html.split('data-step="1"')[0];
    expect(route).not.toContain('name="title"');
    expect(html).not.toContain('name="neighbourhood"');
    expect(html).not.toContain('name="flight"');
    expect(html).toContain(escape(medaSenderCopy[locale].title));
    expect(html).toContain('capture="environment"');
    expect(html.includes(escape(medaSenderCopy[locale].warning))).toBe(category!=='container');
    expect(html.match(/<input[^>]*name="weight_kg"[^>]*>/)?.[0].includes('required=""')).toBe(category!=='container');
    expect(html.match(/<input[^>]*name="packages"[^>]*>/)?.[0]).toContain('required=""');
    expect(html.match(/<input[^>]*name="length_cm"[^>]*>/)?.[0]).not.toContain('required=""');
   }
  });
 }
 it('preselects sender intent but leaves transport category open',()=>{
  const html=renderToStaticMarkup(<MedaListingForm {...props} locale="fr" initial={null}/>);
  expect(html).toMatch(/<input[^>]*name="intention"[^>]*checked=""/);
  expect(html.match(/<input[^>]*name="transport"/g)).toHaveLength(3);
  expect(html).not.toMatch(/<input[^>]*name="transport"[^>]*checked=""/);
 });
 it.each(['fr','en','ln','sw'] as const)('offers content substitution only in a carrier’s signed-in conversation (%s)',locale=>{
  const props={locale,reference:'MEQ_synthetic',call:vi.fn()};
  const authorized=renderToStaticMarkup(<MedaReport {...props} binding="synthetic" kind="conversation" allowContentSubstitution/>);
  expect(authorized).toContain(escape(medaSenderCopy[locale].contentSubstitution));
  for(const html of [
   renderToStaticMarkup(<MedaReport {...props} binding="synthetic" kind="conversation"/>),
   renderToStaticMarkup(<MedaReport {...props} binding="synthetic" kind="publication" allowContentSubstitution/>),
   renderToStaticMarkup(<MedaReport {...props} kind="conversation" allowContentSubstitution/>),
  ])expect(html).not.toContain('value="content_substitution"');
 });
 it.each(['luggage','container','airport'] as const)('requires application photos only at the airport (%s)',category=>{
  const html=renderToStaticMarkup(<ApplicationForm locale="fr" call={vi.fn()} binding="synthetic" reference="MED_synthetic" category={category} onSaved={vi.fn()}/>);
  expect(/class="button button-primary" disabled=""/.test(html)).toBe(category==='airport');
 });
 it('formats airport time in the declared departure zone rather than browser time',()=>{
  expect(localMedaDate('2027-01-15T10:00:00Z','Africa/Kinshasa')).toBe('2027-01-15T11:00');
  expect(localMedaDate('2027-07-15T10:00:00Z','Europe/Paris')).toBe('2027-07-15T12:00');
 });
 it('opens legacy non-air offers on their saved local dates and shows luggage time',()=>{
  const base={...listing,side:'offer' as const,departure_at:'2027-03-04T04:30:45Z',deadline_at:'2027-03-04T04:00:00Z'};
  const luggage=renderToStaticMarkup(<MedaListingForm {...props} locale="en" initial={{...base,details:{timezone:'America/Montreal'}}}/>);
  expect(luggage).toMatch(/name="journey_date"[^>]+value="2027-03-03"/);
  expect(luggage).toMatch(/name="journey_time"[^>]+value="23:30:45"/);
  const container=renderToStaticMarkup(<MedaListingForm {...props} locale="en" initial={{...base,category:'container',details:{timezone:'America/Montreal',arrival_from:'2027-03-09T03:30:00Z',arrival_to:'2027-03-10'}}}/>);
  expect(container).toMatch(/name="journey_date"[^>]+value="2027-03-03"/);
  expect(container).toMatch(/name="arrival_from"[^>]+value="2027-03-08"/);
  expect(container).toMatch(/name="arrival_to"[^>]+value="2027-03-10"/);
 });
 it('detects repeated wall times by airport zone without treating DST gaps as folds',()=>{
  expect(isMedaWallTimeAmbiguous('2027-10-31T02:10','Europe/Paris')).toBe(true);
  expect(isMedaWallTimeAmbiguous('2027-10-31T02:10','Africa/Kinshasa')).toBe(false);
  expect(isMedaWallTimeAmbiguous('2027-10-31T03:10','Europe/Paris')).toBe(false);
  expect(isMedaWallTimeAmbiguous('2027-03-28T02:10','Europe/Paris')).toBe(false);
  expect(isMedaWallTimeAmbiguous('2027-04-04T01:45','Australia/Lord_Howe')).toBe(true);
 });
 it('rejects both skipped and repeated luggage deadlines in their saved timezone',()=>{
  expect(isMedaLuggageDeadlineUnclear('2027-03-28T02:10','Europe/Paris')).toBe(true);
  expect(isMedaLuggageDeadlineUnclear('2027-10-31T02:10:30','Europe/Paris')).toBe(true);
  expect(isMedaLuggageDeadlineUnclear('2027-10-31T03:10','Europe/Paris')).toBe(false);
  expect(isMedaLuggageDeadlineUnclear('2027-10-31T02:10','Africa/Kinshasa')).toBe(false);
 });
 it('formats a civil date as that date without an implied clock',()=>{
  expect(medaCivilDate('2027-03-03','en')).toBe('Mar 3, 2027');
 });
 it('uses the offer’s civil journey date on both private listing cards',()=>{
  const row:MedaListing={...listing,side:'offer',departure_at:'2027-03-04T04:59:59Z',details:{journey_date:'2027-03-03',timezone:'America/Montreal'}};
  const cards=[renderToStaticMarkup(<MedaListingRow row={row} locale="en"/>),renderToStaticMarkup(<MedaResultCard row={row} locale="en" onOpen={vi.fn()} busy={false}/> )];
  for(const card of cards){expect(card).toContain('Mar 3, 2027');expect(card).not.toContain('Mar 4, 2027');}
 });
 it('shows a category illustration and no demand count for an unpublished Meda draft',()=>{
  const card=renderToStaticMarkup(<MedaListingRow row={{...listing,status:'draft',category:'container',enquiry_count:0}} locale="fr"/>);
  expect(card).toContain('/images/meda/categories/container.svg');
  expect(card).not.toContain('0 demandes');
 });
 it('accepts short object names such as TV while preserving offer and city limits',()=>{
  const sender=renderToStaticMarkup(<MedaListingForm {...props} locale="fr" initial={{...listing,title:'TV'}}/>);
  const title=sender.match(/<input[^>]*name="title"[^>]*>/)?.[0];expect(title).toContain('minLength="1"');expect(title).toContain('required=""');expect(title).toContain('value="TV"');
  expect(sender.match(/<input[^>]*name="origin_city"[^>]*>/)?.[0]).toContain('minLength="2"');
  const offer=renderToStaticMarkup(<MedaListingForm {...props} locale="fr" initial={{...listing,side:'offer'}}/>);
  expect(offer.match(/<input[^>]*name="title"[^>]*>/)?.[0]).toContain('minLength="3"');
 });
 it('keeps all required language keys meaningful',()=>{
  for(const copy of Object.values(medaIntentionCopy)){expect(Object.keys(copy).sort()).toEqual(Object.keys(medaIntentionCopy.en).sort());for(const value of Object.values(copy))expect(value.trim().length).toBeGreaterThan(0);}
 });
 it.each(['fr','en','ln','sw'] as const)('shows existing carton data and all container controls in %s',locale=>{
  const c=medaIntentionCopy[locale],k=medaContainerCopy[locale];
  const offer:MedaListing={...listing,side:'offer',category:'container',details:{
   collection_mode:'pickup',collection_area:'Paris centre',
   cartons:[{length_cm:60,width_cm:40,height_cm:50,price:25.5,currency:'EUR',max_weight_kg:12.125,supplied:false}],
   destination_mode:'delivery',container_terms:{destination_delivery_area:'Kinshasa centre',
    delivery_fee:{mode:'extra',amount:3.75,currency:'EUR'},payment_timing:'deposit_balance'},
  }};
  const html=renderToStaticMarkup(<MedaListingForm {...props} locale={locale} initial={offer}/>);
  expect(html).toContain(`<legend>${escape(medaPublicationCopy[locale].cartonFormats)}</legend>`);
  expect(html).toContain(`<strong>${escape(c.carton)} 1</strong>`);
  expect(html).toContain('60 × 40 × 50 cm');
  expect(html).toContain('≤ 12.125 kg');
  expect(html).toContain('25.5 EUR');
  expect(html.match(/<input[^>]*name="container_dropoff"[^>]*>/)?.[0]).toContain('disabled=""');
  expect(html).toMatch(/<input[^>]*name="container_pickup"[^>]*value="Paris centre"/);
  expect(html).toMatch(/<input[^>]*name="container_delivery_area"[^>]*value="Kinshasa centre"/);
  expect(html).toMatch(/<input[^>]*name="container_fee_amount"[^>]*value="3\.75"/);
  for(const copy of [k.safety,k.editCarton,k.photoTitle,k.deposit,medaPublicationCopy[locale].services])expect(html).toContain(escape(copy));
  expect(html).toContain('<dialog');
 });
 it('renders no starter carton and offers quotation-only pricing',()=>{
  const html=renderToStaticMarkup(<MedaListingForm {...props} locale="en" initial={{...listing,side:'offer',category:'container'}}/>);
  expect(html).not.toContain('class="meda-container-carton-card"');
  expect(html).toContain(medaContainerCopy.en.quote);
 });
 it('renders structured member fees without presenting quotation as a fixed price',()=>{
  const terms={destination_delivery_area:'Kinshasa centre',payment_timing:'deposit_balance' as const};
  const quotation=renderToStaticMarkup(<dl><ContainerTermsFacts locale="en" deliveryRoute={{city:'Kinshasa',country:'CD'}} details={{
   container_terms:{...terms,delivery_fee:{mode:'extra'}},bulky:{basis:'quote',price:null,currency:null},
  }}/></dl>);
  expect(quotation).not.toContain('Kinshasa centre');
  expect(quotation).toContain(`Kinshasa, CD · ${medaContainerCopy.en.deliveryToAgree}`);
  expect(quotation).toContain('Extra charge · On quotation');
  expect(quotation).toContain(medaContainerCopy.en.pay_deposit_balance);
  const fixed=renderToStaticMarkup(<dl><ContainerTermsFacts locale="en" deliveryRoute={{city:null,country:'CD'}} details={{
   container_terms:{...terms,delivery_fee:{mode:'extra',amount:'4.25',currency:'EUR'}},
  }}/></dl>);
  expect(fixed).toContain('Extra charge · 4.25 EUR');
  expect(fixed).toContain(`CD · ${medaContainerCopy.en.deliveryToAgree}`);
  expect(fixed).not.toContain('On quotation');
  const owner=renderToStaticMarkup(<dl><ContainerTermsFacts locale="en" details={{container_terms:terms}} owner/></dl>);
  expect(owner).toContain('Kinshasa centre');
 });
});
describe('Meda provider recap',()=>{
 const recapProps={locale:'en' as const,title:<input value="Space to Kinshasa" readOnly/>,identity:<span>Meda F.</span>,
  displayDate:(value:string)=>value,onEditRoute:vi.fn(),onEditTerms:vi.fn()};
 it('renders only the chosen terms and capacity for a free luggage offer',()=>{
  const html=renderToStaticMarkup(<MedaProviderRecap {...recapProps} category="luggage" offer={{
   ...listing,capacity:'2.25',details:{journey_date:'2027-03-03',pricing_mode:'free',accepted_objects:['clothing']},
  }}/>);
  expect(html).toContain('2.25 kg');
  expect(html).toContain('Free transport');
  expect(html).toContain('Meda F.');
  expect(html).not.toContain('null');
  expect(html).not.toContain('Collection dates');
  expect(html).not.toContain('On quotation');
 });
 it('keeps the airport route and handover alongside a paid airport recap',()=>{
  const html=renderToStaticMarkup(<MedaProviderRecap {...recapProps} category="airport"
   airportRoute={<p>CDG → FIH · Handover 13:45</p>} offer={{
    ...listing,capacity:'3',price:'12',currency:'EUR',price_basis:'kg',
    details:{pricing_mode:'paid',airline:'Synthetic Airline',flight:'ZX101',final_destination_city:'Matadi'},
   }}/>);
  expect(html).toContain('Handover 13:45');
  expect(html).toContain('Synthetic Airline · ZX101');
  expect(html).toContain('Matadi');
  expect(html).toContain('12 EUR / kg');
  expect(html).not.toContain('Collection dates');
 });
 it('renders collection, shipping, quotation and delivery fee without invented carton prices',()=>{
  const html=renderToStaticMarkup(<MedaProviderRecap {...recapProps} category="container" offer={{
   ...listing,details:{journey_date:'2027-02-20',collection_from:'2027-02-16',collection_to:'2027-02-19',arrival_from:'2027-03-03',
    bulky:{basis:'quote',price:null,currency:null},container_terms:{accepted_goods:['furniture'],
     delivery_fee:{mode:'extra',amount:'4.25',currency:'EUR'},payment_timing:'deposit_balance'}},
  }}/>);
  for(const copy of ['2027-02-16 – 2027-02-19','2027-02-20','2027-03-03','On quotation','Furniture','4.25 EUR',
   'Deposit and balance at delivery'])expect(html).toContain(copy);
  expect(html).not.toContain('null');
  expect(html).not.toContain('Free transport');
 });
 it.each(['en','fr','ln','sw'] as const)('has a private message and an unchecked container declaration in %s',locale=>{
  const copy=medaProviderReviewCopy[locale];
  const html=renderToStaticMarkup(<MedaListingForm {...props} locale={locale}
   initial={{...listing,side:'offer',category:'container',sender_message:'Private fixture note'}}/>);
  expect(html).toContain(escape(copy.message));
  expect(html).toContain(escape(copy.containerDeclaration));
  expect(html).toContain('Private fixture note');
  expect(html).not.toMatch(/<input[^>]*name="declaration"[^>]*checked=""/);
 });
});
describe('Meda publication recovery',()=>{
 it('sends a fresh category declaration on publication and resume',async()=>{
  const declaration={accepted:true as const,version:1 as const,category:'luggage' as const};
  const published={...listing,status:'published' as const,revision:2};
  const createCall=vi.fn().mockResolvedValueOnce(listing).mockResolvedValueOnce(published);
  await new MedaPublication().save(createCall,null,{title:'Books'},'synthetic-operation',true,vi.fn(),declaration);
  expect(createCall.mock.calls[1][1]).toEqual({action:'publish',revision:1,declaration});
  const paused={...listing,status:'paused' as const,revision:4};
  const saved={...paused,revision:5};
  const resumed={...paused,status:'published' as const,revision:6};
  const resumeCall=vi.fn().mockResolvedValueOnce(saved).mockResolvedValueOnce(resumed);
  await new MedaPublication().save(resumeCall,paused,{title:'Books'},'synthetic-operation',true,vi.fn(),declaration);
  expect(resumeCall.mock.calls[0][1]).toEqual({action:'save',revision:4,values:{title:'Books'}});
  expect(resumeCall.mock.calls[1][1]).toEqual({action:'resume',revision:5,declaration});
 });
 it('does not reconcile a rejected declaration into publication success',async()=>{
  const denied=Object.assign(Error('meda_declaration_required'),{status:422});
  const call=vi.fn().mockResolvedValueOnce(listing).mockRejectedValueOnce(denied);
  await expect(new MedaPublication().save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).rejects.toBe(denied);
  expect(call).toHaveBeenCalledTimes(2);
 });
 it('does not finish authoring until publication resolves',async()=>{
  const state=new MedaPublication(),draft=vi.fn();let finish!:(v:MedaListing)=>void;
  const call=vi.fn().mockResolvedValueOnce(listing).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));let completed=false;
  const result=state.save(call,null,{title:'Books'},'synthetic-operation',true,draft).then(row=>{completed=true;return row;});
  await vi.waitFor(()=>expect(call).toHaveBeenCalledTimes(2));expect(draft).toHaveBeenCalledWith(listing);expect(completed).toBe(false);
  finish({...listing,status:'published',revision:2});expect((await result).status).toBe('published');
 });
 it('retries publication using the saved revision without creating another listing',async()=>{
  const state=new MedaPublication(),call=vi.fn().mockResolvedValueOnce(listing).mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce(listing).mockResolvedValueOnce({...listing,status:'published',revision:2});
  await expect(state.save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).rejects.toThrow('offline');
  await state.save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn());
  expect(call.mock.calls.map(c=>c[0])).toEqual(['listings/','listings/MED_synthetic/','listings/MED_synthetic/','listings/MED_synthetic/']);expect(call.mock.calls[2][1]).toBeUndefined();expect(call.mock.calls[3][1]).toEqual({action:'publish',revision:1});
 });
 it('saves revised input against the known draft before retrying publication',async()=>{
  const state=new MedaPublication(),call=vi.fn().mockResolvedValueOnce(listing).mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce(listing).mockResolvedValueOnce({...listing,revision:2}).mockResolvedValueOnce({...listing,status:'published',revision:3});
  await expect(state.save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).rejects.toThrow();
  await state.save(call,null,{title:'More books'},'synthetic-operation',true,vi.fn());
  expect(call.mock.calls[3][1]).toEqual({action:'save',revision:1,values:{title:'More books'}});expect(call.mock.calls[4][1]).toEqual({action:'publish',revision:2});
 });
 it('recovers a lost successful publication response using exact owned state',async()=>{
  const state=new MedaPublication(),published={...listing,status:'published' as const,revision:2,enquiry_count:3};
  const call=vi.fn().mockResolvedValueOnce(listing).mockRejectedValueOnce(new TypeError('response lost')).mockResolvedValueOnce(published);
  expect(await state.save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).toEqual(published);
  expect(call.mock.calls.map(c=>c[1])).toEqual([{operation_key:'synthetic-operation',values:{title:'Books'}},{action:'publish',revision:1},undefined]);
 });
 const containerDraft:MedaListing={...listing,side:'offer',category:'container',
  departure_at:'2027-03-04T22:00:00Z',deadline_at:'2027-03-04T22:00:00Z',details:{collection_to:'2027-03-03'}};
 const clamped:MedaListing={...containerDraft,status:'published',revision:2,deadline_at:'2027-03-03T23:59:59.999999Z'};
 it.each(['draft','paused'] as const)('checks the stored %s transition after a lost response and earlier container cutoff',async status=>{
  const saved={...containerDraft,status},call=vi.fn().mockResolvedValueOnce(saved)
   .mockRejectedValueOnce(new TypeError('response lost')).mockResolvedValueOnce(clamped).mockResolvedValueOnce(clamped);
  expect(await new MedaPublication().save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).toEqual(clamped);
  expect(call.mock.calls[3]).toEqual(call.mock.calls[1]);
  expect(call.mock.calls[3][1]).toEqual({action:status==='draft'?'publish':'resume',revision:1});
 });
 it.each([{price:9},{sender_message:'Changed by another tab'}])('does not tolerate an earlier cutoff together with a changed term %j',async changed=>{
  const call=vi.fn().mockResolvedValueOnce(containerDraft).mockRejectedValueOnce(Error('lost'))
   .mockResolvedValueOnce({...clamped,...changed});
  await expect(new MedaPublication().save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).rejects.toThrow('meda_stale');
  expect(call).toHaveBeenCalledTimes(3);
 });
 it('rejects a declined transition replay',async()=>{
  const call=vi.fn().mockResolvedValueOnce(containerDraft).mockRejectedValueOnce(Error('lost'))
   .mockResolvedValueOnce(clamped).mockRejectedValueOnce(Object.assign(Error('meda_stale'),{status:409}));
  await expect(new MedaPublication().save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).rejects.toThrow('meda_stale');
  expect(call.mock.calls[3]).toEqual(call.mock.calls[1]);
 });
 it('keeps the known draft after failed reconciliation and recovers on a later retry without another creation',async()=>{
  const state=new MedaPublication(),published={...listing,status:'published' as const,revision:2};
  const call=vi.fn().mockResolvedValueOnce(listing).mockRejectedValueOnce(new TypeError('lost')).mockRejectedValueOnce(new TypeError('read unavailable')).mockRejectedValueOnce(Object.assign(Error('meda_stale'),{status:409})).mockResolvedValueOnce(published);
  await expect(state.save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).rejects.toThrow('read unavailable');
  expect(await state.save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).toEqual(published);
  expect(call.mock.calls.filter(c=>c[0]==='listings/')).toHaveLength(1);
 });
 it.each([401,403,404])('does not convert a publication denial%d into success',async status=>{
  const state=new MedaPublication(),denied=Object.assign(Error('denied'),{status}),call=vi.fn().mockResolvedValueOnce(listing).mockRejectedValueOnce(denied);
  await expect(state.save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).rejects.toBe(denied);expect(call).toHaveBeenCalledTimes(2);
 });
 it('propagates an ownership denial from reconciliation',async()=>{
  const state=new MedaPublication(),denied=Object.assign(Error('forbidden'),{status:403}),call=vi.fn().mockResolvedValueOnce(listing).mockRejectedValueOnce(Error('lost')).mockRejectedValueOnce(denied);
  await expect(state.save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).rejects.toBe(denied);
 });
 it('keeps a saved draft on429 without automatic reads or retries and reuses it on explicit retry',async()=>{
  const state=new MedaPublication(),rate=Object.assign(Error('meda_rate_limited'),{status:429}),onDraft=vi.fn();
  const call=vi.fn().mockResolvedValueOnce(listing).mockRejectedValueOnce(rate).mockResolvedValueOnce({...listing,status:'published',revision:2});
  await expect(state.save(call,null,{title:'Books'},'synthetic-operation',true,onDraft)).rejects.toBe(rate);
  expect(call).toHaveBeenCalledTimes(2);expect(onDraft).toHaveBeenCalledWith(listing);
  await state.save(call,null,{title:'Books'},'synthetic-operation',true,onDraft);
  expect(call).toHaveBeenCalledTimes(3);expect(call.mock.calls[2]).toEqual(['listings/MED_synthetic/',{action:'publish',revision:1}]);
 });
 it('preserves the creation operation and payload for a manual retry after429',async()=>{
  const state=new MedaPublication(),rate=Object.assign(Error('meda_rate_limited'),{status:429}),call=vi.fn().mockRejectedValueOnce(rate).mockResolvedValueOnce(listing);
  const values={title:'Books'};await expect(state.save(call,null,values,'synthetic-operation',false,vi.fn())).rejects.toBe(rate);expect(call).toHaveBeenCalledTimes(1);
  await state.save(call,null,values,'synthetic-operation',false,vi.fn());expect(call.mock.calls[1]).toEqual(call.mock.calls[0]);
 });
 it.each([
  {...listing,status:'published',revision:3},
  {...listing,status:'published',revision:2,title:'Changed by another tab'},
  {...listing,status:'published',revision:2,reference:'MED_other'},
  {...listing,status:'draft',revision:2},
  {...listing,status:'withdrawn',revision:2},
 ])('does not silently accept conflicting or newer listing state %j',async current=>{
  const state=new MedaPublication(),call=vi.fn().mockResolvedValueOnce(listing).mockRejectedValueOnce(Error('lost')).mockResolvedValueOnce(current);
  await expect(state.save(call,null,{title:'Books'},'synthetic-operation',true,vi.fn())).rejects.toThrow('meda_stale');
 });
});
describe('transport proposal consent',()=>{
 const values={objects:listing.details!.objects!,price:'20',currency:'USD',free_transport:false,collection:'City collection',destination:'City handover',conditions:'Inspect together',estimated_arrival:'2027-02-20T12:00:00Z',inclusions:'Transport costs'};
 const conversation:MedaEnquiry={reference:'MEQ_synthetic',revision:3,status:'open',listing,role:'owner',can_reply:true,unread:0,proposal:{reference:'MPR_synthetic',version:1,status:'proposed',values,can_decide:true,can_revise:false},agreement:{version:1,values}};
 it('proposal decisions are separate from final warning confirmation',()=>{
  const proposal=renderToStaticMarkup(<MedaProposalReview locale="en" conversation={conversation} call={vi.fn()} binding="synthetic"/>);
  expect(proposal).toContain('Accept proposal');expect(proposal).toContain('Decline proposal');expect(proposal).not.toContain('Confirm this agreement');
  const agreement=renderToStaticMarkup(<MedaAgreement locale="en" conversation={conversation} call={vi.fn()} binding="synthetic"/>);
  expect(agreement).not.toContain('I have read the warning');
  const accepted=renderToStaticMarkup(<MedaAgreement locale="en" conversation={{...conversation,proposal:{...conversation.proposal!,status:'accepted'}}} call={vi.fn()} binding="synthetic"/>);
  expect(accepted).toContain('I have read the warning');
 });
});

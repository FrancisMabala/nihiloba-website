import type {ReactNode} from 'react';
import {medaCopy,type MedaLocale} from '../../lib/meda-copy';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {medaOfferCopy} from '../../lib/meda-offer-copy';
import {medaReviewCopy} from '../../lib/meda-review-copy';
import {medaLuggageCopy} from '../../lib/meda-luggage-copy';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {medaProviderReviewCopy} from '../../lib/meda-provider-review-copy';
import {MedaLuggageFacts} from './meda-luggage-facts';
import {ContainerTermsFacts} from './meda-container-offer';
import type {MedaListing} from './meda-listing-form';

type OfferFacts=Pick<MedaListing,'origin_city'|'origin_country'|'destination_city'|'destination_country'|'departure_at'
 |'capacity'|'unit'|'price'|'currency'|'price_basis'|'description'|'details'>;

export function MedaProviderRecap({locale,category,offer,title,identity,photos,airportRoute,displayDate,onEditRoute,onEditTerms}:{
 locale:MedaLocale;
 category:MedaListing['category'];
 offer:OfferFacts;
 title:ReactNode;
 identity:ReactNode;
 photos?:ReactNode;
 airportRoute?:ReactNode;
 displayDate:(value:string)=>string;
 onEditRoute:()=>void;
 onEditTerms:()=>void;
}){
 const t=medaCopy[locale],c=medaIntentionCopy[locale],r=medaReviewCopy[locale],p=medaProviderReviewCopy[locale];
 const o=medaOfferCopy[locale],l=medaLuggageCopy[locale],x=medaParticipationCopy[locale];
 const d=offer.details??{},container=category==='container',airport=category==='airport';
 const routeDate=d.journey_date??offer.departure_at;
 const range=(from?:string|null,to?:string|null)=>[from,to].flatMap(value=>value?[displayDate(value)]:[]).join(' – ');
 const collection=range(d.collection_from,d.collection_to);
 const arrival=range(d.arrival_from,d.arrival_to);
 const flight=[d.airline,d.flight].filter(Boolean).join(' · ');
 const priceBasis=offer.price_basis==='kg'?t.kg:offer.price_basis==='m3'?t.m3:offer.price_basis==='package'?x.package:t.total;
 const price=offer.price==null?null:Number(offer.price);
 const methods=d.payment_methods?.map(key=>c[key as keyof typeof c]).filter(Boolean).join(' · ');
 return <article className="meda-provider-recap">
  <h3>{r.yourListing}</h3>
  <div className="meda-provider-recap-identity">
   {identity}
   <span className="meda-provider-category">{t[category]}</span>
  </div>
  {title}
  <section className="meda-provider-section">
   <div className="meda-provider-section-head">
    <h4>{container?p.routeAndCollection:p.route}</h4>
    <button type="button" onClick={onEditRoute}>{r.editRoute}</button>
   </div>
   <p className="meda-route"><strong>{offer.origin_city}, {offer.origin_country} → {offer.destination_city}, {offer.destination_country}</strong></p>
   {airport?airportRoute:<dl className="meda-sender-review-facts">
    {container&&collection&&<><dt>{p.collectionDates}</dt><dd>{collection}</dd></>}
    {container&&d.collection_mode&&<><dt>{c.collectionMode}</dt><dd>{c[d.collection_mode as keyof typeof c]}</dd></>}
    {container&&!d.container_terms&&d.collection_area&&<><dt>{x.collectionArea}</dt><dd>{d.collection_area}</dd></>}
    {routeDate&&<><dt>{container?o.plannedDeparture:o.journeyDate}</dt><dd>{displayDate(routeDate)}{d.journey_time&&` · ${d.journey_time.slice(0,5)}`}</dd></>}
    {container&&arrival&&<><dt>{c.arrival}</dt><dd>{arrival}</dd></>}
   </dl>}
   {airport&&(flight||d.final_destination_city)&&<dl className="meda-sender-review-facts">
    {flight&&<><dt>{x.flight}</dt><dd>{flight}</dd></>}
    {d.final_destination_city&&<><dt>{o.finalDestinationFact}</dt><dd>{d.final_destination_city}{d.final_destination_country&&`, ${d.final_destination_country}`}</dd></>}
   </dl>}
  </section>
  <section className="meda-provider-section">
   <div className="meda-provider-section-head">
    <h4>{p.terms}</h4>
    <button type="button" onClick={onEditTerms}>{p.editTerms}</button>
   </div>
   <dl className="meda-sender-review-facts">
    {offer.capacity!=null&&<><dt>{container?t.capacity:l.capacity}</dt><dd>{Number(offer.capacity).toLocaleString(locale)} {offer.unit==='m3'?t.m3:t.kg}</dd></>}
    {price!=null&&price>0&&<><dt>{t.price}</dt><dd>{price.toLocaleString(locale)} {offer.currency} / {priceBasis}</dd></>}
    {container?<ContainerTermsFacts locale={locale} details={d} owner/>:d.pricing_mode?<MedaLuggageFacts locale={locale} details={d}/>:<>
     {(price==null||price===0)&&<><dt>{t.price}</dt><dd>{price===0?c.free:t.negotiable}</dd></>}
     {(d.accepted_goods||offer.description)&&<><dt>{c.accepted}</dt><dd>{d.accepted_goods||offer.description}</dd></>}
    </>}
    {(!d.pricing_mode||container)&&<>
     {container&&!d.container_terms?.accepted_goods?.length&&(d.accepted_goods||offer.description)&&<>
      <dt>{c.accepted}</dt><dd>{d.accepted_goods||offer.description}</dd>
     </>}
     {d.restrictions&&<><dt>{c.restrictions}</dt><dd>{d.restrictions}</dd></>}
     {methods&&<><dt>{c.payments}</dt><dd>{methods}</dd></>}
     {!d.container_terms?.payment_timing&&d.payment_timing&&<><dt>{c.timing}</dt><dd>{d.payment_timing}</dd></>}
     {!d.container_terms?.included_services?.length&&d.included_costs&&<><dt>{c.included}</dt><dd>{d.included_costs}</dd></>}
     {!d.container_terms?.excluded_services?.length&&d.excluded_costs&&<><dt>{c.excluded}</dt><dd>{d.excluded_costs}</dd></>}
    </>}
   </dl>
   {photos}
  </section>
 </article>;
}

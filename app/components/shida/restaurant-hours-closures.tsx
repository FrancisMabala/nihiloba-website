'use client';
import {localInstant,type Closure} from '../../lib/restaurant-seller';
import {LocalTime} from './restaurant-local-time';
import {refinementCopy} from '../../lib/restaurant-refinement-copy';
import {restaurantHoursCopy} from '../../lib/restaurant-hours-copy';
import './restaurant-profile-flat.css';

type Locale='fr'|'en'|'ln'|'sw';
export function RestaurantHoursClosures({closures,timezone,locale,onChange}:{closures:Closure[];timezone:string|null;locale:Locale;onChange:(closures:Closure[])=>void}){
 const copy=restaurantHoursCopy[locale],shared=refinementCopy[locale];
 // LocalTime leaves ambiguous or nonexistent clocks bare until the seller
 // resolves them. Only convert instants that already carry an offset.
 const local=(value:string)=>value&&timezone&&/(?:Z|[+-]\d{2}:\d{2})$/.test(value)?localInstant(value,timezone):value;
 return <section className="rst-hours-closures" aria-label={shared.closures}>
  <h3>{shared.closures}</h3>
  {!closures.length&&<p>{copy.noClosures}</p>}
  {closures.map((closure,index)=><div className="rst-hours-closure" key={index}>
   {(['starts_at','ends_at'] as const).map(field=><label key={field}>{field==='starts_at'?shared.start:shared.end}<LocalTime value={local(closure[field])} timezone={timezone} locale={locale} onChange={value=>onChange(closures.map((entry,i)=>i===index?{starts_at:local(entry.starts_at),ends_at:local(entry.ends_at),[field]:value}:entry))}/></label>)}
   <button type="button" aria-label={`${shared.remove} ${index+1}`} onClick={()=>onChange(closures.filter((_,i)=>i!==index))}>{shared.remove}</button>
  </div>)}
  <button type="button" onClick={()=>onChange([...closures,{starts_at:'',ends_at:''}])}>{shared.addClosure}</button>
 </section>;
}

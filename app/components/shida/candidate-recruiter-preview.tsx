import {candidateCopy} from '../../lib/candidate-profile-copy';
import {sourcingCopy} from '../../lib/candidate-sourcing-copy';
import {formText} from '../../lib/professional-form-copy';

type Locale=keyof typeof candidateCopy;
export type RecruiterProjection=Record<string,unknown>;

// Only project fields the recruiting screens can show. Never render raw URLs or markup.
const fields={
 primary_category:'primary_category',desired_titles:'desired_titles',city:'city',areas:'preferred_areas',
 work_types:'work_types',availability:'availability',experience_level:'experience_level',skills:'skills',
 presentation:'description',education:'education',certifications:'certifications',languages:'languages',work_mode_preference:'work_mode_preference',
} as const;
function display(value:unknown){
 return typeof value==='string'?value:Array.isArray(value)?value.filter(item=>typeof item==='string').join(', '):'';
}
export function CandidateRecruiterPreview({locale,profile}:{locale:Locale;profile:RecruiterProjection}){
 return <div className="candidate-privacy-preview">
  <h3>{sourcingCopy[locale].preview}</h3>
  <strong>{display(profile.name)}</strong>
  {(profile.photo||profile.profile_image_url)?<p>{formText(locale,'photo')}</p>:null}
  <dl>{Object.entries(fields).map(([field,label])=>{
   const value=display(profile[field]);
   return value?<div key={field}><dt>{candidateCopy[locale].fields[label]}</dt><dd>{value}</dd></div>:null;
  })}</dl>
 </div>;
}

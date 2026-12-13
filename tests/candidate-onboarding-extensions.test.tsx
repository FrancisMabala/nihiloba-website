import {describe,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ProfessionalProfileForm,invalidHistoryDates} from '../app/components/shida/professional-profile-form';
import {candidateSaveIssueMessage,candidateValues,professionalDraftValues} from '../app/components/shida/candidate-profile-space';
import {CandidateChips} from '../app/components/shida/candidate-chips';
import {ProfessionalHistoryEditor} from '../app/components/shida/professional-history-editor';
import {formatOfferSelection} from '../app/lib/offer-formatting';
import {formText} from '../app/lib/professional-form-copy';
import {candidateResumeStep} from '../app/lib/candidate-ux';

const noop=vi.fn();
const base={values:{},step:0,categories:[],editing:false,existingCV:false,busy:false,frozen:false,confirmed:false,setConfirmed:noop,setStep:noop,change:noop,save:noop,finish:noop,upload:async()=>{},uploadPhoto:async()=>{},removePhoto:async()=>{}};
describe('candidate onboarding extensions',()=>{
 it.each(['fr','en','ln','sw'] as const)('explains safe field errors without echoing private input in %s',locale=>{
  for(const code of ['candidate_social_link_invalid','candidate_photo_unavailable','candidate_cv_choice_required','candidate_document_required','candidate_confirmation_required','professional_profile_required_fields','candidate_progress_too_large']){
   const message=candidateSaveIssueMessage(locale,code);
   expect(message.length).toBeGreaterThan(15);
   expect(message).not.toContain(code);
  }
  expect(candidateSaveIssueMessage(locale,'PRIVATE CANDIDATE LINK')).not.toContain('PRIVATE CANDIDATE LINK');
 });
 it.each(['fr','en','ln','sw'] as const)('starts optional matching alerts off with separate visibility guidance in %s',locale=>{
  const html=renderToStaticMarkup(<ProfessionalProfileForm {...base} locale={locale}/>);
  expect(html).toContain(formText(locale,'alerts'));expect(html).toContain(formText(locale,'alertsHelp'));
  expect(html).not.toContain('checked=""');
 });
 it('preserves an enabled existing profile preference and sends a real boolean',()=>{
  const html=renderToStaticMarkup(<ProfessionalProfileForm {...base} locale="en" editing values={{job_alerts_enabled:'true'}}/>);
  expect(html).toContain('checked=""');
  expect(candidateValues({job_alerts_enabled:'false',desired_titles:'Accountant, Assistant'})).toEqual({job_alerts_enabled:false,desired_titles:['Accountant','Assistant']});
  expect(candidateValues({job_alerts_enabled:'true'})).toEqual({job_alerts_enabled:true});
  expect(candidateValues({city:'Goma'})).not.toHaveProperty('job_alerts_enabled');
 });
 it('lets a resumed draft with a missing CV continue without one',()=>{
  const html=renderToStaticMarkup(<ProfessionalProfileForm {...base} locale="en" step={1} values={{cv_choice:'1'}}/>);
  expect(html).toContain('Continue without a CV');
 });
 it.each(['fr','en','ln','sw'] as const)('makes the image optional and keeps the file types bounded in %s',locale=>{
  const html=renderToStaticMarkup(<ProfessionalProfileForm {...base} locale={locale} step={1}/>);
  expect(html).toContain(formText(locale,'photo'));expect(html).toContain(formText(locale,'photoHelp'));
  expect(html).toContain('accept="image/jpeg,image/png,image/webp"');
  expect(html).not.toMatch(/type="file"[^>]*required/);
 });
 it('keeps suggestions as optional choices rather than replacing custom roles',()=>{
  const html=renderToStaticMarkup(<CandidateChips label="Roles" value="Custom role" onChange={noop} required max={3} add="Add" remove="Remove" suggestions={['Published role']}/>);
  expect(html).toContain('Custom role');expect(html).toContain('<option value="Published role"');
  expect(html).toContain('aria-label="Remove Custom role"');
 });
 it('review does not reveal an asset reference or provider URL',()=>{
  const html=renderToStaticMarkup(<ProfessionalProfileForm {...base} locale="en" step={2} photo={{asset_ref:'AST_private'}}/>);
  expect(html).not.toContain('AST_private');expect(html).not.toContain('cloudinary');expect(html).toContain('No alerts for this profile');
 });
 it('sends repeatable history as private structured values and supports no-experience drafts',()=>{
  const entries=[{title:'Analyst',organization:'SODEICO',start_date:'2025-01',end_date:'',current:true,description:''}];
  expect(candidateValues({experience_entries:JSON.stringify(entries),education_entries:'[]',no_experience:'false'})).toEqual({experience_entries:entries,education_entries:[],no_experience:false});
  expect(candidateValues({no_experience:'true'})).toEqual({no_experience:true});
 });
 it('does not send private edit metadata or document fields through an edit draft',()=>{
  const values={_edit_version:'v4',city:'Kinshasa',cv_choice:'1',cv_asset_ref:'AST_private',cv_filename:'cv.pdf'};
  expect(professionalDraftValues(values,true)).toEqual({city:'Kinshasa'});
  expect(professionalDraftValues(values,false)).toEqual({city:'Kinshasa',cv_choice:'1',cv_asset_ref:'AST_private',cv_filename:'cv.pdf'});
 });
 it('rejects invalid calendar and reversed history dates before a save',()=>{
  expect(invalidHistoryDates({start_date:'2024-11',end_date:'2026-11'})).toBe(false);
  expect(invalidHistoryDates({start_date:'2024-13',end_date:'2026-11'})).toBe(true);
  expect(invalidHistoryDates({start_date:'2025-02-30'})).toBe(true);
  expect(invalidHistoryDates({start_date:'2026-11',end_date:'2024-11'})).toBe(true);
  expect(invalidHistoryDates({start_date:'2024-11',end_date:'2026-11',current:true})).toBe(true);
 });
 it('resumes a saved first-job draft at review without requiring a fabricated experience level',()=>{
  const values={primary_category:'administration_office',desired_titles:['Assistant'],city:'Goma',work_types:['CDI'],availability:'Immediately',skills:['Writing'],description:'Completed training projects',no_experience:true};
  const required=['primary_category','desired_titles','city','work_types','availability','skills','description','experience_level'];
  expect(candidateResumeStep(values,required,'professional')).toBe(2);
  expect(candidateResumeStep({...values,no_experience:false},required,'professional')).toBe(1);
 });
 it.each(['fr','en','ln','sw'] as const)('shows repeatable private history and a first-job path in %s',locale=>{
  const html=renderToStaticMarkup(<ProfessionalProfileForm {...base} locale={locale} step={1} values={{no_experience:'true',experience_entries:'[]',education_entries:'[]'}}/>);
  expect(html).toContain(formText(locale,'noExperience'));
  expect(html).toContain(formText(locale,'historyExperience'));
  expect(html).toContain(formText(locale,'historyEducation'));
  expect(html).toContain('checked=""');
 });
 it.each(['fr','en','ln','sw'] as const)('renders existing history read-only with safe formatting in %s',locale=>{
  const entry={title:'Analyst',organization:'Example',start_date:'2024-11',end_date:'2025-03',description:'**Research**\n- Coordination\n<script>alert(1)</script>'};
  const html=renderToStaticMarkup(<ProfessionalHistoryEditor locale={locale} kind="experience" value={JSON.stringify([entry])} disabled={false} onChange={noop}/>);
  expect(html).toContain('Analyst');expect(html).toContain('Example');expect(html).toContain('<strong>Research</strong>');
  expect(html).toContain('<li>Coordination</li>');expect(html).not.toContain('history-description-experience');
  expect(html).toContain('&lt;script&gt;');expect(html).not.toContain('<script>');
  expect(html).not.toContain('professional-history-edit');
 });
 it('formats complete list lines and preserves Markdown on repeated emphasis edits',()=>{
  const bullets=formatOfferSelection('One\nTwo',0,7,'bullets','Details').value;
  expect(bullets).toBe('- One\n- Two');
  const bold=formatOfferSelection(bullets,0,bullets.length,'bold','Details').value;
  expect(bold).toBe('- **One**\n- **Two**');
  expect(formatOfferSelection('**One**',0,7,'bold','Details').value).toBe('One');
  expect(formatOfferSelection('coordination ',0,13,'italic','Details').value).toBe('*coordination* ');
  expect(formatOfferSelection('préselection',3,12,'italic','Details').value).toBe('pré*selection*');
 });
});

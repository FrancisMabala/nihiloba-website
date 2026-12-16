'use client';

import {useState} from 'react';
import type {CandidateApplication} from '../../types/shida-employment';
import type {MarketplaceLocale as Locale} from './marketplace-account-copy';
import {candidateApplicationAction,EmploymentBrowserError} from '../../services/shida/employment-browser-client';
import {contactText} from '../../lib/application-contact';
import './candidate-application-actions.css';

const copy={
 fr:{reply:'Répondre sur SHIDA',message:'Votre message',send:'Envoyer',sent:'Message enregistré sur SHIDA.',follow:'Demander des nouvelles',followQuestion:'Envoyer une demande de nouvelles au recruteur ?',followReady:'Vous pourrez demander des nouvelles le',followPending:'Votre demande de nouvelles est en attente.',followSaved:'Demande enregistrée sur SHIDA.',withdraw:'Retirer ma candidature',withdrawQuestion:'Retirer cette candidature ? Le recruteur en sera informé.',confirm:'Confirmer le retrait',cancel:'Annuler',withdrawn:'Candidature retirée.',error:'Cette action n’a pas pu être enregistrée. Vérifiez la candidature et réessayez.'},
 en:{reply:'Reply on SHIDA',message:'Your message',send:'Send',sent:'Message saved on SHIDA.',follow:'Request an update',followQuestion:'Send an update request to the recruiter?',followReady:'You can request an update on',followPending:'Your update request is pending.',followSaved:'Request saved on SHIDA.',withdraw:'Withdraw application',withdrawQuestion:'Withdraw this application? The recruiter will be informed.',confirm:'Confirm withdrawal',cancel:'Cancel',withdrawn:'Application withdrawn.',error:'This action could not be saved. Check the application and try again.'},
 ln:{reply:'Yanola na SHIDA',message:'Nsango na yo',send:'Tinda',sent:'Nsango ebombami na SHIDA.',follow:'Senga sango ya sika',followQuestion:'Tinda bosengi ya sango ya sika epai ya mopesi mosala?',followReady:'Okoki kosenga sango ya sika na',followPending:'Bosengi na yo ezali kozela eyano.',followSaved:'Bosengi ebombami na SHIDA.',withdraw:'Longola candidature',withdrawQuestion:'Olongola candidature oyo? Mopesi mosala akozwa nsango.',confirm:'Ndima bolongoli',cancel:'Tika',withdrawn:'Candidature elongolami.',error:'Likambo oyo ebombami te. Tala candidature mpe meka lisusu.'},
 sw:{reply:'Jibu kwenye SHIDA',message:'Ujumbe wako',send:'Tuma',sent:'Ujumbe umehifadhiwa kwenye SHIDA.',follow:'Omba taarifa mpya',followQuestion:'Tuma ombi la taarifa mpya kwa mwajiri?',followReady:'Unaweza kuomba taarifa mpya tarehe',followPending:'Ombi lako la taarifa linasubiri jibu.',followSaved:'Ombi limehifadhiwa kwenye SHIDA.',withdraw:'Ondoa ombi langu',withdrawQuestion:'Ondoa ombi hili? Mwajiri ataarifiwa.',confirm:'Thibitisha kuondoa',cancel:'Ghairi',withdrawn:'Ombi limeondolewa.',error:'Hatua hii haijahifadhiwa. Angalia ombi na ujaribu tena.'},
} as const;

export function CandidateApplicationActions({locale,application,onUpdated}:{locale:Locale;application:CandidateApplication;onUpdated:()=>void}){
 const t=copy[locale],contact=contactText[locale];
 const [body,setBody]=useState(''),[busy,setBusy]=useState(false),[confirming,setConfirming]=useState(false),[confirmFollow,setConfirmFollow]=useState(false);
 const [notice,setNotice]=useState(''),[error,setError]=useState(false);
 const [revoked,setRevoked]=useState(false);
 const actions=application.actions,revision=application.revision;
 if(!actions||!revision)return null;
 async function run(action:'reply'|'withdraw'|'follow_up'|'revoke_contact'){
  if(!revision||busy)return;
  setBusy(true);setError(false);setNotice('');
  try{
   await candidateApplicationAction(application.reference,action,revision,action==='reply'?body.trim():undefined);
   if(action==='revoke_contact')setRevoked(true);
   if(action==='reply')setBody('');
   if(action==='withdraw')setConfirming(false);
   if(action==='follow_up')setConfirmFollow(false);
   setNotice(action==='revoke_contact'?contact.done:action==='reply'?t.sent:action==='follow_up'?t.followSaved:t.withdrawn);
   onUpdated();
  }catch(value){setError(true);if(value instanceof EmploymentBrowserError&&value.status===409)onUpdated();}
  finally{setBusy(false)}
 }
 const eligible=actions.follow_up.eligible_at?new Date(actions.follow_up.eligible_at):null;
 const date=eligible&&!Number.isNaN(eligible.getTime())?new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(eligible):null;
 return <section className="candidate-application-actions" aria-label={t.reply}>
  {!revoked&&!!actions.direct_contact_channels?.length&&<div className="candidate-contact-permissions">
   <strong>{contact.title}</strong>
   <p>{actions.direct_contact_channels.map(channel=>channel==='whatsapp'?'WhatsApp':contact[channel]).join(' · ')}</p>
   <button type="button" disabled={busy} onClick={()=>void run('revoke_contact')}>{contact.revoke}</button>
  </div>}
  {actions.reply&&<form onSubmit={event=>{event.preventDefault();if(body.trim())void run('reply')}}><label htmlFor="candidate-reply">{t.message}</label><textarea id="candidate-reply" value={body} maxLength={3000} onChange={event=>setBody(event.target.value)} disabled={busy}/><button type="submit" disabled={busy||!body.trim()}>{t.send}</button></form>}
  {actions.follow_up.can_request&&!confirmFollow&&<button type="button" disabled={busy} onClick={()=>setConfirmFollow(true)}>{t.follow}</button>}
  {actions.follow_up.can_request&&confirmFollow&&<div role="group" aria-label={t.followQuestion}><p>{t.followQuestion}</p><button type="button" disabled={busy} onClick={()=>void run('follow_up')}>{t.follow}</button><button type="button" disabled={busy} onClick={()=>setConfirmFollow(false)}>{t.cancel}</button></div>}
  {actions.follow_up.outstanding&&<p>{t.followPending}</p>}
  {!actions.follow_up.can_request&&!actions.follow_up.outstanding&&date&&<p>{t.followReady} {date}.</p>}
  {actions.withdraw&&!confirming&&<button type="button" disabled={busy} onClick={()=>setConfirming(true)}>{t.withdraw}</button>}
  {actions.withdraw&&confirming&&<div role="group" aria-label={t.withdrawQuestion}><p>{t.withdrawQuestion}</p><button type="button" disabled={busy} onClick={()=>void run('withdraw')}>{t.confirm}</button><button type="button" disabled={busy} onClick={()=>setConfirming(false)}>{t.cancel}</button></div>}
  {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{t.error}</p>}
 </section>;
}

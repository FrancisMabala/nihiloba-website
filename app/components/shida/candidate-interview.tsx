"use client";

import {useEffect, useState} from "react";
import {EmploymentBrowserError, loadCandidateInterview, respondToCandidateInterview} from "../../services/shida/employment-browser-client";
import type {CandidateInterview} from "../../services/shida/employment-client";
import type {MarketplaceLocale} from "./marketplace-account-copy";

const copy = {
  fr:{title:"Entretien",date:"Date et heure",mode:"Mode",place:"Lieu",join:"Rejoindre l’entretien",instructions:"Instructions",availability:"Mes disponibilités",confirm:"Confirmer",reschedule:"Demander un autre horaire",decline:"Décliner",send:"Envoyer",cancel:"Annuler",proposed:"Proposé",confirmed:"Confirmé",reschedule_requested:"Nouvel horaire demandé",declined:"Décliné",cancelled:"Annulé",completed:"Terminé",no_show:"Absence constatée",in_person:"Sur place",video:"Vidéo",phone:"Téléphone",error:"Impossible de charger l’entretien. Réessayez.",retry:"Réessayer",saved:"Réponse enregistrée dans SHIDA. Aucun message automatique n’a été envoyé.",conflict:"L’entretien a changé. Vérifiez le nouvel horaire avant de répondre.",required:"Indiquez vos disponibilités sans numéro de téléphone ni adresse e-mail.",groupNotice:"Entretien de groupe : d’autres candidats seront présents. La plateforme vidéo peut afficher votre nom aux participants."},
  en:{title:"Interview",date:"Date and time",mode:"Mode",place:"Location",join:"Join interview",instructions:"Instructions",availability:"My availability",confirm:"Confirm",reschedule:"Request another time",decline:"Decline",send:"Send",cancel:"Cancel",proposed:"Proposed",confirmed:"Confirmed",reschedule_requested:"New time requested",declined:"Declined",cancelled:"Cancelled",completed:"Completed",no_show:"No-show recorded",in_person:"In person",video:"Video",phone:"Phone",error:"Could not load the interview. Try again.",retry:"Retry",saved:"Response saved in SHIDA. No automatic message was sent.",conflict:"The interview changed. Review the new time before responding.",required:"Provide your availability without a phone number or email address.",groupNotice:"Group interview: other candidates will attend. The video provider may show your name to participants."},
  ln:{title:"Entretien",date:"Mokolo mpe ngonga",mode:"Lolenge",place:"Esika",join:"Kota na entretien",instructions:"Malako",availability:"Mikolo oyo nakoki",confirm:"Ndima",reschedule:"Senga ngonga mosusu",decline:"Boya",send:"Tinda",cancel:"Longola",proposed:"Epesami",confirmed:"Endimami",reschedule_requested:"Ngonga mosusu esengami",declined:"Eboyami",cancelled:"Elongolami",completed:"Esili",no_show:"Azalaki te",in_person:"Na esika",video:"Na video",phone:"Na telefone",error:"Tokoki kofungola entretien te. Meka lisusu.",retry:"Meka lisusu",saved:"Eyano ebombami na SHIDA. Message ya automatique etindami te.",conflict:"Entretien ebongwani. Tala ngonga ya sika liboso ya koyanola.",required:"Lakisa mikolo oyo okoki, kozanga nimero ya telefone to e-mail.",groupNotice:"Entretien ya etuluku: ba candidat mosusu bakozala. Plateforme ya video ekoki kolakisa nkombo na yo epai na bango."},
  sw:{title:"Mahojiano",date:"Tarehe na saa",mode:"Aina",place:"Mahali",join:"Jiunge na mahojiano",instructions:"Maelekezo",availability:"Muda ninaopatikana",confirm:"Thibitisha",reschedule:"Omba muda mwingine",decline:"Kataa",send:"Tuma",cancel:"Ghairi",proposed:"Yamependekezwa",confirmed:"Yamethibitishwa",reschedule_requested:"Muda mwingine umeombwa",declined:"Yamekataliwa",cancelled:"Yameghairiwa",completed:"Yamekamilika",no_show:"Kutohudhuria kumerekodiwa",in_person:"Ana kwa ana",video:"Video",phone:"Simu",error:"Imeshindikana kupakia mahojiano. Jaribu tena.",retry:"Jaribu tena",saved:"Jibu limehifadhiwa SHIDA. Hakuna ujumbe wa moja kwa moja uliotumwa.",conflict:"Mahojiano yamebadilika. Angalia muda mpya kabla ya kujibu.",required:"Eleza muda unaopatikana bila nambari ya simu au barua pepe.",groupNotice:"Mahojiano ya kikundi: wagombea wengine watahudhuria. Huduma ya video inaweza kuwaonyesha washiriki jina lako."},
} as const;

const scheduled = {fr: "Planifié", en: "Scheduled", ln: "Ebongisami", sw: "Yamepangwa"} as const;

export function CandidateInterviewPanel({locale, applicationReference, legacy}: {locale:MarketplaceLocale; applicationReference:string; legacy:React.ReactNode}) {
  const t=copy[locale];
  const [interview,setInterview]=useState<CandidateInterview|null>(null);
  const [state,setState]=useState<"loading"|"ready"|"legacy"|"error">("loading");
  const [loadedRef,setLoadedRef]=useState<string|null>(null);
  const [now,setNow]=useState(0);
  const [busy,setBusy]=useState(false);
  const [availability,setAvailability]=useState("");
  const [editing,setEditing]=useState(false);
  const [notice,setNotice]=useState("");
  useEffect(()=>{let active=true;
    loadCandidateInterview(applicationReference).then(value=>{if(active){setInterview(value);setLoadedRef(applicationReference);setNow(Date.now());setState("ready");}})
      .catch(error=>{if(active){setLoadedRef(applicationReference);setState(error instanceof EmploymentBrowserError&&error.status===404?"legacy":"error");}});
    return()=>{active=false;};
  },[applicationReference]);
  async function refresh(){setState("loading");try{setInterview(await loadCandidateInterview(applicationReference));setNow(Date.now());setState("ready");}catch{setState("error");}}
  async function respond(action:"confirm"|"decline"|"request_reschedule"){
    if(!interview||busy)return;
    if(action==="request_reschedule"&&!availability.trim()){setNotice(t.required);return;}
    setBusy(true);setNotice("");
    try {const next=await respondToCandidateInterview(applicationReference,interview,action,action==="request_reschedule"?availability.trim():undefined);
      setInterview(next);setEditing(false);setAvailability("");setNotice(t.saved);
    }catch(error){if(error instanceof EmploymentBrowserError&&error.status===409){await refresh();setNotice(t.conflict);}else setNotice(t.error);}
    finally{setBusy(false);}
  }
  if(loadedRef!==applicationReference||state==="loading")return <p role="status">…</p>;
  if(state==="legacy")return <>{legacy}</>;
  if(state==="error"||!interview)return <p role="alert">{t.error} <button type="button" onClick={()=>void refresh()}>{t.retry}</button></p>;
  const canRespond=interview.can_respond&&new Date(interview.starts_at).getTime()>now;
  const canJoin=interview.meeting_link&&/^https:\/\/(meet\.google\.com|teams\.microsoft\.com|teams\.live\.com)\//.test(interview.meeting_link);
  const status = interview.state === "proposed" && interview.confirmation_required === false
    ? scheduled[locale] : t[interview.state];
  return <div className="candidate-interview-summary">
    <p className="candidate-status">{status}</p>
    <h3>{interview.title}</h3>
    {interview.group_interview&&<p role="note">{t.groupNotice}</p>}
    <dl><div><dt>{t.date}</dt><dd><time dateTime={interview.starts_at}>{new Intl.DateTimeFormat(locale,{dateStyle:"full",timeStyle:"short",timeZone:interview.timezone_name}).format(new Date(interview.starts_at))}</time> · {interview.timezone_name}</dd></div>
      <div><dt>{t.mode}</dt><dd>{t[interview.mode]}</dd></div>
      {interview.location&&<div><dt>{t.place}</dt><dd>{interview.location}</dd></div>}
      {interview.instructions&&<div><dt>{t.instructions}</dt><dd>{interview.instructions}</dd></div>}
      {interview.candidate_availability&&<div><dt>{t.availability}</dt><dd>{interview.candidate_availability}</dd></div>}</dl>
    {canJoin&&<a href={interview.meeting_link!} target="_blank" rel="noopener noreferrer">{t.join}</a>}
    {canRespond&&<div className="candidate-interview-actions">
      {interview.allowed_actions.includes("confirm")&&<button type="button" disabled={busy} onClick={()=>void respond("confirm")}>{t.confirm}</button>}
      {interview.allowed_actions.includes("request_reschedule")&&<button type="button" disabled={busy} onClick={()=>setEditing(true)}>{t.reschedule}</button>}
      {interview.allowed_actions.includes("decline")&&<button type="button" disabled={busy} onClick={()=>void respond("decline")}>{t.decline}</button>}
    </div>}
    {canRespond&&editing&&interview.allowed_actions.includes("request_reschedule")&&<div className="candidate-interview-availability"><label htmlFor="candidate-interview-availability">{t.availability}</label><textarea id="candidate-interview-availability" value={availability} maxLength={1200} onChange={event=>setAvailability(event.target.value)}/><button type="button" disabled={busy} onClick={()=>void respond("request_reschedule")}>{t.send}</button><button type="button" onClick={()=>setEditing(false)}>{t.cancel}</button></div>}
    {notice&&<p role="status">{notice}</p>}
  </div>;
}

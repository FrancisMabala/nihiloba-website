"use client";
import {ManagementTitle} from "./management-ui";
import {jobSearchCopy,jobSearchPath} from '../../lib/job-search-copy';
import "./transactions.css";
import "./personal-workspace.css";

import Link from "next/link";
import Image from "next/image";
import { PersonalWhatsAppLogin } from "./personal-whatsapp-login";
import { useEffect, useState, useRef } from "react";
import {
  EmploymentBrowserError,
  endEmploymentSession,
  loadCandidateApplication,
  loadCandidateApplications,
  restoreEmploymentSession,
} from "../../services/shida/employment-browser-client";
import type { CandidateApplication, EmploymentApplicationStatus, EmploymentMessage, EmploymentSession } from "../../types/shida-employment";
import type {MarketplaceLocale as Locale} from "./marketplace-account-copy";
import {applicationStatus} from "../../lib/personal-activity";
import {workspaceText} from "../../lib/personal-workspace-copy";
import {CandidateInterviewPanel} from "./candidate-interview";
import {CandidateApplicationActions} from "./candidate-application-actions";
import {CandidateRecruitmentSafety} from "./candidate-recruitment-safety";
import {CandidateInterviewList} from "./candidate-interview-list";
import {applicationAttachmentKinds,documentRuleCopy} from "../../lib/professional-application-documents";

const baseCopy = {
  en: {
    eyebrow: "Private candidate space", title: "My applications", intro: "Follow your SHIDA applications and private recruitment updates.",
    signIn: "Sign in with SHIDA", signInHelp: "Use the WhatsApp number connected to your SHIDA account. Your number is sent securely for authentication and is never shown on this page.",
    phone: "WhatsApp number", send: "Send verification code", code: "Six-digit code", verify: "Verify and continue", another: "Use another number",
    codeSent: "A verification code was sent through WhatsApp if this account can use the dashboard.", genericError: "The candidate space is temporarily unavailable. Please try again.", invalidCode: "The code is invalid or expired.", rate: "Please wait before trying again.",
    signedIn: "Signed in as", signOut: "Sign out", retry: "Try again", empty: "You have no applications yet.", browse: "Browse jobs", applied: "Applied", employer: "Organisation", status: "Status", open: "View application",
    profiles: "Candidate profiles", profilesText: "Manage your professional and occasional-work profiles with SHIDA on WhatsApp.",
    professional: "Professional profile", occasional: "Occasional-work profile", oneEach: "One profile maximum for each type", notAvailable: "Website editing not yet available",
    timeline: "Status timeline", messages: "Private messages", noMessages: "No private messages yet.", interview: "Interview proposal", email: "Direct email communication", back: "Back to my applications",
    unavailable: "This application is unavailable. For privacy, we cannot confirm whether an unknown reference exists.", sessionExpired: "Your session has expired. Sign in again to continue.",
    emailPending: "Awaiting your consent", emailAccepted: "Accepted", emailDeclined: "Declined", emailNone: "No email handoff proposed", fromYou: "You", fromRecruiter: "Recruiter", system: "SHIDA",
    actionsDeferred: "Follow updates here. Continue any requested response through your existing SHIDA recruitment conversation.", documents:"Submitted documents", cv:"Download CV", letter:"Download cover letter", diploma:"Download diploma",
  },
  fr: {
    eyebrow: "Espace candidat privé", title: "Mes candidatures", intro: "Suivez vos candidatures SHIDA et vos mises à jour de recrutement privées.",
    signIn: "Se connecter avec SHIDA", signInHelp: "Utilisez le numéro WhatsApp associé à votre compte SHIDA. Votre numéro est transmis de façon sécurisée pour l’authentification et n’est jamais affiché sur cette page.",
    phone: "Numéro WhatsApp", send: "Envoyer le code de vérification", code: "Code à six chiffres", verify: "Vérifier et continuer", another: "Utiliser un autre numéro",
    codeSent: "Un code de vérification a été envoyé sur WhatsApp si ce compte peut utiliser le tableau de bord.", genericError: "L’espace candidat est temporairement indisponible. Réessayez.", invalidCode: "Le code est invalide ou expiré.", rate: "Veuillez patienter avant de réessayer.",
    signedIn: "Connecté en tant que", signOut: "Se déconnecter", retry: "Réessayer", empty: "Vous n’avez encore aucune candidature.", browse: "Voir les offres", applied: "Candidature envoyée", employer: "Organisation", status: "Statut", open: "Voir la candidature",
    profiles: "Profils candidat", profilesText: "Gérez vos profils professionnels et de travail occasionnel avec SHIDA sur WhatsApp.",
    professional: "Profil professionnel", occasional: "Profil de travail occasionnel", oneEach: "Un profil maximum pour chaque type", notAvailable: "Modification web pas encore disponible",
    timeline: "Historique du statut", messages: "Messages privés", noMessages: "Aucun message privé pour le moment.", interview: "Proposition d’entretien", email: "Communication directe par e-mail", back: "Retour à mes candidatures",
    unavailable: "Cette candidature est indisponible. Pour protéger la confidentialité, nous ne confirmons pas l’existence d’une référence inconnue.", sessionExpired: "Votre session a expiré. Reconnectez-vous pour continuer.",
    emailPending: "Votre consentement est attendu", emailAccepted: "Acceptée", emailDeclined: "Refusée", emailNone: "Aucun transfert par e-mail proposé", fromYou: "Vous", fromRecruiter: "Recruteur", system: "SHIDA",
    actionsDeferred: "Suivez les mises à jour ici. Répondez dans votre conversation de recrutement SHIDA lorsqu’une réponse est demandée.", documents:"Documents transmis", cv:"Télécharger le CV", letter:"Télécharger la lettre", diploma:"Télécharger le diplôme",
  },
} as const;

const copy = {...baseCopy,
 ln:{...baseCopy.fr,eyebrow:'Esika ya candidat',title:'Candidatures na ngai',intro:'Landa candidatures mpe bamesaje ya mosala na yo.',genericError:'Tokoki kofungola esika oyo te. Meka lisusu.',signedIn:'Okoti lokola',signOut:'Bima',retry:'Meka lisusu',empty:'Ozali naino na candidature te.',browse:'Tala misala',applied:'Etindami',employer:'Mopesi mosala',status:'Ezali ndenge nini',open:'Tala candidature',profiles:'Profils ya candidat',profilesText:'Bongisa profils na yo ya mosala na SHIDA na WhatsApp.',professional:'Profil professionnel',occasional:'Profil ya mosala ya mwa ntango',oneEach:'Profil moko mpo na lolenge moko',notAvailable:'Kobongisa na web ezali naino te',timeline:'Bolandi ya candidature',messages:'Bamesaje ya sekele',noMessages:'Bamesaje ezali naino te.',interview:'Bosengi ya entretien',email:'Masolo na e-mail',back:'Zonga na candidatures na ngai',unavailable:'Candidature oyo ekoki komonana te.',emailPending:'Kozela ndingisa na yo',emailAccepted:'Endimami',emailDeclined:'Eboyami',emailNone:'Bosengi ya e-mail ezali te',fromYou:'Yo',fromRecruiter:'Mopesi mosala',system:'SHIDA',documents:'Mikanda etindami',cv:'Zwa CV',letter:'Zwa mokanda ya candidature',diploma:'Zwa diplôme',actionsDeferred:'Landa makambo awa. Yanola na lisolo ya recrutement na SHIDA soki basengi eyano.'},
 sw:{...baseCopy.en,eyebrow:'Eneo la mwombaji',title:'Maombi yangu ya kazi',intro:'Fuatilia maombi yako na ujumbe wa ajira.',genericError:'Eneo hili halipatikani kwa sasa. Jaribu tena.',signedIn:'Umeingia kama',signOut:'Toka',retry:'Jaribu tena',empty:'Bado huna maombi ya kazi.',browse:'Tafuta kazi',applied:'Limetumwa',employer:'Mwajiri',status:'Hali',open:'Angalia ombi',profiles:'Wasifu wa mwombaji',profilesText:'Simamia wasifu wako wa kazi kupitia SHIDA kwenye WhatsApp.',professional:'Wasifu wa kitaaluma',occasional:'Wasifu wa kazi za muda',oneEach:'Wasifu mmoja kwa kila aina',notAvailable:'Uhariri kwenye tovuti bado haupatikani',timeline:'Historia ya hali',messages:'Ujumbe binafsi',noMessages:'Bado hakuna ujumbe binafsi.',interview:'Pendekezo la mahojiano',email:'Mawasiliano kwa barua pepe',back:'Rudi kwenye maombi yangu',unavailable:'Ombi hili halipatikani.',emailPending:'Inasubiri ruhusa yako',emailAccepted:'Imekubaliwa',emailDeclined:'Imekataliwa',emailNone:'Hakuna mawasiliano ya barua pepe yaliyopendekezwa',fromYou:'Wewe',fromRecruiter:'Mwajiri',system:'SHIDA',documents:'Nyaraka zilizotumwa',cv:'Pakua CV',letter:'Pakua barua',diploma:'Pakua diploma',actionsDeferred:'Fuatilia taarifa hapa. Jibu katika mazungumzo yako ya ajira ya SHIDA unapoombwa.'}
};
export function candidateApplicationsPath(locale: Locale): string { return locale === "fr" ? "/fr/shida/mes-candidatures" : `${locale==="en"?"":`/${locale}`}/shida/my-applications`; }
export function candidateApplicationPath(locale: Locale, reference: string): string { return `${candidateApplicationsPath(locale)}/${encodeURIComponent(reference)}`; }
export function candidateStatusLabel(locale: Locale, status: EmploymentApplicationStatus): string { return applicationStatus(locale,status); }
function displayDate(value: string | null, locale: Locale): string | null { if (!value) return null; const date = new Date(value); return Number.isNaN(date.getTime()) ? null : new Intl.DateTimeFormat(locale === "fr" ? "fr-CD" : "en-CD", { dateStyle: "medium" }).format(date); }

export function CandidateApplicationsView({ locale, applications }: { locale: Locale; applications: CandidateApplication[] }) {
  const t = copy[locale];
  if (!applications.length) return <div className="candidate-empty"><p>{t.empty}</p><Link className="button button-primary" href={`${locale==="en"?"":`/${locale}`}/shida/emplois`}>{t.browse}</Link></div>;
  return <div className="candidate-application-list space-transactions">{applications.map((item) => <article className="candidate-application-card" key={item.reference}><div><span className={`candidate-status candidate-status-${item.status}`}>{candidateStatusLabel(locale, item.status)}</span><h2>{item.job_title}</h2><p>{item.employer_name}</p></div><dl><div><dt>{t.applied}</dt><dd>{displayDate(item.created_at, locale) ?? "—"}</dd></div><div><dt>{t.status}</dt><dd>{candidateStatusLabel(locale, item.status)}</dd></div></dl><Link className="button button-secondary" href={candidateApplicationPath(locale, item.reference)}>{t.open}</Link></article>)}</div>;
}

function CandidateMessageBody({message}: {message: EmploymentMessage}) {
  const [unavailableLogo, setUnavailableLogo] = useState<string>();
  const signature = message.signature;
  if (message.message_type === "organization_contact") {
    const phone = signature?.contacts.phone;
    const valid = message.sender === "other" && message.channel === "web" && phone && /^\+[1-9][0-9]{7,14}$/.test(phone);
    return <>
      <p>{message.body}</p>
      {valid && <a className="candidate-organization-contact" href={`https://wa.me/${phone.slice(1)}`}
        target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">WhatsApp · {phone}</a>}
    </>;
  }
  if (!signature) return <p>{message.body}</p>;
  const suffix = `\n\n${signature.text}`;
  const body = signature.text && message.body.endsWith(suffix) ? message.body.slice(0, -suffix.length) : message.body;
  const logo = signature.logo?.url;
  const contacts = Object.values(signature.contacts);
  return <>
    <p>{body}</p>
    <div className="candidate-message-signature">
      {logo && logo !== unavailableLogo && <Image src={logo} unoptimized alt="" width={64} height={48}
        referrerPolicy="no-referrer" onError={() => setUnavailableLogo(logo)}/>}
      <div>
        {body !== message.body && <p>{signature.text}</p>}
        {contacts.length > 0 && <ul>{contacts.map((contact, index) => <li key={index}>{contact}</li>)}</ul>}
      </div>
    </div>
  </>;
}

export function CandidateApplicationDetailView({ locale, application, onUpdated }: { locale: Locale; application: CandidateApplication; onUpdated?:()=>void }) {
  const t = copy[locale];
  const emailLabel = application.email_handoff_status === "accepted" ? t.emailAccepted : application.email_handoff_status === "declined" ? t.emailDeclined : application.email_handoff_status === "proposed" ? t.emailPending : t.emailNone;
  useEffect(()=>{if(window.location.hash==='#interview')document.getElementById('interview')?.scrollIntoView();},[application.reference]);
  const hasInterview = Object.values(application.interview).some(Boolean);
  return <div className="candidate-detail-grid"><main className="candidate-detail-main"><section className="candidate-private-panel"><h2>{t.timeline}</h2><ol className="candidate-timeline">{application.status_history.length ? application.status_history.map((item, index) => <li key={`${item.status}-${item.created_at ?? index}`}><strong>{candidateStatusLabel(locale, item.status)}</strong><span>{displayDate(item.created_at, locale)}</span></li>) : <li><strong>{candidateStatusLabel(locale, application.status)}</strong><span>{displayDate(application.created_at, locale)}</span></li>}</ol></section><section className="candidate-private-panel"><h2>{t.messages}</h2>{application.messages.length ? <div className="candidate-messages">{application.messages.map((message, index) => <article className={`candidate-message candidate-message-${message.sender}`} key={`${message.created_at ?? "message"}-${index}`}><strong>{message.sender === "you" ? t.fromYou : message.sender === "other" ? t.fromRecruiter : t.system}</strong><CandidateMessageBody message={message}/><time>{displayDate(message.created_at, locale)}</time></article>)}</div> : <p>{t.noMessages}</p>}<CandidateApplicationActions key={application.reference} locale={locale} application={application} onUpdated={onUpdated??(()=>{})}/></section><CandidateRecruitmentSafety locale={locale} applicationReference={application.reference}/></main><aside className="candidate-detail-aside">{applicationAttachmentKinds.some(kind=>application.documents?.[kind])&&
   <section className="candidate-private-panel"><h2>{t.documents}</h2><div className="candidate-document-links">
    {applicationAttachmentKinds.map(kind=>application.documents?.[kind]&&
     <a key={kind} href={`/api/shida/employment/applications/${encodeURIComponent(application.reference)}/documents/${kind}`}>
      {kind==='cv'?t.cv:kind==='motivation_letter'?t.letter:kind==='diploma'?t.diploma:documentRuleCopy[locale][kind]}
     </a>)}
   </div></section>}
   <section id="interview" className="candidate-private-panel"><h2>{t.interview}</h2><CandidateInterviewPanel locale={locale} applicationReference={application.reference} legacy={hasInterview ? <dl><Detail label={locale === "fr" ? "Date" : "Date"} value={application.interview.date}/><Detail label={locale === "fr" ? "Heure" : "Time"} value={application.interview.time}/><Detail label={locale === "fr" ? "Lieu" : "Location"} value={application.interview.location}/><Detail label={locale === "fr" ? "Informations" : "Notes"} value={application.interview.notes}/></dl> : <p>—</p>}/></section><section className="candidate-private-panel"><h2>{t.email}</h2><p>{emailLabel}</p>{application.email_handoff_contact && <a href={`mailto:${application.email_handoff_contact.recruiter_email}`}>{application.email_handoff_contact.recruiter_email}</a>}</section></aside></div>;
}

function Detail({ label, value }: { label: string; value: string | null }) { return value ? <div><dt>{label}</dt><dd>{value}</dd></div> : null; }

export function CandidateEmploymentWorkspace({ locale, applicationReference }: { locale: Locale; applicationReference?: string }) {
  const t = copy[locale]; const [session, setSession] = useState<EmploymentSession | null>(null); const [applications, setApplications] = useState<CandidateApplication[] | null>(null); const [application, setApplication] = useState<CandidateApplication | null>(null); const [state, setState] = useState<"loading" | "login" | "ready" | "not-found" | "error">("loading");
  const signedOut = useRef(false);
  const retainOnRefresh = useRef(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const load = () => { retainOnRefresh.current = true; setRefreshVersion(value => value + 1); };
  useEffect(() => {
    let active = true, generation = 0, authenticated = false;
    const preserve = retainOnRefresh.current;
    retainOnRefresh.current = false;
    const refresh = (keepCurrent = false) => {
      if (signedOut.current) return;
      const epoch = ++generation;
      if (!keepCurrent) { setSession(null); setApplications(null); setApplication(null); setState("loading"); }
      void restoreEmploymentSession().then(async current => {
        if (signedOut.current || !active || epoch !== generation) return;
        const detail = applicationReference ? await loadCandidateApplication(applicationReference) : null;
        const list = applicationReference ? null : await loadCandidateApplications();
        if (signedOut.current || !active || epoch !== generation) return;
        authenticated = true;
        setSession(current); setApplication(detail); setApplications(list); setState("ready");
      }).catch(error => {
        if (signedOut.current || !active || epoch !== generation) return;
        if (keepCurrent && !(error instanceof EmploymentBrowserError && (error.status === 401 || error.status === 404))) return;
        setSession(null); setApplications(null); setApplication(null);
        setState(error instanceof EmploymentBrowserError && error.status === 401 ? "login" : error instanceof EmploymentBrowserError && error.status === 404 ? "not-found" : "error");
      });
    };
    const storage = (event: StorageEvent) => { if (event.key === "shida-personal-session-changed") refresh(); };
    const sessionChange = () => refresh();
    refresh(preserve);
    window.addEventListener("shida-personal-session-changed", sessionChange);
    window.addEventListener("storage", storage);
    const focus = () => { if (authenticated) refresh(); };
    window.addEventListener("focus", focus);
    return () => { active = false; ++generation; window.removeEventListener("shida-personal-session-changed", sessionChange); window.removeEventListener("storage", storage); window.removeEventListener("focus", focus); };
  }, [applicationReference, refreshVersion]);
  async function logout() { signedOut.current = true; setSession(null); setApplications(null); setApplication(null); setState("login"); try { await endEmploymentSession(); } finally { setSession(null); setApplications(null); setApplication(null); setState("login"); } }
  return <div data-personal-workspace="applications"><section className="candidate-employment-hero"><div className="container"><p><Link href={jobSearchPath(locale,'applications')}>{application ? t.back : workspaceText(locale,"back")}</Link></p><span className="eyebrow">{t.eyebrow}</span><ManagementTitle>{application?.job_title ?? t.title}</ManagementTitle><p>{application ? application.employer_name : t.intro}</p>{application && <span className={`candidate-status candidate-status-${application.status}`}>{candidateStatusLabel(locale, application.status)}</span>}{session && <div className="candidate-session"><span>{t.signedIn} <strong>{session.display_name}</strong></span><button type="button" onClick={logout}>{t.signOut}</button></div>}</div></section><section className="section candidate-employment-section"><div className="container">{state === "loading" && <div className="candidate-skeleton" aria-label={locale === "fr" ? "Chargement" : "Loading"}><span/><span/><span/></div>}{state === "login" && <PersonalWhatsAppLogin locale={locale} onAuthenticated={() => { signedOut.current = false; setState("loading"); void load(); }}/>} {state === "error" && <div className="candidate-private-panel candidate-state"><p>{t.genericError}</p><button className="button button-secondary" onClick={() => { setState("loading"); void load(); }}>{t.retry}</button></div>}{state === "not-found" && <div className="candidate-private-panel candidate-state"><p>{t.unavailable}</p><Link className="button button-secondary" href={jobSearchPath(locale,'applications')}>{t.back}</Link></div>}{state === "ready" && !applicationReference && applications && <><Link className="button button-secondary" href={jobSearchPath(locale,'profiles')}>{jobSearchCopy[locale].profiles}</Link><CandidateApplicationsView locale={locale} applications={applications}/><CandidateInterviewList locale={locale}/></>}{state === "ready" && application && <CandidateApplicationDetailView locale={locale} application={application} onUpdated={load}/>}</div></section></div>;
}

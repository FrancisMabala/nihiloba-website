import {initials} from '../../lib/employer-initials';
import { organizationHref } from "../../lib/organization-profile-path";
import {trackerCopy} from "../../lib/tracker-copy";
import {JobWhatsAppHandoff} from './whatsapp-verification';
import {JobMobileApplication} from './job-mobile-application';
import {compactMarketplaceCopy} from '../../lib/compact-marketplace-copy';
import {missionText} from '../../lib/mission-copy';
import {individualApplicationCopy} from '../../lib/individual-application-copy';
import {jobLocation} from "../../lib/job-location";
import {SpaceIcon} from "./account-space-icon";
import {jobSearchCopy, jobSearchPath} from '../../lib/job-search-copy';
import {OfferText, plainOfferText} from './offer-text';
import {candidateCopy} from '../../lib/candidate-profile-copy';
import {professionalApplicationCopy} from '../../lib/professional-application-copy';
import {documentKinds,documentRuleCopy} from '../../lib/professional-application-documents';
import {JobCategoryIcon, jobDiscoveryCopy, compensationPeriod} from "./job-discovery-ui";
import Link from "next/link";
import "./jobs-public.css";
import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import {publicJobEmployerKey} from "../../lib/job-employer";
import {safePersonalEmployerPhotoUrl,safePublicActionUrl, safePublicExternalUrl, safePublicImageUrl} from "../../lib/safe-public-url";
import type {PublicJob, PublicJobEmployerSummary, PublicJobSalary, PublicJobSummary} from "../../types/shida-public";
import {ButtonLink} from "../button-link";
import {missionTiming} from './mission-presentation';
import {IndividualJobAction} from "./individual-job-action";
import {individualEligibilityCopy} from '../../lib/individual-job-eligibility';
import {listingText} from "../../lib/personal-missions-copy";
import "./mission-management.css";
import {RecruitmentContact,recruitmentContactEmailLabel} from "./recruitment-contact";
import {candidateWorkspaceCopy} from "../../lib/candidate-workspace-copy";
import {ExternalJobAction, JobPublicActions, JobViewTracker} from "./job-public-actions";
import {MarketplaceImage} from "./marketplace-image";
import {JobResultsLink, JobReportLink} from "./job-public-actions";
import {marketplacePath, publicLocation} from "./marketplace";
import {JobAccessLink} from "./job-access";
const baseCopy = {
  en: { jobs:"Jobs",title:"Find work with SHIDA",intro:"Discover job opportunities and apply through SHIDA.",professional:"Company & organisation offers",individual:"Individual offers",professionalShort:"Professional",individualShort:"Individual",search:"Search jobs",placeholder:"Job title, organisation or keyword",city:"City",area:"Area",commune:"Commune",filters:"Search filters",applyFilters:"Show jobs",clear:"Clear all",result:"open offer",results:"open offers",empty:"No open offers match these filters.",emptyProfessional:"There are no company or organisation vacancies available right now. Please check back later or explore another SHIDA marketplace.",emptyIndividual:"There are no individual vacancies available right now. Please check back later or explore another SHIDA marketplace.",exploreMarketplaces:"Explore other SHIDA marketplaces",unavailable:"Jobs are temporarily unavailable.",retry:"Try again",details:"View offer",employer:"Organisation",location:"Location",compensation:"Compensation",published:"Published",deadline:"Apply by",closed:"Applications closed",description:"About this role",requirements:"Requirements document",requirementsDocument:"A supporting PDF is available securely during the SHIDA application journey.",apply:"Apply with SHIDA",finalApply:"Ready to apply?",actionUnavailable:"Applications are not available for this offer.",employerProfile:"View organisation offers",openJobs:"Open offers",noEmployerJobs:"This employer has no open offers right now.",employerUnavailable:"This employer profile is unavailable.",jobUnavailable:"This offer is no longer available.",back:"Back to jobs",previous:"Previous",next:"Next",page:"Page",of:"of",image:"Organisation logo unavailable",external:"Public organisation profile",contract:"Contract",experience:"Experience",schedule:"Schedule",mode:"Work mode",vacancies:"Vacancies",start:"Expected start",benefits:"Benefits",salary:"Salary",personalEmployer:"Personal employer"},
  fr: { jobs:"Emplois",title:"Trouvez un emploi avec SHIDA",intro:"Découvrez des opportunités professionnelles et des travaux locaux, puis postulez en toute sécurité via SHIDA.",professional:"Offres professionnelles",individual:"Emplois de particuliers",professionalShort:"Professionnel",individualShort:"Particulier",search:"Rechercher",placeholder:"Poste, organisation ou mot-clé",city:"Ville",area:"Zone",commune:"Commune",filters:"Filtres de recherche",applyFilters:"Afficher les offres",clear:"Tout effacer",result:"offre ouverte",results:"offres ouvertes",empty:"Aucune offre ouverte ne correspond à ces filtres.",emptyProfessional:"Aucune offre d’entreprise ou d’organisation n’est disponible actuellement. Revenez plus tard ou explorez un autre marché SHIDA.",emptyIndividual:"Aucun emploi de particulier n’est disponible actuellement. Revenez plus tard ou explorez un autre marché SHIDA.",exploreMarketplaces:"Explorer les autres marchés SHIDA",unavailable:"Les offres sont temporairement indisponibles.",retry:"Réessayer",details:"Voir l’offre",employer:"Organisation",location:"Lieu",compensation:"Rémunération",published:"Publiée le",deadline:"Date limite",closed:"Candidatures clôturées",description:"À propos du poste",requirements:"Document des exigences",requirementsDocument:"Un PDF complémentaire est disponible de manière sécurisée pendant la candidature SHIDA.",apply:"Postuler avec SHIDA",finalApply:"Prêt à postuler ?",actionUnavailable:"Les candidatures ne sont pas disponibles pour cette offre.",employerProfile:"Voir les offres de l’organisation",openJobs:"Offres ouvertes",noEmployerJobs:"Cet employeur n’a aucune offre ouverte actuellement.",employerUnavailable:"Ce profil employeur est indisponible.",jobUnavailable:"Cette offre n’est plus disponible.",back:"Retour aux offres",previous:"Précédent",next:"Suivant",page:"Page",of:"sur",image:"Logo de l’organisation indisponible",external:"Profil public de l’organisation",contract:"Contrat",experience:"Expérience",schedule:"Horaire",mode:"Mode de travail",vacancies:"Postes",start:"Début prévu",benefits:"Avantages",salary:"Salaire",personalEmployer:"Employeur particulier"},
} as const;

export const copy={...baseCopy,
 ln:{actionUnavailable:"Okoki kotinda bosɛngi mpo na mosala oyo te.",apply:"Sɛnga mosala na SHIDA",applyFilters:"Lakisa misala",back:"Zonga na misala",benefits:"Matomba",closed:"Bosɛngi ekangami",compensation:"Lifuti",deadline:"Mokolo ya nsuka",description:"Na ntina na mosala",employer:"Ebongiseli",employerProfile:"Tala misala ya ebongiseli",employerUnavailable:"Profil ya mopesi mosala ezali te.",external:"Profil ya ebongiseli",finalApply:"Okoki kotinda bosɛngi?",jobUnavailable:"Mosala oyo ezali lisusu te.",location:"Esika",noEmployerJobs:"Mopesi mosala oyo azali na mosala ya kopesa te sikoyo.",openJobs:"Misala oyo ezali polele",personalEmployer:"Moto oyo azali kopesa mosala",requirements:"Mokanda ya masengami",requirementsDocument:"Mokanda PDF ezali na ntango ya kotinda bosɛngi na SHIDA.",salary:"Lifuti",start:"Mokolo ya kobanda",jobs:"Misala",title:"Luka mosala na SHIDA",intro:"Tala misala ya ba entreprises mpe ya bato, mpe tinda bosengi na SHIDA.",professional:"Misala ya ba entreprises",individual:"Misala ya bato",individualShort:"Moto",professionalShort:"Entreprise",search:"Luka mosala",placeholder:"Mosala, organisation to liloba",city:"Engumba",area:"Esika",commune:"Komine",filters:"Baponami ya boluki",clear:"Longola nyonso",result:"mosala",results:"misala",empty:"Mosala ekokani ezali te.",emptyProfessional:"Mosala ya entreprise ezali te na lokasa oyo.",emptyIndividual:"Mosala ya moto ezali te na lokasa oyo.",exploreMarketplaces:"Tala bazando mosusu",unavailable:"Misala ekoki kofungwama te.",retry:"Meka lisusu",details:"Tala mosala",published:"Epesami",previous:"Ya liboso",next:"Elandi",page:"Lokasa",of:"na",contract:"Kontra",mode:"Esika ya mosala",experience:"Boyebi",schedule:"Ngonga",vacancies:"Bisika",image:"Elilingi ya organisation ezali te"},
 sw:{actionUnavailable:"Huwezi kutuma ombi la nafasi hii kwa sasa.",apply:"Omba kazi kupitia SHIDA",applyFilters:"Onyesha kazi",back:"Rudi kwenye kazi",benefits:"Manufaa",closed:"Maombi yamefungwa",compensation:"Malipo",deadline:"Tuma ombi kabla ya",description:"Kuhusu kazi hii",employer:"Shirika",employerProfile:"Tazama kazi za shirika",employerUnavailable:"Wasifu wa mwajiri haupatikani.",external:"Wasifu wa shirika",finalApply:"Uko tayari kutuma ombi?",jobUnavailable:"Nafasi hii haipatikani tena.",location:"Mahali",noEmployerJobs:"Mwajiri huyu hana nafasi wazi kwa sasa.",openJobs:"Nafasi zilizo wazi",personalEmployer:"Mwajiri binafsi",requirements:"Hati ya mahitaji",requirementsDocument:"Hati ya PDF inapatikana unapotuma ombi kupitia SHIDA.",salary:"Mshahara",start:"Tarehe ya kuanza",jobs:"Kazi",title:"Tafuta kazi na SHIDA",intro:"Gundua kazi za kampuni na za watu binafsi, kisha utume ombi kupitia SHIDA.",professional:"Kazi za kampuni",individual:"Kazi za watu binafsi",individualShort:"Mtu binafsi",professionalShort:"Kampuni",search:"Tafuta kazi",placeholder:"Kazi, shirika au neno",city:"Mji",area:"Eneo",commune:"Manispaa",filters:"Vichujio vya utafutaji",clear:"Ondoa vyote",result:"kazi",results:"kazi",empty:"Hakuna kazi inayolingana.",emptyProfessional:"Hakuna kazi ya kampuni kwenye ukurasa huu.",emptyIndividual:"Hakuna kazi ya mtu binafsi kwenye ukurasa huu.",exploreMarketplaces:"Gundua masoko mengine",unavailable:"Kazi hazipatikani kwa sasa.",retry:"Jaribu tena",details:"Tazama kazi",published:"Imechapishwa",previous:"Iliyotangulia",next:"Inayofuata",page:"Ukurasa",of:"kati ya",contract:"Mkataba",mode:"Mahali pa kazi",experience:"Uzoefu",schedule:"Ratiba",vacancies:"Nafasi",image:"Nembo ya shirika haipatikani"}
};

const baseDiscoveryCopy = {
  en: {
    eyebrow: "LOCAL TALENT. NEW OPPORTUNITIES.",
    browse: "Explore job offers", all: "All offers", opportunities: "Find your next opportunity",
    image: "Illustration of a professional working on a laptop overlooking the city",
    applications: "My applications", how: "From finding an offer to taking the next step.",
    howIntro: "Explore company vacancies and work offered by individuals. Open an offer to read the role, location and application details, then follow the application option provided.",
    candidateTitle: "Keep your applications in one place.",
    candidateIntro: "Return to your SHIDA candidate space to follow your applications and read your private recruitment updates.",
    candidateAction: "Open my candidate space", candidateEyebrow: "YOUR SHIDA CANDIDATE SPACE",
  },
  fr: {
    eyebrow: "TALENTS LOCAUX. NOUVELLES OPPORTUNITÉS.",
    browse: "Explorer les offres", all: "Toutes les offres", opportunities: "Trouvez votre prochaine opportunité",
    image: "Illustration d’un professionnel travaillant sur un ordinateur avec une vue sur la ville",
    applications: "Mes candidatures", how: "De la recherche d’une offre à la prochaine étape.",
    howIntro: "Découvrez les offres d’entreprises et les emplois proposés par des particuliers. Consultez le poste, le lieu et les modalités de candidature, puis suivez l’option proposée dans l’offre.",
    candidateTitle: "Retrouvez toutes vos candidatures au même endroit.",
    candidateIntro: "Revenez dans votre espace candidat SHIDA pour suivre vos candidatures et consulter vos nouvelles de recrutement privées.",
    candidateAction: "Ouvrir mon espace candidat", candidateEyebrow: "VOTRE ESPACE CANDIDAT SHIDA",
  },
} as const;

export const discoveryCopy={...baseDiscoveryCopy,
 ln:{...baseDiscoveryCopy.fr,all:"Misala nyonso",opportunities:"Misala ya kotala",applications:"Bosengi na ngai"},
 sw:{...baseDiscoveryCopy.fr,all:"Kazi zote",opportunities:"Gundua nafasi za kazi",applications:"Maombi yangu"}
};

const baseDetailCopy = {
  en: { summary:"Summary",responsibilities:"Responsibilities",qualifications:"Qualifications",experience:"Experience",education:"Education and training",skills:"Skills",qualities:"Personal qualities",languages:"Languages",benefits:"Benefits",conditions:"Employment conditions",social:"Public employer link",source:"Offer source",overview:"Offer overview",years:(value:number)=>`${value} year${value===1?"":"s"} minimum` },
  fr: { summary:"Résumé",responsibilities:"Responsabilités",qualifications:"Profil recherché",experience:"Expérience",education:"Études et formation",skills:"Compétences",qualities:"Qualités personnelles",languages:"Langues",benefits:"Avantages",conditions:"Conditions d’emploi",social:"Lien public de l’employeur",source:"Source de l’offre",overview:"Aperçu de l’offre",years:(value:number)=>`${value} an${value===1?"":"s"} minimum` },
} as const;

const detailCopy={...baseDetailCopy,
 ln:{summary:"Na mokuse",responsibilities:"Misala ya kosala",qualifications:"Makoki",experience:"Boyebi",education:"Mateya",skills:"Makoki ya mosala",qualities:"Bizaleli",languages:"Minoko",benefits:"Matomba",conditions:"Makambo ya mosala",social:"Lien ya mopesi mosala",source:"Esika mosala euti",overview:"Na ntina ya mosala",years:(value:number)=>`Mbula ${value} to koleka`},
 sw:{summary:"Muhtasari",responsibilities:"Majukumu",qualifications:"Sifa",experience:"Uzoefu",education:"Elimu na mafunzo",skills:"Ujuzi",qualities:"Sifa binafsi",languages:"Lugha",benefits:"Manufaa",conditions:"Masharti ya kazi",social:"Kiungo cha mwajiri",source:"Chanzo cha kazi",overview:"Muhtasari wa kazi",years:(value:number)=>`Angalau miaka ${value}`}
};

export function jobPath(locale:Locale,item:Pick<PublicJobSummary,"slug"|"public_ref">){return marketplacePath(locale,`/shida/emplois/${encodeURIComponent(item.slug||item.public_ref)}`);}
export function employerPath(locale:Locale,item:PublicJobEmployerSummary){const key=publicJobEmployerKey(item);return key?organizationHref(locale,key,{},true):null;}
export function employerLocation(item:PublicJobEmployerSummary){return publicLocation(item.area,item.city);}

function displayDate(value:string|null,locale:Locale){if(!value)return null;const date=new Date(value);return Number.isNaN(date.getTime())?null:new Intl.DateTimeFormat(locale,{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(date);}
// The public API's external_verified flag reflects metadata presence, not an
// independent verification of the employer or vacancy.
export function originLabel(item:PublicJobSummary,locale:Locale){return item.origin==="external"?({fr:"Offre externe",en:"External offer",ln:"Mosala ya libándá",sw:"Nafasi kutoka nje"})[locale]:({en:"Published on SHIDA",fr:"Publié sur SHIDA",ln:"Epesami na SHIDA",sw:"Imechapishwa kwenye SHIDA"})[locale];}
export function organizationLabel(item:PublicJobSummary,locale:Locale){if(item.origin!=="direct"||!item.organization_verified)return null;return item.organization_verified_label||(({fr:"Organisation vérifiée",en:"Verified organization",ln:"Ebongiseli oyo endimami",sw:"Shirika lililothibitishwa"})[locale]);}
export function contractLabel(value: string | null, locale: Locale) {
  const key = value?.trim().toLowerCase();
  if (key === 'cdi' || key === 'cdd') return key.toUpperCase();
  if (key === 'internship' || key === 'stage') return {fr:'Stage', en:'Internship', ln:'Stage', sw:'Mafunzo kazini'}[locale];
  if (key === 'volunteer') return {fr:'Bénévolat / volontariat',en:'Volunteering',ln:'Mosala ya bolingo',sw:'Kazi ya kujitolea'}[locale];
  return humanize(value);
}
function humanize(value:string|null){return value?value.replaceAll("_"," ").replace(/^./,(letter)=>letter.toUpperCase()):null;}
export function jobFactText(value:string,locale:Locale){const labels:Record<string,Record<Locale,string>>={full_time:{en:"Full time",fr:"Temps plein",ln:"Ntango nyonso",sw:"Muda wote"},part_time:{en:"Part time",fr:"Temps partiel",ln:"Ndambu ya ntango",sw:"Muda wa sehemu"},hybrid:{en:"Hybrid",fr:"Hybride",ln:"Na esika mpe mosika",sw:"Mchanganyiko"},remote:{en:"Remote",fr:"À distance",ln:"Mosika",sw:"Kwa mbali"},onsite:{en:"On site",fr:"Sur place",ln:"Na esika",sw:"Mahali pa kazi"},weekend:{en:"Weekend",fr:"Week-end",ln:"Nsuka ya poso",sw:"Mwisho wa wiki"}};return labels[value]?.[locale]||humanize(value);}
function salaryText(salary:PublicJobSalary|null,locale:Locale){if(!salary)return null;const format=(value:string|null)=>{if(!value)return null;const number=Number(value);return Number.isFinite(number)?new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(number):value;};const min=format(salary.minimum),max=format(salary.maximum),amount=min&&max&&min!==max?`${min}–${max}`:min||max;if(!amount)return null;return `${amount}${salary.currency?` ${salary.currency}`:""}${salary.period?` / ${compensationPeriod(salary.period,locale)}`:""}`;}
export function cardCompensation(item:PublicJobSummary,locale:Locale){if(item.salary_visibility==="hidden")return null;const structured=salaryText(item.salary,locale);if(item.offer_type==="enterprise")return structured;return structured||item.compensation;}
function matchingExternalAction(item:PublicJobSummary){
  const action=item.application.external_action;
  if(!item.application.available||!action)return null;
  if(item.origin==="direct")return item.offer_type==="enterprise"&&item.application.methods?.includes("external_site")&&action.mode==="redirect"&&action.action==="redirect"?action:null;
  if(item.application.capability==="external_redirect"&&action.mode==="redirect"&&action.action==="redirect")return action;
  if(item.application.capability==="external_instructions"&&action.mode==="instructions"&&action.action==="instructions")return action;
  return null;
}
function directApplicationUrl(item:PublicJobSummary){return item.origin==="direct"&&item.application.available&&item.application.capability==="shida_application"&&item.application.mode==="shida"&&(!item.application.methods||item.application.methods.includes('whatsapp'))?safePublicActionUrl(item.application.apply_url):null;}
function hasRecruitmentContact(item: PublicJobSummary) {
  if(!item.application.available)return false;
  return item.origin==="direct"?item.offer_type==="enterprise"&&item.application.methods?.includes("email"):
    item.application.mode==="recruitment_contact"&&item.application.capability==="candidate_contact";
}
function hasSupportedApplication(item:PublicJobSummary){return Boolean(hasRecruitmentContact(item)||(item.origin==="direct"&&item.offer_type==="individual"&&item.application.available&&item.application.mode==="shida"&&item.application.capability==="shida_application")||item.origin==='direct'&&item.offer_type==='enterprise'&&item.application.available&&item.application.mode==='shida'&&item.application.capability==='shida_application'&&item.application.methods?.includes('web')||directApplicationUrl(item)||matchingExternalAction(item));}
function StructuredJobSection({title,value}:{title:string;value:string|null}){return value?.trim()?<section><h2>{title}</h2><OfferText value={value}/></section>:null;}
const travelCopy={
  fr:{title:'Déplacements',required:'Déplacements requis',not_required:'Pas de déplacements requis'},
  en:{title:'Travel',required:'Travel required',not_required:'No travel required'},
  ln:{title:'Mibembo',required:'Esengeli kosala mibembo',not_required:'Mibembo esengami te'},
  sw:{title:'Safari',required:'Safari zinahitajika',not_required:'Safari hazihitajiki'},
};
function JobTravel({item,locale}:{item:PublicJob;locale:Locale}) {
  const t=travelCopy[locale],requirement=item.travel_requirement;
  if(!requirement&&!item.travel_details?.trim())return null;
  return <section className="job-travel"><h2>{t.title}</h2>{requirement&&<p>{t[requirement]}</p>}{item.travel_details&&<OfferText value={item.travel_details}/>}</section>;
}
function experienceText(item:PublicJob,locale:Locale){if(item.experience.text)return item.experience.text;if(item.experience.minimum_years!=null)return detailCopy[locale].years(item.experience.minimum_years);if(item.experience.requirement_kind==="not_required")return ({fr:"Aucune expérience exigée",en:"No experience required",ln:"Esɛngi boyebi ya kala te",sw:"Uzoefu hauhitajiki"})[locale];if(item.experience.requirement_kind==="preferred")return ({fr:"Expérience souhaitée",en:"Experience preferred",ln:"Boyebi ya kala ekosalisa",sw:"Uzoefu unapendelewa"})[locale];return null;}



function EmployerIdentity({employer,locale,large=false,heading=false,preview=false}:{employer:PublicJobEmployerSummary;locale:Locale;large?:boolean;heading?:boolean;preview?:boolean}){const image=safePublicImageUrl(employer.profile_image?.url),href=preview?null:employerPath(locale,employer),location=employerLocation(employer),avatar=<MarketplaceImage src={image} alt={employer.name} fallback={initials(employer.name)} sizes={large?"96px":"48px"}/>;return <div className={large?"job-employer-identity job-employer-identity-large":"job-employer-identity"}>{href?<Link className="job-employer-image" href={href}>{avatar}</Link>:<span className="job-employer-image">{avatar}</span>}<div>{heading?<h1 className="job-employer-name">{employer.name}</h1>:href?<Link className="job-employer-name" href={href}>{employer.name}</Link>:<span className="job-employer-name">{employer.name}</span>}{large&&location&&<p>{location}</p>}</div></div>;}
export function PersonalEmployerIdentity({employer,locale,compact=false}:{employer:PublicJobEmployerSummary;locale:Locale;compact?:boolean}){
 const image=safePersonalEmployerPhotoUrl(employer.profile_image?.url),label=copy[locale].personalEmployer;
 if(!image)return compact?null:<span className="mission-publisher">{label}</span>;
 return <span className="personal-employer-identity"><span className="personal-employer-portrait"><MarketplaceImage key={image} src={image} alt="" fallback="" sizes="48px"/></span>{!compact&&<span>{label}</span>}</span>;
}
function JobFacts({item,locale}:{item:PublicJobSummary;locale:Locale}){const t=copy[locale],facts:Array<[string,string|number|null]>=[[t.contract,item.contract_type||item.contract_type_raw],[t.mode,item.work_mode||item.work_mode_raw],[t.experience,item.seniority],[t.schedule,item.work_schedule],[t.vacancies,item.vacancies]];return <div className="job-facts">{facts.map(([label,value])=>value!=null&&value!==""&&<span key={label}><b>{label}:</b> {typeof value==="string"?(label===t.contract?contractLabel(value,locale):jobFactText(value,locale)):value}</span>)}</div>;}

export function publicDeadline(item:PublicJobSummary){
 const label=item.deadline_label;
 if(item.application_deadline||!label)return label;
 return /(?:non précisée?|not specified|haijatajwa|emonisami te)\s*\.?$/iu.test(label)?null:label;
}

export function MissionHeading({item,locale,actions,Title}:{item:PublicJobSummary;locale:Locale;actions?:React.ReactNode;Title:"h1"|"h2"}){
 const location=jobLocation(item);
 return <header className="mission-heading">
  <div className="mission-heading-bar">
   <div className="mission-author"><PersonalEmployerIdentity employer={item.employer} locale={locale}/></div>
   {actions}
  </div>
  <Title>{item.title}</Title>
  {location&&<p><SpaceIcon name="pin"/>{location}</p>}
 </header>;
}

export function JobCard({item,locale,forEmployer=false}:{item:PublicJobSummary;locale:Locale;forEmployer?:boolean}) {
 const u=jobDiscoveryCopy[locale],href=jobPath(locale,item),location=jobLocation(item),salary=cardCompensation(item,locale),summary=plainOfferText(item.summary_preview||item.description_preview||""),category=item.professional_category||item.category,organization=organizationLabel(item,locale);
 if(forEmployer){
  const t=copy[locale];
  const contract=contractLabel(item.contract_type||item.contract_type_raw,locale);
  const date=displayDate(item.application_deadline,locale);
  const deadline=publicDeadline(item)||(date?t.deadline+" "+date:null);
  return <article className="job-result employer-job-card">
   <JobAccessLink href={href} className="employer-job-link">
    <div><h3>{item.title}</h3>
     <span className="job-origin-label">{originLabel(item,locale)}</span>
     {salary&&<p className="job-list-salary">{salary}</p>}
     {location&&<p className="job-result-location">{location}</p>}
     {(contract||deadline)&&<p className="job-result-location">{[contract,deadline].filter(Boolean).join(" · ")}</p>}
    </div>
   </JobAccessLink>
   {item.relationship_capabilities.can_save&&<JobAccessLink href={href+"?job-action=save"} className="job-card-save" label={jobSearchCopy[locale].save+": "+item.title}><SpaceIcon name="bookmark"/></JobAccessLink>}
  </article>;
 }
 return <article className={`job-result job-result-${item.offer_type}${forEmployer?" employer-job-card":""}`}>
  <div className="job-card-identity"><JobCategoryIcon category={category} individual={item.offer_type==="individual"}/><div>{!forEmployer&&<span className={`job-type-label job-type-${item.offer_type}`}>{item.offer_type==="individual"?compactMarketplaceCopy[locale].individualOffer:compactMarketplaceCopy[locale].professionalOffer}</span>}<h3><JobAccessLink href={href}>{item.title}</JobAccessLink></h3>{location&&<p className="job-result-location">{location}</p>}</div></div>
  {!forEmployer&&item.relationship_capabilities.can_save&&<JobAccessLink href={`${href}?job-action=save`} className="job-card-save" label={`${jobSearchCopy[locale].save}: ${item.title}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3Z"/></svg></JobAccessLink>}
  {!forEmployer&&item.offer_type==="enterprise"&&<EmployerIdentity employer={item.employer} locale={locale}/>}
  {(item.origin==="external"||forEmployer)&&<span className="job-origin-label job-origin-external">{originLabel(item,locale)}</span>}{!forEmployer&&organization&&<span className="job-origin-label">{organization}</span>}
  {!forEmployer&&salary&&<p className="job-result-salary">{salary}</p>}
  {!forEmployer&&<JobFacts item={item} locale={locale}/>}
  {!forEmployer&&summary&&<p className="job-result-summary">{summary}</p>}
  {!forEmployer&&item.deadline_label&&<p className="job-card-deadline">{item.deadline_label}</p>}
  <div className="job-result-actions"><JobAccessLink href={href} primary>{u.details}</JobAccessLink></div>
 </article>;
}

export function JobUnavailable({locale,employer=false}:{locale:Locale;employer?:boolean}){const t=copy[locale];return <section className="section"><div className="container job-unavailable"><h1>{employer?t.employerUnavailable:t.jobUnavailable}</h1><ButtonLink href={marketplacePath(locale,"/shida/emplois")} variant="secondary">{t.back}</ButtonLink></div></section>;}
const factsCopy = {
  fr: {missing:'Non précisé', deadline:'Date limite de candidature', instructions:'Comment postuler'},
  en: {missing:'Not specified', deadline:'Application deadline', instructions:'How to apply'},
  ln: {missing:'Bapesi te', deadline:'Mokolo ya nsuka ya kotinda bosɛngi', instructions:'Ndenge ya kosɛnga mosala'},
  sw: {missing:'Haijabainishwa', deadline:'Mwisho wa kutuma maombi', instructions:'Jinsi ya kuomba'},
};
function DetailItem({label,value}:{label:string;value:string|number|null}){return value!=null&&value!==""?<div><dt>{label}</dt><dd>{value}</dd></div>:null;}

const externalChannelCopy={
  fr:'Pour une candidature par e-mail ou sur le site de l’employeur, envoyez vos documents et réponses directement au recruteur. SHIDA ne confirme pas cet envoi.',
  en:'For email or employer website applications, send your documents and answers directly to the recruiter. SHIDA cannot confirm that submission.',
  ln:'Soki osɛngi mosala na e-mail to na site ya mopesi mosala, tindá mikanda ná biyano epai ya mopesi mosala. SHIDA ekoki kondimisa botindi yango te.',
  sw:'Ukiomba kwa barua pepe au kwenye tovuti ya mwajiri, tuma nyaraka na majibu yako moja kwa moja kwa mwajiri. SHIDA haiwezi kuthibitisha utumaji huo.',
};

function ExternalApplicationRequirements({locale,requirements}:{locale:Locale;requirements:PublicJob["external_requirements"]}){
  const t=professionalApplicationCopy[locale],rules=documentRuleCopy[locale];
  const labels={cv:t.cv,cover_letter:t.letter,diploma:t.diploma,certificate:rules.certificate,other:rules.other};
  const documents=documentKinds.filter(kind=>requirements?.documents[kind]);
  return <>
    <p>{externalChannelCopy[locale]}</p>
    {requirements?.instructions&&<p className="job-external-instructions">{requirements.instructions}</p>}
    {documents.length>0&&<><h3>{t.documents}</h3><ul>{documents.map(kind=><li key={kind}>
      {labels[kind]}{requirements?.documents[kind]==="required"?` · ${rules.required}`:""}
    </li>)}</ul></>}
    {!!requirements?.questions.length&&<><h3>{t.questions}</h3><ol>{requirements.questions.map((question,index)=><li key={index}>
      {question.text}{question.required?` · ${t.answerRequired}`:""}
    </li>)}</ol></>}
  </>;
}


const paymentWarning = {
 fr:"Ne payez jamais pour postuler.",
 en:"Never pay to apply.",
 ln:"Kofuta mbongo ata moke te mpo na kosɛnga mosala.",
 sw:"Usilipe kamwe ili kuomba kazi.",
};

function ApplicationSafety({locale}:{locale:Locale}) {
 return <p className="job-payment-warning"><SpaceIcon name="warning"/><span><strong>{paymentWarning[locale]}</strong> {jobDiscoveryCopy[locale].safety}</span></p>;
}

export function JobListLogo({employer}:{employer:PublicJobEmployerSummary}) {
 return <span className="job-employer-image" aria-hidden="true"><MarketplaceImage src={safePublicImageUrl(employer.profile_image?.url)} alt="" fallback={initials(employer.name)} sizes="36px"/></span>;
}

export function JobDetailContent({locale,item,similar,embedded=false,preview=false}:{locale:Locale;item:PublicJob;similar:PublicJobSummary[];embedded?:boolean;preview?:boolean}) {
  const t=copy[locale],d=detailCopy[locale],u=jobDiscoveryCopy[locale],Title=embedded&&!preview?"h2":"h1",Content=embedded?"div":"main";
  const location=jobLocation(item),published=displayDate(item.published_at,locale),deadline=displayDate(item.application_deadline,locale),start=displayDate(item.start_date,locale),social=safePublicExternalUrl(item.public_social_link),source=safePublicExternalUrl(item.external_source?.canonical_url),href=jobPath(locale,item),salary=cardCompensation(item,locale),experience=experienceText(item,locale),inactive=["expired","archived","closed","source_invalid"].includes(item.lifecycle_state);
  const structuredValues=[item.short_summary,item.responsibilities,item.qualifications,experience,item.education,item.skills,item.personal_qualities,item.languages,item.benefits,item.employment_conditions],hasStructuredContent=structuredValues.some((value)=>Boolean(value?.trim())),legacyFallback=hasStructuredContent?null:item.description_fallback||item.description;
  if(item.origin==='direct'&&item.offer_type==='individual'){
    const c=individualApplicationCopy[locale],timing=missionTiming(item.duration_frequency,locale);
    const facts=[[t.compensation,item.salary_visibility==="hidden"?null:item.salary?.period?salary:item.compensation||salary],[missionText(locale,'frequency'),timing.condition],[missionText(locale,'daysLabel'),timing.days],[individualEligibilityCopy[locale].schedule,item.work_schedule],[individualEligibilityCopy[locale].start,start],[t.deadline,deadline]].filter(([,value])=>value);
    return <section className="section mission-public-section"><div className="container mission-public">
     {!embedded&&<JobResultsLink href={marketplacePath(locale,'/shida/emplois')} locale={locale}/>}
     <MissionHeading item={item} locale={locale} Title={Title} actions={
     <div className="mission-actions"><JobPublicActions locale={locale} jobReference={item.public_ref} title={item.title} path={href} origin="direct" canShare={item.relationship_capabilities.can_share} canSave={item.relationship_capabilities.can_save}/></div>
     }/>
     {facts.length>0&&<dl className="mission-public-facts">{facts.map(([label,value])=><div key={label} className={label===t.compensation?"mission-pay":undefined}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
     {(item.short_summary||item.description_fallback||item.description||item.responsibilities||item.qualifications||item.optional_experience||item.employment_conditions||item.skills||item.personal_qualities||item.education||item.languages)&&<section className="mission-card">
     {(item.short_summary||item.description_fallback||item.description)&&<><h2>{listingText(locale,'mission')}</h2><OfferText value={item.short_summary||item.description_fallback||item.description||''}/></>}
     {item.responsibilities&&<StructuredJobSection title={d.responsibilities} value={item.responsibilities}/>}
     {(item.qualifications||item.optional_experience||item.employment_conditions||item.skills||item.personal_qualities||item.education||item.languages)&&<><h2>{c.requirements}</h2><OfferText value={[item.qualifications,item.optional_experience,item.employment_conditions,item.skills,item.personal_qualities,item.education,item.languages].filter(Boolean).join('\n\n')}/></>}</section>}
     <IndividualJobAction key={`${item.public_ref}:${item.lifecycle_state}:${hasSupportedApplication(item)}`} locale={locale} reference={item.public_ref} available={hasSupportedApplication(item)} lifecycle={item.lifecycle_state}/>
     <ApplicationSafety locale={locale}/>
     <JobReportLink locale={locale} jobReference={item.public_ref} reportUrl={item.report_url}/>
    </div></section>;
  }
  const missing = factsCopy[locale].missing;
  const directAction=directApplicationUrl(item),externalAction=matchingExternalAction(item);
  const employerOffers = !preview && item.offer_type === "enterprise" ? employerPath(locale, item.employer) : null;
  const webApplication=Boolean(item.origin==='direct'&&item.offer_type==='enterprise'&&item.application.available&&item.application.mode==='shida'&&item.application.capability==='shida_application'&&(item.application.methods?item.application.methods.includes('web'):directAction));
  const whatsappApplication=Boolean(directAction&&(!item.application.methods||item.application.methods.includes('whatsapp')));
  const webApplicationUrl=marketplacePath(locale,`/shida/space?view=job-search&section=apply&kind=apply&offer=${encodeURIComponent(item.public_ref)}`);
  const contactButton=!preview&&hasRecruitmentContact(item)?<RecruitmentContact key={item.public_ref} locale={locale} reference={item.public_ref} emailOnly={item.origin==="direct"}/>:null;
  const websiteButton=!preview&&externalAction?<ExternalJobAction locale={locale} jobReference={item.public_ref} action={externalAction} label={item.origin==="external"?item.apply_label:undefined}/>:null;
  const managedButton=webApplication?<ButtonLink href={webApplicationUrl}>{professionalApplicationCopy[locale].title}</ButtonLink>:
    whatsappApplication?<ButtonLink href={directAction!} external>{u.continue}</ButtonLink>:null;
  const previewLabels={web:professionalApplicationCopy[locale].title,whatsapp:u.continue,
    email:recruitmentContactEmailLabel(locale),external_site:candidateWorkspaceCopy[locale].official};
  const applyButton=preview?(item.application.available&&(item.application.methods??["web"]).map(method=>
    <button key={method} type="button" className="button button-primary" disabled>{previewLabels[method]}</button>
  )):managedButton??contactButton??websiteButton;
  const externalMethodsVisible=item.origin==='direct'&&!inactive&&(preview
    ?item.application.available&&item.application.methods?.some(method=>method==='email'||method==='external_site')
    :contactButton||websiteButton);
  const stateText=inactive?(item.lifecycle_state==="expired"?jobSearchCopy[locale].expired:jobSearchCopy[locale].unavailable):null;
  return <>
    {!preview&&item.origin==="external"&&<JobViewTracker jobReference={item.public_ref}/>}
    <section className="marketplace-detail-hero job-detail-hero"><div className="container">
      {!embedded&&<nav className="job-detail-return"><JobResultsLink href={marketplacePath(locale,"/shida/emplois")} locale={locale}/></nav>}
      <div className="job-detail-labels"><span className="job-type-label">{item.offer_type==="enterprise"?u.company:listingText(locale,'jobType')}</span>{item.origin==="external"&&<span className="job-origin-label job-origin-external">{{fr:'Offre externe',en:'External offer',ln:'Mosala ya libándá',sw:'Nafasi kutoka nje'}[locale]}</span>}{organizationLabel(item,locale)&&<span className="job-origin-label">{organizationLabel(item,locale)}</span>}{stateText&&<strong className="job-lifecycle-state" role="status">{stateText}</strong>}</div>
      <div className="job-detail-title"><JobCategoryIcon category={item.professional_category||item.category} individual={item.offer_type==="individual"}/><Title>{item.title}</Title></div>
      <div className="job-detail-identity">{item.offer_type==="enterprise"?<EmployerIdentity employer={item.employer} locale={locale} preview={preview}/>:<p className="job-personal-employer">{t.personalEmployer}</p>}<span id="detail-follow-control"/>
        {employerOffers && <Link className="job-employer-offers" href={employerOffers}>{t.employerProfile}</Link>}
      </div>
      <dl className="job-offer-facts">
        <DetailItem label={t.location} value={location || missing}/>
        <DetailItem label={t.contract} value={contractLabel(item.contract_type || item.contract_type_raw, locale) || missing}/>
        <DetailItem label={t.mode} value={jobFactText(item.work_mode || item.work_mode_raw || '', locale) || missing}/>
        <DetailItem label={factsCopy[locale].deadline} value={deadline || (locale === 'fr' ? 'Non précisée' : missing)}/>
      </dl>
      <div className="job-detail-primary-actions">{!preview&&<JobPublicActions locale={locale} jobReference={item.public_ref} title={item.title} path={href} origin={item.origin} canShare={item.relationship_capabilities.can_share} canSave={item.relationship_capabilities.can_save} canFollow={item.relationship_capabilities.can_follow_employer} showFollow={!employerOffers}/>} {published && <span>{t.published} {published}</span>}</div>
    </div></section>
    <section className="section"><div className="container job-detail-layout">
      <Content className="job-detail-content">
        <StructuredJobSection title={d.summary} value={item.short_summary}/>
        <StructuredJobSection title={d.responsibilities} value={item.responsibilities}/>
        <StructuredJobSection title={d.qualifications} value={item.qualifications}/>
        <StructuredJobSection title={d.experience} value={experience}/>
        <StructuredJobSection title={d.education} value={item.education}/>
        <StructuredJobSection title={d.skills} value={item.skills}/>
        <StructuredJobSection title={d.languages} value={item.languages}/>
        <StructuredJobSection title={d.qualities} value={item.personal_qualities}/>
        <StructuredJobSection title={d.benefits} value={item.benefits}/>
        <StructuredJobSection title={d.conditions} value={item.employment_conditions}/>
        <JobTravel item={item} locale={locale}/>
        <StructuredJobSection title={t.description} value={legacyFallback}/>
        {item.requirements_document.available&&item.origin==="direct"&&<section className="job-document-note"><h2>{t.requirements}</h2><p>{t.requirementsDocument}</p></section>}
        {!preview&&social&&<section><h2>{d.social}</h2><a href={social} target="_blank" rel="noopener noreferrer">{t.external}</a></section>}
        {(salary || item.work_schedule || item.vacancies || start || item.workplace_reference) && <dl className="job-other-facts">
          <DetailItem label={t.salary} value={salary}/><DetailItem label={t.schedule} value={item.work_schedule}/>
          <DetailItem label={t.vacancies} value={item.vacancies}/><DetailItem label={t.start} value={start}/>
          {item.workplace_reference !== location && <DetailItem label={t.location} value={item.workplace_reference}/>}
        </dl>}
        {item.origin === 'external' && <StructuredJobSection title={factsCopy[locale].instructions} value={item.external_source?.application_instructions || null}/>}
        {item.origin==="external"&&item.external_source&&<section className="job-external-source"><h2>{d.source}</h2><p>{item.external_source.explanation}</p>{source&&<a href={source} target="_blank" rel="noopener noreferrer">{item.external_source.source_label}</a>}</section>}
        {!embedded&&<section className="job-final-action">{inactive?<Link href={marketplacePath(locale,"/shida/emplois")}>{(({fr:"Voir des offres similaires",en:"View similar jobs",ln:"Tala misala ya ndenge moko",sw:"Tazama kazi zinazofanana"})[locale])}</Link>:<JobResultsLink href={marketplacePath(locale,"/shida/emplois")} locale={locale}/>}</section>}
      </Content>
      <aside className="job-detail-sidebar"><section className="job-application-panel" id="job-application"><h2>{u.applicationSection}</h2>{whatsappApplication&&!webApplication&&<><p>{u.handoff}</p><p className="job-application-account">{u.account}</p></>}{(!inactive&&applyButton&&<JobMobileApplication>{applyButton}</JobMobileApplication>)||<p className="marketplace-action-unavailable">{t.actionUnavailable}</p>}{!preview&&webApplication&&whatsappApplication&&!inactive&&<><p>{u.handoff}</p><a href={directAction!} target="_blank" rel="noopener noreferrer">{u.continue}</a></>}{!preview&&!inactive&&whatsappApplication&&<JobWhatsAppHandoff locale={locale} href={directAction!} label={u.continue}/>}{externalMethodsVisible&&<div className="job-external-methods"><ExternalApplicationRequirements locale={locale} requirements={item.external_requirements}/>{contactButton!==applyButton&&contactButton}{websiteButton!==applyButton&&websiteButton}</div>}{item.origin==='external'&&!inactive&&<p className="job-no-profile">{{fr:'Aucun profil de chercheur d’emploi SHIDA requis pour postuler.',en:'No SHIDA jobseeker profile is required to apply.',ln:'Profil ya moluki mosala ya SHIDA esengami te mpo na kotinda bosɛngi.',sw:'Wasifu wa mtafuta kazi wa SHIDA hauhitajiki kutuma ombi.'}[locale]}</p>}{!preview&&(webApplication||whatsappApplication)&&<Link href={marketplacePath(locale,`/shida/space?view=candidate&job=${encodeURIComponent(item.public_ref)}`)}>{candidateCopy[locale].title}</Link>}{!preview&&item.origin==='external'&&item.slug&&<Link href={jobSearchPath(locale,'applications')+'#external='+encodeURIComponent(item.slug)}>{trackerCopy[locale][1]}</Link>}{!preview&&item.origin!=="external"&&<Link className="job-my-applications" href={jobSearchPath(locale,'applications')}>{u.applications} →</Link>}</section><section className="job-applicant-safety"><ApplicationSafety locale={locale}/>{!preview&&<JobReportLink locale={locale} jobReference={item.public_ref} reportUrl={item.report_url}/>}</section></aside>
    </div></section>
    {!embedded&&similar.length>0&&<section className="section job-similar"><div className="container"><h2>{u.similar}</h2><div className="job-result-list">{similar.map(other=><JobCard key={other.public_ref} item={other} locale={locale}/>)}</div></div></section>}
  </>;
}

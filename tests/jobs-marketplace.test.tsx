import {OrganizationPage} from "../app/components/shida/organization-page";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { JobCard, JobCollectionPage, jobMetadata } from "../app/components/shida/jobs";
import { JobPromotionLabel } from "../app/components/shida/job-promotion-label";
import { ExternalJobAction } from "../app/components/shida/job-public-actions";
import type { PublicJob, PublicJobSummary } from "../app/types/shida-public";

import {JobDetailContent,contractLabel} from "../app/components/shida/job-presentation";
import {getJob} from "../app/services/shida/public-client";

vi.mock("../app/components/shida/restaurant-revalidation", () => ({ RestaurantRevalidation: () => null }));
vi.mock("../app/components/shida/job-public-actions", async (importOriginal) => ({
  ...await importOriginal<typeof import("../app/components/shida/job-public-actions")>(),
  JobSafetyReport: ({reference, targetType}: {reference: string; targetType?: string}) =>
    <span data-report-ref={reference} data-report-target={targetType}/>,
}));

async function authenticatedDetail({locale,slug}:{locale:"fr"|"en";slug:string}) {
  const item=await getJob(slug,locale,"isolated-job-test-session");
  return <JobDetailContent locale={locale} item={item} similar={[]}/>;
}
const employer={public_ref:"EMP_rawbank",slug:"rawbank",name:"RAWBANK",profile_image:{url:"https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/jobs/rawbank.png",alt:"RAWBANK"},city:"Kinshasa",area:"Gombe",identity_type:"shida_employer" as const};
const professional:PublicJobSummary={report_url:"https://wa.me/243990888777?text=SHIDA%20JOB%20REPORT%20JOB_support%20en",public_ref:"JOB_support",slug:"it-support-rawbank",title:"IT Support Engineer",offer_type:"enterprise",origin:"direct",capabilities:[],professional_category:"it_telecommunications",category:"it_telecommunications",vacancies:2,contract_type:"full_time",contract_type_raw:null,seniority:"mid_level",work_mode:"hybrid",work_mode_raw:null,work_schedule:"Monday to Friday",application_deadline:"2027-12-31",employer,location:{country_code:"CD",city:"Kinshasa",area:"Gombe",commune:"Gombe",quartier:null,display:"Gombe, Kinshasa"},short_summary:"Support secure business systems.",summary_preview:"Preferred structured card summary.",description_preview:"Legacy card summary.",compensation:"Private legacy amount",salary:{minimum:"500",maximum:"700",currency:"USD",period:"month"},salary_visibility:"visible",published_at:"2026-08-12T10:00:00",status:"open",lifecycle_state:"published",public_url:"https://nihiloba.com/shida/emplois/it-support-rawbank",application:{mode:"shida",available:true,capability:"shida_application",apply_url:"https://wa.me/46769709059?text=SHIDA%20opaque-token",external_action:null},application_mode:"shida",apply_url:"https://wa.me/46769709059?text=SHIDA%20opaque-token",apply_label:"Apply on SHIDA",deadline_label:"Apply by 31 December 2027",relationship_capabilities:{can_save:true,save_target_type:"job",save_target_ref:"JOB_support",can_share:true,can_follow_employer:false,follow_target_type:null,follow_target_ref:null},external_application_action:null,external_verified_label:null,external_verified:false,organization_verified_label:null,organization_verified:false,application_available:true};
const individual:PublicJobSummary={...professional,public_ref:"JOB_home",slug:"home-helper",title:"Weekend home helper",offer_type:"individual",professional_category:null,vacancies:null,contract_type:"weekend",seniority:null,work_mode:null,work_schedule:"Saturday mornings",employer:{...employer,public_ref:"EMP_person",slug:"personal-employer",name:"Employeur particulier",profile_image:null},location:{country_code:"CD",city:"Kinshasa",area:"Lemba",commune:"Lemba",quartier:"Salongo",display:"Salongo, Lemba, Kinshasa"},compensation:"50 000 CDF"};
const detail:PublicJob={...professional,description:"Compatibility description that structured pages must not repeat.",description_fallback:null,workplace_reference:"Gombe office",start_date:"2027-01-15",responsibilities:"Provide technical support.\nMaintain secure systems.",qualifications:"Relevant certification;;Security awareness",experience:{text:"Three years in technical support",minimum_years:3,requirement_kind:"required"},education:"Technology diploma",skills:"Troubleshooting\nDocumentation",personal_qualities:"Integrity",languages:"French\nEnglish",benefits:"Health coverage",employment_conditions:"Full-time employment",requirements_document:{available:true,url:null},public_social_link:"https://www.linkedin.com/company/rawbank",external_source:null};
const externalAction={mode:"redirect",action:"redirect",endpoint:"/api/public/shida/jobs/JOB_airtel/external-action"} as const;
const external:PublicJob={...detail,public_ref:"JOB_airtel",slug:"network-engineer-airtel",title:"IP Network Engineer",origin:"external",capabilities:["share","save","follow_employer"],employer:{public_ref:"ORG_airtel",slug:null,name:"Airtel RDC",profile_image:null,city:"Kinshasa",area:"Gombe",identity_type:"organization_directory"},application:{mode:"redirect",available:true,capability:"external_redirect",apply_url:null,external_action:externalAction},application_mode:"redirect",apply_url:null,apply_label:"Apply on employer website",external_verified:true,external_verified_label:"Verified external offer",external_application_action:externalAction,relationship_capabilities:{can_save:true,save_target_type:"job",save_target_ref:"JOB_airtel",can_share:true,can_follow_employer:true,follow_target_type:"organization_directory",follow_target_ref:"ORG_airtel"},external_source:{explanation:"Originally published by the employer. SHIDA helps people discover it.",canonical_url:"https://www.airtel.cd/careers",source_label:"View official source",application_mode:"redirect",application_instructions:null,email_assisted_available:false},requirements_document:{available:false,url:null}};

afterEach(()=>vi.unstubAllGlobals());
function collection(items:unknown[]){return {items,pagination:{page:1,page_size:12,total_items:items.length,total_pages:items.length?1:0}};}

describe("Employment Batch 5B structured public frontend",()=>{
  it("shows protected email and website application methods with the candidate requirements",async()=>{
    const action={...externalAction,endpoint:"/api/public/shida/jobs/JOB_support/external-action"};
    const payload={...detail,application:{mode:"shida",available:true,capability:"external_redirect",apply_url:null,
      methods:["email","external_site"],external_action:action},apply_url:null,external_application_action:action,
      external_requirements:{documents:{certificate:"required"},questions:[{text:"Which accounting tool have you used?",required:true}],instructions:"Include a project portfolio."},
    };
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json(payload)));
    const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"JOB_support"}));
    expect(html).toContain("Apply by email");
    expect(html).toContain("Apply on the official website");
    expect(html).toContain("Certificate · Required");
    expect(html).toContain("Which accounting tool have you used?");
    expect(html).toContain("Include a project portfolio.");
    expect(html).not.toContain("section=apply");
    expect(html).not.toContain("mailto:");
  });
  it("renders the real managed offer layout with preview actions disabled",()=>{
    const html=renderToStaticMarkup(<JobDetailContent item={detail} locale="en" similar={[]} embedded preview/>);
    expect(html).toContain("<h1>IT Support Engineer</h1>");
    expect(html).toContain("Provide technical support");
    expect(html).toContain('disabled="">Apply for this job');
    expect(html).not.toContain("section=apply");
    expect(html).not.toContain("job-my-applications");
    expect(html).not.toContain("SHIDA%20JOB%20REPORT");
  });
  it("keeps protected external requirements visible in the read-only company preview",()=>{
    const item:PublicJob={...detail,apply_url:null,application:{...detail.application,apply_url:null,methods:["email","external_site"]},
      external_requirements:{documents:{certificate:"required"},questions:[{text:"Which tool have you used?",required:true}],
        instructions:"Include a project portfolio."}};
    const html=renderToStaticMarkup(<JobDetailContent item={item} locale="en" similar={[]} embedded preview/>);
    expect(html).toContain('disabled="">Apply by email');
    expect(html).toContain("Certificate · Required");
    expect(html).toContain("Include a project portfolio.");
    expect(html).not.toContain("mailto:");
  });
  it('starts optional categories before the job request finishes',async()=>{
    let release!:(response:Response)=>void;
    const fetcher=vi.fn((url:unknown)=>String(url).includes('/jobs/catalogs')?Promise.resolve(Response.json({job_categories:[]})):new Promise<Response>(resolve=>{release=resolve;}));
    vi.stubGlobal('fetch',fetcher);
    const page=JobCollectionPage({locale:'en',search:{}});
    await vi.waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(2));
    expect(fetcher.mock.calls.some(([url])=>String(url).includes('/jobs/catalogs'))).toBe(true);
    release(Response.json(collection([professional])));
    expect(renderToStaticMarkup(await page)).toContain('IT Support Engineer');
  });
  it('reads and localizes volunteering and travel without inventing missing requirements',async()=>{
    for(const [locale,label,travel] of [['fr','Bénévolat / volontariat','Déplacements requis'],['en','Volunteering','Travel required'],['ln','Mosala ya bolingo','Esengeli kosala mibembo'],['sw','Kazi ya kujitolea','Safari zinahitajika']] as const){
      expect(contractLabel('volunteer',locale)).toBe(label);
      vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({...external,contract_type:'volunteer',travel_requirement:'required',travel_details:'Beni et Goma, deux fois par mois.'}))));
      const item=await getJob('volunteer',locale,'isolated-job-test-session');
      const html=renderToStaticMarkup(<JobDetailContent locale={locale} item={item} similar={[]}/>);
      expect(html).toContain(label);expect(html).toContain(travel);expect(html).toContain('Beni et Goma, deux fois par mois.');
    }
    for(const value of [null,undefined,'invalid','not_required']){
      vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({...external,travel_requirement:value}))));
      const item=await getJob('travel','fr','isolated-job-test-session');
      const html=renderToStaticMarkup(<JobDetailContent locale="fr" item={item} similar={[]}/>);
      if(value==='not_required')expect(html).toContain('Pas de déplacements requis');
      else expect(html).not.toContain('job-travel');
    }
  });
  it("displays legacy contract values consistently",()=>{
    expect(["cdi","Cdi","CDI","cDd","CDD","internship"].map(value => contractLabel(value,"fr"))).toEqual(["CDI","CDI","CDI","CDD","CDD","Stage"]);
  });
  it('does not invent missing compensation currency, period or amounts',()=>{
    const bare=renderToStaticMarkup(<JobCard locale="en" item={{...individual,salary:{minimum:'180',maximum:null,currency:null,period:null},compensation:null}}/>);
    expect(bare).toContain('>180</p>');expect(bare).not.toContain('USD');expect(bare).not.toContain('/ month');
    const text=renderToStaticMarkup(<JobCard locale="en" item={{...individual,salary:null,compensation:'To discuss after interview'}}/>);
    expect(text).toContain('To discuss after interview');expect(text).not.toContain('USD');
    const missing=renderToStaticMarkup(<JobCard locale="en" item={{...individual,salary:null,compensation:null}}/>);
    expect(missing).not.toContain('job-result-salary');
  });
  it("renders compact professional and individual offers with distinct public fields",()=>{const company=renderToStaticMarkup(<JobCard item={professional} locale="en"/>),person=renderToStaticMarkup(<JobCard item={individual} locale="en"/>);expect(company).not.toContain("Published on SHIDA");expect(company).toContain("Professional offer");expect(company).toContain("RAWBANK");expect(company).toContain("Hybrid");expect(company).toContain("Full time");expect(company).toContain("Preferred structured card summary.");expect(company).not.toContain("Legacy card summary.");expect(company).toContain("500–700 USD / month");expect(company).not.toContain("Apply on SHIDA");expect(person).toContain("Individual offer");expect(person).toContain("Saturday mornings");expect(person).toContain("Salongo, Lemba, Kinshasa");expect(person).not.toContain("rawbank.png");});

  it("uses the public job reference when an external job has no slug",()=>{const html=renderToStaticMarkup(<JobCard item={{...professional,public_ref:"JOB_EXTERNAL",slug:null,origin:"external",apply_url:null}} locale="en"/>);expect(html).toContain('href="/shida/emplois/JOB_EXTERNAL"');});

  it("keeps malformed historical titles contained and separate from the preferred summary",()=>{const title="Senior controller ".repeat(30),html=renderToStaticMarkup(<JobCard item={{...professional,title,summary_preview:"A concise independent summary."}} locale="en"/>);expect(html.match(/<h3>[\s\S]*?<\/h3>/)?.[0].match(/Senior controller/g)).toHaveLength(30);expect(html).toContain("A concise independent summary.");expect(html).not.toContain(`${title}A concise`);});

  it("groups both offer types and keeps accessible server-backed filters and pagination",async()=>{const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({...collection([professional,individual]),pagination:{page:2,page_size:12,total_items:14,total_pages:2}})));vi.stubGlobal("fetch",fetchMock);const html=renderToStaticMarkup(await JobCollectionPage({locale:"en",search:{query:"support",city:"Kinshasa",page:2}}));expect(fetchMock.mock.calls[0][0]).toContain("query=support&city=Kinshasa&page=2&page_size=12");expect(html).toContain("Filters");expect(html).toContain("Professional");expect(html).toContain("Individual");expect(html).toContain("Page 2 of 2");expect(html).toContain('type="search"');});

  it("switches between offer views on the same page and preserves active filters",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(collection([individual])))));const html=renderToStaticMarkup(await JobCollectionPage({locale:"en",search:{view:"individual",query:"helper"}}));expect(html).toContain('class="job-offer-tab-active" aria-current="page"');expect(html).toContain('href="/shida/emplois?query=helper&amp;view=individual&amp;page=1">Individual');expect(html).toContain('name="view" value="individual"');expect(html).toContain("Weekend home helper");expect(html).not.toContain("IT Support Engineer");expect(html).toContain("query=helper&amp;view=professional&amp;page=1");});

  it("shows a tailored company vacancy empty state with a route to other SHIDA marketplaces",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(collection([])))));const html=renderToStaticMarkup(await JobCollectionPage({locale:"en",search:{view:"professional"}}));expect(html).toContain("No jobs match your search");expect(html).toContain("Explore other SHIDA marketplaces");expect(html).toContain('href="/shida"');expect(html).not.toContain("Weekend home helper");});

  it("keeps filters visible in empty state and provides an API retry state",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(collection([])))).mockRejectedValue(new Error("offline")));const empty=renderToStaticMarkup(await JobCollectionPage({locale:"fr",search:{query:"introuvable"}})),error=renderToStaticMarkup(await JobCollectionPage({locale:"en",search:{}}));expect(empty).toContain("Aucune offre ne correspond");expect(empty).toContain("Effacer les filtres");expect(error).toContain('role="alert"');expect(error).toContain("Try again");});

  it("renders structured professional detail without repeating compatibility prose",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(detail))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"detail"}));for(const value of ["IT Support Engineer","RAWBANK","Responsibilities","Provide technical support.","Qualifications","Security awareness","Three years in technical support","Technology diploma","Health coverage","Full-time employment","500–700 USD / month","Requirements document","Apply via WhatsApp","Share","Report offer"])expect(html).toContain(value);expect(html).not.toContain("Compatibility description");expect(html).not.toContain(";;");expect(html.match(/Apply via WhatsApp/g)).toHaveLength(1);expect(html).not.toContain("storage_path");expect(html).not.toContain("job_requirement_pdf_url");});
  it('offers authenticated Web application and preserves WhatsApp for managed professional vacancies',()=>{const html=renderToStaticMarkup(<JobDetailContent locale="fr" item={detail} similar={[]}/>);expect(html).toContain('view=job-search&amp;section=apply&amp;kind=apply&amp;offer=JOB_support');expect(html).toContain('Postuler à cette offre');expect(html).toContain('Postuler via WhatsApp');const closed=renderToStaticMarkup(<JobDetailContent locale="fr" item={{...detail,application:{...detail.application,available:false,apply_url:null}}} similar={[]}/>);expect(closed).not.toContain('section=apply');});
  it('uses the exact managed application methods without requiring WhatsApp for Web',()=>{const webOnly={...detail,application:{...detail.application,methods:['web'] as Array<'web'|'whatsapp'>,apply_url:null},apply_url:null};const html=renderToStaticMarkup(<JobDetailContent locale="fr" item={webOnly} similar={[]}/>);expect(html).toContain('Postuler à cette offre');expect(html).toContain('section=apply');expect(html).not.toContain('Postuler via WhatsApp');const unavailable={...detail,application:{...detail.application,methods:[] as Array<'web'|'whatsapp'>,available:false,apply_url:null},apply_url:null};const closed=renderToStaticMarkup(<JobDetailContent locale="fr" item={unavailable} similar={[]}/>);expect(closed).not.toContain('Postuler à cette offre');expect(closed).not.toContain('Postuler via WhatsApp');});
  it('parses exact public managed methods and rejects unexpected application channels',async()=>{const payload={...detail,application:{...detail.application,methods:['web'],apply_url:null}};vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json(payload)));const parsed=await getJob('managed-web','en','isolated-job-test-session');expect(parsed.application.methods).toEqual(['web']);expect(renderToStaticMarkup(<JobDetailContent locale="en" item={parsed} similar={[]}/>)).toContain('Apply for this job');vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({...payload,application:{...payload.application,methods:['web','sms']}})));await expect(getJob('managed-sms','en','isolated-job-test-session')).rejects.toThrow();});

  it("renders the historical description fallback only when structured sections are absent",async()=>{const legacy={...detail,short_summary:null,responsibilities:null,qualifications:null,experience:{text:null,minimum_years:null,requirement_kind:"unspecified"},education:null,skills:null,personal_qualities:null,languages:null,benefits:null,employment_conditions:null,description:"Legacy description",description_fallback:"Readable historical vacancy details."};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(legacy))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"legacy"}));expect(html).toContain("Readable historical vacancy details.");expect(html).not.toContain("Legacy description");expect(html).not.toContain("Responsibilities</h2>");expect(html).not.toContain("Skills</h2>");});

  it("keeps saving on the offer and directs following to its organization without WhatsApp continuations",async()=>{
    const fetchMock=vi.fn().mockImplementation(()=>Promise.resolve(Response.json(external)));
    vi.stubGlobal("fetch",fetchMock);
    const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"actions"}));
    expect(html).toContain("Save in SHIDA");expect(html).toContain("View organisation offers");expect(html).not.toContain("Follow the organisation");
    expect(html).toContain('class="job-relationship-actions"');
    expect(fetchMock.mock.calls.every(([url])=>!String(url).includes("entity-actions"))).toBe(true);
    expect(html).not.toContain("save_job_opaque");expect(html).not.toContain("follow_org_opaque");
  });

  it("does not duplicate the localized deadline label when no date is provided",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({...detail,application_deadline:null,deadline_label:"Date limite : Non précisée"}))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"fr",slug:"sans-date"}));expect(html).toContain("<dt>Date limite de candidature</dt><dd>Non précisée</dd>");expect(html).not.toContain("Aperçu de l’offre");});

  it("keeps redacted addresses private without displaying backend privacy markers",async()=>{const payload={...detail,workplace_reference:null,location:{...detail.location,city:null,area:"Bandal",commune:"Bandal",quartier:null,display:"Bandal, [private information hidden]"}};vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(new Response(JSON.stringify(payload)))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"private-location"})),metadata=JSON.stringify(await jobMetadata("en","private-location"));expect(html).toContain("Bandal");expect(html).not.toContain("private information hidden");expect(metadata).not.toContain("private information hidden");const french=renderToStaticMarkup(<JobCard item={{...individual,location:{...individual.location,display:"Bandal, [information privée masquée]"}}} locale="fr"/>);expect(french).toContain("Bandal");expect(french).not.toContain("information privée masquée");});

  it("does not reconstruct hidden salary from legacy compensation",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({...detail,salary:null,salary_visibility:"hidden",compensation:"PRIVATE SALARY",requirements_document:{available:false,url:null}}))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"hidden-salary"}));expect(html).not.toContain("500–700");expect(html).not.toContain("PRIVATE SALARY");expect(html).not.toContain("Verified");expect(html).not.toContain("Requirements document");});

  it("preserves overnight schedule and pay while checking Personal application eligibility",async()=>{
    const payload={...detail,...individual,work_schedule:"De 18 h à 1 h le lendemain",duration_frequency:"Une seule fois · 2026-11-21",optional_experience:"Débutant accepté",salary:null,salary_visibility:"visible",compensation:"30000 CDF par mission"};
    vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(new Response(JSON.stringify(payload)))));
    const html=renderToStaticMarkup(await authenticatedDetail({locale:"fr",slug:"home-helper"}));
    for(const value of ["Vérification des candidatures…","novembre","lendemain","CDF par mission","Débutant accepté"])expect(html).toContain(value);
    expect(html).not.toContain("wa.me");
  });

  it("keeps external and organization verification claims independent",()=>{const verified=renderToStaticMarkup(<JobCard item={external} locale="en"/>),neutral=renderToStaticMarkup(<JobCard item={{...external,external_verified:false}} locale="en"/>),missing=renderToStaticMarkup(<JobCard item={{...external,external_verified:undefined} as unknown as PublicJobSummary} locale="en"/>),unlabelled=renderToStaticMarkup(<JobCard item={{...external,external_verified_label:null}} locale="en"/>),direct=renderToStaticMarkup(<JobCard item={{...professional,organization_verified:true,organization_verified_label:"Backend verified organization"}} locale="en"/>);expect(verified).toContain("External offer");expect(verified).not.toContain("Verified external offer");expect(neutral).toContain("External offer");expect(neutral).not.toContain("Verified external offer");expect(missing).toContain("External offer");expect(missing).not.toContain("Verified external offer");expect(unlabelled).toContain("External offer");expect(unlabelled).not.toContain("Verified external offer");expect(direct).toContain("Backend verified organization");expect(direct).not.toContain("external");});

  it("hides legacy and structured compensation whenever salary visibility is hidden",()=>{const privateIndividual=renderToStaticMarkup(<JobCard item={{...individual,salary:null,salary_visibility:"hidden",compensation:"1,250 USD"}} locale="en"/>),privateProfessional=renderToStaticMarkup(<JobCard item={{...professional,salary_visibility:"hidden"}} locale="en"/>),visibleIndividual=renderToStaticMarkup(<JobCard item={{...individual,salary:{minimum:"1250",maximum:null,currency:"USD",period:"month"},salary_visibility:"visible"}} locale="en"/>);expect(privateIndividual).not.toContain("1,250 USD");expect(privateProfessional).not.toContain("500");expect(visibleIndividual).toContain("1,250 USD / month");});

  it("requires a canonical DIRECT application capability before rendering or indexing an Apply action",async()=>{for(const application of [{mode:null,available:false,capability:"none",apply_url:null,external_action:null},{mode:"shida",available:true,capability:"none",apply_url:"https://wa.me/legacy",external_action:null}] as const){const payload={...detail,status:"open",lifecycle_state:"open",application,application_available:application.available};vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(new Response(JSON.stringify(payload)))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"closed-capability"}));expect(html).not.toContain("Apply on SHIDA");expect(html).not.toContain('"@type":"JobPosting"');const metadata=await jobMetadata("en","closed-capability");expect(JSON.stringify(metadata)).not.toContain("apply_url");}});

  it("does not revive application authority from open status or top-level compatibility fields",async()=>{const payload={...detail,status:"open",lifecycle_state:"open",application_available:true,application_mode:"shida",apply_url:"https://wa.me/legacy-must-not-win"} as Record<string,unknown>;Reflect.deleteProperty(payload,"application");vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(payload))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"missing-application"}));expect(html).not.toContain("Apply on SHIDA");expect(html).not.toContain("legacy-must-not-win");expect(html).not.toContain('"@type":"JobPosting"');});

  it("preserves legacy individual compensation only when salary visibility is absent",async()=>{const payload={...individual,salary:null,compensation:"Legacy 900 USD"} as Record<string,unknown>;Reflect.deleteProperty(payload,"salary_visibility");vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(collection([payload])))));const html=renderToStaticMarkup(await JobCollectionPage({locale:"en",search:{view:"individual"}}));expect(html).toContain("Legacy 900 USD");});

  it("requires external capability and action modes to match",async()=>{const cases=[{capability:"external_redirect",action:{...externalAction,mode:"instructions",action:"instructions"}},{capability:"external_instructions",action:externalAction},{capability:"none",action:externalAction},{capability:"external_redirect",action:null}] as const;for(const value of cases){const payload={...external,application:{...external.application,capability:value.capability,external_action:value.action},external_application_action:value.action,relationship_capabilities:{...external.relationship_capabilities,can_save:false,can_follow_employer:false,follow_target_type:null,follow_target_ref:null}};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(payload))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"external-mismatch"}));expect(html).not.toContain("Apply on employer website");expect(html).not.toContain('"@type":"JobPosting"');}});

  it("renders matching external redirect and instructions capabilities",async()=>{for(const mode of ["redirect","instructions"] as const){const action={...externalAction,mode,action:mode};const payload={...external,application:{...external.application,mode,capability:mode==="redirect"?"external_redirect":"external_instructions",external_action:action},external_application_action:action,relationship_capabilities:{...external.relationship_capabilities,can_save:false,can_follow_employer:false,follow_target_type:null,follow_target_ref:null}};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(payload))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:`external-${mode}`}));expect(html).toContain(mode==="redirect"?"Apply on the official website":"Apply on employer website");expect(html).not.toContain('"@type":"JobPosting"');expect(html).not.toContain('href="https://www.airtel.cd/careers" class="button');}});

  it("uses backend lifecycle state instead of calculating expiration from dates",()=>{const html=renderToStaticMarkup(<JobCard item={{...professional,status:"expired",lifecycle_state:"expired",application:{...professional.application,available:false,capability:"none",apply_url:null},application_available:false,application_deadline:"2020-01-01",deadline_label:"Applications closed",featured:true,promotion_days:30} as PublicJobSummary} locale="en"/>);expect(html).toContain("Applications closed");expect(html).not.toContain("Apply with SHIDA");expect(html).not.toContain("Featured");expect(html).not.toContain("Sponsored");});

  it("prepares authoritative 7, 14 and 30 day promotion labels without showing expired placements",()=>{const now=new Date("2026-08-30").getTime();for(const duration_days of [7,14,30] as const){const html=renderToStaticMarkup(<JobPromotionLabel locale="fr" promotion={{duration_days,starts_at:"2099-01-01",ends_at:"2099-01-30"}} applicationDeadline="2099-02-01" now={now}/>);expect(html).toContain("À la une");}const expired=renderToStaticMarkup(<JobPromotionLabel locale="en" promotion={{duration_days:7,starts_at:"2020-01-01",ends_at:"2020-01-08"}} applicationDeadline="2020-02-01" now={now}/>);expect(expired).toBe("");});

  it("never renders phone numbers, exact addresses, private email or unknown backend fields",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({...detail,recruiter_phone:"+46700000000",recruiter_email:"private@example.com",exact_address:"12 Secret Avenue",avenue:"Secret Avenue",parcel_number:"12",candidate_names:["PRIVATE"]}))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"privacy"}));for(const secret of ["+46700000000","private@example.com","12 Secret Avenue","Secret Avenue","candidate_names","PRIVATE"])expect(html).not.toContain(secret);expect(html).toContain("opaque-token");});

  it("rejects unsafe authoritative application URLs without constructing a replacement",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({...detail,application:{...detail.application,apply_url:"javascript:alert(1)"},apply_url:"https://wa.me/legacy-must-not-win"}))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"fr",slug:"unsafe"}));expect(html).not.toContain("Postuler avec SHIDA");expect(html).not.toContain("javascript:");expect(html).not.toContain("legacy-must-not-win");});

  it("keeps apply tokens out of SEO metadata and canonicalizes the existing route",async()=>{vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(detail))));const metadata=await jobMetadata("en","metadata"),serialized=JSON.stringify(metadata);expect(metadata.alternates?.canonical).toBe("/shida/emplois/it-support-rawbank");expect(serialized).not.toContain("opaque-token");expect(serialized).not.toContain("apply_url");});

  it("renders active external jobs with controlled application, source and authenticated web actions",async()=>{const fetchMock=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(external))).mockResolvedValueOnce(new Response(JSON.stringify({target_type:"job",public_ref:"JOB_airtel",can_save_in_shida:true,can_follow_in_shida:false,save_url:"https://api.nihiloba.com/go/save_job_opaque",follow_url:null}))).mockResolvedValueOnce(new Response(JSON.stringify({target_type:"organization_directory",public_ref:"ORG_airtel",can_save_in_shida:false,can_follow_in_shida:true,save_url:null,follow_url:"https://api.nihiloba.com/go/follow_org_opaque"})));vi.stubGlobal("fetch",fetchMock);const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:"network-engineer"}));for(const value of ["External offer","Apply on the official website","Originally published by the employer","View official source","Save in SHIDA","View organisation offers"]){expect(html).toContain(value);}expect(html).not.toContain("Apply on SHIDA");expect(html).not.toContain("recruiter");expect(html).not.toContain("application status");});

  it("renders backend expired and archived projections without an application CTA",async()=>{for(const status of ["expired","archived","source_invalid"] as const){const historical={...external,status,lifecycle_state:status,application:{...external.application,available:false,capability:"none",external_action:null},application_available:false,external_application_action:null,application_deadline:status==="expired"?"2026-08-31":null,deadline_label:status==="expired"?"Applications closed":"Deadline not provided",relationship_capabilities:{...external.relationship_capabilities,can_save:false,can_follow_employer:false,follow_target_type:null,follow_target_ref:null}};vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(historical))));const html=renderToStaticMarkup(await authenticatedDetail({locale:"en",slug:status}));expect(html).toContain(status==="expired"?"Expired offer":"No longer available");expect(html).not.toContain("Apply on employer website");expect(html).not.toContain("Invalid Date");expect(html).toContain("View similar jobs");}});

  it("uses the backend label for external instructions and keeps unavailable applications off cards",()=>{const instructions=renderToStaticMarkup(<ExternalJobAction locale="en" jobReference="JOB_airtel" action={{mode:"instructions",action:"instructions",endpoint:"/api/public/shida/jobs/JOB_airtel/external-action"}} label="Backend application label"/>),disabled=renderToStaticMarkup(<JobCard item={{...external,application:{...external.application,available:false,capability:"none",external_action:null},application_available:false,external_application_action:null}} locale="en"/>);expect(instructions).toContain("Backend application label");expect(disabled).not.toContain("Apply on employer website");});

  it("provides EN/FR collection, detail and accessible loading routes",()=>{for(const path of ["app/(default)/shida/emplois/page.tsx","app/(default)/shida/emplois/[job]/page.tsx","app/(default)/shida/emplois/feed-loading.tsx","app/(localized)/[lang]/shida/emplois/page.tsx","app/(localized)/[lang]/shida/emplois/[job]/page.tsx","app/(localized)/[lang]/shida/emplois/feed-loading.tsx"])expect(existsSync(resolve(path)),path).toBe(true);});
});


describe('Compact employer profile',()=>{
 it('uses a single accessible card link with full title and no redundant employer or decorative icon',()=>{
  const title='Responsable de la coordination des systèmes informatiques et des opérations régionales';
  const html=renderToStaticMarkup(<JobCard item={{...external,title}} locale="fr" forEmployer/>);
  expect(html).toContain(title);expect(html.match(/<a /g)).toHaveLength(2);
  expect(html).toContain('href="/fr/shida/emplois/network-engineer-airtel"');
  expect(html).toContain('Gombe, Kinshasa');expect(html).toContain('Offre externe');
  for(const text of ['job-category-icon','button-primary','Airtel RDC','vérifiée'])expect(html).not.toContain(text);
 });
 it('localizes neutral external labels without trusting a metadata-presence flag',()=>{
  for(const [locale,label] of [['fr','Offre externe'],['en','External offer'],['ln','Mosala ya libándá'],['sw','Nafasi kutoka nje']] as const){
   const html=renderToStaticMarkup(<JobCard item={{...external,external_verified_label:'UNSUPPORTED VERIFICATION CLAIM'}} locale={locale} forEmployer/>);
   expect(html).toContain(label);expect(html).not.toContain('UNSUPPORTED');
  }
 });
 it('distinguishes created, managed and unknown provenance while preserving attribution and open counts',async()=>{
  for(const status of ['shida_created','managed',undefined]){
   vi.stubGlobal('fetch',vi.fn().mockImplementation(()=>Promise.resolve(Response.json({...external.employer,name:'ITM SARL — client non communiqué',management_status:status,open_job_count:1,jobs:[external]}))));
   const html=renderToStaticMarkup(await OrganizationPage({locale:'fr',reference:'ORG_test'}));
   expect(html).toContain('ITM SARL — client non communiqué');expect(html).toContain('Offres d’emploi');expect(html).toContain('Suivre');
   expect(html.includes('Profil créé par SHIDA')).toBe(status==='shida_created');
   expect(html.includes('Page gérée par l’organisation')).toBe(status==='managed');
  }
 });
});

describe("Canonical managed organisation profiles", () => {
  it("preserves a claimed directory's external jobs, follow identity and report target after redirect", async () => {
    const reference = "BUS_claimed", directoryRef = "ORGDIR_claimed";
    const directory = {...external.employer, public_ref: directoryRef};
    const job = {
      ...external, employer: directory,
      relationship_capabilities: {...external.relationship_capabilities, follow_target_ref: directoryRef},
    };
    const employerProfile = {
      ...directory, business_ref: reference, management_status: "managed",
      jobs: [job], open_job_count: 1,
    };
    const businessProfile = {
      public_ref: reference, name: "Managed public name",
      employer_ref: directoryRef, activities: {items: [], total: 0, page: 1, page_size: 20},
    };
    const fetcher = vi.fn(async (url: string) => {
      const path = new URL(url).pathname;
      if (path === "/api/public/shida/jobs/employers/" + directoryRef) return Response.json(employerProfile);
      if (path === "/api/public/shida/businesses/" + reference) return Response.json(businessProfile);
      return Response.json({}, {status: 404});
    });
    vi.stubGlobal("fetch", fetcher);

    await expect(OrganizationPage({locale: "fr", reference: directoryRef})).rejects.toMatchObject({
      digest: expect.stringContaining("/fr/shida/organisations/BUS_claimed?from=jobs"),
    });
    fetcher.mockClear();
    const html = renderToStaticMarkup(await OrganizationPage({locale: "fr", reference, search: {from: "jobs"}}));

    expect(fetcher.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
      "/api/public/shida/businesses/BUS_claimed", "/api/public/shida/jobs/employers/ORGDIR_claimed",
    ]);
    expect(html).toContain("Managed public name");
    expect(html).toContain("IP Network Engineer");
    expect(html).toContain("Offre externe");
    expect(html).toContain("Suivre l’organisation");
    expect(html).toContain('data-report-ref="ORGDIR_claimed"');
    expect(html).toContain('data-report-target="provider"');
    expect(html).not.toContain("Revendiquer cette page");
  });

  it("retains a public legacy activity when the employer has zero vacancies", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url:string) => Response.json(url.includes("/jobs/employers/")
      ? {...external.employer, public_ref:"ORGDIR_old", jobs:[],open_job_count:0}
      : {public_ref:"BUS_old",name:"Legacy",employer_ref:"ORGDIR_old",activities:{
          items:[{marketplace:"jobs",public_ref:"JOB_old",name:"Legacy opening"}],total:1,page:1,page_size:20}})));
    const html = renderToStaticMarkup(await OrganizationPage({locale:"fr",reference:"BUS_old"}));
    expect(html).toContain("Legacy opening");
    expect(html).toContain("Offres d’emploi (1)");
    expect(html).not.toContain("Aucune offre disponible");
  });

  it("mounts the provider report action for a managed organisation without a public employer identity", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({
      public_ref: "BUS_profile", name: "Managed public name",
      activities: {items: [], total: 0, page: 1, page_size: 20},
    })));
    const html = renderToStaticMarkup(await OrganizationPage({locale: "en", reference: "BUS_profile"}));
    expect(html).toContain('data-report-ref="BUS_profile"');
    expect(html).toContain('data-report-target="provider"');
    expect(html).not.toContain("Follow the organisation");
  });
});

it.each(['fr','en','ln','sw'] as const)('shows the safety warning on both offer types without leaking hidden pay in %s',locale=>{
 for(const item of [detail,{...detail,...individual}]){
  const html=renderToStaticMarkup(<JobDetailContent locale={locale} item={{...item,salary_visibility:'hidden',compensation:'PRIVATE_AMOUNT'}} similar={[]}/>);
  expect(html).toContain('job-payment-warning');
  if(locale==='fr')expect(html).toContain('<strong>Ne payez jamais pour postuler.</strong>');
  expect(html).not.toContain('PRIVATE_AMOUNT');
 }
});

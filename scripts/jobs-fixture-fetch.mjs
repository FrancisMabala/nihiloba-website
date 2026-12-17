// Process-local controlled fixtures, never imported by application code.
const origin=process.env.SHIDA_API_BASE_URL;
if(process.env.JOBS_FIXTURE_MODE!=="1"||!/^https:\/\/jobs-[a-f0-9-]{36}\.fixture\.invalid$/.test(origin??""))throw new Error("Isolated Jobs fixture configuration required");
const originalFetch=globalThis.fetch;
const employer={public_ref:"EMP_rawbank",slug:"rawbank",name:"RAWBANK",profile_image:{url:"https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/jobs/rawbank.png",alt:"RAWBANK"},city:"Kinshasa",area:"Gombe",identity_type:"shida_employer"};
const professional={public_ref:"JOB_support",slug:"it-support-rawbank",title:"IT Support Engineer",offer_type:"enterprise",origin:"direct",capabilities:[],professional_category:"it_telecommunications",category:"it_telecommunications",vacancies:2,contract_type:"full_time",contract_type_raw:null,seniority:"mid_level",work_mode:"hybrid",work_mode_raw:null,work_schedule:"Monday to Friday",application_deadline:"2027-12-31",employer,location:{country_code:"CD",city:"Kinshasa",area:"Gombe",commune:"Gombe",quartier:null,display:"Gombe, Kinshasa"},short_summary:"Support secure business systems.",summary_preview:"Preferred structured card summary.",description_preview:"Legacy card summary.",compensation:"Private legacy amount",salary:{minimum:"500",maximum:"700",currency:"USD",period:"month"},salary_visibility:"visible",published_at:"2026-08-12T10:00:00",status:"open",lifecycle_state:"published",public_url:"https://nihiloba.com/shida/emplois/it-support-rawbank",application:{mode:"shida",available:true,capability:"shida_application",apply_url:"https://wa.me/46769709059?text=SHIDA%20opaque-token",external_action:null},application_mode:"shida",apply_url:"https://wa.me/46769709059?text=SHIDA%20opaque-token",apply_label:"Apply on SHIDA",deadline_label:"Apply by 31 December 2027",relationship_capabilities:{can_save:true,save_target_type:"job",save_target_ref:"JOB_support",can_share:true,can_follow_employer:false,follow_target_type:null,follow_target_ref:null},external_application_action:null,external_verified_label:null,external_verified:false,organization_verified_label:null,organization_verified:false,application_available:true};
const individual={...professional,public_ref:"JOB_home",slug:"home-helper",title:"Weekend home helper",offer_type:"individual",professional_category:null,vacancies:null,contract_type:"weekend",seniority:null,work_mode:null,work_schedule:"Saturday mornings",employer:{...employer,public_ref:"EMP_person",slug:"personal-employer",name:"Employeur particulier",profile_image:null},location:{country_code:"CD",city:"Kinshasa",area:"Lemba",commune:"Lemba",quartier:"Salongo",display:"Salongo, Lemba, Kinshasa"},compensation:"50 000 CDF"};
const detail={...professional,description:"Compatibility description that structured pages must not repeat.",description_fallback:null,workplace_reference:"Gombe office",start_date:"2027-01-15",responsibilities:"Provide technical support.\nMaintain secure systems.",qualifications:"Relevant certification;;Security awareness",experience:{text:"Three years in technical support",minimum_years:3,requirement_kind:"required"},education:"Technology diploma",skills:"Troubleshooting\nDocumentation",personal_qualities:"Integrity",languages:"French\nEnglish",benefits:"Health coverage",employment_conditions:"Full-time employment",requirements_document:{available:true,url:null},public_social_link:"https://www.linkedin.com/company/rawbank",external_source:null};
const externalAction={mode:"redirect",action:"redirect",endpoint:"/api/public/shida/jobs/JOB_airtel/external-action"};
const external={...detail,public_ref:"JOB_airtel",slug:"network-engineer-airtel",title:"IP Network Engineer",origin:"external",capabilities:["share","save","follow_employer"],employer:{public_ref:"ORG_airtel",slug:null,name:"Airtel RDC",profile_image:null,city:"Kinshasa",area:"Gombe",identity_type:"organization_directory"},application:{mode:"redirect",available:true,capability:"external_redirect",apply_url:null,external_action:externalAction},application_mode:"redirect",apply_url:null,apply_label:"Apply on employer website",external_verified:true,external_verified_label:"Verified external offer",external_application_action:externalAction,relationship_capabilities:{can_save:true,save_target_type:"job",save_target_ref:"JOB_airtel",can_share:true,can_follow_employer:true,follow_target_type:"organization_directory",follow_target_ref:"ORG_airtel"},external_source:{explanation:"Originally published by the employer. SHIDA helps people discover it.",canonical_url:"https://www.airtel.cd/careers",source_label:"View official source",application_mode:"redirect",application_instructions:null,email_assisted_available:false},requirements_document:{available:false,url:null}};

const categories=[['hospitality_restaurant_tourism','Hospitality & restaurants'],['education_training','Education & training'],['healthcare_social_care','Health & care'],['administration_office','Administration'],['sales_business_development','Sales'],['skilled_trades_maintenance','Skilled trades'],['transport_driving','Transport'],['it_telecommunications','IT & telecommunications']].map(([id,label])=>({id,label}));
const items=[{...individual,title:'Household assistant (test)',salary:{minimum:'180',maximum:null,currency:'USD',period:'month'},professional_category:null,category:null},
 {...individual,public_ref:'JOB_daily',slug:'daily-helper',title:'Daytime companion (test)',salary:{minimum:'25',maximum:null,currency:'USD',period:'day'},professional_category:null,category:null},
 {...professional,employer:{...employer,profile_image:null,name:'Technical team (test)'},public_ref:'JOB_technical',slug:'technical',title:'Electrical technician (test)',professional_category:'skilled_trades_maintenance',category:'skilled_trades_maintenance',salary:{minimum:'20',maximum:null,currency:'USD',period:'intervention'}},
 {...professional,employer:{...employer,profile_image:null,name:'Learning centre (test)'},public_ref:'JOB_education',slug:'education',title:'Learning assistant (test)',professional_category:'education_training',category:'education_training'},
 {...professional,employer:{...employer,profile_image:null,name:'Technical team (test)'},public_ref:'JOB_technical_2',slug:'technical-two',title:'Maintenance assistant (test)',professional_category:'skilled_trades_maintenance',category:'skilled_trades_maintenance'}];
globalThis.fetch=async(input,init)=>{
 const url=new URL(typeof input==='string'||input instanceof URL?input:input.url);
 if(url.origin!==origin){if(['localhost','127.0.0.1'].includes(url.hostname))return originalFetch(input,init);throw new Error('External network disabled in Jobs fixture process');}
 const requested=url.pathname.replace(/\/$/,'');
 const privateDetail=requested.endsWith('/full');
 if ((privateDetail || requested.endsWith('/external-action')) && !new Headers(init?.headers).get('cookie')?.includes('shida_dashboard_session=isolated-job-test-session')) {
   return Response.json({detail:'session_required'},{status:401});
 }
 const path=privateDetail ? requested.slice(0,-5) : requested;
 const report = row => ({...row,report_url:'https://wa.me/243000000000?text='+encodeURIComponent(`Bonjour SHIDA, je souhaite signaler cette offre.\nOffre : ${row.title}\nEmployeur : ${row.employer.name}\nRéférence : ${row.public_ref}\n\nSHIDA JOB REPORT ${row.public_ref} fr`)});
 if(path==='/api/public/shida/jobs/report-external')return Response.json(report(external));
 if(path==='/api/public/shida/jobs/catalogs')return Response.json({job_categories:categories});
 if(path==='/api/public/shida/jobs/travel')return Response.json({...external,slug:'travel',contract_type:'volunteer',travel_requirement:'required',travel_details:'Beni et Goma, deux fois par mois.'});
 if(path==='/api/public/shida/jobs'){
  const q=url.searchParams.get('query')||'';
  if(q==='failure')return Response.json({detail:'unavailable'},{status:503});
  let selected=items.filter(item=>(!q||item.title.toLowerCase().includes(q.toLowerCase()))&&(!url.searchParams.get('category')||item.category===url.searchParams.get('category'))&&(!url.searchParams.get('view')||item.offer_type===(url.searchParams.get('view')==='individual'?'individual':'enterprise'))&&(!url.searchParams.get('city')||item.location.city===url.searchParams.get('city')));
  const language=url.searchParams.get('language')||'en';
  if(['fr','ln','sw'].includes(language))selected=selected.map(item=>item.application_deadline?{
   ...item,deadline_label:`${{fr:'Date limite',ln:'Mokolo ya suka',sw:'Tarehe ya mwisho'}[language]} : ${new Intl.DateTimeFormat(language,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${item.application_deadline}T12:00:00Z`))}`,
  }:item);
  const page=Number(url.searchParams.get('page')||1),size=Number(url.searchParams.get('page_size')||12),total=selected.length;
  return Response.json({items:selected.slice((page-1)*size,page*size),pagination:{page,page_size:size,total_items:total,total_pages:Math.ceil(total/size)}});
 }
 if(path==='/api/public/shida/businesses/BUS_nojobs'){
  return Response.json({public_ref:'BUS_nojobs',name:'Fixture',display_name:'Fixture',verification_status:'unverified',
   activities:{items:[],total:0,page:1,page_size:20}});
 }
 if(path==='/api/public/shida/businesses/BUS_r03'){
  return Response.json({
   public_ref:'BUS_r03',name:'Registered fixture name',display_name:'SHIDA Public Test Organisation',
   industry:'Education & training',city:'Kinshasa',area:'Gombe',
   description:'### Our mission\n\nWe support **local teams** and _new candidates_.\n\n- Training\n- Mentoring\n\n1. Apply\n2. Meet us',
   profile_image:employer.profile_image,cover_image:{url:'https://res.cloudinary.com/dbrxpvmzp/image/upload/shida/jobs/cover.png',alt:''},
   verification_status:'verified',follower_count:12,employer_ref:'EMP_rawbank',
   public_email:'public@example.org',public_phone:'+243 812 345 678',website_url:'https://example.org/',
   linkedin_url:'https://www.linkedin.com/company/example',private_email:'PRIVATE_R03_SENTINEL',
   activities:{items:[{marketplace:'services',public_ref:'SVC_r03',name:'Career workshops'}],total:1,page:1,page_size:20},
  });
 }
 if(path==='/api/public/shida/jobs/employers/EMP_rawbank'||path==='/api/public/shida/jobs/employers/rawbank'){
  return Response.json({...employer,business_ref:'BUS_r03',management_status:'managed',open_job_count:1,jobs:[professional,{...professional,public_ref:'JOB_expired',title:'Expired fixture vacancy',status:'expired',lifecycle_state:'expired'}]});
 }
 if(path==='/api/public/shida/jobs/employers/ORG_airtel'){
  return Response.json({...external.employer,management_status:'shida_created',description:null,open_job_count:2,jobs:[external,{...external,public_ref:'JOB_field',slug:'field-engineer',title:'Field Engineer'}]});
 }
 if(path==='/api/public/shida/jobs/JOB_contact')return Response.json({...external,public_ref:'JOB_contact',slug:'JOB_contact',application:{mode:'recruitment_contact',available:true,capability:'candidate_contact',apply_url:null,external_action:null},application_mode:'recruitment_contact',apply_label:'Apply with the recruiter',external_application_action:null,contract_type:'Cdi',location:{...external.location,city:'Kinshasa, Beni, Goma',display:'Kinshasa, Beni, Goma'},external_source:{...external.external_source,application_mode:'recruitment_contact',application_instructions:'1. Préparez votre CV.\n2. **Indiquez le poste dans l’objet.**\n\nÉcrivez à jobs@example.org ou appelez le +243 810 123 456.'}});
 if(path==='/api/public/shida/jobs/JOB_recurring')return Response.json({...detail,...individual,public_ref:'JOB_recurring',slug:'JOB_recurring',title:'Assistance au magasin du quartier',origin:'direct',offer_type:'individual',salary:null,salary_visibility:'visible',compensation:'2500 CDF par heure',location:{city:'Kinshasa',commune:'Lemba',display:'Kinshasa, Lemba'},duration_frequency:'Régulièrement · Lundi, Mercredi',work_schedule:'Horaires à convenir',short_summary:'Ranger les produits dans le magasin.',optional_experience:'Débutant accepté'});
 if(path==='/api/public/shida/jobs/field-engineer')return Response.json({...external,public_ref:'JOB_field',slug:'field-engineer',title:'Field Engineer'});
 if(path==='/api/public/shida/jobs/formatted')return Response.json({...external,slug:'formatted',responsibilities:'### Gestion des équipes\n- **Encadrer** les vendeurs et les chauffeurs.\n- Contrôler les stocks.\n\n_Suivi quotidien._',qualifications:'1. Expérience en gestion.\n2. Maîtrise des outils.',short_summary:'**Coordonner** les équipes commerciales.'});
 if(path==='/api/public/shida/jobs/JOB_airtel/external-action' && init?.method==='POST')return Response.json({mode:'redirect',redirect_url:'https://careers.example/apply?id_job=973&id_origin=0'});
 if(path==='/api/public/shida/jobs/expired')return Response.json({...external,application:{...external.application,available:false,capability:'none',external_action:null},status:'expired',lifecycle_state:'expired',relationship_capabilities:{...external.relationship_capabilities,can_save:false,can_follow_employer:false},application_available:false});
 if(path.startsWith('/api/public/shida/jobs/')){const row=items.find(i=>i.slug===path.split('/').at(-1));if(row)return Response.json(report({...detail,...row,requirements_document:{available:false,url:null},description:'Controlled employment fixture. No production records are created.'}));}
 return Response.json({detail:'not_found'},{status:404});
};

import {validContact} from '../../../../../lib/application-contact';
import {getOrganizationBusiness} from '../../../../../services/shida/restaurants-client';
import {jobLocation} from '../../../../../lib/job-location';
import {getJob,getJobEmployer,ShidaApiError} from '../../../../../services/shida/public-client';
import {JOB_PREVIEW_LIMIT,type JobSearchItem,type JobSearchList} from '../../../../../lib/job-search-api';
import {safePublicImageUrl} from '../../../../../lib/safe-public-url';
import {cookies} from 'next/headers';
import {personalRequestOrigin} from '../../../../../lib/personal-request-origin';
import {documentKinds,profileDocumentKind,validDocumentRequirements} from '../../../../../lib/professional-application-documents';
import {PERSONAL_SESSION_COOKIE,PRIVATE_HEADERS,personalSessionBinding,clearEmploymentToken} from '../../../employment/route-utils';
export const dynamic='force-dynamic';
const fail=(status:number)=>Response.json({detail:'job_search_unavailable'},{status,headers:PRIVATE_HEADERS});
const libraryRef=/^CLD_[a-f0-9]{32}$/;
const draftRef=/^CAD_[a-f0-9]{32}$/;
const externalRef=/^EXT_[0-9a-f]{32}$/;
function validExternal(value:unknown,read=false){
 if(!value||typeof value!=="object"||Array.isArray(value))return false;
 const r=value as Record<string,unknown>;
 const bounded=(v:unknown,n:number)=>typeof v==="string"&&v.trim().length>0&&[...v].length<=n;
 if(read&&(!Number.isSafeInteger(r.revision)||Number(r.revision)<1||typeof r.reference!=="string"||!externalRef.test(r.reference)))return false;
 return Object.keys(r).length===(read?8:6)&&bounded(r.title,180)&&bounded(r.organization,180)&&
   typeof r.applied_on==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(r.applied_on)&&
   typeof r.status==="string"&&["submitted","interview","offer","declined","withdrawn"].includes(r.status)&&
   (r.job_url===null||(bounded(r.job_url,2048)&&/^https:\/\//i.test(String(r.job_url))))&&
   (r.notes===null||r.notes===""||bounded(r.notes,2000));
}
const searchRef=/^ESS_[a-f0-9]{32}$/;
const searchFields=['query','city','area','commune','category','contract'] as const;
const alertFrequencies=new Set(['instant','daily','weekly','off']);
function searchCriteria(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const row=value as Record<string,unknown>;
 return Object.keys(row).every(key=>searchFields.includes(key as typeof searchFields[number]))&&
  searchFields.every(key=>row[key]==null||typeof row[key]==='string'&&(row[key] as string).length<=120);
}
function savedSearch(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const row=value as Record<string,unknown>;
 return typeof row.reference==='string'&&searchRef.test(row.reference)&&Number.isSafeInteger(row.revision)&&
  typeof row.name==='string'&&row.name.length<=80&&searchCriteria(row.criteria)&&alertFrequencies.has(String(row.frequency));
}
function validDocumentChoice(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const choice=value as Record<string,unknown>,keys=Object.keys(choice);
 if(choice.kind==='library')return keys.length===3&&typeof choice.reference==='string'&&libraryRef.test(choice.reference)&&Number.isInteger(choice.revision)&&Number(choice.revision)>=1;
 return (choice.kind==='none'||choice.kind==='profile')&&keys.length===1;
}
function validApplicant(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==2)return false;
 const {name,city}=value as Record<string,unknown>;
 return typeof name==='string'&&typeof city==='string'&&
  /^[\p{L} .’'-]{1,100}$/u.test(name)&&/\p{L}/u.test(name)&&
  /^[\p{L}\p{Nd} .’'-]{1,80}$/u.test(city)&&/\p{L}/u.test(city);
}
function applicantDocuments(value:unknown){
 return validDocumentSelection(value)&&Object.values(value as Record<string,{kind:string}>).every(item=>item.kind!=='profile');
}
function validApplicantWrite(value:Record<string,unknown>,draft:boolean){
 const allowed=['applicant','expected_job_revision','document_selection','screening_answers',
  ...(draft?['expected_revision']:['idempotency_key','confirmed','draft_reference','expected_draft_revision'])];
 if(Object.keys(value).some(key=>!allowed.includes(key))||!validApplicant(value.applicant)||
    typeof value.expected_job_revision!=='string'||value.expected_job_revision.length<10||value.expected_job_revision.length>60||
    !applicantDocuments(value.document_selection)||('screening_answers' in value&&!validScreeningAnswers(value.screening_answers)))return false;
 const revision=draft?value.expected_revision:value.expected_draft_revision;
 if(draft&&revision===null)return true;
 if(typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<1)return false;
 return draft||value.confirmed===true&&typeof value.draft_reference==='string'&&draftRef.test(value.draft_reference)&&
  typeof value.idempotency_key==='string'&&/^[A-Za-z0-9_-]{8,100}$/.test(value.idempotency_key);
}
function validDocumentSelection(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const slots=value as Record<string,unknown>;
 return validDocumentChoice(slots.cv)&&validDocumentChoice(slots.cover_letter)&&
  Object.entries(slots).every(([key,choice])=>{
   const kind=documentKinds.find(candidate=>candidate===key);
   return kind!==undefined&&validDocumentChoice(choice)&&
    (profileDocumentKind(kind)||(choice as {kind:string}).kind!=='profile');
  });
}
const screeningTypes=new Set(['yes_no','single_choice','multiple_choice','number','date','short_text','long_text']);
const screeningKey=/^[A-Za-z0-9_-]{1,48}$/;
function validScreeningAnswers(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const answers=value as Record<string,unknown>,keys=Object.keys(answers);
 return keys.length<=8&&keys.every(key=>{
  const answer=answers[key];
  return screeningKey.test(key)&&(typeof answer==='boolean'||typeof answer==='number'&&Number.isFinite(answer)&&Math.abs(answer)<=1e9||typeof answer==='string'&&answer.length<=1200||Array.isArray(answer)&&answer.length<=6&&answer.every(item=>typeof item==='string'&&screeningKey.test(item)));
 });
}
function validScreeningQuestions(value:unknown){
 if(!Array.isArray(value)||value.length>8)return false;
 const keys=new Set<string>();
 return value.every(row=>{
  if(!row||typeof row!=='object'||Array.isArray(row))return false;
  const question=row as Record<string,unknown>,fields=Object.keys(question);
  if(fields.some(key=>!['key','type','prompt','required','options'].includes(key))||typeof question.key!=='string'||!screeningKey.test(question.key)||keys.has(question.key)||typeof question.type!=='string'||!screeningTypes.has(question.type)||typeof question.prompt!=='string'||!question.prompt.trim()||question.prompt.length>160||typeof question.required!=='boolean')return false;
  keys.add(question.key);
  const choice=question.type==='single_choice'||question.type==='multiple_choice';
  if(!choice)return !fields.includes('options');
  const options=question.options;
  return Array.isArray(options)&&options.length>=2&&options.length<=6&&new Set(options.map((option:unknown)=>option&&typeof option==='object'?(option as {key?:unknown}).key:null)).size===options.length&&options.every((option:unknown)=>{
   if(!option||typeof option!=='object'||Array.isArray(option))return false;
   const item=option as Record<string,unknown>;
   return Object.keys(item).length===2&&typeof item.key==='string'&&screeningKey.test(item.key)&&typeof item.label==='string'&&!!item.label.trim()&&item.label.length<=60;
  });
 });
}
function privacyProfileView(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const row=value as Record<string,unknown>,preview=row.recruiter_preview;
 if(typeof row.reference!=='string'||!/^CND_[A-Za-z0-9_-]{1,70}$/.test(row.reference)||typeof row.version!=='string'||typeof row.type!=='string'||typeof row.visibility!=='string'||typeof row.discovery_enabled!=='boolean'||typeof row.show_availability!=='boolean'||typeof row.allow_invitations!=='boolean')return null;
 const card=preview&&typeof preview==='object'&&!Array.isArray(preview)?preview as Record<string,unknown>:null;
 return {reference:row.reference,version:row.version,type:row.type,visibility:row.visibility,discovery_enabled:row.discovery_enabled,show_availability:row.show_availability,allow_invitations:row.allow_invitations,
  recruiter_preview:card?displayPreview(card):null};
}

function displayPreview(card:Record<string,unknown>){
 // Keep only recruiter-facing strings. Photo presence never needs a URL or asset reference.
 const result:Record<string,unknown>={photo:Boolean(card.photo||card.profile_image_url)};
 for(const key of ['name','primary_category','desired_titles','city','areas','work_types','availability','experience_level','skills','presentation','education','certifications','languages','work_mode_preference']){
  const value=card[key];
  if(typeof value==='string')result[key]=value;
  else if(Array.isArray(value))result[key]=value.filter(item=>typeof item==='string');
 }
 return result;
}
// The personal list owns the count and the references. Supplement only its visible
// preview rows with display fields from the same public projections as their links.
async function enrich(list:JobSearchList,locale:'en'|'fr'|'ln'|'sw',preview:boolean,token:string){
 const items=await Promise.all((preview?list.items.slice(0,JOB_PREVIEW_LIMIT):list.items).map(async(item:JobSearchItem)=>{
  if(!item.available||!item.reference)return item;
  try{
   if(item.kind==='job'){
    const job=await getJob(item.reference,locale,token);
    return {...item,external_redirect:job.origin==='external' && job.application.capability==='external_redirect' && job.application.external_action?.mode==='redirect',location:jobLocation(job),status:['expired','archived','closed','source_invalid'].includes(job.lifecycle_state)?job.lifecycle_state:item.status};
   }
   const employer=item.employer_ref||(item.kind==='organization_directory'?item.reference:null);
   if(employer){
    const profile=await getJobEmployer(employer,locale);
    return {...item,logo:safePublicImageUrl(profile.profile_image?.url),open_job_count:profile.open_job_count,management_status:profile.management_status,name:profile.name||item.name};
   }else if(!preview&&item.kind==='company'){
    const business=await getOrganizationBusiness(locale,item.reference,'1',true);
    return {...item,open_job_count:business.activities.total,management_status:'managed'};
   }
  }catch(error){if(error instanceof ShidaApiError&&error.kind==='not-found')return {...item,available:false,reference:null};if(!preview&&item.kind!=='job')return {...item,metadata_error:true};}
  return item;
 }));
 return {...list,items};
}
async function handle(request:Request,context:{params:Promise<{path?:string[]}>}){
 const path=(await context.params).path??[],query=new URL(request.url).searchParams,method=request.method;
 const profileSuggestions=method==='GET'&&path.length===4&&path[0]==='jobs'&&/^JOB_[A-Za-z0-9_-]{1,96}$/.test(path[1])&&path[2]==='application'&&path[3]==='profile-suggestions';
 const draft=path.length===4&&path[0]==='jobs'&&/^JOB_[A-Za-z0-9_-]{1,96}$/.test(path[1])&&path[2]==='application'&&path[3]==='draft';
 const tracker=path.length===1&&path[0]==='external-records'&&['GET','PUT'].includes(method);
 const savedSearchList=path.length===1&&path[0]==='saved-searches';
 const savedSearchItem=path.length===2&&path[0]==='saved-searches'&&searchRef.test(path[1]);
 const savedSearchDelete=path.length===3&&path[0]==='saved-searches'&&searchRef.test(path[1])&&path[2]==='delete';
 const recommendations=path.length===1&&path[0]==='recommendations';
 const summary=path.length===1&&path[0]==='summary';
 const privacy=path.length===1&&path[0]==='privacy';
 const privacyProfile=path.length===3&&path[0]==='privacy'&&path[1]==='profiles'&&/^CND_[A-Za-z0-9_-]{1,70}$/.test(path[2]);
 const privacyOrganization=path.length===3&&path[0]==='privacy'&&path[1]==='organizations'&&/^BUS_[A-Za-z0-9_-]{1,70}$/.test(path[2]);
 const reference=/^[A-Za-z0-9_-]{1,100}$/;
 const allowed=(method==='GET'&&path.length===1&&['saved','following','alerts','application-drafts'].includes(path[0]))
  ||((recommendations||summary||privacy)&&method==='GET')||(privacyProfile&&method==='PUT')||(privacyOrganization&&method==='DELETE')||(savedSearchList&&['GET','POST'].includes(method))
  ||tracker||(savedSearchItem&&method==='PUT')||(savedSearchDelete&&method==='POST')
  ||(path.length===3&&path[0]==='jobs'&&/^JOB_[A-Za-z0-9_-]{1,96}$/.test(path[1])&&path[2]==='application'&&['GET','POST'].includes(method))
  ||profileSuggestions
  ||(draft&&['GET','PUT'].includes(method))
  ||(method==='POST'&&path.length===3&&path[0]==='jobs'&&/^JOB_[A-Za-z0-9_-]{1,96}$/.test(path[1])&&path[2]==='recruitment-contact')
  ||(path.length===2&&['jobs','employers'].includes(path[0])&&reference.test(path[1])&&['GET','PUT'].includes(method))
  ||(path.length===2&&path[0]==='relations'&&/^REL_[a-f0-9]{64}$/.test(path[1])&&method==='DELETE')
  ||(path.length===3&&path[0]==='relations'&&/^REL_[a-f0-9]{64}$/.test(path[1])&&path[2]==='notifications'&&method==='PUT')
  ||(path.length===1&&path[0]==='alerts'&&method==='PUT')
  ||(path.length===1&&path[0]==='delivery-channel'&&['GET','PUT'].includes(method));
 const overview=method==='GET'&&path.length===1&&['saved','following'].includes(path[0])&&query.getAll('preview').length===1&&query.get('preview')==='1'&&!query.has('page');
 const cards=method==='GET'&&path.length===1&&path[0]==='following'&&query.getAll('cards').length===1&&query.get('cards')==='1'&&!overview;
 if(cards)query.delete('cards');
 if(overview)query.delete('preview');
 if(!allowed||[...query].length>2||query.getAll('language').length>1||query.getAll('page').length>1||[...query].some(([k,v])=>k==='language'?!['fr','en','ln','sw'].includes(v):k==='page'?method!=='GET'||!['saved','following','application-drafts'].includes(path[0])||!/^\d{1,5}$/.test(v)||Number(v)<1||Number(v)>10000:true))return fail(404);
 const origin=personalRequestOrigin(request);
 if(request.headers.get('sec-fetch-site')==='cross-site'||method!=='GET'&&!origin)return fail(403);
 const token=(await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
 if(!token||!/^[A-Za-z0-9_-]{20,256}$/.test(token)||request.headers.get('X-Shida-Session')!==personalSessionBinding(token))return fail(401);
 let body:string|undefined;
 if(method==='PUT'||method==='POST'&&(path[2]==='application'||savedSearchList||savedSearchDelete)){
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail(415);
  const reader=request.body?.getReader(),chunks:Uint8Array[]=[];let size=0;
  if(reader)for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>(path[2]==='application'?49152:tracker?24576:2048)){await reader.cancel();return fail(413);}chunks.push(chunk.value);}
  body=Buffer.concat(chunks).toString();
  try{const value=JSON.parse(body);if(tracker){
   if(!value||Object.keys(value).length!==3||typeof value.reference!=='string'||!externalRef.test(value.reference)||
      !Number.isSafeInteger(value.expected_revision)||value.expected_revision<0||
      (value.record===null?value.expected_revision===0:!validExternal(value.record)))return fail(422);
  }else if(privacyProfile){
   if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==3||Object.keys(value).some(key=>!['expected_version','show_availability','allow_invitations'].includes(key))||typeof value.expected_version!=='string'||value.expected_version.length<10||value.expected_version.length>64||typeof value.show_availability!=='boolean'||typeof value.allow_invitations!=='boolean')return fail(422);
  }else if(savedSearchDelete){
   if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==1||!Number.isSafeInteger(value.expected_revision)||value.expected_revision<1)return fail(422);
  }else if(savedSearchList||savedSearchItem){
   if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==(savedSearchItem?4:3)||
      Object.keys(value).some(key=>!['name','criteria','frequency',...(savedSearchItem?['expected_revision']:[])].includes(key))||
      typeof value.name!=='string'||!value.name.trim()||value.name.length>80||!searchCriteria(value.criteria)||
      !alertFrequencies.has(String(value.frequency))||savedSearchItem&&(!Number.isSafeInteger(value.expected_revision)||value.expected_revision<1))return fail(422);
  }else if(path[2]==='application'){
   const keys=Object.keys(value??{}),direct=keys.includes('direct_contact'),extended=keys.includes('document_selection')||keys.includes('expected_profile_revision'),sealed=keys.includes('draft_reference')||keys.includes('expected_draft_revision'),screening=keys.includes('screening_answers');
   if(keys.includes('applicant')){if(!validApplicantWrite(value,draft))return fail(422);}
   else if(draft){if(!value||typeof value!=='object'||Array.isArray(value)||keys.length!==(screening?6:5)||keys.some(key=>!['expected_revision','expected_job_revision','profile_ref','expected_profile_revision','document_selection','screening_answers'].includes(key))||value.expected_revision!==null&&(!Number.isInteger(value.expected_revision)||value.expected_revision<1)||typeof value.expected_job_revision!=='string'||value.expected_job_revision.length<10||value.expected_job_revision.length>60||typeof value.profile_ref!=='string'||!/^CND_[A-Za-z0-9_-]{1,60}$/.test(value.profile_ref)||typeof value.expected_profile_revision!=='string'||value.expected_profile_revision.length<10||value.expected_profile_revision.length>60||!validDocumentSelection(value.document_selection)||screening&&!validScreeningAnswers(value.screening_answers))return fail(422);}
   else if(!value||typeof value!=='object'||Array.isArray(value)||direct&&!validContact(value.direct_contact)||keys.length!==(extended?(sealed?8:6):4)+(screening?1:0)+(direct?1:0)||keys.some(key=>!['profile_ref','expected_job_revision','idempotency_key','confirmed','direct_contact',...(extended?['expected_profile_revision','document_selection']:[]),...(sealed?['draft_reference','expected_draft_revision']:[]),'screening_answers'].includes(key))||typeof value.profile_ref!=='string'||!/^CND_[A-Za-z0-9_-]{1,60}$/.test(value.profile_ref)||typeof value.expected_job_revision!=='string'||value.expected_job_revision.length<10||value.expected_job_revision.length>60||typeof value.idempotency_key!=='string'||!/^[A-Za-z0-9_-]{8,100}$/.test(value.idempotency_key)||value.confirmed!==true||extended&&(typeof value.expected_profile_revision!=='string'||value.expected_profile_revision.length<10||value.expected_profile_revision.length>60||!validDocumentSelection(value.document_selection))||sealed&&(!extended||typeof value.draft_reference!=='string'||!draftRef.test(value.draft_reference)||!Number.isInteger(value.expected_draft_revision)||value.expected_draft_revision<1)||screening&&!validScreeningAnswers(value.screening_answers))return fail(422);
  }else if(path[0]==='delivery-channel'){if(!value||Object.keys(value).length!==1||!['whatsapp','email'].includes(value.channel))return fail(422);}else if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.enabled!=='boolean'||Object.keys(value).some(k=>!['enabled',...(path[0]==='jobs'?['action']:[])].includes(k))||path[0]==='jobs'&&!['save','follow'].includes(value.action))return fail(422);}catch{return fail(422);}
 }
 try{
  const base=new URL(process.env.SHIDA_API_BASE_URL??'https://api.nihiloba.com');
  if(base.protocol!=='https:'||base.username||base.password)return fail(503);
  const url=new URL(`/api/dashboard/employment/job-search/${path.map(encodeURIComponent).join('/')}`,base.origin);url.search=query.toString();
  const response=await fetch(url,{method,body,cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(12000),headers:{Cookie:`shida_dashboard_session=${token}`,Accept:'application/json',...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{})}});
  if(response.status===401&&!profileSuggestions&&!tracker)await clearEmploymentToken();
  if(!response.ok)return fail(response.status>=400&&response.status<600?response.status:502);
  const result=await response.json();
  if(tracker){
   if(!Array.isArray(result?.records)||result.records.length>100||!result.records.every((item:unknown)=>validExternal(item,true)))return fail(502);
   return Response.json({records:result.records},{headers:PRIVATE_HEADERS});
  }
  if(profileSuggestions){
   const fields=result?.suggestions;
   if(fields===null)return Response.json({suggestions:null},{headers:PRIVATE_HEADERS});
   if(!fields||typeof fields.city!=='string'||!fields.city.trim()||fields.city.length>80)return fail(502);
   const cv=fields.cv_choice==='1'&&typeof fields.cv_asset_ref==='string'&&/^AST_[A-Za-z0-9_-]{1,76}$/.test(fields.cv_asset_ref);
   return Response.json({suggestions:{city:fields.city,...(cv?{cv_choice:'1',cv_asset_ref:fields.cv_asset_ref,
    ...(typeof fields.cv_filename==='string'&&fields.cv_filename.length<=255?{cv_filename:fields.cv_filename}:{})}:{})}},{headers:PRIVATE_HEADERS});
  }
  if(privacy){
   if(!result||!Array.isArray(result.profiles)||!Array.isArray(result.blocked_organizations)||result.profiles.length>10||result.blocked_organizations.length>100)return fail(502);
   const profiles=result.profiles.map(privacyProfileView);
   if(profiles.some((item:unknown)=>item===null))return fail(502);
   return Response.json({profiles,blocked_organizations:result.blocked_organizations.filter((item:unknown)=>item&&typeof item==='object'&&!Array.isArray(item)&&typeof (item as {reference?:unknown}).reference==='string'&&/^BUS_[A-Za-z0-9_-]{1,70}$/.test((item as {reference:string}).reference)&&typeof (item as {name?:unknown}).name==='string').map((item:{reference:string;name:string})=>({reference:item.reference,name:item.name}))},{headers:PRIVATE_HEADERS});
  }
  if(privacyProfile){const profile=privacyProfileView(result?.profile);return profile?Response.json({profile},{headers:PRIVATE_HEADERS}):fail(502)}
  if(draft){
   if(!result||typeof result!=='object'||!('draft' in result)||result.draft!==null&&(!result.draft||typeof result.draft.reference!=='string'||!draftRef.test(result.draft.reference)||!Number.isInteger(result.draft.revision)||typeof result.draft.job_revision!=='string'||('applicant' in result.draft?(!validApplicant(result.draft.applicant)||result.draft.profile_ref!==null||result.draft.expected_profile_revision!==null||!applicantDocuments(result.draft.document_selection)):(typeof result.draft.profile_ref!=='string'||typeof result.draft.expected_profile_revision!=='string'||!validDocumentSelection(result.draft.document_selection)))||result.draft.screening_answers!==undefined&&!validScreeningAnswers(result.draft.screening_answers)))return fail(502);
   const saved=result.draft;
   return Response.json({draft:saved?{reference:saved.reference,revision:saved.revision,job_revision:saved.job_revision,...(saved.applicant?{applicant:{name:saved.applicant.name,city:saved.applicant.city}}:{}),profile_ref:saved.profile_ref,expected_profile_revision:saved.expected_profile_revision,document_selection:saved.document_selection,screening_answers:saved.screening_answers??{},...(typeof saved.updated_at==='string'?{updated_at:saved.updated_at}:{})}:null},{headers:PRIVATE_HEADERS});
  }
  if(method==='POST'&&path[2]==='application'){
   if(!result||typeof result!=='object'||!result.application||typeof result.application.reference!=='string'||!/^APP_[A-Za-z0-9_-]{1,96}$/.test(result.application.reference)||typeof result.application.status!=='string'||typeof result.replayed!=='boolean')return fail(502);
   return Response.json({application:{reference:result.application.reference,status:result.application.status},replayed:result.replayed},{headers:PRIVATE_HEADERS});
  }
  if(recommendations){
   if(!result||typeof result.has_profile!=='boolean'||!Array.isArray(result.recommendations)||result.recommendations.length>30||!result.recommendations.every((row:unknown)=>{
    if(!row||typeof row!=='object'||Array.isArray(row))return false;
    const item=row as Record<string,unknown>;
    return typeof item.reference==='string'&&/^JOB_[A-Za-z0-9_-]{1,96}$/.test(item.reference)&&typeof item.title==='string'&&item.title.length<=180&&
      (item.location==null||typeof item.location==='string'&&item.location.length<=180)&&Array.isArray(item.reason_codes)&&item.reason_codes.every(code=>['desired_title','skills','experience','category','city','preferred_area'].includes(String(code)));
   }))return fail(502);
   return Response.json({has_profile:result.has_profile,recommendations:result.recommendations.map((row:{reference:string;title:string;location?:string|null;reason_codes:string[]})=>({reference:row.reference,title:row.title,location:row.location??null,reason_codes:row.reason_codes}))},{headers:PRIVATE_HEADERS});
  }
  if(path[0]==='application-drafts'){
   if(!Array.isArray(result?.items)||result.items.length>20||result.page!==Number(query.get('page')||1)||typeof result.has_more!=='boolean'||(result.has_more&&result.items.length!==20))return fail(502);
   const seen=new Set<string>();
   const items=[];
   for(const row of result.items){
    if(typeof row?.reference!=='string'||!/^JOB_[A-Za-z0-9_-]{1,96}$/.test(row.reference)||seen.has(row.reference)||typeof row.title!=='string'||!row.title.trim()||row.title.length>180)return fail(502);
    seen.add(row.reference);items.push({reference:row.reference,title:row.title});
   }
   return Response.json({page:result.page,has_more:result.has_more,items},{headers:PRIVATE_HEADERS});
  }
  if(summary){
   const fields=['saved_offers','applications','followed_employers','interviews','unread_messages','drafts'] as const;
   const actions=['interview_confirmations','incomplete_applications'] as const;
   const count=(value:unknown)=>Number.isSafeInteger(value)&&Number(value)>=0;
   if(!result||typeof result!=='object'||!fields.every(key=>count(result[key]))||!result.to_do||typeof result.to_do!=='object'||!actions.every(key=>count(result.to_do[key])))return fail(502);
   return Response.json({
    ...Object.fromEntries(fields.map(key=>[key,result[key]])),
    to_do:Object.fromEntries(actions.map(key=>[key,result.to_do[key]])),
   },{headers:PRIVATE_HEADERS});
  }
  if(savedSearchList||savedSearchItem||savedSearchDelete){
   const project=(row:{reference:string;revision:number;name:string;criteria:Record<string,string|null>;frequency:string})=>({reference:row.reference,revision:row.revision,name:row.name,criteria:Object.fromEntries(searchFields.map(key=>[key,row.criteria[key]??null])),frequency:row.frequency});
   if(savedSearchDelete){if(result?.deleted!==true)return fail(502);return Response.json({deleted:true},{headers:PRIVATE_HEADERS});}
   if(method==='GET'){
    if(!Array.isArray(result?.searches)||result.searches.length>20||!result.searches.every(savedSearch))return fail(502);
    const options=(value:unknown)=>Array.isArray(value)&&value.length<=100&&value.every(row=>row&&typeof row==='object'&&typeof row.id==='string'&&row.id.length<=120&&typeof row.label==='string'&&row.label.length<=180);
    if(!options(result.categories)||!options(result.contracts))return fail(502);
    const projectOption=(row:{id:string;label:string})=>({id:row.id,label:row.label});
    return Response.json({searches:result.searches.map(project),categories:result.categories.map(projectOption),contracts:result.contracts.map(projectOption)},{headers:PRIVATE_HEADERS});
   }
   if(!savedSearch(result?.search))return fail(502);
   return Response.json({search:project(result.search)},{headers:PRIVATE_HEADERS});
  }
  if(method==='POST')return Response.json({email:result.email,phone:result.phone},{headers:PRIVATE_HEADERS});
  if(path[2]==='application'){
   if(!result||typeof result!=='object'||!result.job||result.job.reference!==path[1]||typeof result.job.title!=='string'||typeof result.job.revision!=='string'||!['open','closed'].includes(result.job.status)||!validScreeningQuestions(result.job.screening_questions??[])||!Array.isArray(result.profiles)||result.profiles.length>10||!result.profiles.every((p:unknown)=>typeof p==='object'&&p!==null&&typeof (p as {reference?:unknown}).reference==='string'&&/^CND_[A-Za-z0-9_-]{1,60}$/.test((p as {reference:string}).reference)&&typeof (p as {name?:unknown}).name==='string'&&((p as {revision?:unknown}).revision===undefined||typeof (p as {revision?:unknown}).revision==='string')&&((p as {documents?:unknown}).documents===undefined||typeof (p as {documents?:unknown}).documents==='object'))||result.application!==null&&(!result.application||typeof result.application.reference!=='string'||!/^APP_[A-Za-z0-9_-]{1,96}$/.test(result.application.reference)||typeof result.application.status!=='string'))return fail(502);
   const requirements=result.job.document_requirements;
   if(requirements!==undefined&&!validDocumentRequirements(requirements))return fail(502);
   return Response.json({...(validContact(result.contact_options)&&typeof result.job.employer==='string'&&result.job.employer.trim()?{contact_options:result.contact_options}:{}),job:{reference:result.job.reference,title:result.job.title,revision:result.job.revision,status:result.job.status,employer:typeof result.job.employer==='string'?result.job.employer:null,screening_questions:result.job.screening_questions??[],...(requirements===undefined?{}:{document_requirements:requirements})},profiles:result.profiles.map((p:{reference:string;name:string;revision?:string;documents?:{cv:boolean;cover_letter:boolean}})=>({reference:p.reference,name:p.name,revision:p.revision??null,documents:p.documents??{cv:false,cover_letter:false}})),application:result.application?{reference:result.application.reference,status:result.application.status}:null},{headers:PRIVATE_HEADERS});
  }
  return Response.json(overview||cards||method==='GET'&&path[0]==='saved'?await enrich(result,(query.get('language')||'fr') as 'en'|'fr'|'ln'|'sw',overview,token):result,{headers:PRIVATE_HEADERS});
 }catch{return fail(503);}
}
export const GET=handle;export const PUT=handle;export const DELETE=handle;export const POST=handle;

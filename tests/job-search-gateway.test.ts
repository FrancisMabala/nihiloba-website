import {beforeEach,afterEach,it,expect,vi} from 'vitest';
const token='synthetic_job_search_token_123456789',jar=new Map<string,string>();
vi.mock('next/headers',()=>({cookies:async()=>({get:(k:string)=>jar.has(k)?{value:jar.get(k)}:undefined,set:(k:string,v:string)=>jar.set(k,v)})}));
import {GET,PUT,DELETE,POST} from '../app/api/shida/personal/job-search/[[...path]]/route';
import {PERSONAL_SESSION_COOKIE,personalSessionBinding} from '../app/api/shida/employment/route-utils';
const upstream=vi.fn<typeof fetch>();
const context=(path:string[])=>({params:Promise.resolve({path})});
const request=(method='GET',body?:string,headers:Record<string,string>={},query='')=>new Request('https://nihiloba.com/api/shida/personal/job-search'+query,{method,body,headers:{Origin:'https://nihiloba.com','Content-Type':'application/json','X-Shida-Session':personalSessionBinding(token),...headers}});
beforeEach(()=>{jar.clear();jar.set(PERSONAL_SESSION_COOKIE,token);vi.stubGlobal('fetch',upstream);vi.stubEnv('SHIDA_API_BASE_URL','https://backend.test');upstream.mockReset().mockImplementation(async()=>Response.json({saved:true}));});
it('fetches only the contact fields through a deliberate same-origin Personal request',async()=>{
 const path=context(['jobs','JOB_contact','recruitment-contact']);
 expect((await GET(request(),path)).status).toBe(404);
 expect((await POST(request('POST',undefined,{Origin:'https://different.invalid'}),path)).status).toBe(403);
 expect((await POST(request('POST',undefined,{'X-Shida-Session':'stale'}),path)).status).toBe(401);
 expect(upstream).not.toHaveBeenCalled();
 upstream.mockResolvedValueOnce(Response.json({email:'apply@example.org',phone:null,private_route:'private@example.org'}));
 const response=await POST(request('POST'),path);
 expect(await response.json()).toEqual({email:'apply@example.org',phone:null});
 expect(response.headers.get('cache-control')).toContain('no-store');
});
it('binds professional Web application preflight and submission to one Personal session',async()=>{
 const path=context(['jobs','JOB_offer','application']);
 const body={profile_ref:'CND_owned',expected_job_revision:'revision-1',idempotency_key:'fixed-intent-123',confirmed:true};
 expect((await POST(request('POST',JSON.stringify(body),{Origin:'https://evil.invalid'}),path)).status).toBe(403);
 expect((await POST(request('POST',JSON.stringify({...body,owner_ref:'USR_other'})),path)).status).toBe(422);
 expect((await POST(request('POST',JSON.stringify({...body,confirmed:false})),path)).status).toBe(422);
 expect((await POST(request('POST',JSON.stringify({...body,profile_ref:'CND_../other'})),path)).status).toBe(422);
 expect(upstream).not.toHaveBeenCalled();
 upstream.mockResolvedValueOnce(Response.json({job:{reference:'JOB_offer',title:'Accountant',revision:'revision-1',status:'open'},profiles:[{reference:'CND_owned',name:'Candidate',private_phone:'hidden'}],application:null,secret:'hidden'}));
 const preflight=await GET(request('GET',undefined,{},'?language=fr'),path);
 expect(preflight.status).toBe(200);
 expect(await preflight.json()).toEqual({job:{reference:'JOB_offer',title:'Accountant',revision:'revision-1',status:'open',employer:null,screening_questions:[]},profiles:[{reference:'CND_owned',name:'Candidate',revision:null,documents:{cv:false,cover_letter:false}}],application:null});
 upstream.mockResolvedValueOnce(Response.json({application:{reference:'APP_one',status:'received',private_document:'hidden'},replayed:false,secret:'hidden'}));
 const result=await POST(request('POST',JSON.stringify(body),{},'?language=fr'),path);
 expect(result.status).toBe(200);
 expect(await result.json()).toEqual({application:{reference:'APP_one',status:'received'},replayed:false});
 expect(result.headers.get('Cache-Control')).toContain('no-store');
 expect(String(upstream.mock.calls[1][0])).toBe('https://backend.test/api/dashboard/employment/job-search/jobs/JOB_offer/application?language=fr');
 expect(upstream.mock.calls[1][1]).toMatchObject({method:'POST',redirect:'manual',cache:'no-store',body:JSON.stringify(body)});
});
it('forwards a pinned optional diploma through the real private draft and application gateway',async()=>{
 const draftPath=context(['jobs','JOB_offer','application','draft']),applyPath=context(['jobs','JOB_offer','application']);
 const selection={cv:{kind:'none'},cover_letter:{kind:'none'},diploma:{kind:'library',reference:'CLD_'+'a'.repeat(32),revision:4}};
 const base={expected_job_revision:'revision-1',profile_ref:'CND_owned',expected_profile_revision:'2026-12-09T00:00:00Z',document_selection:selection};
 const draftBody={expected_revision:null,...base};
 const saved={reference:'CAD_'+'b'.repeat(32),revision:1,job_revision:'revision-1',profile_ref:'CND_owned',expected_profile_revision:base.expected_profile_revision,document_selection:selection};
 upstream.mockResolvedValueOnce(Response.json({draft:{...saved,secret:'hidden'}}));
 const draft=await PUT(request('PUT',JSON.stringify(draftBody)),draftPath);
 expect(draft.status).toBe(200);expect(await draft.json()).toEqual({draft:{...saved,screening_answers:{}}});
 expect(upstream.mock.calls[0][1]).toMatchObject({method:'PUT',body:JSON.stringify(draftBody)});
 const applyBody={...base,idempotency_key:crypto.randomUUID(),confirmed:true,draft_reference:saved.reference,expected_draft_revision:1};
 upstream.mockResolvedValueOnce(Response.json({application:{reference:'APP_one',status:'received'},replayed:false}));
 expect((await POST(request('POST',JSON.stringify(applyBody)),applyPath)).status).toBe(200);
 expect(upstream.mock.calls[1][1]).toMatchObject({method:'POST',body:JSON.stringify(applyBody)});
 upstream.mockResolvedValueOnce(Response.json({draft:saved}));
 expect((await GET(request(),draftPath)).status).toBe(200);
 const legacySelection={cv:{kind:'none'},cover_letter:{kind:'none'}};
 const legacyDraft={...draftBody,document_selection:legacySelection};
 upstream.mockResolvedValueOnce(Response.json({draft:{...saved,document_selection:legacySelection}}));
 expect((await PUT(request('PUT',JSON.stringify(legacyDraft)),draftPath)).status).toBe(200);
 expect((await PUT(request('PUT',JSON.stringify({...draftBody,document_selection:{...selection,diploma:{kind:'profile'}}})),draftPath)).status).toBe(422);
 expect((await PUT(request('PUT',JSON.stringify({...draftBody,document_selection:{...selection,unclassified:{kind:'none'}}})),draftPath)).status).toBe(422);
 expect(upstream).toHaveBeenCalledTimes(4);
});
it('projects recognized document rules and accepts library-only selections through the protected gateway',async()=>{
 const applyPath=context(['jobs','JOB_offer','application']);
 const job={reference:'JOB_offer',title:'Accountant',revision:'revision-1',status:'open'};
 upstream.mockResolvedValueOnce(Response.json({job:{...job,document_requirements:{certificate:'required',other:'optional'}},profiles:[],application:null}));
 const result=await GET(request(),applyPath);
 expect(result.status).toBe(200);
 expect((await result.json()).job.document_requirements).toEqual({certificate:'required',other:'optional'});
 upstream.mockResolvedValueOnce(Response.json({job:{...job,document_requirements:{unknown:'required'}},profiles:[],application:null}));
 expect((await GET(request(),applyPath)).status).toBe(502);
 const document_selection={cv:{kind:'none'},cover_letter:{kind:'none'},
  certificate:{kind:'library',reference:'CLD_'+'a'.repeat(32),revision:2},other:{kind:'none'}};
 const body={profile_ref:'CND_owned',expected_job_revision:'revision-1',idempotency_key:'fixed-intent-123',confirmed:true,
  expected_profile_revision:'2026-12-09T00:00:00Z',document_selection};
 upstream.mockResolvedValueOnce(Response.json({application:{reference:'APP_one',status:'received'},replayed:false}));
 expect((await POST(request('POST',JSON.stringify(body)),applyPath)).status).toBe(200);
 expect(upstream.mock.calls.at(-1)?.[1]?.body).toBe(JSON.stringify(body));
 expect((await POST(request('POST',JSON.stringify({...body,document_selection:{...document_selection,certificate:{kind:'profile'}}})),applyPath)).status).toBe(422);
});
it('projects bounded screening questions and forwards typed answers through the private gateway',async()=>{
 const draftPath=context(['jobs','JOB_offer','application','draft']),applyPath=context(['jobs','JOB_offer','application']);
 const questions=[{key:'available',type:'yes_no',prompt:'Available?',required:true},{key:'languages',type:'multiple_choice',prompt:'Languages',required:false,options:[{key:'fr',label:'French'},{key:'en',label:'English'}]}];
 upstream.mockResolvedValueOnce(Response.json({job:{reference:'JOB_offer',title:'Accountant',revision:'revision-1',status:'open',screening_questions:questions,private_key:'hidden'},profiles:[],application:null}));
 const preflight=await GET(request(),applyPath);
 expect(preflight.status).toBe(200);
 expect((await preflight.json()).job).toEqual({reference:'JOB_offer',title:'Accountant',revision:'revision-1',status:'open',employer:null,screening_questions:questions});
 const selection={cv:{kind:'none'},cover_letter:{kind:'none'}};
 const base={expected_job_revision:'revision-1',profile_ref:'CND_owned',expected_profile_revision:'2026-12-09T00:00:00Z',document_selection:selection,screening_answers:{available:false,languages:['fr','en']}};
 const saved={reference:'CAD_'+'b'.repeat(32),revision:1,job_revision:'revision-1',profile_ref:'CND_owned',expected_profile_revision:base.expected_profile_revision,document_selection:selection,screening_answers:base.screening_answers};
 upstream.mockResolvedValueOnce(Response.json({draft:saved}));
 expect((await PUT(request('PUT',JSON.stringify({expected_revision:null,...base})),draftPath)).status).toBe(200);
 upstream.mockResolvedValueOnce(Response.json({application:{reference:'APP_one',status:'received'},replayed:false}));
 const submission={...base,idempotency_key:crypto.randomUUID(),confirmed:true,draft_reference:saved.reference,expected_draft_revision:1};
 expect((await POST(request('POST',JSON.stringify(submission)),applyPath)).status).toBe(200);
 expect(JSON.parse(String(upstream.mock.calls[2][1]?.body)).screening_answers).toEqual(base.screening_answers);
 expect((await POST(request('POST',JSON.stringify({...submission,screening_answers:{other:{secret:true}}})),applyPath)).status).toBe(422);
 expect((await POST(request('POST',JSON.stringify({...submission,screening_answers:{other:'x'.repeat(1201)}})),applyPath)).status).toBe(422);
 expect(upstream).toHaveBeenCalledTimes(3);
});
it('allows the bounded UTF-8 size of eight maximal multilingual screening answers',async()=>{
 const answers=Object.fromEntries(Array.from({length:8},(_,index)=>[`answer_${index}`,'漢'.repeat(1200)]));
 const body=JSON.stringify({profile_ref:'CND_owned',expected_job_revision:'revision-1',idempotency_key:crypto.randomUUID(),confirmed:true,screening_answers:answers});
 expect(Buffer.byteLength(body)).toBeGreaterThan(16384);
 upstream.mockResolvedValueOnce(Response.json({application:{reference:'APP_one',status:'received'},replayed:false}));
 expect((await POST(request('POST',body),context(['jobs','JOB_offer','application']))).status).toBe(200);
 expect(upstream.mock.calls[0][1]?.body).toBe(body);
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it('binds reads and writes to the current account and exact origin',async()=>{
 expect((await GET(request('GET',undefined,{'X-Shida-Session':'old-account'}),context(['saved']))).status).toBe(401);
 expect((await PUT(request('PUT','{"action":"save","enabled":true}',{Origin:'https://evil.invalid'}),context(['jobs','JOB_test']))).status).toBe(403);
 expect(upstream).not.toHaveBeenCalled();
 const response=await PUT(request('PUT','{"action":"save","enabled":true}'),context(['jobs','JOB_test']));
 expect(response.status).toBe(200);expect(response.headers.get('Cache-Control')).toContain('private, no-store');
 expect(String(upstream.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/employment/job-search/jobs/JOB_test');
 expect(upstream.mock.calls[0][1]).toMatchObject({redirect:'manual',cache:'no-store',method:'PUT'});
});
it('does not forward owner, employer, credential or unknown command injection',async()=>{
 for(const body of ['{"action":"follow","enabled":true,"account_id":4}','{"action":"follow","enabled":true,"employer":"BUS_other"}','{"action":"apply","enabled":true}','{"action":"save","enabled":"yes"}'])expect((await PUT(request('PUT',body),context(['jobs','JOB_test']))).status).toBe(422);
 expect((await GET(request('GET',undefined,{},'?owner=other'),context(['following']))).status).toBe(404);
 expect((await GET(request('GET',undefined,{},'?language=fr&language=en'),context(['following']))).status).toBe(404);
 expect((await PUT(request('PUT','{}'),context(['jobs','..','admin']))).status).toBe(404);
 expect(upstream).not.toHaveBeenCalled();
});
it('allows only bounded paging, the exact opaque removal, and explicit opt-in',async()=>{
 expect((await GET(request('GET',undefined,{},'?language=sw&page=2'),context(['following']))).status).toBe(200);
 expect(String(upstream.mock.calls[0][0])).toContain('following?language=sw&page=2');
 const ref='REL_'+'a'.repeat(64);
 expect((await DELETE(request('DELETE'),context(['relations',ref]))).status).toBe(200);
 expect((await PUT(request('PUT','{"enabled":true}'),context(['relations',ref,'notifications']))).status).toBe(200);
 expect((await DELETE(request('DELETE'),context(['relations','123']))).status).toBe(404);
 expect((await GET(request('GET',undefined,{},'?page=10001'),context(['saved']))).status).toBe(404);
});
it('bounds request bodies and keeps backend errors private',async()=>{
 expect((await PUT(request('PUT','x'.repeat(2049)),context(['alerts']))).status).toBe(413);
 upstream.mockResolvedValueOnce(Response.json({detail:'private history'},{status:409}));
 const response=await PUT(request('PUT','{"action":"save","enabled":true}'),context(['jobs','JOB_test']));
 expect(response.status).toBe(409);expect(await response.text()).not.toContain('private history');
});
it('binds candidate privacy choices and organisation unblock to an exact Personal session',async()=>{
 const profile=context(['privacy','profiles','CND_owned']);
 const choice={expected_version:'2026-12-09T10:00:00+00:00',show_availability:false,allow_invitations:true};
 const saved={reference:'CND_owned',type:'professional',version:'2026-12-09T10:01:00+00:00',visibility:'open_to_work',discovery_enabled:true,show_availability:false,allow_invitations:true,recruiter_preview:{name:'Synthetic candidate',city:'Kinshasa',desired_titles:['Accountant'],skills:['Excel',{private_id:2}],presentation:'Accounting',photo:{private_asset:'hidden'},profile_image_url:'private_url',private_phone:'hidden'}};
 expect((await PUT(request('PUT',JSON.stringify({...choice,owner_ref:'USR_other'})),profile)).status).toBe(422);
 expect((await PUT(request('PUT',JSON.stringify(choice),{'X-Shida-Session':'stale'}),profile)).status).toBe(401);
 expect(upstream).not.toHaveBeenCalled();
 upstream.mockResolvedValueOnce(Response.json({profiles:[saved],blocked_organizations:[{reference:'BUS_owned',name:'Employer',private_email:'hidden'}],owner_id:7}));
 const overview=await GET(request('GET',undefined,{},'?language=sw'),context(['privacy']));
 expect(overview.status).toBe(200);
 const projection=await overview.json();
 expect(projection.profiles[0].recruiter_preview).toMatchObject({photo:true,skills:['Excel'],presentation:'Accounting'});
 expect(JSON.stringify(projection)).not.toContain('private_');
 upstream.mockResolvedValueOnce(Response.json({profile:saved,owner_id:7}));
 expect((await PUT(request('PUT',JSON.stringify(choice),{},'?language=sw'),profile)).status).toBe(200);
 expect(String(upstream.mock.calls[1][0])).toBe('https://backend.test/api/dashboard/employment/job-search/privacy/profiles/CND_owned?language=sw');
 expect(JSON.parse(String(upstream.mock.calls[1][1]?.body))).toEqual(choice);
 expect((await DELETE(request('DELETE'),context(['privacy','organizations','BUS_owned']))).status).toBe(200);
 expect((await DELETE(request('DELETE'),context(['privacy','organizations','BUS_../other']))).status).toBe(404);
});

it('projects private recommendation and saved-search responses without leaking owner data',async()=>{
 const ref='ESS_'+'a'.repeat(32);
 upstream.mockResolvedValueOnce(Response.json({has_profile:true,recommendations:[{reference:'JOB_one',title:'Accountant',location:'Kinshasa',reason_codes:['skills'],private_score:98}],account_id:17}));
 const recommended=await GET(request('GET',undefined,{},'?language=fr'),context(['recommendations']));
 expect(await recommended.json()).toEqual({has_profile:true,recommendations:[{reference:'JOB_one',title:'Accountant',location:'Kinshasa',reason_codes:['skills']}]});
 upstream.mockResolvedValueOnce(Response.json({searches:[{reference:ref,revision:1,name:'Finance',criteria:{query:'accountant',city:null,area:null,commune:null,category:null,contract:null},frequency:'daily',owner_account_id:17}],categories:[{id:'finance',label:'Finance',private_rank:7}],contracts:[{id:'full_time',label:'Full time',internal_flag:true}],owner_account_id:17}));
 const searches=await GET(request('GET',undefined,{},'?language=fr'),context(['saved-searches']));
 const data=await searches.json();expect(data.searches[0].owner_account_id).toBeUndefined();
 expect(data.categories).toEqual([{id:'finance',label:'Finance'}]);
 expect(data.contracts).toEqual([{id:'full_time',label:'Full time'}]);
});
it('projects only bounded owner summary counts',async()=>{
 const summary={saved_offers:1,applications:2,followed_employers:3,interviews:4,unread_messages:5,drafts:6,to_do:{interview_confirmations:1,incomplete_applications:2}};
 upstream.mockResolvedValueOnce(Response.json({...summary,account_id:17,to_do:{...summary.to_do,private_note:'hidden'}}));
 const response=await GET(request('GET',undefined,{},'?language=fr'),context(['summary']));
 expect(response.status).toBe(200);expect(await response.json()).toEqual(summary);
 expect(response.headers.get('cache-control')).toContain('no-store');
 expect(String(upstream.mock.calls[0][0])).toBe('https://backend.test/api/dashboard/employment/job-search/summary?language=fr');
 expect((await GET(request('GET',undefined,{'X-Shida-Session':'stale'}),context(['summary']))).status).toBe(401);
 upstream.mockResolvedValueOnce(Response.json({...summary,unread_messages:-1}));
 expect((await GET(request('GET'),context(['summary']))).status).toBe(502);
});

it('rejects saved-search command injection and stale or malformed responses',async()=>{
 const ref='ESS_'+'a'.repeat(32),criteria={query:'accountant',city:null,area:null,commune:null,category:null,contract:null};
 const path=context(['saved-searches']);
 expect((await POST(request('POST',JSON.stringify({name:'Finance',criteria,frequency:'daily',owner_account_id:17})),path)).status).toBe(422);
 expect((await POST(request('POST',JSON.stringify({name:'Finance',criteria,frequency:'whatsapp'})),path)).status).toBe(422);
 expect((await POST(request('POST',JSON.stringify({name:'Finance',criteria,frequency:'daily'}),{Origin:'https://evil.invalid'}),path)).status).toBe(403);
 expect(upstream).not.toHaveBeenCalled();
 upstream.mockResolvedValueOnce(Response.json({search:{reference:ref,revision:1,name:'Finance',criteria,frequency:'daily',owner_account_id:17}}));
 const saved=await POST(request('POST',JSON.stringify({name:'Finance',criteria,frequency:'daily'})),path);
 expect((await saved.json()).search.owner_account_id).toBeUndefined();
 expect((await POST(request('POST',JSON.stringify({expected_revision:1,owner_account_id:17})),context(['saved-searches',ref,'delete']))).status).toBe(422);
 upstream.mockResolvedValueOnce(Response.json({deleted:false}));
 expect((await POST(request('POST',JSON.stringify({expected_revision:1})),context(['saved-searches',ref,'delete']))).status).toBe(502);
});

it('uses account totals and enriches only visible preview records with public data',async()=>{
 const pub=await import('../app/services/shida/public-client');
 const job=vi.spyOn(pub,'getJob').mockResolvedValue({location:{city:'Kinshasa'}} as Awaited<ReturnType<typeof pub.getJob>>);
 const employer=vi.spyOn(pub,'getJobEmployer').mockResolvedValue({profile_image:{url:'https://res.cloudinary.com/dbrxpvmzp/image/upload/org.png'}} as Awaited<ReturnType<typeof pub.getJobEmployer>>);
 try{
  for(const section of ['saved','following']){
   const items=Array.from({length:4},(_,i)=>({relation_ref:'rel'+i,reference:(section==='saved'?'JOB_':'ORGDIR_')+i,kind:section==='saved'?'job':'organization_directory',available:i!==1}));
   upstream.mockResolvedValueOnce(Response.json({total:12,items,page:1,has_more:true}));
   const r=await GET(request('GET',undefined,{},'?language=fr&preview=1'),context([section]));
   const data=await r.json();expect(data.total).toBe(12);expect(data.items).toHaveLength(3);
   expect(data.items[1]).toEqual(items[1]);expect(data.items[0]).toMatchObject(section==='saved'?{location:'Kinshasa'}:{logo:'https://res.cloudinary.com/dbrxpvmzp/image/upload/org.png'});
   expect(String(upstream.mock.calls.at(-1)?.[0])).toMatch(new RegExp(section+'\\?language=fr$'));
  }
  expect(job).toHaveBeenCalledTimes(2);expect(employer).toHaveBeenCalledTimes(2);
 }finally{job.mockRestore();employer.mockRestore();}
});

it('forwards only a channel choice for the current account, never a supplied address or an opt-in',async()=>{
 const route=context(['delivery-channel']);
 for(const body of [{channel:'email',address:'other@example.test'},{channel:'email',enabled:true},{channel:'sms'}]){
  expect((await PUT(request('PUT',JSON.stringify(body)),route)).status).toBe(422);
 }
 expect(upstream).not.toHaveBeenCalled();
 const dto={channel:'email',masked_email:'c***@example.test',email_state:'ready'};
 upstream.mockResolvedValueOnce(Response.json(dto));
 expect(await (await PUT(request('PUT',JSON.stringify({channel:'email'})),route)).json()).toEqual(dto);
 expect(String(upstream.mock.calls[0][0])).toMatch(/\/job-search\/delivery-channel$/);
 expect(upstream.mock.calls[0][1]?.body).toBe('{"channel":"email"}');
});

it('projects only resumable public job references and titles from private drafts',async()=>{
 const path=context(['application-drafts']);
 const get=()=>GET(request('GET',undefined,{},'?page=1&language=fr'),path);
 const item={reference:'JOB_safe',title:'Comptable',profile_ref:'private',screening_answers:{answer:'secret'}};
 upstream.mockResolvedValueOnce(Response.json({items:[item],page:1,has_more:false}));
 const response=await get();
 expect(response.status).toBe(200);
 expect(response.headers.get('cache-control')).toContain('no-store');
 expect(await response.json()).toEqual({items:[{reference:'JOB_safe',title:'Comptable'}],page:1,has_more:false});
 for(const rows of [[item,item],[{...item,reference:'../other'}],[{...item,title:null}]]){
  upstream.mockResolvedValueOnce(Response.json({items:rows,page:1,has_more:false}));
  expect((await get()).status).toBe(502);
 }
 expect((await GET(request('GET',undefined,{},'?page=0'),path)).status).toBe(404);
 expect((await POST(request('POST','{}'),path)).status).toBe(404);
 jar.clear();expect((await get()).status).toBe(401);
});

it('accepts only scoped channel grants and never returns a contact address in the chooser',async()=>{
 const path=context(['jobs','JOB_offer','application']);
 const body={profile_ref:'CND_owned',expected_job_revision:'revision-1',idempotency_key:'fixed-intent-123',confirmed:true};
 const consent={channels:['whatsapp','email'],revision:'a'.repeat(64)};
 for(const grant of [true,{...consent,channels:[]},{...consent,channels:['phone','phone']},{...consent,channels:['other']},{...consent,number:'hidden'},{...consent,revision:'bad'}]){
  expect((await POST(request('POST',JSON.stringify({...body,direct_contact:grant})),path)).status).toBe(422);
 }
 expect(upstream).not.toHaveBeenCalled();
 const job={reference:'JOB_offer',title:'Accountant',revision:'revision-1',status:'open',employer:'Kivu Services'};
 for(const value of [consent,{...consent,phone:'hidden'}]){
  upstream.mockResolvedValueOnce(Response.json({job,profiles:[],contact_options:value,application:null}));
  const projected=await (await GET(request(),path)).json();
  expect(projected.contact_options).toEqual(value===consent?consent:undefined);
  expect(JSON.stringify(projected)).not.toContain('hidden');
 }
 upstream.mockResolvedValueOnce(Response.json({application:{reference:'APP_test',status:'received'},replayed:false}));
 expect((await POST(request('POST',JSON.stringify({...body,direct_contact:consent})),path)).ok).toBe(true);
});
it('rejects a stale overview interview binding before fetching another account',async()=>{
 const {GET:interviews}=await import('../app/api/shida/employment/interviews/route');
 const endpoint='https://nihiloba.com/api/shida/employment/interviews?view=upcoming&offset=0';
 for(const value of ['stale','']){
  expect((await interviews(new Request(endpoint,{headers:{'X-Shida-Session':value}}))).status).toBe(401);
 }
 expect(upstream).not.toHaveBeenCalled();
 upstream.mockResolvedValueOnce(Response.json({interviews:[],has_more:false}));
 const response=await interviews(new Request(endpoint,{headers:{'X-Shida-Session':personalSessionBinding(token)}}));
 expect(response.status).toBe(200);
 expect(response.headers.get('cache-control')).toContain('no-store');
});
it('limits profile-free drafts to name, city and library documents and requires an explicit sealed submission',async()=>{
 const draft=context(['jobs','JOB_offer','application','draft']),apply=context(['jobs','JOB_offer','application']);
 const applicant={name:'Test User',city:'Kinshasa'};
 const document_selection={cv:{kind:'none'},cover_letter:{kind:'none'}};
 const base={applicant,document_selection,expected_job_revision:'revision-1'};
 const saved={applicant,document_selection,reference:'CAD_'+'a'.repeat(32),revision:1,profile_ref:null,expected_profile_revision:null,job_revision:'revision-1'};
 const submit={...base,idempotency_key:crypto.randomUUID(),confirmed:true,draft_reference:saved.reference,expected_draft_revision:1};
 for(const extra of [{applicant:{...applicant,phone:'private'}},{profile_ref:'CND_owned'},{expected_profile_revision:'revision-1'},{applicant:{...applicant,name:'  '}},{document_selection:{...document_selection,cv:{kind:'profile'}}}]){
  expect((await PUT(request('PUT',JSON.stringify({...base,expected_revision:null,...extra})),draft)).status).toBe(422);
 }
 for(const extra of [{confirmed:false},{draft_reference:undefined},{expected_draft_revision:0},{direct_contact:{}},{profile_ref:'CND_other'}]){
  expect((await POST(request('POST',JSON.stringify({...submit,...extra})),apply)).status).toBe(422);
 }
 expect(upstream).not.toHaveBeenCalled();
 upstream.mockResolvedValueOnce(Response.json({draft:{...saved,secret:'hidden'}}));
 const response=await PUT(request('PUT',JSON.stringify({...base,expected_revision:null})),draft);
 expect(await response.json()).toEqual({draft:{...saved,screening_answers:{}}});
 upstream.mockResolvedValueOnce(Response.json({application:{reference:'APP_one',status:'received'},replayed:false}));
 expect((await POST(request('POST',JSON.stringify(submit)),apply)).status).toBe(200);
 expect(upstream.mock.calls[1][1]).toMatchObject({body:JSON.stringify(submit)});
 upstream.mockResolvedValueOnce(Response.json({draft:{...saved,applicant:{...applicant,secret:'private'}}}));
 expect((await PUT(request('PUT',JSON.stringify({...base,expected_revision:null})),draft)).status).toBe(502);
});

it('projects only editable fields from a session-bound job application',async()=>{
 const route=context(['jobs','JOB_example','application','profile-suggestions']);
 expect((await PUT(request('PUT','{}'),route)).status).toBe(404);
 expect((await GET(request('GET',undefined,{'X-Shida-Session':'stale'}),route)).status).toBe(401);
 expect(upstream).not.toHaveBeenCalled();
 upstream.mockResolvedValueOnce(Response.json({suggestions:{city:'Goma',cv_asset_ref:'AST_cv',cv_filename:'CV',cv_choice:'1',screening_answers:{salary:'secret'},visibility:'public'}}));
 const response=await GET(request(),route);
 expect(response.headers.get('cache-control')).toContain('no-store');
 expect(await response.json()).toEqual({suggestions:{city:'Goma',cv_asset_ref:'AST_cv',cv_filename:'CV',cv_choice:'1'}});
});

it('does not expire a later session when profile suggestions return 401',async()=>{
 upstream.mockImplementationOnce(async()=>{
  jar.set(PERSONAL_SESSION_COOKIE,'new_session');
  return Response.json({},{status:401});
 });
 const result=await GET(request(),context(['jobs','JOB_example','application','profile-suggestions']));
 expect(result.status).toBe(401);
 expect(jar.get(PERSONAL_SESSION_COOKIE)).toBe('new_session');
});

it('bounds private manual entries and refuses extra fields in both directions',async()=>{
 const path=context(['external-records']),reference='EXT_'+'a'.repeat(32);
 const record={title:'Analyst',organization:'Demo',status:'submitted',job_url:null,notes:null,applied_on:'2026-01-02'};
 const write={reference,expected_revision:0,record};
 expect((await PUT(request('PUT',JSON.stringify({...write,owner:7})),path)).status).toBe(422);
 expect((await PUT(request('PUT',JSON.stringify(write),{'X-Shida-Session':'stale'}),path)).status).toBe(401);
 expect(upstream).not.toHaveBeenCalled();
 const row={...record,notes:"",reference,revision:1};
 upstream.mockResolvedValueOnce(Response.json({records:[row]}));
 expect(await (await PUT(request('PUT',JSON.stringify(write)),path)).json()).toEqual({records:[row]});
 upstream.mockResolvedValueOnce(Response.json({records:[{...row,owner:7}]}));
 expect((await GET(request(),path)).status).toBe(502);
});

it('does not expire a later session when external records return 401',async()=>{
 upstream.mockImplementationOnce(async()=>{
  jar.set(PERSONAL_SESSION_COOKIE,'new_session');
  return Response.json({},{status:401});
 });
 const result=await GET(request(),context(['external-records']));
 expect(result.status).toBe(401);
 expect(jar.get(PERSONAL_SESSION_COOKIE)).toBe('new_session');
});

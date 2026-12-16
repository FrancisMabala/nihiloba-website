import {test,expect,type Page} from '@playwright/test';
import {candidateDocumentCopy} from '../../app/lib/candidate-document-copy';
import {candidateLibraryCopy} from '../../app/lib/candidate-library-copy';

const now='2026-12-09T00:00:00Z';
async function fixture(page:Page,failRemoval=false){
 let document:{reference:string;kind:'cv'|'cover_letter';name:string;revision:number;is_default:boolean;updated_at:string;values:Record<string,unknown>;has_photo?:boolean;photo_jpeg?:string;photo_upload_enabled?:boolean;versions:{reference:string;revision:number;created_at:string;asset_ref:null}[]}|null=null;
 const actions:string[]=[];
 await page.route('**/api/**',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname.replace(/\/$/,'');
  if(path.endsWith('/personal/candidate-document-library')){
   if(request.method()==='GET')return route.fulfill({json:{entries:[],has_more:false}});
   return route.fulfill({json:{reference:'CLD_fixture',name:'CV SODEICO',category:'cv',revision:1,is_default:false,updated_at:now}});
  }
  if(path.endsWith('/personal/candidate-documents')){
   if(request.method()==='GET')return route.fulfill({json:{documents:document?[{reference:document.reference,kind:document.kind,name:document.name,revision:document.revision,is_default:document.is_default,updated_at:document.updated_at}]:[],has_more:false}});
   const body=request.postDataJSON();actions.push(body.action);
   if(body.action==='create')document={reference:'CDO_fixture',kind:body.kind,name:body.values.name,revision:1,is_default:false,updated_at:now,values:body.values,has_photo:false,photo_upload_enabled:true,versions:[]};
   else if(failRemoval&&body.action==='remove_photo')return route.fulfill({status:409,json:{}});
   else if(document&&['add_photo','remove_photo'].includes(body.action)){
    expect(body.expected_revision).toBe(document.revision);
    expect(body.reference).toBe(document.reference);
    document={...document,revision:document.revision+1,has_photo:body.action==='add_photo',photo_jpeg:body.values.jpeg};
   }
   else if(document&&body.action==='save'){document={...document,revision:document.revision+1,name:body.values.name,values:body.values};}
   else if(document&&body.action==='snapshot'){document={...document,versions:[{reference:'CDV_fixture',revision:document.revision,created_at:now,asset_ref:null}]};}
   return route.fulfill({json:document});
  }
  if(path.endsWith('/personal/candidate-documents/CDO_fixture'))return route.fulfill({json:document});
  if(path.endsWith('/personal/candidate-documents/CDO_fixture/pdf'))return route.fulfill({body:'%PDF-1.4\n%%EOF',headers:{'content-type':'application/pdf'}});
  if(path.endsWith('/employment/session'))return route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Synthetic candidate'}}});
  return route.fulfill({json:{}});
 });
 return actions;
}

for(const width of [320,390,1280])test(`candidate document editor and saved PDF actions fit ${width}px`,async({page})=>{
 const actions=await fixture(page);await page.setViewportSize({width,height:844});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await expect(page.getByRole('heading',{name:'Mes CV'})).toBeVisible();
 await page.getByRole('button',{name:'Créer un CV'}).click();
 await page.getByLabel('Nom du document').fill('CV SODEICO');
 await page.getByLabel('Votre nom').fill('Candidate Demo');
 await page.getByLabel('Poste visé').fill('Analyste comptable');
 await page.getByLabel('Présentation professionnelle').fill('Gestion et accueil');
 await page.getByRole('button',{name:'Enregistrer',exact:true}).click();
 await expect(page.getByRole('button',{name:'Enregistrer',exact:true})).toBeDisabled();
 await page.screenshot({path:`test-results/candidate-documents/content-${width}.png`,fullPage:true});
 if(width<700){await page.getByRole('navigation',{name:'Mes CV'}).getByRole('button',{name:'Aperçu',exact:true}).click();await expect(page.locator('.candidate-document-paper')).toBeVisible();}
 else await expect(page.locator('.candidate-document-paper')).toBeVisible();
 await expect(page.locator('.candidate-document-paper')).toContainText('Candidate Demo');
 await expect(page.locator('.candidate-document-paper .doc-print-heading')).toContainText('Analyste comptable');
 await expect(page.locator('.candidate-document-paper h4')).toHaveText('Profil');
 await page.locator('.doc-menu>summary').click();
 await expect(page.locator('.candidate-document-secondary-actions')).toBeInViewport({ratio:0.99});
 await page.getByRole('button',{name:'Enregistrer une version',exact:true}).first().click();
 await expect(page.locator('.candidate-document-secondary-actions')).toBeHidden();
 await expect(page.locator('.candidate-document-versions button')).toHaveCount(2);
 await page.getByRole('button',{name:'Télécharger le PDF'}).click();
 expect(actions).toEqual(['create','save','snapshot']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:`test-results/candidate-documents/editor-${width}.png`,fullPage:true});
});

test('cover letter drafts retain job-specific text at 375px',async({page})=>{
 const actions=await fixture(page);await page.setViewportSize({width:375,height:844});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.getByRole('button',{name:'Rédiger une lettre'}).click();
 await page.getByLabel('Votre nom').fill('Candidate Demo');
 await page.getByLabel('Organisation destinataire').fill('SODEICO');
 await page.getByLabel('Poste visé').fill('Analyste');
 await page.locator('input[type=date]').fill('2028-02-29');
 await page.getByLabel('Votre lettre').fill('Je souhaite contribuer à votre équipe.');
 await page.getByRole('button',{name:'Enregistrer',exact:true}).click();
 await page.getByRole('navigation',{name:'Mes CV'}).getByRole('button',{name:'Aperçu'}).click();
 await expect(page.locator('.candidate-document-paper')).toContainText(/2028-02-29\s*SODEICO\s*Analyste/);
 await expect(page.locator('.candidate-document-paper')).toContainText('Je souhaite contribuer à votre équipe.');
 expect(actions).toEqual(['create','save']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('older private documents remain reachable through paginated results',async({page})=>{
 const offsets:string[]=[];
 await page.route('**/api/**',route=>{
  const url=new URL(route.request().url());
  if(url.pathname.replace(/\/$/,'').endsWith('/personal/candidate-documents')){
   const offset=url.searchParams.get('offset')??'0';offsets.push(offset);
   const start=Number(offset),count=start===0?30:1;
   return route.fulfill({json:{documents:Array.from({length:count},(_,index)=>({reference:`CDO_${start+index}`,kind:'cv',name:`CV ${start+index}`,revision:1,is_default:false,updated_at:now})),has_more:start===0}});
  }
  return route.fulfill({json:{}});
 });
 await page.setViewportSize({width:320,height:844});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await expect(page.locator('.candidate-document-list>button')).toHaveCount(30);
 await page.getByRole('button',{name:'Afficher plus'}).click();
 await expect(page.locator('.candidate-document-list>button')).toHaveCount(31);
 expect(offsets).toEqual(['0','30']);
});

for(const locale of ['en','ln','sw'] as const)test(`document workspace fits ${locale} at 320px`,async({page})=>{
 await fixture(page);await page.setViewportSize({width:320,height:844});
 await page.goto(`${locale==='en'?'':'/'+locale}/shida/space?view=job-search&section=cvs`);
 await expect(page.getByRole('heading',{name:candidateDocumentCopy[locale].title})).toBeVisible();
 await expect(page.getByRole('button',{name:candidateDocumentCopy[locale].newCV})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

for(const width of [320,1280])test(`private candidate library fits and saves a frozen CV ${width}px`,async({page})=>{
 const actions=await fixture(page);await page.setViewportSize({width,height:844});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await expect(page.getByRole('heading',{name:candidateLibraryCopy.fr.title})).not.toBeVisible();
 await page.getByRole('button',{name:'Créer un CV'}).click();
 await page.locator('.doc-menu>summary').click();
 await expect(page.getByRole('button',{name:'Enregistrer une version',exact:true})).toBeDisabled();
 await page.keyboard.press('Escape');
 await page.getByLabel('Votre nom').fill('Candidate Demo');
 await page.getByRole('button',{name:'Enregistrer',exact:true}).click();
 await expect(page.getByText('Document enregistré',{exact:true})).toBeVisible();
 await page.locator('.doc-menu>summary').click();
 await expect(page.locator('.candidate-document-secondary-actions')).toBeInViewport({ratio:0.99});
 await page.getByRole('button',{name:'Enregistrer une version',exact:true}).first().click();
 await expect(page.locator('.candidate-document-secondary-actions')).toBeHidden();
 await page.getByRole('button',{name:candidateLibraryCopy.fr.generated}).click();
 await expect(page.getByText(candidateLibraryCopy.fr.saved,{exact:true})).toBeVisible();
 await page.goto('/fr/shida/space?view=job-search&section=documents');
 await expect(page.getByRole('heading',{name:candidateLibraryCopy.fr.title})).toBeVisible();
 expect(actions).toEqual(['create','save','snapshot']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:`test-results/candidate-documents/library-${width}.png`,fullPage:true});
});

test('private PDF library upload, preview, replacement and archive stay in the document workspace',async({page})=>{
 await page.setViewportSize({width:320,height:844});
 let entry:{reference:string;name:string;category:string;revision:number;is_default:boolean;updated_at:string}|null=null;
 const calls:string[]=[];
 await page.route('**/api/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname.replace(/\/$/,'');
  if(path.endsWith('/personal/candidate-document-library')){
   if(request.method()==='GET')return route.fulfill({json:{entries:entry?[entry]:[],has_more:false}});
   const body=request.postDataJSON();calls.push(body.action);
   if(body.action==='archive')entry=null;
   return route.fulfill({json:entry??{}});
  }
  if(path.endsWith('/personal/candidate-document-library/upload')){calls.push('upload');entry={reference:'CLD_fixture',name:'Autre document',category:'other',revision:1,is_default:false,updated_at:now};return route.fulfill({json:entry});}
  if(path.endsWith('/personal/candidate-document-library/CLD_fixture/replace')){calls.push('replace');entry={...entry!,revision:2};return route.fulfill({json:entry});}
  if(path.endsWith('/personal/candidate-document-library/CLD_fixture/pdf')){calls.push('preview');return route.fulfill({body:'%PDF-1.4\n%%EOF',headers:{'content-type':'application/pdf'}});}
  if(path.endsWith('/employment/session'))return route.fulfill({json:{binding:'a'.repeat(64),user:{display_name:'Synthetic candidate'}}});
  return route.fulfill({json:{}});
 });
 await page.goto('/fr/shida/space?view=job-search&section=documents');
 const library=page.locator('.candidate-library');
 await expect(library.getByText('Aucun fichier dans cette catégorie.')).toBeVisible();
 await library.locator('.candidate-library-upload input').setInputFiles({name:'cv.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')});
 await expect(library.getByText('Autre document')).toBeVisible();
 await library.getByRole('button',{name:'Aperçu'}).click();
 await expect(library.getByRole('link',{name:candidateLibraryCopy.fr.openPreview})).toBeVisible();
 await library.locator('.candidate-library-row-actions input').setInputFiles({name:'new.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')});
 await library.getByRole('button',{name:'Supprimer'}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Supprimer',exact:true}).click();
 await expect(library.getByText('Aucun fichier dans cette catégorie.')).toBeVisible();
 expect(calls).toEqual(['upload','preview','replace','archive']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('document autosave serializes edits and leaves conflict text intact',async({page})=>{
 await fixture(page);
 let release!:()=>void;
 const wait=new Promise<void>(resolve=>{release=resolve;});
 const revisions:number[]=[];
 await page.route('**/api/shida/personal/candidate-documents/**',async route=>{
  const request=route.request();
  if(request.method()==='POST'&&request.postDataJSON().action==='save'){
   revisions.push(request.postDataJSON().expected_revision);
   if(revisions.length===1)await wait;
   if(revisions.length===2)return route.fulfill({status:503,json:{}});
   if(revisions.length===4)return route.fulfill({status:409,json:{}});
  }
  await route.fallback();
 });
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.getByRole('button',{name:'Créer un CV'}).click();
 const name=page.getByLabel('Votre nom');
 await name.fill('Premier');
 await expect.poll(()=>revisions.length).toBe(1);
 await name.fill('Deuxième');
 release();
 await page.getByRole('button',{name:'Réessayer'}).click();
 await expect(page.getByText('Document enregistré',{exact:true})).toBeVisible();
 await expect(name).toHaveValue('Deuxième');
 await name.fill('Troisième');
 await expect(page.getByText(/Une autre version existe/)).toBeVisible();
 await expect(name).toHaveValue('Troisième');
 await expect(page.getByRole('button',{name:'Enregistrer',exact:true})).toBeDisabled();
 expect(revisions).toEqual([1,2,2,3]);
});
test('document prefill reviews only professional content and preserves edits across tabs',async({page})=>{
 await fixture(page);
 await page.route('**/api/shida/personal/candidate/**',route=>route.fulfill({json:{profiles:[
  {type:'occasional_work',archived:false,values:{description:'Other profile'}},
  {type:'professional',archived:false,values:{description:'Travail en équipe',phone:'PrivatePhone',photo:'PrivatePhoto',skills:['Service']}}
 ]}}));
 await page.setViewportSize({width:390,height:844});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.locator('.candidate-document-import input').click();
 await expect(page.locator('.candidate-document-import input')).toBeChecked();
 await expect(page.locator('.doc-import')).toContainText('Travail en équipe');
 await expect(page.locator('.doc-import')).not.toContainText(/Private|Other profile/);
 const request=page.waitForRequest(req=>req.method()==='POST'&&req.url().includes('candidate-documents'));
 await page.getByRole('button',{name:'Créer un CV'}).click();
 expect((await request).postData()).not.toMatch(/Private|Other profile/);
 const summary=page.getByLabel('Présentation professionnelle');
 await expect(summary).toHaveValue('Travail en équipe');
 await summary.selectText();await summary.press('Control+b');
 await expect(summary).toHaveValue('**Travail en équipe**');
 await summary.press('Control+z');await expect(summary).toHaveValue('Travail en équipe');
 await summary.press('Control+y');
 await page.getByRole('button',{name:'Modèles',exact:true}).click();
 await page.getByRole('button',{name:'Moderne',exact:true}).click();
 await page.screenshot({path:'test-results/candidate-documents/templates-390.png',fullPage:true});
 await page.locator('.candidate-document-mobile-tabs').getByRole('button',{name:'Aperçu',exact:true}).click();
 await expect(page.locator('.candidate-document-paper strong')).toContainText('Travail en équipe');
 await expect(page.locator('.candidate-document-paper')).not.toContainText('Curriculum vitae');
 await page.getByRole('button',{name:'Contenu',exact:true}).click();
 await expect(summary).toHaveValue('**Travail en équipe**');
});

test('a late PDF cannot download after leaving the document workspace',async({page})=>{
 await fixture(page);
 let release!:()=>void;
 const wait=new Promise<void>(resolve=>{release=resolve;});
 let started=false,finished=false;
 await page.route('**/candidate-documents/CDO_fixture/pdf?*',async route=>{
  started=true;await wait;
  await route.fulfill({body:'%PDF-1.4\n%%EOF',headers:{'content-type':'application/pdf'}}).catch(()=>{});
  finished=true;
 });
 const downloads:string[]=[];
 page.on('download',download=>downloads.push(download.suggestedFilename()));
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.getByRole('button',{name:'Créer un CV'}).click();
 await page.getByRole('button',{name:'Télécharger le PDF'}).click();
 await expect.poll(()=>started).toBe(true);
 await page.getByRole('button',{name:'Candidatures',exact:true}).click();
 await expect(page.locator('.candidate-document-editor')).toHaveCount(0);
 release();await expect.poll(()=>finished).toBe(true);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
 expect(downloads).toEqual([]);
});

test('a late profile import cannot sign out the next workspace',async({page})=>{
 await fixture(page);
 let release!:()=>void;
 const wait=new Promise<void>(resolve=>{release=resolve;});
 let started=false,finished=false;
 await page.route('**/api/shida/personal/candidate/**',async route=>{
  started=true;await wait;
  await route.fulfill({status:401,json:{}}).catch(()=>{});
  finished=true;
 });
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.locator('.candidate-document-import input').click();
 await expect.poll(()=>started).toBe(true);
 await page.getByRole('button',{name:'Candidatures',exact:true}).click();
 await expect(page.locator('.candidate-document-workspace')).toHaveCount(0);
 release();await expect.poll(()=>finished).toBe(true);
 await expect(page.getByRole('button',{name:'Candidatures',exact:true})).toBeVisible();
 await expect(page).toHaveURL(/section=applications/);
});

for(const width of [390,1440])test('print preview templates keep the CV identity and sidebar at '+width,async({page},info)=>{
 await fixture(page);
 await page.setViewportSize({width,height:900});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.getByRole('button',{name:'Créer un CV'}).click();
 await page.getByLabel('Votre nom').fill('Amina Lualaba Mwanza');
 await page.getByLabel('Poste visé').fill('Analyste comptable');
 await page.getByLabel('Ville',{exact:true}).fill('Kinshasa');
 await page.getByLabel('Présentation professionnelle').fill('**Organisation** et coopération pour les équipes.');
 await page.locator('summary').filter({hasText:'Compétences'}).click();
 await page.locator('details[open]').filter({hasText:'Compétences'}).getByRole('button',{name:'+ Ajouter',exact:true}).click();
 await page.getByLabel('Compétences 1',{exact:true}).fill('Analyse des données');
 const tabs=page.locator('.candidate-document-mobile-tabs');
 const paper=page.locator('.candidate-document-paper');
 for(const [label,key] of [['Moderne','modern'],['Élégant','elegant'],['Classique','classic']]){
  await tabs.getByRole('button',{name:'Modèles',exact:true}).click();
  await page.locator('.doc-styles').getByRole('button',{name:label,exact:true}).click();
  if(width<700)await tabs.getByRole('button',{name:'Aperçu',exact:true}).click();
  await expect(paper).toHaveAttribute('data-template',key);
  await expect(paper.locator('.doc-print-heading')).toContainText('Analyste comptable');
  await expect(paper.locator('strong')).toHaveText('Organisation');
  await expect(paper).toContainText('Analyse des données');
  await expect(paper.locator('li')).toHaveCount(key==='modern'?1:0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await paper.screenshot({path:info.outputPath(key+'.png')});
 }
});

for(const [language,heading,present] of [['fr','Compétences','Aujourd’hui'],['en','Skills','Present'],['sw','Ujuzi','Sasa'],['ln','Makoki','Sikoyo']]){
 test('saved print language and light ink '+language,async({page},info)=>{
  const actions=await fixture(page);
  const doc={reference:'CDO_fixture',kind:'cv',name:'Private file name',revision:2,is_default:false,updated_at:now,versions:[],
   values:{locale:language,template:'modern',color:'#FFFFFF',personal_name:'Amina',skills:['Analyse'],
    experience_entries:[{title:'Analyste',start_date:'2025',current:true}]}};
  await page.route('**/api/shida/personal/candidate-documents**',route=>{
   if(route.request().method()!=='GET')return route.fallback();
   return route.fulfill({json:new URL(route.request().url()).pathname.includes('CDO_fixture')?doc:{documents:[doc],has_more:false}});
  });
  const width=language==='sw'||language==='ln'?390:1440;
  await page.setViewportSize({width,height:900});
  await page.goto('/fr/shida/space?view=job-search&section=cvs');
  await page.getByRole('button',{name:/Private file name/}).click();
  if(width<700)await page.locator('.candidate-document-mobile-tabs').getByRole('button',{name:'Aperçu',exact:true}).click();
  const paper=page.locator('.candidate-document-paper');
  await expect(paper).toHaveAttribute('lang',language);
  await expect(paper).toContainText(present);
  await expect(paper).not.toContainText(doc.name);
  await expect(paper.getByRole('heading',{name:heading,exact:true})).toHaveCSS('color','rgb(104, 104, 104)');
  await expect(paper.locator('h3')).toHaveCSS('color','rgb(104, 104, 104)');
  expect(actions).toEqual([]);
  await paper.screenshot({path:info.outputPath(language+'.png')});
 });
}

for(const width of [390,1440])test('long letter pages preserve text and clamp after edits '+width,async({page},info)=>{
 await fixture(page);
 await page.setViewportSize({width,height:900});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.getByRole('button',{name:'Rédiger une lettre'}).click();
 const body=page.getByLabel('Votre lettre');
 const tabs=page.locator('.candidate-document-mobile-tabs');
 await body.fill(Array.from({length:75},(_,n)=>'Ligne '+n+' – Expérience en coordination et suivi de projets.').join('\n')+'\n**FIN**');
 if(width<700)await tabs.getByRole('button',{name:'Aperçu',exact:true}).click();
 const paper=page.locator('.candidate-document-paper');
 const next=page.getByRole('button',{name:'Page suivante',exact:true});
 const previous=page.getByRole('button',{name:'Page précédente',exact:true});
 await expect(next).toBeEnabled();
 await expect(page.locator('.doc-page-controls output')).toHaveText('1 / 3');
 const size=await paper.boundingBox();
 expect(size!.height/size!.width).toBeCloseTo(297/210,2);
 await expect(paper.locator('strong')).not.toBeInViewport();
 for(let i=0;i<20&&await next.isEnabled();i++)await next.click();
 await expect(next).toBeDisabled();
 await expect(paper.locator('strong')).toBeInViewport();
 await expect(paper.getByText(/^Ligne 70 –/)).not.toBeInViewport();
 await expect(paper.getByText(/^Ligne 71 –/)).toBeInViewport();
 await paper.screenshot({path:info.outputPath('last.png')});
 const zoom=page.getByRole('button',{name:'Agrandir',exact:true});
 await zoom.click();
 await zoom.press('Tab');
 await expect(page.locator('.doc-page-window')).toBeFocused();
 await expect(page.locator('.doc-page-controls output')).toHaveText('3 / 3');
 await expect(paper.locator('strong')).toBeInViewport();
 await zoom.click();
 await previous.click();
 await expect(next).toBeEnabled();
 if(width<700)await tabs.getByRole('button',{name:'Contenu',exact:true}).click();
 await body.fill('Une seule page.');
 if(width<700)await tabs.getByRole('button',{name:'Aperçu',exact:true}).click();
 await expect(next).toHaveCount(0);
 await expect(paper).toContainText('Une seule page.');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

for(const template of ['classic','modern','elegant'])test('ten CV entries paginate without repeating short sidebar '+template,async({page},info)=>{
 const actions=await fixture(page);
 const doc={reference:'CDO_fixture',kind:'cv',name:'Synthetic long CV',revision:2,is_default:false,updated_at:now,versions:[],
  values:{locale:'fr',template,color:'#164536',personal_name:'Amina',skills:['Analyse'],
   experience_entries:Array.from({length:10},(_,i)=>({title:'Emploi '+i,organization:'Coopérative',start_date:'2025',
    description:'**Équipe** et organisation des projets. '.repeat(14)+'Repère '+i}))}};
 await page.route('**/api/shida/personal/candidate-documents**',route=>{
  if(route.request().method()!=='GET')return route.fallback();
  return route.fulfill({json:new URL(route.request().url()).pathname.includes('CDO_fixture')?doc:{documents:[doc],has_more:false}});
 });
 await page.setViewportSize({width:1440,height:1000});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.getByRole('button',{name:/Synthetic long CV/}).click();
 const paper=page.locator('.candidate-document-paper');
 const next=page.getByRole('button',{name:'Page suivante',exact:true});
 await expect(next).toBeEnabled();
 await page.evaluate(()=>document.fonts.ready);
 expect(await page.evaluate(()=>document.fonts.check('14px CandidatePrint')&&document.fonts.check('bold 14px CandidateVera'))).toBe(true);
 const seen=new Set<string>();
 for(let i=0;i<20;i++){
  const titles=await paper.locator('p').evaluateAll(nodes=>nodes.filter(node=>{
   const rect=node.getBoundingClientRect(),track=node.closest('.doc-columns>div')!.getBoundingClientRect();
   return rect.left>=track.left-1&&rect.left<track.right&&node.textContent?.startsWith('Emploi ');
  }).map(node=>node.textContent!));
  for(const title of titles){expect(seen.has(title)).toBe(false);seen.add(title);}
  if(template==='modern')await expect(paper.locator('.doc-columns>div').last()).toHaveCSS('visibility',i?'hidden':'visible');
  if(!await next.isEnabled())break;
  await next.click();
 }
 expect(seen.size).toBe(10);
 await expect(page.locator('.doc-page-controls output')).toHaveText(template==='modern'?'3 / 3':'2 / 2');
 await expect(next).toBeDisabled();
 await paper.screenshot({path:info.outputPath('end-'+template+'.png')});
 await page.setViewportSize({width:390,height:900});
 await page.locator('.candidate-document-mobile-tabs').getByRole('button',{name:'Aperçu',exact:true}).click();
 await expect(next).toBeDisabled();
 await page.getByRole('button',{name:'Page précédente'}).click();
 await expect(next).toBeEnabled();
 expect(actions).toEqual([]);
});

for(const width of [390,1440])test('pasting into CV respects immediate cursor movement '+width,async({page})=>{
 await fixture(page);
 await page.setViewportSize({width,height:900});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.getByRole('button',{name:'Créer un CV'}).click();
 const field=page.getByLabel('Présentation professionnelle');
 await field.fill('Mission');
 const result=await field.evaluate(async node=>{
  const input=node as HTMLTextAreaElement;
  input.setSelectionRange(1,4);
  const data=new DataTransfer();
  data.setData('text/plain','RH');
  input.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
  await Promise.resolve();
  const afterPaste=input.selectionStart;
  input.setSelectionRange(1,1);
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  return [input.value,afterPaste,input.selectionStart,input.selectionEnd];
 });
 expect(result).toEqual(['MRHion',3,1,1]);
});

for(const width of [390,1280])test('optional document photo stays separate from text at '+width,async({page})=>{
 const actions=await fixture(page);
 await page.setViewportSize({width,height:844});
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.getByRole('button',{name:'Créer un CV'}).click();
 const image=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=400;canvas.height=450;
  return canvas.toDataURL('image/png').split(',')[1];
 });
 const tools=page.locator('.document-photo-tools');
 await expect(tools.getByText('Ajouter une photo')).toBeVisible();
 for(let i=0;i<2;i++){
  await tools.locator('input').setInputFiles({name:'demo.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
  await expect(tools.getByText('Changer la photo')).toBeEnabled();
  await expect(tools.locator('img')).toHaveAttribute('src',/^data:image\/jpeg;base64,/);
  await expect(page.locator('.document-photo-print')).toHaveCount(1);
 }
 await tools.getByText('Retirer la photo').click();
 await page.locator('dialog[open]').getByRole('button',{name:'Retirer la photo'}).click();
 await expect(tools.locator('img')).toHaveCount(0);
 expect(actions).toEqual(['create','add_photo','add_photo','remove_photo']);
});

test('a stale removal keeps the dialog and existing photo',async({page})=>{
 await fixture(page,true);
 await page.goto('/fr/shida/space?view=job-search&section=cvs');
 await page.getByRole('button',{name:'Créer un CV'}).click();
 const image=await page.evaluate(()=>document.createElement('canvas').toDataURL('image/png').split(',')[1]);
 const tools=page.locator('.document-photo-tools');
 await tools.locator('input').setInputFiles({name:'demo.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
 await tools.getByText('Retirer la photo').click();
 const dialog=page.locator('dialog[open]');
 await dialog.getByRole('button',{name:'Retirer la photo'}).click();
 await expect(dialog.getByRole('alert')).toContainText('ont changé');
 await expect(tools.locator('img')).toHaveCount(1);
});

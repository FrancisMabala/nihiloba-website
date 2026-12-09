import {test,expect,type Page} from '@playwright/test';
import {candidateDocumentCopy} from '../../app/lib/candidate-document-copy';
import {candidateLibraryCopy} from '../../app/lib/candidate-library-copy';

const now='2026-12-09T00:00:00Z';
async function fixture(page:Page){
 let document:{reference:string;kind:'cv'|'cover_letter';name:string;revision:number;is_default:boolean;updated_at:string;values:Record<string,unknown>;versions:{reference:string;revision:number;created_at:string;asset_ref:null}[]}|null=null;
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
   if(body.action==='create')document={reference:'CDO_fixture',kind:body.kind,name:body.values.name,revision:1,is_default:false,updated_at:now,values:body.values,versions:[]};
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
 await page.goto('/fr/shida/space?view=job-search&section=documents');
 await expect(page.getByRole('heading',{name:'Mes documents'})).toBeVisible();
 await page.getByRole('button',{name:'Créer un CV'}).click();
 await page.getByLabel('Nom du document').fill('CV SODEICO');
 await page.getByLabel('Votre nom').fill('Candidate Demo');
 await page.getByLabel('Présentation professionnelle').fill('Gestion et accueil');
 await page.getByRole('button',{name:'Enregistrer',exact:true}).click();
 await expect(page.getByRole('button',{name:'Enregistrer',exact:true})).toBeDisabled();
 if(width<700){await page.getByRole('navigation',{name:'Mes documents'}).getByRole('button',{name:'Aperçu',exact:true}).click();await expect(page.locator('.candidate-document-paper')).toBeVisible();}
 else await expect(page.locator('.candidate-document-paper')).toBeVisible();
 await expect(page.locator('.candidate-document-paper')).toContainText('Candidate Demo');
 await page.getByRole('button',{name:'Enregistrer une version',exact:true}).first().click();
 await expect(page.locator('.candidate-document-versions button')).toHaveCount(2);
 await page.getByRole('button',{name:'Télécharger le PDF'}).click();
 expect(actions).toEqual(['create','save','snapshot']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:`test-results/candidate-documents/editor-${width}.png`,fullPage:true});
});

test('cover letter drafts retain job-specific text at 375px',async({page})=>{
 const actions=await fixture(page);await page.setViewportSize({width:375,height:844});
 await page.goto('/fr/shida/space?view=job-search&section=documents');
 await page.getByRole('button',{name:'Rédiger une lettre'}).click();
 await page.getByLabel('Votre nom').fill('Candidate Demo');
 await page.getByLabel('Organisation destinataire').fill('SODEICO');
 await page.getByLabel('Poste visé').fill('Analyste');
 await page.getByLabel('Votre lettre').fill('Je souhaite contribuer à votre équipe.');
 await page.getByRole('button',{name:'Enregistrer',exact:true}).click();
 await page.getByRole('navigation',{name:'Mes documents'}).getByRole('button',{name:'Aperçu'}).click();
 await expect(page.locator('.candidate-document-paper')).toContainText('SODEICO');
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
 await page.goto('/fr/shida/space?view=job-search&section=documents');
 await expect(page.locator('.candidate-document-list>button')).toHaveCount(30);
 await page.getByRole('button',{name:'Afficher plus'}).click();
 await expect(page.locator('.candidate-document-list>button')).toHaveCount(31);
 expect(offsets).toEqual(['0','30']);
});

for(const locale of ['en','ln','sw'] as const)test(`document workspace fits ${locale} at 320px`,async({page})=>{
 await fixture(page);await page.setViewportSize({width:320,height:844});
 await page.goto(`${locale==='en'?'':'/'+locale}/shida/space?view=job-search&section=documents`);
 await expect(page.getByRole('heading',{name:candidateDocumentCopy[locale].title})).toBeVisible();
 await expect(page.getByRole('button',{name:candidateDocumentCopy[locale].newCV})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

for(const width of [320,1280])test(`private candidate library fits and saves a frozen CV ${width}px`,async({page})=>{
 const actions=await fixture(page);await page.setViewportSize({width,height:844});
 await page.goto('/fr/shida/space?view=job-search&section=documents');
 await expect(page.getByRole('heading',{name:candidateLibraryCopy.fr.title})).toBeVisible();
 await page.getByRole('button',{name:'Créer un CV'}).click();
 await page.getByRole('button',{name:'Enregistrer une version',exact:true}).first().click();
 await page.getByRole('button',{name:candidateLibraryCopy.fr.generated}).click();
 expect(actions).toEqual(['create','snapshot']);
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

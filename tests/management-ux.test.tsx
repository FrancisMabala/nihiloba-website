import {readFileSync,readdirSync} from "node:fs";
import {renderToStaticMarkup} from "react-dom/server";
import ts from "typescript";
import {expect,it} from "vitest";
import {ClientToolbar,ManagementHeader,HorizontalFilterBar} from "../app/components/shida/management-ui";
import {ServicesPlus} from "../app/components/shida/services-plus";
import {conversationRouteAllowed} from "../app/lib/wenze-conversation";
import {transactionPath,transactionQuery} from "../app/lib/services-transaction-contract";
import tokens from "../management.tokens.json";

const components="app/components/shida/";
function violations(source:string){
 const errors:string[]=[];
 const file=ts.createSourceFile("screen.tsx",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 function visit(node:ts.Node){
  if(ts.isJsxSelfClosingElement(node)||ts.isJsxOpeningElement(node)){
   const tag=node.tagName.getText(file);
   const attrs=node.attributes.getText(file);
   if(tag==="h1"||/role=["']heading/.test(attrs)||tag==="ManagementTitle"&&/style=/.test(attrs))errors.push(tag);
   if(/(?:nav|div)$/.test(tag)&&/flexWrap:\s*["']wrap["']/.test(attrs)&&/filter|tabs/.test(attrs))errors.push("wrap");
  }
  if(ts.isJsxElement(node)&&node.children.filter(child=>ts.isJsxElement(child)&&["ManagementTitle","ManagementHeader"].includes(child.openingElement.tagName.getText(file))).length>1)errors.push("duplicate");
  if(ts.isFunctionDeclaration(node)&&["HorizontalFilterBar","ManagementTitle","ClientToolbar"].includes(node.name?.text??""))errors.push("fork");
  ts.forEachChild(node,visit);
 }
 visit(file);return errors;
}
it("rejects direct headings, duplicate titles, new implementations and wrapping filters",()=>{
 expect(violations('<section><h1>Old</h1><ManagementTitle style={{fontSize:24}}>One</ManagementTitle><ManagementTitle>Two</ManagementTitle><nav className="filters" style={{flexWrap:"wrap"}}/></section>')).toEqual(["duplicate","h1","ManagementTitle","wrap"]);
 expect(violations("function HorizontalFilterBar(){}")).toEqual(["fork"]);
});
it("routes marketplace management headings through the shared shell",()=>{
 for(const name of readdirSync(components).filter(file=>/^(?:.*-management|.*-manager|seller-workspace|managed-activity-list|management-space-selector|wenze-workspace|restaurant-seller-workspace|meda-marketplace|candidate-employment|apartment-owner|services-plus|services-template-library|services-transactions)\.tsx$/.test(file))){
  expect(violations(readFileSync(components+name,"utf8")),name).toEqual([]);
 }
});
it("matches the cross-platform v1 manifest",()=>{
 expect(tokens).toEqual({version:1,title:[22,28,"700"],section:[17,23,"600"],row:[15,21,"600"],body:[15,21,"400"],meta:[13,18,"400"],gutter:16,gap:8,target:44,chip:32,search:36});
 const html=renderToStaticMarkup(<ManagementHeader title="Gestion"/>);
 expect(html.match(/<h1/g)).toHaveLength(1);
});
it.each(["fr","en","ln","sw"] as const)("renders compact search before filters in %s",locale=>{
 const html=renderToStaticMarkup(<ClientToolbar query="synthetic" filter="follow" locale={locale} onFilter={()=>{}} onQuery={()=>{}}/>);
 expect(html.indexOf('type="search"')).toBeLessThan(html.indexOf('data-key="all"'));
 expect(html).toMatch(/data-key="follow"[^>]+aria-pressed="true"/);
 expect(html.match(/aria-pressed/g)).toHaveLength(3);
});
it("maps tabs and never renders unauthorized Plus destinations",()=>{
 const html=renderToStaticMarkup(<HorizontalFilterBar mode="tabs" label="Library" panelId="library" value="bill" items={[{key:"bill",label:"Bill"}]} onChange={()=>{}}/>);
 expect(html).toContain('role="tablist"');expect(html).toContain('aria-selected="true"');
 const plus=renderToStaticMarkup(<ServicesPlus locale="fr" reports={false} items={["profile","services"]} onNavigate={()=>{}}/>);
 expect(plus).toContain("Ma page professionnelle");expect(plus).not.toContain("Modèles et documents");expect(plus).not.toContain("Rapports");
});
it("limits conversation search and follow-up to the intended methods and scopes",()=>{
 const check=(q:string)=>conversationRouteAllowed("","GET",new URLSearchParams(q));
 expect(check("role=seller&q=Lou&follow_up=true")).toBe(true);
 expect(check("role=seller&unread=true")).toBe(true);
 for(const q of ["role=buyer&follow_up=true","role=seller&q=x&q=y","role=seller&unread=false","role=seller&workspace_ref=other","role=seller&q="])expect(check(q)).toBe(false);
 expect(conversationRouteAllowed("MSG_1/follow-up","POST",new URLSearchParams("language=fr"))).toBe(false);
 expect(conversationRouteAllowed("MSG_1/follow-up","POST",new URLSearchParams())).toBe(true);
 expect(conversationRouteAllowed("MSG_1/follow-up","GET",new URLSearchParams())).toBe(false);
 const path=["transactions","messages","MSG_1","follow-up"];
 expect(transactionPath(path,"POST")).toBe("service-messages/MSG_1/follow-up");
 expect(transactionPath(path,"GET")).toBeNull();
 expect(transactionQuery(path,new URLSearchParams("organization_ref=other"),"POST")).toBe(false);
});

import {describe,it,expect} from 'vitest';
import {transactionPath,transactionQuery,transactionSearch} from '../app/lib/services-transaction-contract';
const base='start_date=2026-10-01&end_date=2026-11-01';
describe('report filter gateway boundaries',()=>{
 it('forwards supported service and currency filters without provider scope',()=>{
  for(const [kind,filter] of [['operational','offering_ref=SVC_example'],['financial.csv','currency=USD']]){
   const parts=['transactions','reports',kind],query=new URLSearchParams(`${base}&${filter}`);
   expect(transactionQuery(parts,query,'GET')).toBe(true);
   expect(transactionSearch(parts,query).toString()).toBe(query.toString());
  }
 });
 it.each(['organization_ref=BUS_other','actor_id=2','currency=EUR','currency=CDF&currency=USD','offering_ref=SVC_other','timezone=Pacific/Auckland'])('rejects finance scope or invalid filters %s',filter=>{
  expect(transactionQuery(['transactions','reports','financial'],new URLSearchParams(`${base}&${filter}`),'GET')).toBe(false);
 });
});

describe("inclusive personal downloads",()=>{
 for(const kind of ["operational","financial"]) for(const ext of ["csv","pdf","xlsx"]){
  it(kind+" "+ext,()=>{
   const p=["transactions","reports",kind,"local",ext];
   const q=new URLSearchParams("start_date=2026-12-21&end_date=2026-12-27&offering_ref=SVC_example&language=fr");
   if(kind==="financial"){q.set("currency","CDF");q.set("previous","2026-12-14");}
   if(ext==="csv")q.set("separator","semicolon");
   expect(transactionPath(p,"GET")).toBe("services/reports/"+kind+"/local/"+ext);
   expect(transactionQuery(p,q,"GET")).toBe(true);
   expect(transactionSearch(p,q).get("end_date")).toBe("2026-12-27");
   expect(transactionPath(p,"POST")).toBeNull();
   for(const param of ["organization_ref=BUS_x","actor_id=1","start_date=2026-12-21","currency=USD","separator=comma","language=en","offering_ref=SVC_b"]){
     expect(transactionQuery(p,new URLSearchParams(q+"&"+param),"GET")).toBe(false);
   }
  });
 }
});

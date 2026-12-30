import {linkRef,record} from "./children-access";
import {heading} from "./family-results";

function reference(value:unknown){
  if(typeof value!=="string"||!/^SRPT_[A-Za-z0-9_-]{1,75}$/.test(value))throw Error();
  return value;
}
function revision(value:unknown){
  if(typeof value!=="number"||!Number.isSafeInteger(value)||value<1||value>2147483647)throw Error();
  return value;
}
function comment(value:unknown,max:number,required=false){
  if(typeof value!=="string"||[...value].length>max||/[\p{Cc}\p{Cf}]/u.test(value)||(required&&!value.trim()))throw Error();
  return value;
}

export function publishedReports(input:unknown){
  if(!record(input)||Object.keys(input).length!==1||!Array.isArray(input.reports)||input.reports.length>50)throw Error();
  const seen=new Set<string>();
  return {reports:input.reports.map((row:unknown)=>{
    if(!record(row)||Object.keys(row).length!==6||!record(row.content))throw Error();
    const meta={report_ref:reference(row.report_ref),revision:revision(row.revision),
      period:heading(row.period),year:heading(row.year)};
    if(seen.has(meta.report_ref))throw Error();
    seen.add(meta.report_ref);
    const c=row.content;
    const count=Object.keys(c).length;
    if(row.purpose==="council"&&c.decision==="review"&&count===3)
      return {...meta,purpose:"council" as const,content:{decision:"review" as const,
        recommendation:comment(c.recommendation,300,true),support:comment(c.support,300)}};
    if(row.purpose!=="report"||count!==("progress" in c?4:3))throw Error();
    return {...meta,purpose:"report" as const,content:{appreciation:comment(c.appreciation,200,true),
      strengths:comment(c.strengths,200),support:comment(c.support,200),
      ...("progress" in c?{progress:comment(c.progress,400,true)}:{})}};
  })};
}

export function reportPlan(data:Record<string,unknown>){
  const {link_ref,action,language}=data;
  if(!linkRef(link_ref))throw Error();
  const path="guardian-links/"+link_ref+"/reports";
  const count=Object.keys(data).length;
  if(action==="reports"&&count===2)return {path,project:publishedReports};
  if(action==="printReport"&&count===5&&["fr","en","ln","sw"].some(lang=>lang===language))
    return {path:path+"/print",pdf:true,body:{language,report_ref:reference(data.report_ref),
      revision:revision(data.revision)},project:()=>{throw Error();}};
  throw Error();
}

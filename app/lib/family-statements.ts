import {linkRef,record} from "./children-access";

function revision(value:unknown){
  if(typeof value!=="number"||!Number.isSafeInteger(value)||value<1||value>2147483647)throw Error();
  return value;
}
export function statementLabel(value:string){
  return value.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu," ").replace(/^ +| +$/g,"")||"—";
}
function label(value:unknown){
  if(typeof value!=="string"||!value.trim()||[...value].length>240||/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value))throw Error();
  return value;
}
function reference(value:unknown){
  if(typeof value!=="string"||!/^SEST_[A-Za-z0-9_-]{1,75}$/.test(value))throw Error();
  return value;
}
function target(data:Record<string,unknown>){
  const {enrollment_ref}=data;
  if(typeof enrollment_ref!=="string"||!/^SEN_[A-Za-z0-9_-]{1,76}$/.test(enrollment_ref))throw Error();
  return {enrollment_ref,enrollment_revision:revision(data.enrollment_revision),
    student_revision:revision(data.student_revision),class_revision:revision(data.class_revision),
    year_revision:revision(data.year_revision)};
}
function issued(value:unknown){
  if(value===null)return null;
  if(!record(value))throw Error();
  const {status}=value;
  if(status!=="pending"&&status!=="issued"&&status!=="revoked"&&status!=="refused")throw Error();
  return {statement_ref:reference(value.statement_ref),status,revision:revision(value.revision)};
}
export function statementState(value:unknown){
  if(!record(value))throw Error();
  const link_revision=revision(value.link_revision);
  const e=value.enrollment;
  if(e===null&&value.statement===null)return {link_revision,enrollment:null,statement:null};
  if(!record(e))throw Error();
  return {link_revision,enrollment:{...target(e),name:label(e.name),student_number:label(e.student_number),
    class_name:label(e.class_name),year_name:label(e.year_name)},statement:issued(value.statement)};
}
export function statementPlan(data:Record<string,unknown>){
  const {link_ref,action,operation_key,language}=data;
  if(!linkRef(link_ref))throw Error();
  const path="guardian-links/"+link_ref+"/statements";
  const count=Object.keys(data).length;
  if(action==="statement"&&count===2)return {path,project:statementState};
  if(typeof operation_key!=="string"||!/^[a-f0-9-]{36}$/.test(operation_key))throw Error();
  if(action==="requestStatement"&&count===9)return {path,body:{operation_key,...target(data),
    link_revision:revision(data.link_revision)},project:(value:unknown)=>{
      if(!record(value)||value.saved!==true)throw Error();
      return {saved:true};
    }};
  if(action==="printStatement"&&count===6&&["fr","en","ln","sw"].some(lang=>lang===language))
    return {path:path+"/print",pdf:true,body:{operation_key,language,statement_ref:reference(data.statement_ref),
      expected_revision:revision(data.expected_revision)},project:()=>{throw Error();}};
  throw Error();
}

export async function statementBytes(response:Response){
  const stream=response.body?.getReader();
  if(!stream||response.headers.get("content-type")!=="application/pdf")throw Error();
  const bytes=new Uint8Array(1024*1024);
  let length=0;
  for(;;){
    const part=await stream.read();
    if(part.done)break;
    if(length+part.value.byteLength>bytes.length){await stream.cancel();throw Error();}
    bytes.set(part.value,length);
    length+=part.value.byteLength;
  }
  const decode=new TextDecoder();
  if(decode.decode(bytes.subarray(0,5))!=="%PDF-"||
    !decode.decode(bytes.subarray(Math.max(0,length-16),length)).trimEnd().endsWith("%%EOF"))throw Error();
  return bytes.slice(0,length);
}

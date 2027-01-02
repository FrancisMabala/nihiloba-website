import {record} from "./children-access";
export function cookie(request:Request,name:string){
  const values=(request.headers.get("cookie")??"").split(";").map(item=>item.trim())
    .filter(item=>item.split("=")[0].trim()===name);
  if(values.length>1 || values.length===1 && !values[0].startsWith(name+"="))throw Error();
  return values[0]?.slice(name.length+1);
}

// Only JSON produced by this first-party client. Reject duplicate keys at any depth.
export async function command(request:Request){
  if(request.headers.get("content-type")!=="application/json")throw Error();
  const stream=request.body?.getReader();
  if(!stream)throw Error();
  const bytes=new Uint8Array(20480);
  let length=0;
  for(;;){
    const part=await stream.read();
    if(part.done)break;
    if(length+part.value.byteLength>bytes.length){await stream.cancel();throw Error();}
    bytes.set(part.value,length);
    length+=part.value.byteLength;
  }
  const raw=new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(0,length));
  const data:unknown=JSON.parse(raw);
  if(!record(data)||JSON.stringify(data)!==raw)throw Error();
  return data;
}

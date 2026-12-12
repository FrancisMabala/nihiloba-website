import { getCandidateConversations } from "../../../../services/shida/employment-client";
import { employmentError, employmentToken, privateEmploymentJson } from "../route-utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
 const token=await employmentToken();
 if(!token)return privateEmploymentJson({error:{code:"unauthorized"}},401);
 const raw=new URL(request.url).searchParams.get("before");
 if(raw!==null&&!/^[A-Za-z0-9_-]{1,535}\.[0-9a-f]{64}$/.test(raw))return privateEmploymentJson({error:{code:"invalid_cursor"}},400);
 try{return privateEmploymentJson(await getCandidateConversations(token,raw));}
 catch(error){return employmentError(error);}
}

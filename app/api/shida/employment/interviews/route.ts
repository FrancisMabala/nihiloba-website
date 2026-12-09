import {getCandidateInterviewPage} from '../../../../services/shida/employment-client';
import {employmentError,employmentToken,privateEmploymentJson} from '../route-utils';

export const dynamic='force-dynamic';

export async function GET(request:Request){
 const query=new URL(request.url).searchParams;
 const view=query.get('view'),offset=Number(query.get('offset')??'0');
 if(!['upcoming','history'].includes(view??'')||!Number.isSafeInteger(offset)||offset<0||offset>100000||[...query.keys()].some(key=>!['view','offset'].includes(key)))
  return privateEmploymentJson({error:{code:'invalid_request'}},422);
 const token=await employmentToken();
 if(!token)return privateEmploymentJson({error:{code:'unauthorized'}},401);
 try{return privateEmploymentJson(await getCandidateInterviewPage(token,view as 'upcoming'|'history',offset))}
 catch(error){return employmentError(error)}
}

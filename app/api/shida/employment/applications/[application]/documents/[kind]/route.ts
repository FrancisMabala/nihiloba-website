import {getCandidateApplicationDocument} from '../../../../../../../services/shida/employment-client';
import {applicationAttachmentKinds} from '../../../../../../../lib/professional-application-documents';
import {employmentToken,PRIVATE_HEADERS,validApplicationReference} from '../../../../route-utils';

export const dynamic='force-dynamic';

export async function GET(_request:Request,{params}:{params:Promise<{application:string;kind:string}>}){
 const {application,kind:requestedKind}=await params;
 const kind=applicationAttachmentKinds.find(candidate=>candidate===requestedKind);
 if(!validApplicationReference(application)||!kind)return Response.json({error:{code:'not_found'}},{status:404,headers:PRIVATE_HEADERS});
 const token=await employmentToken();
 if(!token)return Response.json({error:{code:'unauthorized'}},{status:401,headers:PRIVATE_HEADERS});
 try{
  const bytes=await getCandidateApplicationDocument(token,application,kind);
  const name=kind==='cv'?'CV':kind==='motivation_letter'?'lettre':kind;
  return new Response(bytes,{headers:{...PRIVATE_HEADERS,'Content-Type':'application/pdf','X-Content-Type-Options':'nosniff','Content-Disposition':`attachment; filename="SHIDA-${name}.pdf"`}});
 }catch{return Response.json({error:{code:'document_unavailable'}},{status:404,headers:PRIVATE_HEADERS})}
}

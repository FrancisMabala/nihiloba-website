import {runCandidateApplicationAction} from '../../../../../../services/shida/employment-client';
import {personalRequestOrigin} from '../../../../../../lib/personal-request-origin';
import {employmentError, employmentRequestBody, employmentToken, privateEmploymentJson, validApplicationReference} from '../../../route-utils';

export const dynamic='force-dynamic';

export async function POST(request:Request,{params}:{params:Promise<{application:string}>}) {
  const origin=personalRequestOrigin(request);
  if(!origin)return privateEmploymentJson({error:{code:'forbidden'}},403);
  const token=await employmentToken();
  if(!token)return privateEmploymentJson({error:{code:'unauthorized'}},401);
  const reference=(await params).application;
  if(!validApplicationReference(reference))return privateEmploymentJson({error:{code:'not_found'}},404);
  const body=await employmentRequestBody(request,16384);
  if(!body || !['reply','withdraw','follow_up','revoke_contact'].includes(String(body.action)) ||
    !Number.isSafeInteger(body.expected_revision) || (body.expected_revision as number)<1 ||
    typeof body.idempotency_key!=='string' || !/^[A-Za-z0-9_-]{8,160}$/.test(body.idempotency_key) ||
    Object.keys(body).some(key=>!['action','expected_revision','idempotency_key','body','confirmed'].includes(key)) ||
    (body.action==='reply' ? typeof body.body!=='string'||!body.body.trim()||body.body.length>3000 : body.body!==undefined) ||
    (body.action==='withdraw'||body.action==='follow_up'||body.action==='revoke_contact' ? body.confirmed!==true : body.confirmed!==undefined))
    return privateEmploymentJson({error:{code:'invalid_request'}},422);
  try {
    await runCandidateApplicationAction(token,reference,origin,{
      action:body.action as 'reply'|'withdraw'|'follow_up'|'revoke_contact',expected_revision:body.expected_revision as number,
      idempotency_key:body.idempotency_key as string,
      ...(body.action==='reply'?{body:(body.body as string).trim()}:{}),
      ...(body.confirmed===true?{confirmed:true as const}:{}),
    });
    return privateEmploymentJson({saved:true});
  }catch(error){return employmentError(error)}
}

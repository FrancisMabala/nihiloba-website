import { parseCandidateApplication } from "./employment-client";
import type {CandidateInterview} from "./employment-client";
import { announcePersonalSessionChange } from "../../lib/personal-session-browser";
import { announceLoginAttempt, authMutation, personalAuthBusy, loginUnconfirmed, markLoginUnconfirmed } from "../../lib/personal-login-browser";
import type { CandidateApplication, EmploymentSession } from "../../types/shida-employment";
import type {CandidateConversation} from "./employment-client";

export class EmploymentBrowserError extends Error {
  constructor(public readonly code: string, public readonly status: number) {
    super(`Employment request failed: ${code}`);
    this.name = "EmploymentBrowserError";
  }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new EmploymentBrowserError("malformed_response", 502);
  return value as Record<string, unknown>;
}

async function request(path: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(`/api/shida/employment${path}`, {
      ...init,
      cache: "no-store",
      credentials: "same-origin",
      headers: { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    });
  } catch { throw new EmploymentBrowserError("api_unavailable", 503); }
  let payload: unknown = null;
  try { payload = await response.json(); } catch { throw new EmploymentBrowserError("malformed_response", 502); }
  if (!response.ok) {
    const error = record(payload).error;
    const code = error && typeof error === "object" && !Array.isArray(error) && typeof (error as Record<string, unknown>).code === "string" ? (error as Record<string, string>).code : "api_unavailable";
    throw new EmploymentBrowserError(code, response.status);
  }
  return record(payload);
}

function session(value: unknown): EmploymentSession {
  const user = record(value);
  if (typeof user.display_name !== "string" || !user.display_name.trim()) throw new EmploymentBrowserError("malformed_response", 502);
  return { display_name: user.display_name, account_type: typeof user.account_type === "string" ? user.account_type : null };
}

export async function restoreEmploymentSession(): Promise<EmploymentSession> {
  if (await personalAuthBusy()) throw new EmploymentBrowserError("api_unavailable", 503);
  if (loginUnconfirmed()) throw new EmploymentBrowserError("unauthorized", 401);
  return session((await request("/session")).user);
}

export async function beginEmploymentLogin(phone: string): Promise<string> {
  const value = await request("/auth/request-code", { method: "POST", body: JSON.stringify({ phone }) });
  if (typeof value.challenge_ref !== "string") throw new EmploymentBrowserError("malformed_response", 502);
  return value.challenge_ref;
}

export async function completeEmploymentLogin(challengeRef: string, code: string): Promise<EmploymentSession> {
  const result = session((await request("/auth/verify-code", { method: "POST", body: JSON.stringify({ challenge_ref: challengeRef, code }) })).user);
  pendingCandidateActions.clear();
  pendingInterviewResponses.clear();
  announcePersonalSessionChange();
  return result;
}

export async function endEmploymentSession(): Promise<void> {
  announceLoginAttempt();
  pendingCandidateActions.clear();
  pendingInterviewResponses.clear();
  try { await authMutation(async () => { markLoginUnconfirmed(true); await request("/logout/", { method: "POST", body: "{}" }); markLoginUnconfirmed(false); }); }
  finally { announcePersonalSessionChange(); }
}

export async function loadApplicationPage(signal?:AbortSignal,page=1){
  const value = await request("/applications/"+(page===1?"":"?page="+page),{signal});
  if (!Array.isArray(value.applications)) throw new EmploymentBrowserError("malformed_response", 502);
  const applications=value.applications.map(parseCandidateApplication);
  return {applications,total:typeof value.total==='number'?value.total:applications.length,has_more:value.has_more===true};
}
export async function loadCandidateApplications(signal?:AbortSignal): Promise<CandidateApplication[]>{
 return (await loadApplicationPage(signal)).applications;
}

export async function loadCandidateConversations(signal?:AbortSignal,before:string|null=null):Promise<{conversations:CandidateConversation[];next_cursor:string|null}>{
 const value=await request(`/conversations${before?`?before=${encodeURIComponent(before)}`:""}`,{signal});
 if(!Array.isArray(value.conversations)||value.conversations.length>20||!(value.next_cursor===null||typeof value.next_cursor==="string"&&/^[A-Za-z0-9_-]{1,535}\.[0-9a-f]{64}$/.test(value.next_cursor)))throw new EmploymentBrowserError("malformed_response",502);
 const conversations=value.conversations.map(raw=>{
  const row=record(raw);
  if(typeof row.application_ref!=="string"||!/^APP_[A-Za-z0-9_-]{4,76}$/.test(row.application_ref)||typeof row.job_title!=="string"||typeof row.employer_name!=="string"||typeof row.preview!=="string"||Array.from(row.preview).length>160||typeof row.last_message_at!=="string"||!Number.isFinite(Date.parse(row.last_message_at)))throw new EmploymentBrowserError("malformed_response",502);
  return row as CandidateConversation;
 });
 return {conversations,next_cursor:value.next_cursor as string|null};
}

export async function loadCandidateApplication(reference: string): Promise<CandidateApplication> {
  return parseCandidateApplication((await request(`/applications/${encodeURIComponent(reference)}`)).application);
}

const pendingCandidateActions=new Map<string,{intent:string;key:string}>();
export async function candidateApplicationAction(reference:string, action:'reply'|'withdraw'|'follow_up'|'revoke_contact',
  expectedRevision:number, body?:string):Promise<void>{
  const intent=JSON.stringify([reference,action,expectedRevision,action==='reply'?body?.trim():null]);
  let pending=pendingCandidateActions.get(reference);
  if(pending?.intent!==intent){pending={intent,key:crypto.randomUUID()};pendingCandidateActions.set(reference,pending)}
  try{
    await request(`/applications/${encodeURIComponent(reference)}/actions`,{
      method:'POST',body:JSON.stringify({action,expected_revision:expectedRevision,idempotency_key:pending.key,
        ...(action==='reply'?{body:body?.trim()}:{}),...(action==='withdraw'||action==='follow_up'||action==='revoke_contact'?{confirmed:true}:{})}),
    });
  }catch(error){
    if(error instanceof EmploymentBrowserError&&[400,401,403,404,409,422].includes(error.status)
      &&pendingCandidateActions.get(reference)===pending)pendingCandidateActions.delete(reference);
    throw error;
  }
  if(pendingCandidateActions.get(reference)===pending)pendingCandidateActions.delete(reference);
}

export async function loadCandidateInterview(reference: string): Promise<CandidateInterview> {
  return await request(`/applications/${encodeURIComponent(reference)}/interview`) as CandidateInterview;
}

export async function loadCandidateInterviewPage(view:'upcoming'|'history',offset=0,preview?:{binding:string;signal:AbortSignal}){
  const result=await request(`/interviews?view=${view}&offset=${offset}`,
    preview?{signal:preview.signal,headers:{'X-Shida-Session':preview.binding}}:{});
  if(!Array.isArray(result.interviews)||result.interviews.length>20)throw new EmploymentBrowserError('malformed_response',502);
  return {interviews:result.interviews as CandidateInterview[],has_more:result.has_more===true};
}

export async function respondToCandidateInterview(reference: string, interview: CandidateInterview,
  action: "confirm" | "decline" | "request_reschedule", availability?: string): Promise<CandidateInterview> {
  const intent=JSON.stringify([reference,interview.reference,interview.revision,action,availability?.trim()??null]);
  let key=pendingInterviewResponses.get(intent);
  if(!key){
    if(pendingInterviewResponses.size>=8)pendingInterviewResponses.delete(pendingInterviewResponses.keys().next().value!);
    key=crypto.randomUUID();pendingInterviewResponses.set(intent,key);
  }
  try {
    const result=await request(`/applications/${encodeURIComponent(reference)}/interview/commands`, {
      method:"POST", body:JSON.stringify({action, expected_revision:interview.revision,
        operation_key:key, ...(availability ? {availability:availability.trim()} : {})}),
    }) as CandidateInterview;
    if(pendingInterviewResponses.get(intent)===key)pendingInterviewResponses.delete(intent);
    return result;
  } catch(error) {
    if(error instanceof EmploymentBrowserError&&error.status===409&&pendingInterviewResponses.get(intent)===key)pendingInterviewResponses.delete(intent);
    throw error;
  }
}
const pendingInterviewResponses=new Map<string,string>();
if(typeof window!=="undefined"){
  const clearPendingActions=()=>{pendingCandidateActions.clear();pendingInterviewResponses.clear()};
  window.addEventListener("shida-personal-session-changed",clearPendingActions);
  window.addEventListener("storage",event=>{if(event.key==="shida-personal-session-changed")clearPendingActions();});
}

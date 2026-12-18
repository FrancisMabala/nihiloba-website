import {validChannels} from '../../lib/application-contact';
import type {
  CandidateApplication,
  EmploymentApplicationStatus,
  EmploymentMessage,
  EmploymentSession,
  EmploymentStatusHistoryItem,
} from "../../types/shida-employment";
import type {ApplicationAttachmentKind} from "../../lib/professional-application-documents";
import {safeOrganizationProfileMediaUrl} from "../../lib/safe-public-url";

const DEFAULT_API_BASE_URL = "https://api.nihiloba.com";
const SESSION_COOKIE = "shida_dashboard_session";
const REQUEST_TIMEOUT_MS = 8_000;
const STATUSES = new Set<EmploymentApplicationStatus>([
  "received", "under_review", "shortlisted", "interview_proposed",
  "interview_confirmed", "offered", "hired", "rejected", "withdrawn", "closed",
]);

export class EmploymentApiError extends Error {
  constructor(public readonly code: string, public readonly status: number) {
    super(`SHIDA Employment API ${code}`);
    this.name = "EmploymentApiError";
  }
}

function apiOrigin(): string {
  const configured = process.env.SHIDA_API_BASE_URL ?? DEFAULT_API_BASE_URL;
  try {
    const url = new URL(configured);
    if (url.protocol !== "https:" || url.username || url.password) throw new Error();
    return url.origin;
  } catch {
    throw new EmploymentApiError("api_unavailable", 503);
  }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new EmploymentApiError("malformed_response", 502);
  return value as Record<string, unknown>;
}

function text(value: unknown, required = false): string | null {
  if (typeof value === "string" && (!required || value.trim())) return value;
  if (!required && value == null) return null;
  throw new EmploymentApiError("malformed_response", 502);
}

function status(value: unknown): EmploymentApplicationStatus {
  if (typeof value !== "string" || !STATUSES.has(value as EmploymentApplicationStatus)) throw new EmploymentApiError("malformed_response", 502);
  return value as EmploymentApplicationStatus;
}

function historyItem(value: unknown): EmploymentStatusHistoryItem {
  const item = record(value);
  return { status: status(item.status), created_at: text(item.created_at), notification_status: text(item.notification_status) };
}

function messageSignature(value: unknown): EmploymentMessage["signature"] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const signature = value as Record<string, unknown>;
  if (typeof signature.text !== "string" || signature.text.length > 1000) return;
  const logoRecord = signature.logo as Record<string, unknown> | null;
  const logoUrl = typeof logoRecord?.url === "string" && logoRecord.url.includes("/media/logo/")
    ? safeOrganizationProfileMediaUrl(logoRecord.url) : null;
  const source = signature.contacts as Record<string, unknown> | null;
  const contacts = Object.fromEntries(["email", "phone", "website"].flatMap(key => {
    const contact = source?.[key];
    return typeof contact === "string" && contact.length > 0 && contact.length <= 500 ? [[key, contact]] : [];
  }));
  if (!signature.text && !logoUrl && !Object.keys(contacts).length) return;
  return {text: signature.text, logo: logoUrl ? {url: logoUrl} : null, contacts};
}

function message(value: unknown): EmploymentMessage {
  const item = record(value);
  if (item.sender !== "you" && item.sender !== "other" && item.sender !== "system") throw new EmploymentApiError("malformed_response", 502);
  const signature = item.sender === "you" ? undefined : messageSignature(item.signature);
  return {
    sender: item.sender,
    channel: text(item.channel),
    message_type: text(item.message_type),
    body: text(item.body, true)!,
    ...(signature ? {signature} : {}),
    delivery_status: text(item.delivery_status),
    created_at: text(item.created_at),
  };
}

export function parseCandidateApplication(value: unknown): CandidateApplication {
  const item = record(value);
  const interview = record(item.interview ?? {});
  const documents = item.documents == null ? null : record(item.documents);
  const actions = item.actions == null ? null : record(item.actions);
  const followUp = actions?.follow_up == null ? null : record(actions.follow_up);
  const contact = item.email_handoff_contact == null ? null : record(item.email_handoff_contact);
  const recruiterEmail = contact ? text(contact.recruiter_email) : null;
  return {
    reference: text(item.reference, true)!,
    revision: Number.isSafeInteger(item.revision) && (item.revision as number) >= 1 ? item.revision as number : undefined,
    job_title: text(item.job_title, true)!, offer_removed:item.offer_removed===true,
    job_location: text(item.job_location),
    employer_name: text(item.employer_name, true)!,
    status: status(item.status),
    created_at: text(item.created_at),
    submission_source: item.submission_source === "web" || item.submission_source === "whatsapp" ? item.submission_source : "unknown",
    communication_channel: text(item.communication_channel),
    email_handoff_status: text(item.email_handoff_status),
    interview: {
      date: text(interview.date), time: text(interview.time), location: text(interview.location),
      notes: text(interview.notes), meeting_link: text(interview.meeting_link),
    },
    status_history: Array.isArray(item.status_history) ? item.status_history.map(historyItem) : [],
    messages: Array.isArray(item.messages) ? item.messages.map(message) : [],
    email_handoff_contact: recruiterEmail ? { recruiter_email: recruiterEmail } : null,
    documents: documents ? {cv: text(documents.cv), motivation_letter: text(documents.motivation_letter), diploma: text(documents.diploma),
      ...(documents.certificate==null?{}:{certificate:text(documents.certificate)}),
      ...(documents.other==null?{}:{other:text(documents.other)})} : undefined,
    actions: actions && followUp ? {
      ...(validChannels(actions.direct_contact_channels)?{direct_contact_channels:actions.direct_contact_channels}:{}),
      reply: actions.reply === true, withdraw: actions.withdraw === true,
      legacy_interview_accept: actions.legacy_interview_accept === true,
      follow_up: {can_request: followUp.can_request === true, eligible_at: text(followUp.eligible_at), outstanding: followUp.outstanding === true, reason: text(followUp.reason)},
    } : undefined,
  };
}

export function parseEmploymentSession(value: unknown): EmploymentSession {
  const user = record(record(value).user);
  return { display_name: text(user.display_name, true)!, account_type: text(user.account_type), test_data: user.test_data === true };
}

type BackendResult = { payload: unknown; setCookie: string | null };

async function backendRequest(path: string, init: RequestInit = {}, sessionToken?: string | null): Promise<BackendResult> {
  let response: Response;
  try {
    response = await fetch(`${apiOrigin()}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(sessionToken ? { Cookie: `${SESSION_COOKIE}=${sessionToken}` } : {}),
        ...init.headers,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new EmploymentApiError("api_unavailable", 503);
  }
  let payload: unknown = null;
  try { payload = await response.json(); } catch { if (response.ok) throw new EmploymentApiError("malformed_response", 502); }
  if (!response.ok) {
    const code = response.status === 401 ? "unauthorized" : response.status === 403 || response.status === 404 ? "not_found" : response.status === 409 ? "conflict" : response.status === 429 ? "rate_limited" : response.status === 422 ? "invalid_request" : "api_unavailable";
    throw new EmploymentApiError(code, response.status === 403 ? 404 : response.status);
  }
  return { payload, setCookie: response.headers.get("set-cookie") };
}

export async function requestEmploymentCode(phone: string): Promise<{ challenge_ref: string }> {
  const { payload } = await backendRequest("/api/dashboard/auth/request-code", { method: "POST", body: JSON.stringify({ phone }) });
  return { challenge_ref: text(record(payload).challenge_ref, true)! };
}

export async function verifyEmploymentCode(challengeRef: string, code: string, origin: string): Promise<{ session: EmploymentSession; token: string }> {
  const { payload, setCookie } = await backendRequest("/api/dashboard/auth/verify-code", { method: "POST", headers: { Origin: origin }, body: JSON.stringify({ challenge_ref: challengeRef, code }) });
  const match = setCookie?.match(/(?:^|;\s*)shida_dashboard_session=([A-Za-z0-9_-]{20,256})(?:;|$)/);
  if (!match) throw new EmploymentApiError("malformed_response", 502);
  return { session: parseEmploymentSession(payload), token: match[1] };
}

export async function getEmploymentSession(token: string): Promise<EmploymentSession> {
  return parseEmploymentSession((await backendRequest("/api/dashboard/me", {}, token)).payload);
}

export async function logoutEmploymentSession(token: string): Promise<void> {
  await backendRequest("/api/dashboard/logout", { method: "POST" }, token);
}

export async function getCandidateApplicationPage(token:string,page=1){
  const envelope = record((await backendRequest("/api/dashboard/employment/applications"+(page===1?"":"?page="+page), {redirect:'error'}, token)).payload);
  if (!Array.isArray(envelope.applications)) throw new EmploymentApiError("malformed_response", 502);
  const applications=envelope.applications.map(parseCandidateApplication);
  return {applications,total:typeof envelope.total==='number'?envelope.total:applications.length,has_more:envelope.has_more===true};
}
export async function getCandidateApplications(token:string):Promise<CandidateApplication[]>{
 return (await getCandidateApplicationPage(token)).applications;
}

export type CandidateConversation = {
 application_ref:string; job_title:string; employer_name:string;
 status:EmploymentApplicationStatus; last_message_at:string; preview:string;
};
export async function getCandidateConversations(token:string,before:string|null=null):Promise<{conversations:CandidateConversation[];next_cursor:string|null}>{
 const path=`/api/dashboard/employment/application-conversations${before?`?before=${encodeURIComponent(before)}`:""}`;
 const envelope=record((await backendRequest(path,{redirect:'error'},token)).payload);
 if(!Array.isArray(envelope.conversations)||envelope.conversations.length>20||!(envelope.next_cursor===null||typeof envelope.next_cursor==="string"&&/^[A-Za-z0-9_-]{1,535}\.[0-9a-f]{64}$/.test(envelope.next_cursor)))throw new EmploymentApiError("malformed_response",502);
 const conversations=envelope.conversations.map(value=>{
  const row=record(value),reference=text(row.application_ref,true)!;
  if(!/^APP_[A-Za-z0-9_-]{4,76}$/.test(reference))throw new EmploymentApiError("malformed_response",502);
  const timestamp=text(row.last_message_at,true)!;
  if(!Number.isFinite(Date.parse(timestamp)))throw new EmploymentApiError("malformed_response",502);
  const preview=text(row.preview)!;
  if(Array.from(preview).length>160)throw new EmploymentApiError("malformed_response",502);
  return {application_ref:reference,job_title:text(row.job_title,true)!,employer_name:text(row.employer_name,true)!,status:status(row.status),last_message_at:timestamp,preview};
 });
 return {conversations,next_cursor:envelope.next_cursor as string|null};
}

export async function getCandidateApplication(token: string, reference: string): Promise<CandidateApplication> {
  const envelope = record((await backendRequest(`/api/dashboard/employment/applications/${encodeURIComponent(reference)}`, {redirect:'error'}, token)).payload);
  return parseCandidateApplication(envelope.application);
}

export async function runCandidateApplicationAction(token:string, reference:string, origin:string,
  action:{action:'reply'|'withdraw'|'follow_up'|'revoke_contact'; expected_revision:number; idempotency_key:string; body?:string; confirmed?:true}) {
  const {payload}=await backendRequest(`/api/dashboard/employment/applications/${encodeURIComponent(reference)}/actions`,
    {method:'POST',redirect:'error',headers:{Origin:origin},body:JSON.stringify(action)},token);
  return record(payload);
}

export async function getCandidateApplicationDocument(token:string,reference:string,kind:ApplicationAttachmentKind){
  const application=await getCandidateApplication(token,reference);
  const path=application.documents?.[kind];
  if(!path||!/^\/api\/assets\/AST_[A-Za-z0-9_-]{1,32}$/.test(path))throw new EmploymentApiError('not_found',404);
  let response:Response;
  try{response=await fetch(`${apiOrigin()}${path}`,{cache:'no-store',redirect:'error',headers:{Cookie:`${SESSION_COOKIE}=${token}`},signal:AbortSignal.timeout(REQUEST_TIMEOUT_MS)});}
  catch{throw new EmploymentApiError('api_unavailable',503)}
  if(!response.ok)throw new EmploymentApiError(response.status===404?'not_found':'api_unavailable',response.status===404?404:503);
  const size=Number(response.headers.get('content-length')??'0');
  if(response.headers.get('content-type')?.split(';')[0]!=='application/pdf'||!Number.isFinite(size)||size>10*1024*1024){await response.body?.cancel();throw new EmploymentApiError('malformed_response',502)}
  const reader=response.body?.getReader();
  if(!reader)throw new EmploymentApiError('malformed_response',502);
  const chunks:Uint8Array[]=[];let total=0;
  try{for(;;){const part=await reader.read();if(part.done)break;total+=part.value.byteLength;if(total>10*1024*1024){await reader.cancel();throw new EmploymentApiError('malformed_response',502)}chunks.push(part.value)}}
  catch(error){if(error instanceof EmploymentApiError)throw error;throw new EmploymentApiError('api_unavailable',503)}
  const bytes=new Uint8Array(total);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
  return bytes.buffer;
}

export type CandidateInterview = {
  reference: string; application_ref?: string; job_title?: string; revision: number; state: "proposed" | "confirmed" | "reschedule_requested" | "declined" | "cancelled" | "completed" | "no_show";
  starts_at: string; ends_at: string; timezone_name: string; mode: "in_person" | "video" | "phone";
  title: string; location: string | null; meeting_link: string | null; instructions: string | null; candidate_availability: string | null;
  group_interview: boolean;
  confirmation_required?: boolean;
  can_respond: boolean; allowed_actions: Array<"confirm" | "decline" | "request_reschedule">;
};

function parseCandidateInterview(value: unknown): CandidateInterview {
  const row = record(value);
  const states = ["proposed", "confirmed", "reschedule_requested", "declined", "cancelled", "completed", "no_show"];
  const modes = ["in_person", "video", "phone"];
  if (!states.includes(String(row.state)) || !modes.includes(String(row.mode)) ||
      !Number.isSafeInteger(row.revision) || (row.revision as number) < 1) throw new EmploymentApiError("malformed_response", 502);
  const starts = text(row.starts_at, true)!; const ends = text(row.ends_at, true)!;
  if (Number.isNaN(Date.parse(starts)) || Number.isNaN(Date.parse(ends))) throw new EmploymentApiError("malformed_response", 502);
  const allowedActions = ["confirm", "decline", "request_reschedule"] as const;
  if (!Array.isArray(row.allowed_actions) || row.allowed_actions.some(action => !allowedActions.includes(action)))
    throw new EmploymentApiError("malformed_response", 502);
  if (row.group_interview != null && typeof row.group_interview !== 'boolean')
    throw new EmploymentApiError("malformed_response", 502);
  if (row.confirmation_required != null && typeof row.confirmation_required !== "boolean")
    throw new EmploymentApiError("malformed_response", 502);
  return {
    reference: text(row.reference, true)!, revision: row.revision as number, state: row.state as CandidateInterview["state"],
    application_ref: row.application_ref==null?undefined:text(row.application_ref,true)!,
    job_title: row.job_title==null?undefined:text(row.job_title,true)!,
    starts_at: starts, ends_at: ends, timezone_name: text(row.timezone_name, true)!, mode: row.mode as CandidateInterview["mode"],
    title: text(row.title, true)!, location: text(row.location), meeting_link: text(row.meeting_link),
    instructions: text(row.instructions), candidate_availability: text(row.candidate_availability),
    group_interview: row.group_interview === true,
    ...(typeof row.confirmation_required === "boolean" ? {confirmation_required: row.confirmation_required} : {}),
    can_respond: row.can_respond === true, allowed_actions: row.allowed_actions as CandidateInterview["allowed_actions"],
  };
}

export async function getCandidateInterview(token: string, applicationReference: string): Promise<CandidateInterview> {
  const {payload} = await backendRequest(`/api/dashboard/employment/applications/${encodeURIComponent(applicationReference)}/interview`, {redirect:'error'}, token);
  return parseCandidateInterview(payload);
}

export async function getCandidateInterviewPage(token:string,view:'upcoming'|'history',offset:number){
  const query=new URLSearchParams({[view]:'true',offset:String(offset)});
  const envelope=record((await backendRequest(`/api/dashboard/employment/interviews?${query}`,{redirect:'error'},token)).payload);
  if(!Array.isArray(envelope.interviews)||envelope.interviews.length>20)throw new EmploymentApiError('malformed_response',502);
  const interviews=envelope.interviews.map(parseCandidateInterview);
  if(interviews.some(row=>!row.application_ref||!row.job_title))throw new EmploymentApiError('malformed_response',502);
  return {interviews,has_more:envelope.has_more===true};
}

export async function commandCandidateInterview(token: string, applicationReference: string, origin: string,
  command: {action: "confirm" | "decline" | "request_reschedule"; expected_revision: number; operation_key: string; availability?: string}): Promise<CandidateInterview> {
  const {payload} = await backendRequest(`/api/dashboard/employment/applications/${encodeURIComponent(applicationReference)}/interview/commands`,
    {method:"POST", redirect:'error',headers:{Origin:origin}, body:JSON.stringify(command)}, token);
  return parseCandidateInterview(payload);
}

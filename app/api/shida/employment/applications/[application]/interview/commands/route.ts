import { commandCandidateInterview } from "../../../../../../../services/shida/employment-client";
import { personalRequestOrigin } from "../../../../../../../lib/personal-request-origin";
import { employmentError, employmentRequestBody, employmentToken, privateEmploymentJson, validApplicationReference } from "../../../../route-utils";

export const dynamic = "force-dynamic";

export async function POST(request: Request, {params}: {params: Promise<{application: string}>}) {
  const origin = personalRequestOrigin(request);
  if (!origin) return privateEmploymentJson({error:{code:"forbidden"}}, 403);
  const token = await employmentToken();
  if (!token) return privateEmploymentJson({error:{code:"unauthorized"}}, 401);
  const reference = (await params).application;
  if (!validApplicationReference(reference)) return privateEmploymentJson({error:{code:"not_found"}}, 404);
  const body = await employmentRequestBody(request);
  if (!body || !["confirm","decline","request_reschedule"].includes(String(body.action)) ||
      !Number.isSafeInteger(body.expected_revision) || (body.expected_revision as number) < 1 ||
      typeof body.operation_key !== "string" || !/^[A-Za-z0-9_-]{8,160}$/.test(body.operation_key) ||
      Object.keys(body).some(key => !["action","expected_revision","operation_key","availability"].includes(key)) ||
      (body.action === "request_reschedule") !== (typeof body.availability === "string" && !!body.availability.trim()) ||
      (typeof body.availability === "string" && body.availability.length > 1200))
    return privateEmploymentJson({error:{code:"invalid_request"}}, 422);
  try { return privateEmploymentJson(await commandCandidateInterview(token, reference, origin, {
    action: body.action as "confirm" | "decline" | "request_reschedule", expected_revision: body.expected_revision as number,
    operation_key: body.operation_key, ...(typeof body.availability === "string" ? {availability:body.availability.trim()} : {}),
  })); }
  catch (error) { return employmentError(error); }
}

import {discoveryLocales, type DiscoveryLocale} from "./discovery-copy";
import {marketplaceLanguagePath} from "./marketplace-navigation";
import type {PublicJobSummary} from "../types/shida-public";

export const origin = "https://nihiloba.com";
export function canonicalPath(path:string){
  return path.replace(/\/+$/, "") + (/\.\d+\/?$/.test(path) ? "" : "/");
}
export function equivalents(path:string){
  const languages:Record<string,string> = {};
  for(const locale of discoveryLocales) languages[locale]=canonicalPath(marketplaceLanguagePath(path,locale));
  return {...languages,"x-default":languages.en} as Record<DiscoveryLocale|"x-default",string>;
}
export function alternatives(locale:DiscoveryLocale,path:string){
  const languages=equivalents(path);
  return {canonical:languages[locale],languages};
}
export function genuine(record:object){
  const row=record as Record<string,unknown>;
  if(["private","is_private","demo","is_demo","is_test","test_data","blocked","deleted","is_deleted","is_blocked","deleted_at","blocked_at"].some(k=>row[k]))return false;
  if(["published","is_published","visible","is_public"].some(k=>row[k]===false))return false;
  if([row.status,row.lifecycle_state,row.visibility].some(v=>v!=null&&!/^(published|active|available|open|public|visible)$/i.test(String(v))))return false;
  if(row.expires_at!=null && !(Date.parse(String(row.expires_at))>Date.now()))return false;
  return ![row.name,row.title,row.slug,row.public_ref,row.reference].some(v=>typeof v==="string"&&/(^|[\s._-])(demo|démo|test(?![ -](engineer|analyst|manager|automation|lead|logiciel|informatique)\b)|fixture|synthetic|sandbox|staging)([\s._-]|\d|$)/i.test(v));
}
export function currentJob(job:PublicJobSummary){
  const deadline=job.application_deadline;
  const end=deadline&&/^\d{4}-\d{2}-\d{2}$/.test(deadline)?deadline+"T23:59:59.999Z":deadline;
  return ["active","open","published"].includes(job.lifecycle_state)&&(!end||Date.parse(end)>Date.now());
}
export function openJob(job:PublicJobSummary){
  return genuine(job)&&genuine(job.employer)&&currentJob(job);
}
export function safeKey(value:unknown):value is string {
  return typeof value==="string" && /^[\p{L}\p{N}][\p{L}\p{N}_.~-]{0,255}$/u.test(value);
}

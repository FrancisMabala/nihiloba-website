import {articleWorkspaceHref, isArticleRef, type ArticleListLocation} from "./individual-article-manager";
import {articleFilters} from "./quick-sell-listing";
import type {PublicProfileLocale} from "./public-profile-copy";

const KEY = "shida-wenze-public-profile-intent";
const TTL = 15 * 60 * 1000;
const draftRef = /^WFW_[A-Za-z0-9_-]{1,100}$/;

export type WenzeProfileTarget = {kind: "new"; reference: null} | {kind: "draft" | "product"; reference: string};
export type WenzeProfileIntent = {
  accountRef: string;
  target: WenzeProfileTarget;
  list: ArticleListLocation;
  phase: "verify" | "return";
  expiresAt: number;
};

export function parseWenzeProfileIntent(value: unknown, now = Date.now()): WenzeProfileIntent | null {
  if (!value || typeof value !== "object") return null;
  const intent = value as Partial<WenzeProfileIntent>;
  const {accountRef, target, list, phase, expiresAt} = intent;
  if (typeof accountRef !== "string" || !/^[A-Za-z0-9_-]{1,120}$/.test(accountRef) || !target || !list ||
      (phase !== "verify" && phase !== "return") || typeof expiresAt !== "number" ||
      expiresAt <= now || expiresAt > now + TTL || !Number.isSafeInteger(expiresAt) ||
      !articleFilters.includes(list.filter) || !Number.isSafeInteger(list.page) || list.page < 0 || list.page > 500) return null;
  if (target.kind === "new" ? target.reference !== null : target.kind === "draft" ? typeof target.reference !== "string" || !draftRef.test(target.reference) :
    target.kind !== "product" || !isArticleRef(target.reference)) return null;
  return {accountRef, target: {kind: target.kind, reference: target.reference} as WenzeProfileTarget,
    list: {filter: list.filter, page: list.page}, phase, expiresAt};
}

export function readWenzeProfileIntent(phase: WenzeProfileIntent["phase"]): WenzeProfileIntent | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const intent = parseWenzeProfileIntent(JSON.parse(raw));
    if (!intent) clearWenzeProfileIntent();
    return intent?.phase === phase ? intent : null;
  } catch {
    return null;
  }
}

export function clearWenzeProfileIntent() {
  try { sessionStorage.removeItem(KEY); } catch { /* The caller has no retained intent. */ }
}

function store(intent: WenzeProfileIntent) {
  try {
    const validated = parseWenzeProfileIntent(intent);
    if (!validated) return false;
    sessionStorage.setItem(KEY, JSON.stringify(validated));
    return true;
  } catch {
    return false;
  }
}

export function prepareWenzeProfileVerification(accountRef: string, target: WenzeProfileTarget, list: ArticleListLocation) {
  return store({accountRef, target, list, phase: "verify", expiresAt: Date.now() + TTL});
}

export function continueWenzeProfileIntent(intent: WenzeProfileIntent) {
  return store({...intent, phase: "return"});
}

export function wenzeProfileAccountPath(locale: PublicProfileLocale) {
  return (locale === "en" ? "" : "/" + locale) + "/shida/space/?view=settings&profile_return=wenze#public-profile";
}

export function wenzeProfileReturnPath(locale: PublicProfileLocale, intent: WenzeProfileIntent, cancel = false) {
  const reference = intent.target.kind === "new" ? cancel ? undefined : "new" : intent.target.reference;
  const path = articleWorkspaceHref(locale, intent.list, reference);
  return cancel && intent.target.kind === "new" ? path : path + "&profile_return=wenze";
}

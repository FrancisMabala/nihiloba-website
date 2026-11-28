import {expect, it, vi} from "vitest";
import {profileIncompleteRequirements} from "../app/lib/public-profile-browser";
import {
  clearWenzeProfileIntent, continueWenzeProfileIntent, parseWenzeProfileIntent,
  prepareWenzeProfileVerification, readWenzeProfileIntent, wenzeProfileAccountPath, wenzeProfileReturnPath,
} from "../app/lib/wenze-public-profile-intent";

const fixed = 1_800_000_000_000;
const intent = {
  accountRef: "USR_fixture", target: {kind: "draft", reference: "WFW_pending"},
  phase: "verify", list: {filter: "drafts", page: 4}, expiresAt: fixed + 5000,
} as const;

it("retains only validated exact actor, item, list and expiry metadata", () => {
  expect(parseWenzeProfileIntent({...intent, phone: "excluded", payload: "excluded"}, fixed)).toEqual(intent);
  for (const hostile of [
    {...intent, accountRef: 123}, {...intent, accountRef: "../USR_other"},
    {...intent, expiresAt: fixed}, {...intent, expiresAt: fixed + 60 * 60 * 1000},
    {...intent, list: {filter: "unknown", page: 1}}, {...intent, list: {filter: "all", page: -1}},
    {...intent, target: {kind: "draft", reference: "https://other.invalid/"}},
    {...intent, target: {kind: "product", reference: "WFW_wrong"}},
    {...intent, target: {kind: "new", reference: "WFW_wrong"}},
  ]) expect(parseWenzeProfileIntent(hostile, fixed)).toBeNull();
});

it("reconstructs only exact localized Website paths without a raw browser return URL", () => {
  const parsed = parseWenzeProfileIntent(intent, fixed)!;
  expect(wenzeProfileAccountPath("ln")).toBe("/ln/shida/space/?view=settings&profile_return=wenze#public-profile");
  expect(wenzeProfileReturnPath("sw", parsed)).toBe("/sw/shida/space/?view=listings&tab=article&article_status=drafts&article_page=4&item=WFW_pending&profile_return=wenze");
  const fresh = {...parsed, target: {kind: "new", reference: null} as const};
  expect(wenzeProfileReturnPath("en", fresh)).toBe("/shida/space/?view=listings&tab=article&article_status=drafts&article_page=4&item=new&profile_return=wenze");
  expect(wenzeProfileReturnPath("en", fresh, true)).toBe("/shida/space/?view=listings&tab=article&article_status=drafts&article_page=4");
});

it("supports one-shot completion phases and fails closed when storage is unavailable", () => {
  const data = new Map<string, string>();
  const storage = {getItem: (key: string) => data.get(key), setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key)};
  vi.stubGlobal("sessionStorage", storage);
  try {
    expect(prepareWenzeProfileVerification(intent.accountRef, intent.target, intent.list)).toBe(true);
    expect(readWenzeProfileIntent("return")).toBeNull();
    expect(continueWenzeProfileIntent(readWenzeProfileIntent("verify")!)).toBe(true);
    expect(readWenzeProfileIntent("verify")).toBeNull();
    expect(readWenzeProfileIntent("return")?.accountRef).toBe(intent.accountRef);
    clearWenzeProfileIntent();
    expect(readWenzeProfileIntent("return")).toBeNull();
    vi.stubGlobal("sessionStorage", {setItem: () => { throw new Error("disabled"); }});
    expect(prepareWenzeProfileVerification(intent.accountRef, intent.target, intent.list)).toBe(false);
  } finally { vi.unstubAllGlobals(); }
});

it("allowlists ordered structured completeness codes for the Wenze mutation gateway", () => {
  const detail = {code: "public_profile_incomplete", missing_requirements: ["verified_phone", "display_name"]};
  expect(profileIncompleteRequirements(detail)).toEqual(["display_name", "verified_phone"]);
  expect(profileIncompleteRequirements({...detail, missing_requirements: ["avatar", "untrusted"]})).toBeNull();
  expect(profileIncompleteRequirements({...detail, missing_requirements: []})).toBeNull();
  expect(profileIncompleteRequirements("public_profile_incomplete")).toBeNull();
});

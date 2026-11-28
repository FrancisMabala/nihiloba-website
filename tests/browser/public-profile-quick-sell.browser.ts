import {test, expect, type Page} from "@playwright/test";
import {readFileSync} from "node:fs";
import {authDesignCopy} from "../../app/lib/auth-design-copy";
import {individualSellingCopy} from "../../app/lib/individual-selling-copy";
import {publicProfileCopy} from "../../app/lib/public-profile-copy";
import {quickSellCopy, sellProfileCopy} from "../../app/lib/quick-sell-copy";
import {completePublicProfile} from "./public-profile-fixture";
import type {ProfileRequirement} from "../../app/lib/public-profile-browser";

const avatar = readFileSync("public/shida-service-categories.jpeg");
const draftRef = "WFW_PROFILE_GATE";
const base = "/shida/space/?view=listings&tab=article";
const challenge = "DWC_SYNTHETIC_GATE";
const productRef = "WNP_RETURN_TEST";
const intentKey = "shida-wenze-public-profile-intent";

async function install(page: Page, missing: ProfileRequirement[], switchOnVerify = false, expireOnRead = false) {
  let actor = "USR_FIRST";
  let binding = "a".repeat(64);
  let suspended = false;
  let owner = {...completePublicProfile(actor), missing_requirements: missing, phone_verified: !missing.includes("verified_phone")};
  if (missing.includes("avatar")) owner.avatar = null;
  let saved = {
    draft_ref: draftRef, revision: 1, fields: {name: "Draft Bicycle", category: "other_misc", price: "50", currency: "USD"},
    step: 3, photos: [], selling_terms: {city: "Kinshasa", payment_methods: ["cash"]},
  };
  const counts = {profileReads: 0, drafts: 0, attempts: 0, saves: 0, productReads: 0, activityReads: 0, lifecycleWrites: 0,
    activityRequests: [] as string[]};
  await page.addInitScript(() => { window.open = () => null; });
  await page.route("**/api/shida/**", async route => {
    const request = route.request(), method = request.method();
    const path = new URL(request.url()).pathname.replace(/\/$/, "");
    const json = (body: unknown, status = 200) => route.fulfill({json: body, status});
    if (path.endsWith("/employment/session")) return suspended ? json({}, 401) : json({binding, user: {display_name: "Private test name"}});
    if (path.endsWith("/personal/security/navigation")) return json({markets: ["wenze"]});
    if (path.endsWith("/personal/public-profile")) {
      if (suspended || request.headers()["x-shida-session"] !== binding) return json({}, 401);
      if (method === "GET") {
        counts.profileReads++;
        if (expireOnRead) await page.evaluate(key => {
          const intent = JSON.parse(sessionStorage.getItem(key)!);
          sessionStorage.setItem(key, JSON.stringify({...intent, expiresAt: Date.now() - 1}));
        }, intentKey);
        return json(owner);
      }
      owner = {...completePublicProfile(actor), revision: owner.revision + 1, display_name: request.postDataJSON().display_name};
      return json(owner);
    }
    if (path.endsWith("/personal/public-profile/avatar") && method === "POST") return json({asset_ref: completePublicProfile().avatar!.asset_ref}, 201);
    if (path.includes("/personal/public-profile/avatar/")) return route.fulfill({body: avatar, contentType: "image/jpeg"});
    if (path.endsWith("/personal/auth/whatsapp") && method === "POST") {
      suspended = true;
      return json({challenge_ref: challenge, expires_at: new Date(Date.now() + 300000).toISOString(), whatsapp_url: "https://wa.me/10000000000?text=fixture"}, 201);
    }
    if (path.endsWith("/" + challenge) && method === "GET") return json({status: "verified"});
    if (path.endsWith("/" + challenge + "/session") && method === "POST") {
      if (switchOnVerify) actor = "USR_SECOND";
      binding = "b".repeat(64);
      suspended = false;
      owner = completePublicProfile(actor);
      return json({authenticated: true});
    }
    if (path.endsWith("/personal/job-offer")) return json({rows: []});
    if (path.endsWith("/personal/meda/listings")) return json({items: [], has_more: false, total: 0});
    if (path.endsWith("/quick-sell")) return json({store: {public_ref: "WNZ_TEST", selling_mode: "individual", city: "Kinshasa", revision: 1}});
    if (path.endsWith("/stores")) return json({product_categories: [{code: "other_misc", labels: {en: "Other"}}]});
    if (path.endsWith("/plan")) return json({active_products: 0, active_product_limit: 10});
    if (path.endsWith("/drafts")) { counts.drafts++; return json({draft_ref: "WFW_NEW", revision: 1}); }
    if (path.endsWith("/quick-sell-drafts/" + draftRef)) {
      const body = request.postDataJSON();
      ++counts.saves;
      saved = {...saved, ...body, revision: saved.revision + 1};
      return json({draft_ref: saved.draft_ref, revision: saved.revision});
    }
    if (path.endsWith("/quick-sell-drafts")) return json({drafts: actor === "USR_FIRST" ? [saved] : []});
    if (path.endsWith("/products/" + productRef)) {
      counts.productReads++;
      return json({public_ref: productRef, name: "Return Test Bicycle", revision: 1, status: "active",
        visible: "false", available_stock: 1, committed_quantity: 0, photos: [], price: "50", currency: "USD"});
    }
    if (path.endsWith("/products/" + productRef + "/activity")) {
      counts.activityReads++;
      counts.activityRequests.push(method + " " + path + new URL(request.url()).search);
      return json({section: "overview", product_ref: productRef, counts: {orders: 0, orders_in_progress: 0,
        orders_action_required: 0, price_proposals: 0, price_proposals_open: 0, price_proposals_action_required: 0}, attention: []});
    }
    if (path.includes("/lifecycle/")) { counts.lifecycleWrites++; return json({}); }
    if (path.endsWith("/products")) {
      if (method === "GET") return json({products: []});
      counts.attempts++;
      if (owner.missing_requirements.length) return json({detail: {code: "public_profile_incomplete", missing_requirements: owner.missing_requirements}}, 409);
      return json({public_ref: "WNP_SYNTHETIC"});
    }
    return json({}, 404);
  });
  return counts;
}

for (const scenario of ["accepted", "different actor", "wrong target", "expired during read"] as const) {
  test("validates product return before loading its manager: " + scenario, async ({page}) => {
    const counts = await install(page, [], false, scenario === "expired during read");
    await page.addInitScript(({key, target, scenario}) => {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, JSON.stringify({
        accountRef: scenario === "different actor" ? "USR_OTHER" : "USR_FIRST",
        target: {kind: "product", reference: scenario === "wrong target" ? "WNP_OTHER" : target},
        phase: "return", list: {filter: "all", page: 0}, expiresAt: Date.now() + 300000,
      }));
    }, {key: intentKey, target: productRef, scenario});
    await page.goto(base + "&item=" + productRef + "&profile_return=wenze");
    if (scenario === "accepted") {
      await expect(page.getByRole("heading", {name: "Return Test Bicycle"})).toBeVisible();
      await expect.poll(() => counts.activityReads).toBeGreaterThan(0);
      // Next development StrictMode repeats the mount effect. Both reads must
      // retain the exact authorized product scope; retries/polling are bounded.
      expect(counts.activityReads).toBeLessThanOrEqual(2);
      expect([...new Set(counts.activityRequests)]).toEqual([
        "GET /api/shida/personal/wenze/stores/WNZ_TEST/products/" + productRef + "/activity?section=overview&language=en",
      ]);
      expect(counts.productReads).toBe(1);
      await expect(page).toHaveURL(new RegExp("item=" + productRef + "$"));
    } else {
      await expect(page.locator(".qs-status")).toHaveText(scenario === "different actor" ? sellProfileCopy.en.accountChanged : sellProfileCopy.en.expired);
      await expect(page).not.toHaveURL(/item=|profile_return=/);
      expect(counts).toMatchObject({productReads: 0, activityReads: 0});
    }
    expect(counts).toMatchObject({attempts: 0, lifecycleWrites: 0});
  });
}

test("complete sellers enter the four-step article form after one initial owner read", async ({page}) => {
  const counts = await install(page, []);
  await page.goto("/shida/wenze/sell/?item=new");
  await expect(page.locator("input[name=name]")).toBeVisible();
  await expect(page.locator(".qs-progress li")).toHaveCount(4);
  await expect(page.locator(".qs-profile-onboarding")).toHaveCount(0);
  expect(counts).toMatchObject({profileReads: 1, drafts: 1, attempts: 0});
});

test("missing avatar is completed inline before continuing to the same new article", async ({page}, info) => {
  const counts = await install(page, ["avatar"]);
  const t = publicProfileCopy.en;
  await page.setViewportSize({width: 320, height: 844});
  await page.goto(base + "&item=new");
  const gate = page.locator(".qs-profile-onboarding");
  await expect(gate.getByRole("heading", {name: sellProfileCopy.en.complete})).toBeVisible();
  await expect(gate.getByRole("textbox", {name: t.display_name})).toHaveCount(0);
  await expect(gate.getByRole("button", {name: t.verify})).toHaveCount(0);
  await expect(gate).toContainText(t.phone);
  expect(counts).toMatchObject({profileReads: 1, drafts: 0, attempts: 0});
  await gate.getByLabel(t.gallery).setInputFiles({name: "avatar.jpg", mimeType: "image/jpeg", buffer: avatar});
  await expect(gate.locator("form img")).toHaveAttribute("src", /^blob:/);
  await gate.getByRole("checkbox", {name: t.accept}).check();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await gate.screenshot({path: info.outputPath("quick-sell-missing-avatar-320.png")});
  await gate.getByRole("button", {name: sellProfileCopy.en.saveContinue}).click();
  await expect(page.locator("input[name=name]")).toBeVisible();
  await expect(page.locator(".qs-progress li")).toHaveCount(4);
  expect(counts).toMatchObject({profileReads: 1, drafts: 1, attempts: 0});
});

test("an incomplete first-time seller may prepare a private draft", async ({page}) => {
  const counts = await install(page, ["avatar", "verified_phone"]);
  await page.goto(base + "&item=new");
  await page.getByRole("button", {name: sellProfileCopy.en.draftOnly}).click();
  await expect(page.locator("input[name=name]")).toBeVisible();
  expect(counts).toMatchObject({profileReads: 1, drafts: 1, attempts: 0});
});

for (const otherAccount of [false, true]) {
  test("draft profile guard preserves progress and returns only to the same actor, switched=" + otherAccount, async ({page}) => {
    const counts = await install(page, ["verified_phone"], otherAccount);
    const profile = publicProfileCopy.en;
    await page.goto(base + "&item=" + draftRef);
    await page.getByLabel(individualSellingCopy.en.confirm, {exact: true}).check();
    await page.getByRole("button", {name: quickSellCopy.en.publish}).click();
    const gate = page.locator(".qs-profile-onboarding");
    await gate.getByRole("button", {name: profile.verify}).click();
    await expect(page).toHaveURL(/view=settings&profile_return=wenze/);
    const panel = page.locator("#public-profile");
    await panel.getByRole("button", {name: profile.verify}).click();
    await panel.getByRole("button", {name: authDesignCopy.en.whatsapp}).click();
    await panel.locator("input").first().fill("123456");
    await panel.getByRole("button", {name: authDesignCopy.en.verify, exact: true}).click();
    if (otherAccount) {
      await expect(panel).toContainText(profile.changed);
      await expect(panel.getByRole("button", {name: sellProfileCopy.en.continue})).toHaveCount(0);
      await expect(page.getByText("Draft Bicycle", {exact: true})).toHaveCount(0);
    } else {
      await panel.getByRole("button", {name: sellProfileCopy.en.continue}).click();
      await expect(page.locator(".qs-preview")).toContainText("Draft Bicycle");
      await expect(page.getByLabel(individualSellingCopy.en.confirm, {exact: true})).not.toBeChecked();
    }
    expect(counts).toMatchObject({attempts: 1, saves: 1, drafts: 0});
  });
}

import {expect, test, type Page} from "@playwright/test";
import {readFileSync} from "node:fs";
import {completePublicProfile} from "./public-profile-fixture";
import {publicProfileNoticeCopy} from "../../app/lib/public-profile-notice-copy";
import {publicProfileCopy} from "../../app/lib/public-profile-copy";
import {quickSellCopy, sellProfileCopy} from "../../app/lib/quick-sell-copy";

const first = "WNP_NOTICE_ONE";
const inventory = "/shida/space/?view=listings&tab=article";
const article = inventory + "&item=" + first;
const notice = ".profile-completion-notice";
const t = publicProfileNoticeCopy.en;

async function fixture(page: Page, inlineSave = false) {
  let actor = "USR_NOTICE_A", binding = "a".repeat(64), complete = false, reads = 0;
  const item = (ref: string, name: string) => ({
    public_ref: ref, name, revision: 1, status: "active", visible: "true", quick_sell_state: "available",
    available_stock: 1, committed_quantity: 0, photos: [], price: "50", currency: "USD",
  });
  const bicycle = item(first, "Notice Test Bicycle");
  await page.route("**/api/shida/**", async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace(/\/$/, "");
    const json = (body: unknown, status = 200) => route.fulfill({json: body, status});
    if (inlineSave && request.method() !== "GET") {
      if (path.endsWith("/personal/public-profile/avatar")) return json({asset_ref: completePublicProfile().avatar!.asset_ref}, 201);
      if (path.endsWith("/personal/public-profile") && request.method() === "PUT") {
        complete = true;
        return json({...completePublicProfile(actor), revision: 2});
      }
      if (path.endsWith("/drafts")) return json({draft_ref: "WFW_NOTICE", revision: 1});
    }
    if (request.method() !== "GET") throw new Error("Unexpected write in profile notice journey");
    if (path.endsWith("/employment/session")) return json({binding, user: {display_name: "Synthetic account"}});
    if (path.endsWith("/personal/public-profile")) {
      reads++;
      expect(request.headers()["x-shida-session"]).toBe(binding);
      const saved = completePublicProfile(actor);
      return json(complete ? saved : {...saved, avatar: null, missing_requirements: ["avatar"]});
    }
    if (path.endsWith("/security/navigation")) return json({markets: ["wenze"]});
    if (path.endsWith("/personal/job-offer")) return json({rows: []});
    if (path.endsWith("/personal/meda/listings")) return json({items: [], has_more: false});
    if (path.endsWith("/quick-sell")) return json({store: {public_ref: "WNZ_NOTICE", selling_mode: "individual", revision: 1, city: "Kinshasa"}});
    if (path.endsWith("/stores")) return json({product_categories: []});
    if (path.endsWith("/quick-sell-drafts")) return json({drafts: []});
    if (path.endsWith("/plan")) return json({active_products: 2, active_product_limit: 4});
    if (path.endsWith("/products")) return json({products: [bicycle, item("WNP_NOTICE_TWO", "Notice Test Hat")]});
    if (path.endsWith("/products/" + first)) return json(bicycle);
    if (path.endsWith("/products/" + first + "/activity")) return json({section: "overview", product_ref: first,
      attention: [], counts: {orders: 0, orders_in_progress: 0, orders_action_required: 0, price_proposals: 0,
        price_proposals_open: 0, price_proposals_action_required: 0}});
    return json({}, 404);
  });
  return {
    reads: () => reads,
    complete: () => { complete = true; },
    switchAccount: async () => {
      actor = "USR_NOTICE_B";
      binding = "b".repeat(64);
      await page.evaluate(() => window.dispatchEvent(new Event("shida-personal-session-changed")));
    },
  };
}

test("inventory has one compact notice, with tab-scoped actor-specific dismissal", async ({page}, info) => {
  const profile = await fixture(page);
  await page.setViewportSize({width: 320, height: 844});
  await page.goto(inventory);
  const card = page.locator(notice);
  await expect(card).toHaveCount(1);
  await expect(card).toContainText(publicProfileCopy.en.avatar);
  await expect(card).not.toContainText(publicProfileCopy.en.verified_phone);
  await expect(page.locator(".qs-listing-card")).toHaveCount(2);
  expect(profile.reads()).toBeLessThanOrEqual(2); // Dev Strict Mode can replay mount effects.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await card.screenshot({path: info.outputPath("existing-seller-profile-notice-320.png")});
  await card.getByRole("button", {name: t.dismiss}).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".qs-listing-card")).toHaveCount(2);
  await expect(card).toHaveCount(0);
  await profile.switchAccount();
  await expect(card).toHaveCount(1);
});

test("manager notice returns to the same article and disappears after completion", async ({page}) => {
  const profile = await fixture(page);
  await page.goto(article);
  const card = page.locator(notice);
  await expect(card).toHaveCount(1);
  profile.complete();
  await card.getByRole("link", {name: t.action}).click();
  await expect(page).toHaveURL(/view=settings&profile_return=wenze#public-profile/);
  await page.locator("#public-profile").getByRole("button", {name: sellProfileCopy.en.continue}).click();
  await expect(page.getByRole("heading", {name: "Notice Test Bicycle"})).toBeVisible();
  await expect(card).toHaveCount(0);
});

test("inline profile save clears inventory notice using the save response", async ({page}) => {
  const profile = await fixture(page, true);
  const copy = publicProfileCopy.en;
  await page.goto(inventory);
  const card = page.locator(notice);
  await expect(card).toHaveCount(1);
  const before = profile.reads();
  await page.getByRole("button", {name: quickSellCopy.en.title, exact: true}).click();
  const gate = page.locator(".qs-profile-onboarding");
  await gate.getByLabel(copy.gallery).setInputFiles({name: "notice.jpg", mimeType: "image/jpeg",
    buffer: readFileSync("public/shida-service-categories.jpeg")});
  expect(profile.reads()).toBe(before + 1);
  await gate.getByRole("checkbox", {name: copy.accept}).check();
  await gate.getByRole("button", {name: sellProfileCopy.en.saveContinue}).click();
  await expect(page.locator("input[name=name]")).toBeVisible();
  await page.getByRole("button", {name: quickSellCopy.en.cancel, exact: true}).click();
  await expect(page.locator(".qs-listing-card")).toHaveCount(2);
  await expect(card).toHaveCount(0);
  expect(profile.reads()).toBe(before + 1);
});

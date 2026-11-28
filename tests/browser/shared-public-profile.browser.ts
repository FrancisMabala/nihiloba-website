import {expect, test} from "@playwright/test";
import {readFileSync} from "node:fs";
import {sharedProfileCopy} from "../../app/lib/shared-public-profile-copy";

test("Meda keeps shared identity private and revokes the portrait when the Personal actor changes", async ({page}, info) => {
  const locale = "en", t = sharedProfileCopy[locale], avatar = readFileSync("public/shida-service-categories.jpeg");
  const reference = "MED_PRIVATE_PROFILE", ppr = "PPR_" + "a".repeat(32), qualifier = "b".repeat(64);
  const source = "meda_listing/" + reference + "/" + ppr + "/" + qualifier;
  const profile = {
    profile_ref: ppr, display_name: "Admitted Member Name", introduction: null, public_city: null, member_since: null,
    avatar: {url: "/api/dashboard/personal/shared-profile/avatar/" + source}, verification: {},
  };
  let actor = "anonymous", discoveryReads = 0, avatarReads = 0;
  const reports: unknown[] = [];
  await page.setViewportSize({width: 320, height: 844});
  await page.route("**/api/shida/**", async route => {
    const request = route.request(), path = new URL(request.url()).pathname.replace(/\/$/, "");
    const json = (body: unknown, status = 200) => route.fulfill({json: body, status});
    if (path.endsWith("/employment/session")) return actor === "anonymous" ? json({}, 401)
      : json({binding: actor.repeat(64), user: {display_name: "Private registration name"}});
    if (path.endsWith("/personal/shared-profile-avatar/" + source)) {
      avatarReads++;
      expect(actor).toBe("a");
      expect(request.headers()["x-shida-session"]).toBe("a".repeat(64));
      return route.fulfill({body: avatar, contentType: "image/jpeg"});
    }
    if (path.endsWith("/personal/support/profile-report")) {
      reports.push(request.postDataJSON());
      return json({reference: "SCT_fixture", status: "persisted"});
    }
    if (path.endsWith("/personal/meda/discovery") || path.endsWith("/personal/meda/discovery/" + reference)) {
      discoveryReads++;
      expect(actor).not.toBe("anonymous");
      const listing = {
        reference, title: "Member Route Test", status: "published", category: "luggage", side: "offer",
        origin_city: "Kinshasa", origin_country: "CD", destination_city: "Brussels", destination_country: "BE",
        departure_at: null, deadline_at: null, capacity: null, unit: "kg", description: "Synthetic transport",
        price: null, currency: null, price_basis: null, publisher_profile: actor === "a" ? profile : null,
      };
      return json(path.endsWith(reference) ? listing : {items: [listing], has_more: false, page: 1});
    }
    return json({}, 404);
  });
  await page.goto("/shida/meda/");
  await expect(page.getByText(profile.display_name)).toHaveCount(0);
  expect(discoveryReads).toBe(0);
  expect(avatarReads).toBe(0);

  actor = "a";
  await page.evaluate(() => window.dispatchEvent(new Event("shida-personal-session-changed")));
  await expect(page.getByText(profile.display_name, {exact: true})).toBeVisible();
  await expect(page.locator(".shared-profile-photo img")).toHaveAttribute("src", /^blob:/);
  await page.getByRole("button", {name: "Member Route Test", exact: true}).click();
  const report = page.locator(".shared-profile-report");
  await report.locator("summary").click();
  await report.getByLabel(t.reason).selectOption("inappropriate_image");
  await report.getByLabel(t.message).fill("Synthetic inappropriate photo report");
  await report.getByRole("button", {name: t.send}).click();
  await expect(report.getByRole("status")).toHaveText(t.submitted);
  expect(reports).toEqual([{source_kind: "meda_listing", source_ref: reference, profile_ref: ppr,
    reason: "inappropriate_image", message: "Synthetic inappropriate photo report", language: locale, avatar_qualifier: qualifier}]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path: info.outputPath("meda-shared-identity-320.png")});

  actor = "b";
  await page.evaluate(() => window.dispatchEvent(new Event("shida-personal-session-changed")));
  await expect(page.getByText(t.publisher, {exact: true})).toBeVisible();
  await expect(page.getByText(profile.display_name, {exact: true})).toHaveCount(0);
  await expect(page.locator(".shared-profile-photo img")).toHaveCount(0);
  await expect(page.locator('a[href*="/wenze/sellers/"]')).toHaveCount(0);
});

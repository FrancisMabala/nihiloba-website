import {expect, test, type Page} from "@playwright/test";
import {readFileSync} from "node:fs";
import {authDesignCopy} from "../../app/lib/auth-design-copy";
import {personalLoginCopy} from "../../app/lib/personal-login-copy";
import {publicProfileCopy, type PublicProfileLocale} from "../../app/lib/public-profile-copy";
import type {PublicProfileOwner} from "../../app/lib/public-profile-browser";

const avatar = readFileSync("public/shida-service-categories.jpeg");
const assetRef = "PAV_" + "a".repeat(32);
const profileRef = "PPR_" + "b".repeat(32);
const avatarUrl = "/api/shida/personal/public-profile/avatar/" + assetRef + "/";
const challenge = "DWC_public_profile_fixture";
function blank(account: string): PublicProfileOwner {
  return {
    account_ref: account, profile_ref: null, revision: 0,
    display_name: null, introduction: null, public_city: null, avatar: null,
    consent_version: null, consented: false, phone_verified: false,
    email_verified: null, member_since: "2026-04",
    missing_requirements: ["display_name", "avatar", "verified_phone"], preview: null,
  };
}

async function fixture(page: Page, switchOnVerify = false) {
  let actor = "USR_PROFILE_TEST_A";
  let binding = "a".repeat(64);
  let suspended = false;
  let stale = true;
  let owner = blank(actor);
  const writes: {method: string; body?: unknown; query: string; ifMatch: string | undefined}[] = [];
  await page.addInitScript(() => { window.open = () => null; });
  await page.route("**/api/**", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/\/$/, "");
    const json = (body: unknown, status = 200) => route.fulfill({json: body, status});
    const method = request.method();
    if (path.endsWith("/employment/session")) return suspended
      ? json({}, 401) : json({binding, user: {display_name: "Private account name"}});
    if (path.endsWith("/personal/security/navigation")) return json({});
    if (path.endsWith("/personal/auth/passkey/capabilities") && method === "GET") return json({enabled: true});
    if (path.endsWith("/personal/public-profile") || path.includes("/personal/public-profile/avatar")) {
      if (suspended || request.headers()["x-shida-session"] !== binding) return json({}, 401);
      if (method === "GET") return path.endsWith(assetRef)
        ? route.fulfill({body: avatar, contentType: "image/jpeg"}) : json(owner);
      const body = method === "PUT" ? request.postDataJSON() : undefined;
      writes.push({method, body, query: url.search, ifMatch: request.headers()["if-match"]});
      if (method === "POST") return json({asset_ref: assetRef}, 201);
      if (method === "DELETE") {
        owner = blank(actor);
        return route.fulfill({status: 204});
      }
      if (stale) {
        stale = false;
        return json({detail: {code: "public_profile_stale"}}, 409);
      }
      const photo = body.avatar_asset_ref === null ? null : {asset_ref: assetRef, url: avatarUrl};
      owner = {
        ...owner, profile_ref: profileRef, revision: owner.revision + 1, display_name: body.display_name,
        introduction: body.introduction, public_city: body.public_city, consent_version: body.consent_version, consented: true,
        avatar: photo, missing_requirements: photo ? ["verified_phone"] : ["avatar", "verified_phone"],
        preview: {
          profile_ref: profileRef, display_name: body.display_name, introduction: body.introduction,
          public_city: body.public_city, avatar: photo ? {url: avatarUrl} : null, member_since: "2026-04", verification: {},
        },
      };
      return json(owner);
    }
    if (path.endsWith("/personal/auth/whatsapp") && method === "POST") {
      suspended = true;
      return json({challenge_ref: challenge, expires_at: new Date(Date.now() + 300000).toISOString(),
        whatsapp_url: "https://wa.me/10000000000?text=fixture"}, 201);
    }
    if (path.endsWith("/" + challenge) && method === "GET") return json({status: "verified"});
    if (path.endsWith("/" + challenge) && method === "DELETE") return json({status: "cancelled"});
    if (path.endsWith("/" + challenge + "/session") && method === "POST") {
      if (switchOnVerify) actor = "USR_PROFILE_TEST_B";
      binding = "b".repeat(64);
      suspended = false;
      owner = {...blank(actor), phone_verified: true, missing_requirements: ["display_name", "avatar"]};
      return json({authenticated: true});
    }
    return json({}, 404);
  });
  return {writes};
}

function destination(locale: PublicProfileLocale) {
  return (locale === "en" ? "" : "/" + locale) + "/shida/space/?view=settings#public-profile";
}

for (const [locale, width] of [["fr", 320], ["en", 1440], ["ln", 390], ["sw", 430]] as const) {
  test("public profile consent, stale recovery, preview and withdrawal in " + locale, async ({page}, info) => {
    const {writes} = await fixture(page);
    const t = publicProfileCopy[locale];
    await page.setViewportSize({width, height: 900});
    await page.goto(destination(locale));
    const panel = page.locator("#public-profile");
    const edit = panel.getByRole("button", {name: t.edit});
    await expect(panel).toContainText(t.incomplete);
    await edit.click();
    const name = panel.getByRole("textbox", {name: t.display_name});
    await expect(name).toHaveValue("");
    await panel.getByRole("button", {name: t.useName}).click();
    await expect(name).toHaveValue("Private account name");
    await panel.getByRole("button", {name: t.cancel, exact: true}).click();
    expect(writes).toHaveLength(0);

    for (const first of [true, false]) {
      await edit.click();
      await name.fill("Avatar Test");
      await panel.getByRole("textbox", {name: t.introduction}).fill("Une présentation publique.");
      await panel.getByRole("textbox", {name: t.city}).fill("Kinshasa");
      await panel.getByLabel(t.gallery).setInputFiles({name: "test.jpeg", mimeType: "image/jpeg", buffer: avatar});
      const form = panel.locator("form");
      await expect(form.getByRole("img", {name: t.avatar})).toHaveAttribute("src", /^blob:/);
      const consent = form.getByRole("checkbox", {name: t.accept});
      await expect(consent).not.toBeChecked();
      await form.getByRole("button", {name: t.save, exact: true}).click();
      expect(writes).toHaveLength(first ? 0 : 2);
      await consent.check();
      await form.getByRole("button", {name: t.save, exact: true}).click();
      if (first) {
        await expect(form.getByRole("button", {name: t.save, exact: true})).toBeDisabled();
        await expect(panel.getByRole("alert")).toContainText(t.stale);
        await panel.getByRole("button", {name: t.reload}).click();
      }
    }
    await expect(panel.getByRole("status")).toContainText(t.saved);
    expect(writes.map(write => write.method)).toEqual(["POST", "PUT", "POST", "PUT"]);
    expect(writes.at(-1)?.body).toMatchObject({expected_revision: 0, expected_profile_ref: null,
      display_name: "Avatar Test", public_city: "Kinshasa", consent_accepted: true, avatar_asset_ref: assetRef});
    await panel.locator("summary").click();
    const preview = panel.locator(".public-profile-preview");
    await expect(preview).toContainText("Une présentation publique.");
    await expect(preview).toContainText("Kinshasa");
    await expect(preview).not.toContainText("Private account name");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await panel.screenshot({path: info.outputPath("public-profile-" + locale + "-" + width + ".png")});

    await edit.click();
    await panel.getByRole("button", {name: t.removePhoto, exact: true}).click();
    await expect(panel).toContainText(t.removePhotoHelp);
    await panel.getByRole("checkbox", {name: t.confirmRemovePhoto}).check();
    await panel.getByRole("checkbox", {name: t.accept}).check();
    await panel.getByRole("button", {name: t.save, exact: true}).click();
    await expect(panel.getByRole("status")).toContainText(t.saved);
    expect(writes.at(-1)?.body).toMatchObject({expected_revision: 1, expected_profile_ref: profileRef,
      avatar_asset_ref: null, confirm_avatar_removal: true});

    await panel.getByRole("button", {name: t.withdraw, exact: true}).click();
    await panel.getByRole("button", {name: t.confirmWithdraw}).click();
    await expect(panel.getByRole("status").filter({hasText: t.withdrawn})).toHaveText(t.withdrawn);
    expect(writes.at(-1)?.ifMatch).toBe('"' + profileRef + ':2"');
  });
}

test("cancelling verification returns to account sign-in with normal methods after challenge creation cleared the cookie", async ({page}) => {
  await fixture(page);
  await page.goto(destination("en"));
  const panel = page.locator("#public-profile");
  await panel.getByRole("button", {name: publicProfileCopy.en.verify}).click();
  await panel.getByRole("button", {name: authDesignCopy.en.whatsapp}).click();
  await panel.getByRole("button", {name: authDesignCopy.en.restart, exact: true}).click();
  await expect(page.getByRole("button", {name: authDesignCopy.en.whatsapp})).toBeVisible();
  await expect(page.getByRole("button", {name: authDesignCopy.en.passkey})).toBeVisible();
  await expect(panel.getByRole("button", {name: personalLoginCopy.en.cancel, exact: true})).toHaveCount(0);
});

for (const otherAccount of [false, true]) {
  test("WhatsApp verification compares the original Personal actor, switched=" + otherAccount, async ({page}) => {
    const {writes} = await fixture(page, otherAccount);
    await page.goto(destination("en"));
    const t = publicProfileCopy.en;
    const panel = page.locator("#public-profile");
    await panel.getByRole("button", {name: t.verify}).click();
    await expect(panel.getByRole("button", {name: authDesignCopy.en.whatsapp})).toBeVisible();
    const initialButtons = await panel.getByRole("button").allTextContents();
    expect(initialButtons).toHaveLength(2); // WhatsApp and cancel only.
    await panel.getByRole("button", {name: authDesignCopy.en.whatsapp}).click();
    await panel.locator("input").first().fill("123456");
    await panel.getByRole("button", {name: authDesignCopy.en.verify, exact: true}).click();
    if (otherAccount) {
      await expect(panel.getByRole("alert")).toContainText(t.changed);
      await expect(panel.getByRole("button", {name: t.edit})).toHaveCount(0);
      await panel.getByRole("button", {name: t.openProfile}).click();
    }
    await expect(panel.getByRole("button", {name: t.edit})).toBeVisible();
    await expect(panel).toContainText(t.phone);
    await expect(panel.getByRole("button", {name: t.verify})).toHaveCount(0);
    expect(writes).toHaveLength(0);
  });
}

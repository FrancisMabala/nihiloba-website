import { expect, test } from "@playwright/test";
import { businessPublicCopy } from "../../app/lib/business-public-copy";
import { employerCopy } from "../../app/lib/employer-page-copy";
import { jobSearchCopy } from "../../app/lib/job-search-copy";
import { storefrontCopy } from "../../app/lib/professional-storefront";
import { signInReader } from "./job-reader-session";

const name = "SHIDA Public Test Organisation";
test.beforeEach(async ({ page }) => {
  await page.route("**/*", route => ["127.0.0.1", "localhost"].includes(new URL(route.request().url()).hostname) ? route.fallback() : route.abort());
  await page.route(/\/_next\/image\/?\?/, route => route.fulfill({ path: "public/home/people-organisation.png" }));
  await page.addInitScript(() => localStorage.setItem("shida_statistics_consent_v1", JSON.stringify({
    choice: "declined", expires: Date.now() + 60_000,
  })));
});

const locales = [["fr", 320], ["en", 1440], ["ln", 390], ["sw", 820], ["fr", 375], ["en", 430], ["sw", 768], ["ln", 1024], ["fr", 1920]] as const;

for (const [locale, width] of locales) test(`published organisation profile ${locale} at ${width}px`, async ({ page }, info) => {
  const prefix = locale === "en" ? "" : "/" + locale;
  const path = prefix + "/shida/organisations/BUS_r03";
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: async (data: ShareData) => {
      document.documentElement.dataset.sharedUrl = data.url;
    } });
  });

  await page.goto(prefix + "/shida/businesses/BUS_r03?from=jobs");
  await expect(page).toHaveURL(url => url.pathname.replace(/\/$/, "") === path);
  const surface = page.locator(".organization-page");
  await expect(surface.getByRole("heading", { name, level: 1 })).toBeVisible();
  await expect(surface.locator(".marketplace-breadcrumb li")).toHaveText(["SHIDA", businessPublicCopy[locale].organizations, name]);
  await expect(surface.locator("[aria-current=page]")).toHaveText(name);
  await expect(surface.locator(".restaurant-languages")).toHaveCount(0);
  await expect(surface.locator(".organization-return")).toContainText(employerCopy[locale].back);
  await expect(surface.locator(".organization-return")).toHaveAttribute("href", prefix + "/shida/emplois/");
  await expect(surface.locator(".business-public-cover img")).toBeVisible();
  await expect(surface.locator(".business-public-logo img")).toBeVisible();
  await expect(surface.locator(".business-public-cover img")).toHaveJSProperty("complete", true);
  await expect(surface.getByText(businessPublicCopy[locale].verified)).toBeVisible();
  await expect(surface.locator(".business-public-title")).toContainText("Education & training");
  await expect(surface.locator(".business-public-title")).toContainText("Gombe, Kinshasa");
  await expect(surface.locator(".business-public-title")).toContainText("12 " + businessPublicCopy[locale].followers);
  await expect(surface.locator("#about strong")).toHaveText("local teams");
  await expect(surface.locator("#about em")).toHaveText("new candidates");
  await expect(surface.locator("#about ul li")).toHaveCount(2);
  await expect(surface.locator("#about ol li")).toHaveCount(2);
  await expect(surface.locator('a[href="mailto:public@example.org"]')).toBeVisible();
  await expect(surface.getByRole("link", { name: "www.linkedin.com/company/example" })).toBeVisible();
  await expect(surface.getByText("PRIVATE_R03_SENTINEL")).toHaveCount(0);
  await expect(surface.getByRole("link", { name: /IT Support Engineer/ })).toHaveCount(2);
  await expect(surface.locator('#vacancies h2')).toHaveText(businessPublicCopy[locale].jobs + ' (1)');
  await expect(surface.locator('a[href="#vacancies"]')).toHaveCount(1);
  await expect(surface.getByText("Expired fixture vacancy")).toHaveCount(0);
  const share = surface.getByRole("button", { name: storefrontCopy[locale].share, exact: true });
  const button = await share.boundingBox();
  expect(button?.width).toBeGreaterThanOrEqual(44);
  expect(button?.height).toBeGreaterThanOrEqual(44);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await share.click();
  await expect(page.locator("html")).toHaveAttribute("data-shared-url", new URL(path, page.url()).href);
  await surface.screenshot({ path: info.outputPath(`organization-${locale}-${width}.png`) });
});

test("managed employer links resolve to the published profile and keep both follow operations", async ({ page }) => {
  const writes: unknown[] = [];
  let following = false;
  await signInReader(page);
  await page.route("**/api/shida/personal/job-search/employers/EMP_rawbank/**", async route => {
    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON();
      writes.push(body);
      following = body.enabled;
    }
    await route.fulfill({ json: { saved: false, can_save: false, employer: { kind: "company", reference: "BUS_r03", name, following } } });
  });
  const open = async () => {
    await page.goto("/shida/emplois/employeurs/rawbank");
    await expect(page).toHaveURL(/\/shida\/organisations\/BUS_r03\/?\?from=jobs$/);
    await expect(page.locator(".organization-page h1:visible")).toHaveText(name);
  };
  await open();
  await page.getByRole("button", { name: jobSearchCopy.en.follow, exact: true }).click();
  await expect(page).toHaveURL(/section=following$/);
  await open();
  const unfollow = page.getByRole("button", { name: jobSearchCopy.en.unfollow, exact: true });
  await expect(unfollow).toHaveAttribute("aria-pressed", "true");
  await unfollow.click();
  await page.getByRole("dialog").getByRole("button", { name: jobSearchCopy.en.unfollow, exact: true }).click();
  await expect(page.getByRole("button", { name: jobSearchCopy.en.follow, exact: true })).toHaveAttribute("aria-pressed", "false");
  expect(writes).toEqual([{ enabled: true }, { enabled: false }]);
});

test("empty profile shows no shield and reports only the public business identity",async({page})=>{
  await signInReader(page);
  const reports:unknown[]=[];
  await page.route('**/api/shida/personal/trust/reports*',route=>{
    reports.push(route.request().postDataJSON());
    return route.fulfill({json:{reference:'SCT_fixture'}});
  });
  await page.goto('/fr/shida/organisations/BUS_nojobs');
  await expect(page.locator('.business-public-verified')).toHaveCount(0);
  await expect(page.locator('#vacancies')).toContainText('Aucune offre disponible pour le moment.');
  await expect(page.locator('#vacancies h2')).toHaveText('Offres d’emploi (0)');
  await page.getByText('Signaler l’organisation',{exact:true}).click();
  await page.locator('.job-safety-report button[type=submit]').click();
  await expect(page.locator('.job-safety-report [role=status]')).toBeVisible();
  expect(reports).toEqual([expect.objectContaining({target_type:'provider',target_ref:'BUS_nojobs'})]);
});

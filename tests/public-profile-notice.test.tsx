import {renderToStaticMarkup} from "react-dom/server";
import {expect, it} from "vitest";
import {PublicProfileNoticeContent, profileNoticeRequirements} from "../app/components/shida/public-profile-notice";
import {publicProfileNoticeCopy} from "../app/lib/public-profile-notice-copy";
import {publicProfileCopy} from "../app/lib/public-profile-copy";

it("uses the Backend missing fields in canonical order and omits a complete profile", () => {
  expect(profileNoticeRequirements({missing_requirements: ["verified_phone", "avatar", "avatar"]})).toEqual(["avatar", "verified_phone"]);
  expect(renderToStaticMarkup(<PublicProfileNoticeContent locale="en" requirements={[]}
    accountPath="/shida/space/?view=settings#public-profile" onDismiss={() => {}}/>)).toBe("");
});

it.each(["fr", "en", "ln", "sw"] as const)("renders one compact localized notice with only missing requirements (%s)", locale => {
  const t = publicProfileNoticeCopy[locale];
  const profile = publicProfileCopy[locale];
  const html = renderToStaticMarkup(<PublicProfileNoticeContent locale={locale} requirements={["avatar", "verified_phone"]}
    accountPath="/shida/space/?view=settings#public-profile" onDismiss={() => {}}/>);
  expect(html).toContain(t.title);
  expect(html).toContain(t.action);
  expect(html).toContain(t.dismiss);
  expect(html).toContain(profile.avatar);
  expect(html).toContain(profile.verified_phone);
  expect(html).not.toContain(profile.display_name);
  expect(html).toContain('href="/shida/space/?view=settings#public-profile"');
});

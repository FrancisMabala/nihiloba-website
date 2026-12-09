import { expect, it } from "vitest";
import { directBusinessRegistration } from "../app/lib/registration/business-entry";

it("routes each language to direct Business registration without carrying untrusted context", () => {
  for (const locale of ["fr", "en", "ln", "sw"] as const) {
    expect(directBusinessRegistration(locale, null)).toBe(`https://business.nihiloba.com/create-organization?lang=${locale}`);
    expect(directBusinessRegistration(locale, "https://evil.example")).toBe(`https://business.nihiloba.com/create-organization?lang=${locale}`);
  }
});

it("preserves established directory claim recovery until the Business claim handoff supports it", () => {
  expect(directBusinessRegistration("fr", "ORGDIR_Claim-1")).toBeNull();
});

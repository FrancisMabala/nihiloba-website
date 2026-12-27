import { expect, test } from "vitest";
import { GET } from "../app/.well-known/apple-app-site-association/route";

test("the Apple association grants only SHIDA store web credentials", async () => {
  const response = GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toMatch(/^application\/json/);
  expect(response.headers.has("set-cookie")).toBe(false);
  expect(response.headers.has("location")).toBe(false);
  expect(await response.json()).toStrictEqual({
    webcredentials: { apps: ["8Z3BZ89H96.com.nihiloba.shida"] },
  });
});

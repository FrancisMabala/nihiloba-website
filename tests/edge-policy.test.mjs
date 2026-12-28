import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import config from "../next.config.ts";

const { pathToRegexp } = createRequire(import.meta.url)("next/dist/compiled/path-to-regexp");
test("cache overrides are exact, public files only", async () => {
  const rules = (await config.headers()).map(rule => ({
    match: pathToRegexp(rule.source), source: rule.source,
    value: rule.headers.find(h => h.key.toLowerCase() === "cache-control")?.value,
  }));
  function policy(path) {
    return rules.filter(rule => rule.value && rule.match.test(path)).at(-1)?.value;
  }
  for (const route of ["/", "/fr/shida/space/", "/api/session", "/receipts/a.pdf", "/api/report.csv",
    "/api/schools/export.xlsx", "/api/private/photo.png", "/shida-logoXpng", "/error.js", "/cv.docx"]) {
    assert.match(policy(route), /^private, no-store/);
  }
  assert.equal(policy("/_next/static/chunks/123.js"), undefined);
  assert.match(policy("/shida-logo.png"), /^public, max-age=3600/);
  for (const rule of rules.filter(r => r.value?.startsWith("public"))) {
    const file = rule.source.replaceAll("\\.", ".");
    assert.match(file, /^\/[\w/-]+\.(png|svg|ttf)$/);
    assert.ok(existsSync("public" + file));
    assert.match(policy("/private" + file), /^private, no-store/);
  }
});

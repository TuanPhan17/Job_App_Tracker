// Tests for the small helpers in src/utils.ts.
// Run with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./load-app.mjs";

const app = loadApp();

test("escapeHTML turns HTML characters into harmless text", () => {
  assert.equal(
    app.escapeHTML(`<img src=x onerror="alert('hi')">&`),
    "&lt;img src=x onerror=&quot;alert(&#39;hi&#39;)&quot;&gt;&amp;"
  );
  assert.equal(app.escapeHTML(null), "");
  assert.equal(app.escapeHTML(42), "42");
});

test("safeLink keeps web links, adds https://, and blocks other schemes", () => {
  assert.equal(app.safeLink("https://jobs.example.com/123"), "https://jobs.example.com/123");
  assert.equal(app.safeLink("http://example.com"), "http://example.com/");
  assert.equal(app.safeLink("  careers.acme.com/job  "), "https://careers.acme.com/job");
  assert.equal(app.safeLink("javascript:alert(1)"), "");
  assert.equal(app.safeLink("JavaScript:alert(1)"), "");
  assert.equal(app.safeLink("data:text/html,<b>hi</b>"), "");
  assert.equal(app.safeLink("ftp://files.example.com"), "");
  assert.equal(app.safeLink("not a link"), "");
  assert.equal(app.safeLink(""), "");
});

test("isWebAddress also requires a real host name", () => {
  assert.equal(app.isWebAddress("careers.acme.com"), true);
  assert.equal(app.isWebAddress("http://localhost:8000/job"), true);
  assert.equal(app.isWebAddress("notalink"), false);
  assert.equal(app.isWebAddress("javascript:alert(1)"), false);
});

test("isStatus accepts exactly the seven statuses", () => {
  assert.equal(app.STATUSES.length, 7);
  for (const status of app.STATUSES) assert.equal(app.isStatus(status), true);
  assert.equal(app.isStatus("applied"), false);
  assert.equal(app.isStatus("Hired"), false);
  assert.equal(app.isStatus(undefined), false);
});

test("isValidDate accepts only real YYYY-MM-DD dates", () => {
  assert.equal(app.isValidDate("2026-12-08"), true);
  assert.equal(app.isValidDate("2028-02-29"), true); // leap year
  assert.equal(app.isValidDate("2026-02-29"), false);
  assert.equal(app.isValidDate("2026-02-30"), false);
  assert.equal(app.isValidDate("2026-13-01"), false);
  assert.equal(app.isValidDate("12/08/2026"), false);
  assert.equal(app.isValidDate(""), false);
  assert.equal(app.isValidDate(20261208), false);
});

test("date helpers count days without time-zone shifts", () => {
  assert.equal(app.addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(app.addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(app.daysFromToday("2026-12-10", "2026-12-08"), 2);
  assert.equal(app.daysFromToday("2026-12-01", "2026-12-08"), -7);
  assert.equal(app.daysFromToday(app.today()), 0);
  assert.equal(app.formatDate("2026-12-08"), "Dec 8, 2026");
  assert.equal(app.formatDate(""), "—");
});

test("plural and tone", () => {
  assert.equal(app.plural(1, "day"), "1 day");
  assert.equal(app.plural(0, "day"), "0 days");
  assert.equal(app.tone("Passed Interview"), "passed-interview");
  assert.equal(app.tone("Heard Back"), "heard-back");
});

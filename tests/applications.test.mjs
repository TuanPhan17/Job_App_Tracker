// Tests for the data rules in src/applications.ts: cleaning saved data,
// validating the form, sorting, filtering, dashboard numbers, CSV, and backups.
// Run with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp, plain, makeJob } from "./load-app.mjs";

const app = loadApp();
const TODAY = "2026-12-08";

// ---------- cleaning saved or imported data ----------

test("normalizeJob keeps a valid application unchanged", () => {
  const job = makeJob({ followUpDate: "2026-12-10", link: "https://acme.com/jobs/1", notes: "Referral from Sam" });
  assert.deepStrictEqual(plain(app.normalizeJob(job)), job);
});

test("normalizeJob trims text, enforces length limits, and fixes bad values", () => {
  const job = app.normalizeJob({
    id: "abc",
    company: "  Acme  ",
    role: "x".repeat(500),
    status: "Hired",
    dateApplied: "2026-02-30",
    followUpDate: "soon",
    link: "javascript:alert(1)",
    notes: 12345
  });

  assert.equal(job.company, "Acme");
  assert.equal(job.role.length, app.MAX_LENGTH.role);
  assert.equal(job.status, "Applied"); // unknown status
  assert.equal(job.dateApplied, ""); // impossible date
  assert.equal(job.followUpDate, "");
  assert.equal(job.link, ""); // unsafe link removed
  assert.equal(job.notes, ""); // not text
  assert.equal(job.location, ""); // missing field gets a default
});

test("normalizeJob rejects entries without a company or job title", () => {
  assert.equal(app.normalizeJob(makeJob({ company: "   " })), null);
  assert.equal(app.normalizeJob(makeJob({ role: "" })), null);
  assert.equal(app.normalizeJob(null), null);
  assert.equal(app.normalizeJob("Acme"), null);
  assert.equal(app.normalizeJob([makeJob()]), null);
});

test("normalizeJob creates an id when one is missing", () => {
  const job = app.normalizeJob(makeJob({ id: undefined }));
  assert.equal(typeof job.id, "string");
  assert.ok(job.id.length > 0);
});

test("normalizeJobs drops invalid entries and replaces repeated ids", () => {
  const list = app.normalizeJobs([
    makeJob({ id: "same", company: "A" }),
    makeJob({ id: "same", company: "B" }),
    { company: "No title" },
    "garbage"
  ]);

  assert.equal(list.length, 2);
  assert.equal(list[0].id, "same");
  assert.notEqual(list[1].id, "same");
});

// ---------- validating the form ----------

function formValues(fields = {}) {
  return { ...makeJob({ id: "" }), ...fields };
}

test("validateForm accepts a valid form and trims the values", () => {
  const result = app.validateForm(formValues({ company: "  Acme  ", link: "acme.com/careers" }), TODAY);

  assert.equal(result.ok, true);
  assert.equal(result.job.company, "Acme");
  assert.equal(result.job.link, "https://acme.com/careers");
  assert.ok(result.job.id, "a new id is created");
});

test("validateForm keeps the id when editing", () => {
  const result = app.validateForm(formValues({ id: "existing-id" }), TODAY);
  assert.equal(result.job.id, "existing-id");
});

test("validateForm reports every problem with a message", () => {
  const result = app.validateForm(
    formValues({ company: "  ", role: "", status: "Hired", link: "notalink", dateApplied: "2026-12-09" }),
    TODAY
  );

  assert.equal(result.ok, false);
  assert.deepStrictEqual(Object.keys(result.errors).sort(), ["company", "dateApplied", "link", "role", "status"]);
  assert.match(result.errors.dateApplied, /future/);
});

test("validateForm rejects a follow-up date before the date applied", () => {
  const result = app.validateForm(formValues({ dateApplied: "2026-12-01", followUpDate: "2026-11-30" }), TODAY);
  assert.equal(result.ok, false);
  assert.match(result.errors.followUpDate, /before the date applied/);
});

test("validateForm allows blank dates and a blank link", () => {
  const result = app.validateForm(formValues({ dateApplied: "", followUpDate: "", link: "" }), TODAY);
  assert.equal(result.ok, true);
});

// ---------- sorting and filtering ----------

const sample = [
  makeJob({ id: "1", company: "beta", dateApplied: "2026-11-01", status: "Interview", followUpDate: "2026-12-12" }),
  makeJob({ id: "2", company: "Alpha", dateApplied: "", status: "Applied", followUpDate: "2026-12-01" }),
  makeJob({ id: "3", company: "Gamma", dateApplied: "2026-12-05", status: "Offer", followUpDate: "2026-11-01", notes: "Remote team" }),
  makeJob({ id: "4", company: "Delta", dateApplied: "2026-11-15", status: "Rejected" })
];

function ids(list) {
  return list.map(job => job.id);
}

function sorted(sort) {
  return ids(app.filterAndSort(sample, { search: "", status: "All", sort }));
}

test("sorting: newest and oldest both put undated applications last", () => {
  assert.deepStrictEqual(sorted("newest"), ["3", "4", "1", "2"]);
  assert.deepStrictEqual(sorted("oldest"), ["1", "4", "3", "2"]);
});

test("sorting: company A-Z ignores capital letters", () => {
  assert.deepStrictEqual(sorted("company"), ["2", "1", "4", "3"]);
});

test("sorting: follow-up soonest ignores closed applications", () => {
  // Gamma (Offer) and Delta (Rejected) are closed, so they go last (newest first among them).
  assert.deepStrictEqual(sorted("followup"), ["2", "1", "3", "4"]);
});

test("sorting: pipeline stage follows the order of the statuses", () => {
  assert.deepStrictEqual(sorted("status"), ["2", "1", "3", "4"]);
});

test("search matches any text field, ignoring case", () => {
  const search = text => ids(app.filterAndSort(sample, { search: text, status: "All", sort: "newest" }));

  assert.deepStrictEqual(search("ALPHA"), ["2"]);
  assert.deepStrictEqual(search("remote"), ["3"]); // notes
  assert.deepStrictEqual(search("interview"), ["1"]); // status
  assert.deepStrictEqual(search("   "), ["3", "4", "1", "2"]);
  assert.deepStrictEqual(search("zzz"), []);
});

test("status filter shows only that status", () => {
  const result = app.filterAndSort(sample, { search: "", status: "Rejected", sort: "newest" });
  assert.deepStrictEqual(ids(result), ["4"]);
});

// ---------- dashboard numbers ----------

test("computeStats counts totals, the last 7 days, follow-ups, interviews, and offers", () => {
  const stats = app.computeStats(sample, TODAY);

  assert.deepStrictEqual(plain(stats), {
    total: 4,
    addedThisWeek: 1, // only Gamma (Dec 5) is within Dec 2–8
    active: 2, // Applied + Interview
    followUpsDue: 1, // Alpha's Dec 1 follow-up; Gamma's is ignored because it's closed
    interviews: 2, // Interview + Offer
    interviewRate: 50,
    offers: 1,
    rejected: 1
  });
});

test("computeStats handles an empty list without dividing by zero", () => {
  const stats = app.computeStats([], TODAY);
  assert.equal(stats.total, 0);
  assert.equal(stats.interviewRate, 0);
});

test("countByStatus lists all seven statuses with counts and percentages", () => {
  const counts = plain(app.countByStatus(sample));

  assert.equal(counts.length, 7);
  assert.equal(counts.reduce((sum, item) => sum + item.count, 0), sample.length);
  assert.deepStrictEqual(counts[0], { status: "Applied", count: 1, percent: 25 });
});

test("upcomingFollowUps lists active follow-ups, most urgent first", () => {
  assert.deepStrictEqual(ids(app.upcomingFollowUps(sample, 6)), ["2", "1"]);
  assert.deepStrictEqual(ids(app.upcomingFollowUps(sample, 1)), ["2"]);
});

test("dueInfo labels follow-up dates by urgency", () => {
  const due = date => plain(app.dueInfo(date, TODAY));

  assert.deepStrictEqual(due("2026-12-07"), { label: "Overdue · 1 day", state: "overdue" });
  assert.deepStrictEqual(due("2026-12-01"), { label: "Overdue · 7 days", state: "overdue" });
  assert.deepStrictEqual(due("2026-12-08"), { label: "Today", state: "today" });
  assert.deepStrictEqual(due("2026-12-09"), { label: "Tomorrow", state: "soon" });
  assert.deepStrictEqual(due("2026-12-15"), { label: "In 7 days", state: "soon" });
  assert.deepStrictEqual(due("2026-12-25"), { label: "Dec 25, 2026", state: "later" });
});

// ---------- CSV export ----------

test("buildCsv writes a header and one quoted row per application, newest first", () => {
  const csv = app.buildCsv([
    makeJob({ company: "Old Co", dateApplied: "2026-01-01" }),
    makeJob({ company: "New Co", dateApplied: "2026-12-01", notes: 'Said "great fit", call back' })
  ]);

  assert.ok(csv.startsWith("﻿"), "starts with a byte-order mark for Excel");

  const lines = csv.slice(1).split("\r\n");
  assert.equal(lines.length, 3);
  assert.equal(lines[0], app.CSV_COLUMNS.map(column => `"${column.header}"`).join(","));
  assert.match(lines[1], /^"New Co"/);
  assert.match(lines[1], /"Said ""great fit"", call back"/); // quotes doubled
  assert.match(lines[2], /^"Old Co"/);
});

test("buildCsv protects spreadsheets from formula injection", () => {
  const csv = app.buildCsv([makeJob({ company: "=HYPERLINK(\"http://evil\")", notes: "@SUM(A1)", nextStep: "-1+2" })]);

  assert.match(csv, /"'=HYPERLINK\(""http:\/\/evil""\)"/);
  assert.match(csv, /"'@SUM\(A1\)"/);
  assert.match(csv, /"'-1\+2"/);
});

// ---------- JSON backup and restore ----------

test("a backup restores exactly the same applications", () => {
  const jobs = [makeJob({ id: "a" }), makeJob({ id: "b", company: "Beta", status: "Offer", followUpDate: "2026-12-20" })];
  const backup = app.createBackup(jobs, new Date("2026-12-08T12:00:00Z"));

  assert.equal(backup.app, "JobTrack");
  assert.equal(backup.version, 2);
  assert.equal(backup.exportedAt, "2026-12-08T12:00:00.000Z");

  const result = app.parseBackup(JSON.stringify(backup));
  assert.equal(result.ok, true);
  assert.equal(result.skipped, 0);
  assert.deepStrictEqual(plain(result.jobs), jobs);
});

test("parseBackup reads backups made by the earlier JavaScript version", () => {
  // Same shape the original app.js wrote with JSON.stringify(backup, null, 2).
  const oldBackup = `{
    "app": "JobTrack",
    "version": 2,
    "exportedAt": "2026-11-08T20:00:00.000Z",
    "jobs": [{ "id": "1f0c", "company": "Acme", "role": "Intern", "location": "", "dateApplied": "2026-11-01",
               "status": "Heard Back", "nextStep": "Phone screen", "followUpDate": "2026-11-10",
               "link": "https://acme.com/", "notes": "" }]
  }`;

  const result = app.parseBackup(oldBackup);
  assert.equal(result.ok, true);
  assert.equal(result.jobs[0].status, "Heard Back");
  assert.equal(result.jobs[0].nextStep, "Phone screen");
});

test("parseBackup also accepts a plain list of applications", () => {
  const result = app.parseBackup(JSON.stringify([makeJob()]));
  assert.equal(result.ok, true);
  assert.equal(result.jobs.length, 1);
});

test("parseBackup skips invalid entries and counts them", () => {
  const result = app.parseBackup(JSON.stringify({ jobs: [makeJob(), { company: "No title" }, 7] }));
  assert.equal(result.ok, true);
  assert.equal(result.jobs.length, 1);
  assert.equal(result.skipped, 2);
});

test("parseBackup refuses corrupted or unrelated files", () => {
  const cases = [
    ["{ not json", /isn't valid JSON/],
    ["", /isn't valid JSON/],
    ['{"jobs": "nope"}', /isn't a JobTrack backup/],
    ['{"applications": []}', /isn't a JobTrack backup/],
    ["42", /isn't a JobTrack backup/],
    ["null", /isn't a JobTrack backup/],
    ['{"jobs": []}', /No valid applications/],
    ['[{"company": "", "role": ""}]', /No valid applications/]
  ];

  for (const [text, message] of cases) {
    const result = app.parseBackup(text);
    assert.equal(result.ok, false, `should refuse: ${text}`);
    assert.match(result.message, message);
  }
});

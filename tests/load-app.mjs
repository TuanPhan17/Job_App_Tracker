// Loads JobTrack's compiled scripts so the tests can call their functions.
//
// The files in js/ are plain browser scripts (not modules), so they can't be
// imported. Instead, Node's built-in `vm` module runs them one after another
// in a shared sandbox, the same way the browser runs the <script> tags.
// Only the files that never touch the page are loaded here; the rest of the
// app (rendering, events, localStorage) was tested in the browser (see TESTING.md).

import { readFileSync } from "node:fs";
import vm from "node:vm";

const FILES = ["constants", "utils", "applications"];

const NAMES = [
  "STATUSES", "CSV_COLUMNS", "MAX_LENGTH",
  "escapeHTML", "safeLink", "isWebAddress", "isStatus", "isValidDate", "addDays",
  "daysFromToday", "formatDate", "plural", "tone", "today",
  "normalizeJob", "normalizeJobs", "validateForm", "SORTERS", "filterAndSort",
  "matchesSearch", "computeStats", "countByStatus", "upcomingFollowUps", "dueInfo",
  "buildCsv", "createBackup", "parseBackup"
];

export function loadApp() {
  const sandbox = vm.createContext({ console, crypto: globalThis.crypto, URL });

  for (const name of FILES) {
    const code = readFileSync(new URL(`../js/${name}.js`, import.meta.url), "utf8");
    vm.runInContext(code, sandbox, { filename: `js/${name}.js` });
  }

  // `const` and `function` declarations live in the sandbox's global scope; collect them by name.
  return vm.runInContext(`({ ${NAMES.join(", ")} })`, sandbox);
}

/** Copies a value made inside the sandbox into a normal object, so assert.deepStrictEqual can compare it. */
export function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

/** A complete, valid application. Pass fields to override. */
export function makeJob(fields = {}) {
  return {
    id: "job-1",
    company: "Acme Corp",
    role: "Software Engineer Intern",
    location: "Seattle, WA",
    dateApplied: "2026-11-20",
    status: "Applied",
    nextStep: "",
    followUpDate: "",
    link: "",
    notes: "",
    ...fields
  };
}

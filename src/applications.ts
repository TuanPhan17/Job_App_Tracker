// ---------- APPLICATION DATA RULES ----------
// Cleaning, validating, sorting, counting, and converting applications.
// These functions only work with data (never the page), so the automated
// tests in tests/ can check them directly.

// ---------- CLEANING SAVED OR IMPORTED DATA ----------

/** Trims text and cuts it to the maximum length; anything that isn't text becomes "". */
function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

/** Keeps a real "YYYY-MM-DD" date; anything else becomes "". */
function cleanDate(value: unknown): DateText {
  return isValidDate(value) ? value : "";
}

/**
 * Cleans up one application from localStorage or a backup file. Anything
 * missing or the wrong type gets a safe default, unknown statuses become
 * "Applied", and unsafe links are dropped. Returns null when the company or
 * job title is missing, because those two fields are required.
 */
function normalizeJob(raw: unknown): JobApplication | null {
  if (!isRecord(raw)) return null;

  const job: JobApplication = {
    id: cleanText(raw.id, MAX_LENGTH.id) || createId(),
    company: cleanText(raw.company, MAX_LENGTH.company),
    role: cleanText(raw.role, MAX_LENGTH.role),
    location: cleanText(raw.location, MAX_LENGTH.location),
    dateApplied: cleanDate(raw.dateApplied),
    status: isStatus(raw.status) ? raw.status : "Applied",
    nextStep: cleanText(raw.nextStep, MAX_LENGTH.nextStep),
    followUpDate: cleanDate(raw.followUpDate),
    link: safeLink(cleanText(raw.link, MAX_LENGTH.link)),
    notes: cleanText(raw.notes, MAX_LENGTH.notes)
  };

  return job.company && job.role ? job : null;
}

/** Cleans a whole list, drops invalid entries, and gives any repeated id a new one. */
function normalizeJobs(list: readonly unknown[]): JobApplication[] {
  const seenIds = new Set<string>();
  const jobs: JobApplication[] = [];

  for (const raw of list) {
    const job = normalizeJob(raw);
    if (!job) continue;

    if (seenIds.has(job.id)) job.id = createId();
    seenIds.add(job.id);
    jobs.push(job);
  }

  return jobs;
}

// ---------- VALIDATING THE ADD/EDIT FORM ----------

/** Checks what the user typed and returns either a clean application or a message for each problem. */
function validateForm(values: FormValues, todayText: DateText = today()): FormResult {
  const errors: FieldErrors = {};

  const dateApplied = values.dateApplied.trim();
  const followUpDate = values.followUpDate.trim();

  // "required" lets a field full of spaces through, so check again after trimming.
  if (!values.company.trim()) errors.company = "Enter the company name.";
  if (!values.role.trim()) errors.role = "Enter the job title.";
  if (!isStatus(values.status)) errors.status = "Choose a status from the list.";

  if (dateApplied && !isValidDate(dateApplied)) {
    errors.dateApplied = "Enter a real date.";
  } else if (dateApplied > todayText) {
    errors.dateApplied = "The date applied can't be in the future.";
  }

  if (followUpDate && !isValidDate(followUpDate)) {
    errors.followUpDate = "Enter a real date.";
  } else if (followUpDate && dateApplied && followUpDate < dateApplied) {
    errors.followUpDate = "The follow-up date can't be before the date applied.";
  }

  if (values.link.trim() && !isWebAddress(values.link)) {
    errors.link = "Enter a web address, such as https://careers.example.com/job/123.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const job = normalizeJob({ ...values, id: values.id || createId() });
  return job ? { ok: true, job } : { ok: false, errors: { company: "Enter the company name." } };
}

// ---------- SORTING AND FILTERING ----------

/** Compares two dates in either direction, always putting blank dates last. */
function compareDates(a: DateText, b: DateText, direction: 1 | -1): number {
  if (!a || !b) return Number(!a) - Number(!b);
  return a.localeCompare(b) * direction;
}

/** The follow-up date that matters: closed applications don't need one. */
function activeFollowUp(job: JobApplication): DateText {
  return isActive(job) ? job.followUpDate : "";
}

/** One comparison function for each choice in the "Sort" dropdown. */
const SORTERS: Record<SortKey, Comparator> = {
  newest: (a, b) => compareDates(a.dateApplied, b.dateApplied, -1),
  oldest: (a, b) => compareDates(a.dateApplied, b.dateApplied, 1),
  company: (a, b) => a.company.localeCompare(b.company, undefined, { sensitivity: "base" }),
  followup: (a, b) => compareDates(activeFollowUp(a), activeFollowUp(b), 1),
  status: (a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status)
};

function isSortKey(value: string): value is SortKey {
  return Object.hasOwn(SORTERS, value);
}

/** Case-insensitive search across the text fields of an application. */
function matchesSearch(job: JobApplication, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (!query) return true;

  const text = [job.company, job.role, job.location, job.status, job.nextStep, job.notes].join(" ");
  return text.toLowerCase().includes(query);
}

/** The applications the table should show, in the chosen order. Ties fall back to newest first. */
function filterAndSort(jobs: readonly JobApplication[], options: ListOptions): JobApplication[] {
  const compare = SORTERS[options.sort];

  return jobs
    .filter(job => matchesSearch(job, options.search))
    .filter(job => options.status === "All" || job.status === options.status)
    .sort((a, b) => compare(a, b) || SORTERS.newest(a, b));
}

// ---------- DASHBOARD NUMBERS ----------

function computeStats(jobs: readonly JobApplication[], todayText: DateText = today()): DashboardStats {
  const weekStart = addDays(todayText, -6); // today plus the 6 days before it = the last 7 days
  const active = jobs.filter(isActive);
  const interviews = jobs.filter(job => INTERVIEW_STATUSES.includes(job.status)).length;

  return {
    total: jobs.length,
    addedThisWeek: jobs.filter(job => job.dateApplied >= weekStart && job.dateApplied <= todayText).length,
    active: active.length,
    followUpsDue: active.filter(job => job.followUpDate && job.followUpDate <= todayText).length,
    interviews,
    interviewRate: percentOf(interviews, jobs.length),
    offers: jobs.filter(job => job.status === "Offer").length,
    rejected: jobs.filter(job => job.status === "Rejected").length
  };
}

/** How many applications are in each of the seven statuses, in pipeline order. */
function countByStatus(jobs: readonly JobApplication[]): StatusCount[] {
  return STATUSES.map(status => {
    const count = jobs.filter(job => job.status === status).length;
    return { status, count, percent: percentOf(count, jobs.length) };
  });
}

/** Active applications with a follow-up date, soonest (or most overdue) first. */
function upcomingFollowUps(jobs: readonly JobApplication[], limit: number): JobApplication[] {
  return jobs
    .filter(job => activeFollowUp(job))
    .sort(SORTERS.followup)
    .slice(0, limit);
}

/** The most recently applied-to applications. */
function recentJobs(jobs: readonly JobApplication[], limit: number): JobApplication[] {
  return [...jobs].sort(SORTERS.newest).slice(0, limit);
}

/** Turns a follow-up date into a short label and an urgency level. */
function dueInfo(value: DateText, todayText: DateText = today()): DueInfo {
  const days = daysFromToday(value, todayText);

  if (days < 0) return { label: `Overdue · ${plural(-days, "day")}`, state: "overdue" };
  if (days === 0) return { label: "Today", state: "today" };
  if (days === 1) return { label: "Tomorrow", state: "soon" };
  if (days <= 7) return { label: `In ${days} days`, state: "soon" };
  return { label: formatDate(value), state: "later" };
}

// ---------- CSV EXPORT ----------

/** Quotes one CSV cell and protects spreadsheet programs from formula injection. */
function csvCell(value: string): string {
  // Spreadsheets treat cells starting with = + - @ (or a tab/return) as formulas,
  // so a ' is added in front to keep them as plain text.
  const text = /^\s*[=+\-@]|^[\t\r]/.test(value) ? `'${value}` : value;
  return `"${text.replace(/"/g, '""')}"`;
}

/** Builds the CSV file: a header row, then one row per application, newest first. */
function buildCsv(jobs: readonly JobApplication[]): string {
  const header = CSV_COLUMNS.map(column => csvCell(column.header)).join(",");
  const rows = [...jobs]
    .sort(SORTERS.newest)
    .map(job => CSV_COLUMNS.map(column => csvCell(job[column.field])).join(","));

  // The leading byte-order mark makes Excel read the file as UTF-8,
  // so characters like "—" and accented names display correctly.
  return "﻿" + [header, ...rows].join("\r\n");
}

// ---------- JSON BACKUP AND RESTORE ----------

function createBackup(jobs: readonly JobApplication[], now: Date = new Date()): BackupFile {
  return {
    app: "JobTrack",
    version: DATA_VERSION,
    exportedAt: now.toISOString(),
    jobs: [...jobs]
  };
}

/**
 * Reads the text of a backup file. Accepts a JobTrack backup ({ jobs: [...] })
 * or a plain list of applications. Every entry is cleaned with normalizeJob,
 * and entries without a company or job title are skipped and counted.
 */
function parseBackup(text: string): BackupResult {
  let data: unknown;

  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, message: "That file isn't valid JSON, so nothing was restored." };
  }

  const list = isList(data) ? data : isRecord(data) ? data.jobs : undefined;

  if (!isList(list)) {
    return { ok: false, message: "That file isn't a JobTrack backup, so nothing was restored." };
  }

  const jobs = normalizeJobs(list);

  if (jobs.length === 0) {
    return { ok: false, message: "No valid applications were found in that backup." };
  }

  return { ok: true, jobs, skipped: list.length - jobs.length };
}

// ---------- HELPERS ----------
// Small, general-purpose functions. None of them touch the page, so the
// automated tests in tests/ can run them directly.

/** Escapes text so user input is shown as text and never interpreted as HTML. */
function escapeHTML(value: unknown): string {
  const replacements: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };

  return String(value ?? "").replace(/[&<>"']/g, character => replacements[character] ?? character);
}

/**
 * Returns the link as a full http(s) address, or "" if it isn't one.
 * Only web links are allowed, so a saved "javascript:" URL can't run code when clicked.
 * Links typed without a scheme ("careers.acme.com") get https:// added.
 */
function safeLink(value: string): string {
  const text = value.trim();
  if (!text) return "";

  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;

  try {
    const url = new URL(withScheme);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

/** A stricter check for the form: the link must also have a real host name, like "careers.acme.com". */
function isWebAddress(value: string): boolean {
  const link = safeLink(value);
  if (!link) return false;

  const host = new URL(link).hostname;
  return host === "localhost" || host.includes(".");
}

/** Creates a unique id for a new application. */
function createId(): string {
  // randomUUID only exists on secure pages (https, localhost, or a local file), so fall back if needed.
  return globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `job-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Narrows an unknown value (e.g. from JSON.parse) to a plain object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Narrows an unknown value to an array whose items still need checking. */
function isList(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

/** Checks that a value is one of the seven statuses. */
function isStatus(value: unknown): value is Status {
  return STATUSES.some(status => status === value);
}

/** True while the application is still in progress (not Offer or Rejected). */
function isActive(job: JobApplication): boolean {
  return !CLOSED_STATUSES.includes(job.status);
}

// ---------- DATES ----------

/** Formats a Date as "YYYY-MM-DD" in local time. */
function toISODate(date: Date): DateText {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function today(): DateText {
  return toISODate(new Date());
}

/**
 * A bare "YYYY-MM-DD" is read as midnight UTC, which shows as the previous
 * day in US time zones. Noon local time avoids that shift.
 */
function parseDate(value: DateText): Date {
  return new Date(`${value}T12:00:00`);
}

/** True only for a real calendar date written as "YYYY-MM-DD" (so "2026-02-30" is rejected). */
function isValidDate(value: unknown): value is DateText {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = parseDate(value);
  return !Number.isNaN(date.getTime()) && toISODate(date) === value;
}

function addDays(value: DateText, days: number): DateText {
  const date = parseDate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** Whole days from today to the date: negative in the past, 0 for today. */
function daysFromToday(value: DateText, todayText: DateText = today()): number {
  const millisecondsPerDay = 86_400_000;
  return Math.round((parseDate(value).getTime() - parseDate(todayText).getTime()) / millisecondsPerDay);
}

/** "2026-12-08" -> "Dec 8, 2026", or "—" when there is no date. */
function formatDate(value: DateText): string {
  if (!value) return "—";

  return parseDate(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

// ---------- TEXT ----------

/** plural(1, "day") -> "1 day", plural(3, "day") -> "3 days" */
function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** Rounded percentage, or 0 when there is nothing to divide by. */
function percentOf(part: number, total: number): number {
  return total ? Math.round((part / total) * 100) : 0;
}

/** "Passed Interview" -> "passed-interview", used to pick colors in style.css. */
function tone(status: Status): string {
  return status.toLowerCase().replace(/\s+/g, "-");
}

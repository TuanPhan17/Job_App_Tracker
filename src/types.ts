// ---------- SHARED TYPES ----------
// Interfaces and type aliases used across the app. Types only exist while
// compiling: TypeScript removes them, so js/types.js contains no code and
// index.html doesn't need to load it.

/** One of the seven pipeline stages, e.g. "Applied" or "Offer". Built from STATUSES in constants.ts. */
type Status = (typeof STATUSES)[number];

/** A calendar date as "YYYY-MM-DD" (the format of <input type="date">), or "" when left blank. */
type DateText = string;

/** One job application, exactly as it is saved in localStorage and in backup files. */
interface JobApplication {
  id: string;
  company: string;
  role: string; // job title
  location: string;
  dateApplied: DateText;
  status: Status;
  nextStep: string;
  followUpDate: DateText;
  link: string; // job posting URL: "" or an http(s) address
  notes: string;
}

/** The name of any field of an application, e.g. "company" or "followUpDate". */
type JobField = keyof JobApplication;

/** The raw text typed into each field of the add/edit form, before it is checked. */
type FormValues = Record<JobField, string>;

/** An error message for each form field that failed validation. */
type FieldErrors = Partial<Record<JobField, string>>;

/** The result of checking the form: either a clean application or the errors to show. */
type FormResult =
  | { ok: true; job: JobApplication }
  | { ok: false; errors: FieldErrors };

/** What is saved under STORAGE_KEY in localStorage. */
interface StoredData {
  version: number;
  jobs: JobApplication[];
}

/** The contents of a downloaded backup file. */
interface BackupFile extends StoredData {
  app: "JobTrack";
  exportedAt: string; // ISO date and time, e.g. "2026-12-08T18:30:00.000Z"
}

/** The result of reading a backup file chosen by the user. */
type BackupResult =
  | { ok: true; jobs: JobApplication[]; skipped: number }
  | { ok: false; message: string };

/** The result of reading saved data from localStorage when the page opens. */
interface LoadResult {
  jobs: JobApplication[];
  warning?: string; // set when the saved data couldn't be read or storage is blocked
}

/** The three pages. Each one matches a URL hash: #dashboard, #applications, #board. */
type ViewName = "dashboard" | "applications" | "board";

interface ViewInfo {
  title: string;
  subtitle: string;
}

/** The choices in the "Sort" dropdown on the Applications page. */
type SortKey = "newest" | "oldest" | "company" | "followup" | "status";

/** A function that orders two applications, as used by Array.prototype.sort. */
type Comparator = (a: JobApplication, b: JobApplication) => number;

/** "All" or a single status: the value of the status filter dropdown. */
type StatusFilter = Status | "All";

/** Everything that decides which applications the table shows, and in what order. */
interface ListOptions {
  search: string;
  status: StatusFilter;
  sort: SortKey;
}

/** How urgent a follow-up date is. style.css gives each state its own color. */
type DueState = "overdue" | "today" | "soon" | "later";

interface DueInfo {
  label: string; // e.g. "Overdue · 2 days", "Today", "In 3 days"
  state: DueState;
}

/** The numbers on the dashboard's four stat cards. */
interface DashboardStats {
  total: number;
  addedThisWeek: number; // applied in the last 7 days, including today
  active: number; // not yet Offer or Rejected
  followUpsDue: number; // active applications with a follow-up date today or earlier
  interviews: number; // currently Interview, Passed Interview, or Offer
  interviewRate: number; // percent of all applications
  offers: number;
  rejected: number;
}

/** How many applications are in one status, for the dashboard's pipeline breakdown. */
interface StatusCount {
  status: Status;
  count: number;
  percent: number;
}

/** One column of the CSV export: which field it holds and its header text. */
interface CsvColumn {
  field: JobField;
  header: string;
}

/** The icons defined as <symbol id="i-..."> in index.html. */
type IconName =
  | "dashboard" | "list" | "board" | "plus" | "search" | "download" | "upload"
  | "sheet" | "x" | "edit" | "trash" | "external" | "calendar" | "briefcase"
  | "activity" | "chat" | "star" | "lock" | "clock" | "arrow" | "check";

/** A button shown inside a notification, such as "Undo". */
interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastOptions {
  error?: boolean;
  action?: ToastAction;
}

/** Any element whose `.value` the add/edit form reads and writes. */
type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

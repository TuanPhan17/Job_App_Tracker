// ---------- SETTINGS ----------
// Fixed values used across the app. Nothing here touches the page.

/** The localStorage key. Unchanged from the JavaScript version, so existing data still loads. */
const STORAGE_KEY = "jobtrack.applications.v2";

/** If saved data can't be read, the original text is copied here instead of being lost. */
const DAMAGED_DATA_KEY = "jobtrack.applications.damaged";

/** The format version written into saved data and backups. */
const DATA_VERSION = 2;

/** The seven pipeline stages, in order. `as const` lets TypeScript build the Status type from this list. */
const STATUSES = [
  "Applied",
  "Heard Back",
  "Assessment",
  "Interview",
  "Passed Interview",
  "Offer",
  "Rejected"
] as const;

/** Statuses where the process is over, so no follow-up is needed. */
const CLOSED_STATUSES: readonly Status[] = ["Offer", "Rejected"];

/** Statuses that mean the application made it at least to an interview. */
const INTERVIEW_STATUSES: readonly Status[] = ["Interview", "Passed Interview", "Offer"];

/** Every field of an application, in the order the form shows them. */
const JOB_FIELDS: readonly JobField[] = [
  "id",
  "company",
  "role",
  "location",
  "status",
  "dateApplied",
  "followUpDate",
  "nextStep",
  "link",
  "notes"
];

/** The longest text each field may hold. These match the maxlength attributes in index.html. */
const MAX_LENGTH = {
  id: 100,
  company: 100,
  role: 160,
  location: 120,
  nextStep: 220,
  link: 2000,
  notes: 5000
} as const;

/** Backup files larger than this are refused. Browsers only give localStorage about 5 MB anyway. */
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

/** How long notifications stay on screen, in milliseconds. Ones with a button (like Undo) stay longer. */
const TOAST_DURATION = 3500;
const TOAST_WITH_ACTION_DURATION = 6500;

/** Each CSV column's field and header live together so they can't drift apart. */
const CSV_COLUMNS: readonly CsvColumn[] = [
  { field: "company", header: "Company" },
  { field: "role", header: "Role" },
  { field: "location", header: "Location" },
  { field: "dateApplied", header: "Date Applied" },
  { field: "status", header: "Status" },
  { field: "nextStep", header: "Next Step" },
  { field: "followUpDate", header: "Follow-up Date" },
  { field: "link", header: "Link" },
  { field: "notes", header: "Notes" }
];

/** The title and subtitle shown at the top of each page. */
const VIEWS: Record<ViewName, ViewInfo> = {
  dashboard: {
    title: "Dashboard",
    subtitle: "A quick look at where your job search stands."
  },
  applications: {
    title: "Applications",
    subtitle: "Every application in one place. Search, filter, and update."
  },
  board: {
    title: "Pipeline",
    subtitle: "Drag a card to another column to change its status, or select a card and press the ← → arrow keys."
  }
};

/** The data type used while dragging a pipeline card, so other drags (files, text) are ignored. */
const DRAG_TYPE = "application/x-jobtrack-id";

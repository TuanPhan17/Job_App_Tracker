# JobTrack: Project Summary

This document explains how JobTrack is built, what changed in the final version, and why. It's meant to support the methodology, technical implementation, and testing sections of our final paper for IS312 Web Design and Programming. The test evidence is in [TESTING.md](TESTING.md), and setup instructions are in [README.md](README.md).

## 1. Overview

JobTrack helps a student keep track of job applications: where they applied, what stage each application is at, when to follow up, and what to do next. It runs entirely in the browser. There's no account, no server and no database, and the data stays on the user's own computer in the browser's `localStorage`.

The earlier version was one JavaScript file (`app.js`, 942 lines), `index.html` and `style.css`. Our professor liked its light design and layout but pointed out that the project didn't use TypeScript, which the final project requires, and asked us to explain how data is stored. The final version keeps the same design and features and adds:

- the code rewritten in TypeScript, split into 14 small files
- a set of bug fixes and usability and accessibility improvements
- automated tests and documented browser tests
- this documentation

## 2. Application architecture

JobTrack is a **single-page application** with three views: Dashboard, Applications and Pipeline. All three are in `index.html`, and the app shows one at a time based on the URL hash (`#dashboard`, `#applications`, `#board`), so the browser's Back button works and each view can be bookmarked.

### 2.1 Layers

| Layer | Files | Responsibility |
| --- | --- | --- |
| Structure | `index.html` | The page skeleton, the SVG icons, the three views and the add/edit `<dialog>` |
| Presentation | `css/style.css` | All styling: design tokens, layout, components, breakpoints |
| Types and settings | `src/types.ts`, `src/constants.ts` | The shape of the data and fixed values (statuses, limits, storage keys) |
| Data rules (no page access) | `src/utils.ts`, `src/applications.ts` | Cleaning and validating data, sorting, searching, statistics, CSV and backup formats. These are "pure" functions: they take values and return values, so they can be tested without a browser |
| State and storage | `src/state.ts` | The one list of applications in memory, saving and loading `localStorage`, and the actions that change the list (add, edit, delete, undo, change status) |
| Views | `src/templates.ts`, `src/dashboard.ts`, `src/table.ts`, `src/board.ts`, `src/editor.ts`, `src/toast.ts` | Drawing each part of the page and handling its interactions |
| Input and output | `src/data-transfer.ts` | CSV export and JSON backup and restore |
| Start-up | `src/dom.ts`, `src/main.ts` | Finding page elements, page navigation, page-wide event listeners, starting the app |

### 2.2 How data flows

Every change follows the same path, so there's only one place where data is saved:

```
User action (click, drag, key press, form submit)
        │
        ▼
Event handler            main.ts, board.ts, editor.ts, data-transfer.ts
        │
        ▼
State action             state.ts: saveApplication, setStatus, deleteJob, replaceJobs …
        │  updates the `jobs` array
        ▼
commitChanges()          saveJobs() → localStorage   then   renderAll()
                                                              │
                                     ┌────────────────────────┼─────────────────────┐
                                     ▼                        ▼                     ▼
                              renderDashboard()         renderTable()         renderBoard()
```

Redrawing all three views after each change is simple and fast enough for a personal tracker with hundreds of entries, and it means the views can never disagree with each other.

### 2.3 Event handling

Instead of attaching a listener to every row and card, the app uses **event delegation**: one `click`, one `change` and one `keydown` listener on the document read `data-` attributes on the element that was clicked, such as `data-edit="<id>"`, `data-delete="<id>"` or `data-action="add"`. Rows and cards can be redrawn at any time without re-attaching listeners.

## 3. Development and implementation approach

1. **Review.** We read the whole JavaScript version and listed what each part did. We also noted likely bugs, inconsistencies and accessibility problems.
2. **Confirm.** We ran the original version next to the new one to confirm the important bugs before fixing them (for example, the dialog closing while selecting text).
3. **Split and type.** We split `app.js` into files by responsibility and converted each one to TypeScript with the strictest common compiler settings. We fixed every type error properly instead of silencing it.
4. **Keep the design.** We kept the HTML structure and CSS design. CSS changes were limited to contrast, focus outlines, error messages and fixes for layout problems found in testing.
5. **Fix and improve.** Each bug was fixed with the smallest clear change (see section 10).
6. **Test.** We wrote automated unit tests for the data rules and ran browser tests for every feature at five screen sizes (see section 11 and TESTING.md).
7. **Document.** We wrote the README, this summary and the testing report.

**Tools.** VS Code, Node.js and npm, the TypeScript compiler, Git and GitHub. The upgrade was carried out with **Claude Code**, an AI coding assistant, which also ran the browser tests in TESTING.md through browser automation. As TESTING.md notes, the team should repeat the key tests by hand.

## 4. HTML, CSS, JavaScript and TypeScript

### 4.1 HTML

- **Semantic structure:** `<aside>` for the sidebar, `<nav>` for the page links, `<main>` for the content, `<header>` for the page header and each dashboard panel, `<section>` for each view, panel and board column, `<table>` for the applications list.
- **Native `<dialog>`** for adding and editing. It gives a real modal with a dimmed backdrop, Escape to close, and focus kept inside the dialog. The form uses `novalidate` so the app can show its own clear messages instead of the browser's pop-ups.
- **Accessibility:**
  - every field has a `<label>`, and error messages are linked with `aria-describedby` and `aria-invalid`
  - the result count and notifications use `aria-live` so screen readers announce them
  - board cards and columns have descriptive `aria-label`s
  - the active page link has `aria-current="page"`
  - there is a "Skip to main content" link and a `<noscript>` message
- **Icons** are inline SVG `<symbol>`s reused with `<use>`, so there are no image files to load.

### 4.2 CSS

- **Design tokens:** colors, radius and shadows are CSS custom properties at the top of the file, such as `--text-3` and `--danger`. Each status has one "tone" (`[data-tone="offer"]`, …) that sets its color everywhere: labels, board columns, chart bars and avatars.
- **Layout** uses CSS Grid for the app shell, the dashboard and the board, and Flexbox inside components.
- **Responsive breakpoints:**

  | Width | Change |
  | --- | --- |
  | ≤ 1300 px | The applications table turns into stacked cards |
  | ≤ 1100 px | Dashboard stats go to two columns and the panels stack |
  | ≤ 860 px | The sidebar becomes a compact top bar with tabs, and the icon buttons hide their text visually (screen readers still hear it) |
  | ≤ 560 px | Phone layout: the page header stacks and spacing tightens |
  | ≤ 400 px | Very small phones: the tab icons are hidden so the labels fit |

- **Motion:** respects `prefers-reduced-motion`. Focus outlines are visible for keyboard users and also show in Windows high-contrast mode.

### 4.3 JavaScript (compiled output)

The browser runs the JavaScript in `js/`, which the TypeScript compiler generates from `src/`. The compiled code is readable: it keeps our comments and has the same structure as the source, without the types. Some features it uses:

- `localStorage`, `JSON`, `Blob` and `URL.createObjectURL` for saving and downloading
- `File.text()` for reading backup files
- HTML5 drag-and-drop events
- the `storage` event for syncing tabs
- `crypto.randomUUID()` for ids, with a fallback

### 4.4 TypeScript

All application logic is written in TypeScript (`src/`, 1,720 lines across 14 files). `npm run build` runs `tsc` to produce `js/`.

**Compiler settings (`tsconfig.json`):**

| Setting | Why |
| --- | --- |
| `strict: true` | Turns on all the main checks, including `strictNullChecks` (values that might be `null` must be checked before use) and `noImplicitAny` |
| `noUncheckedIndexedAccess` | Reading `list[i]` gives `T \| undefined`, so code must handle a missing item |
| `noImplicitReturns`, `noFallthroughCasesInSwitch` | Every path through a function returns a value. No accidental fall-through in `switch` |
| `noUnusedLocals`, `noUnusedParameters` | Catches leftover code |
| `target: ES2022`, `lib: [ES2022, DOM, DOM.Iterable]` | Modern JavaScript that all current browsers support, plus types for browser APIs |
| `rootDir: src`, `outDir: js` | Source and output kept in separate folders |

**Classic scripts instead of modules.** Browsers refuse to load JavaScript modules on pages opened with `file://`. Our users (and graders) expect to double-click `index.html`, so the files are compiled as ordinary scripts that share one global scope. `index.html` loads them in dependency order with `defer`. `types.ts` contains only types, so its compiled file is empty and isn't loaded, which is a nice demonstration that TypeScript types disappear at runtime.

## 5. TypeScript improvements

These are the main places where TypeScript makes the app safer than the JavaScript version.

**1. A single source of truth for statuses.** The seven statuses are listed once, and the `Status` type is built from that list. A typo like `"Interveiw"` anywhere in the code is a compile error.

```ts
const STATUSES = ["Applied", "Heard Back", "Assessment", "Interview",
                  "Passed Interview", "Offer", "Rejected"] as const;
type Status = (typeof STATUSES)[number];   // "Applied" | "Heard Back" | …
```

**2. An interface for the data.** `JobApplication` describes exactly what is saved in `localStorage` and in backups. Every function that creates, changes, sorts or exports an application is checked against it.

```ts
interface JobApplication {
  id: string;
  company: string;
  role: string;
  location: string;
  dateApplied: DateText;   // "YYYY-MM-DD" or ""
  status: Status;
  nextStep: string;
  followUpDate: DateText;
  link: string;
  notes: string;
}
```

**3. `unknown` for outside data, narrowed with type guards.** Anything from `JSON.parse` (storage or a backup file) starts as `unknown`, so it can't be used until it's checked. Type guards such as `isRecord`, `isList` and `isStatus` do the checking, and `normalizeJob` turns a checked object into a `JobApplication`.

```ts
function isStatus(value: unknown): value is Status {
  return STATUSES.some(status => status === value);
}
```

**4. Discriminated unions for results.** Validation and backup reading return either a success or a failure, and TypeScript makes the caller handle both.

```ts
type FormResult =
  | { ok: true; job: JobApplication }
  | { ok: false; errors: FieldErrors };   // FieldErrors = Partial<Record<JobField, string>>
```

**5. Typed lookup tables.** `Record<SortKey, Comparator>` guarantees there is a sort function for every option in the sort menu, and `Record<JobField, FormControl>` guarantees the form has a control for every field.

**6. A generic, checked element lookup.** `byId` returns the exact element type and fails with a clear message if the HTML changes, instead of failing later with "cannot read properties of null".

```ts
function byId<T extends HTMLElement>(id: string, type: { new (): T }): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) {
    throw new Error(`JobTrack: the element #${id} is missing or has the wrong type.`);
  }
  return element;
}
// const searchInput = byId("searchInput", HTMLInputElement);  → HTMLInputElement
```

**7. No escape hatches.** The source has no `any`, no `@ts-ignore`, no `!` non-null assertions and no type casts. The only `as` is `as const` on fixed lists.

## 6. User interface and responsive design

- **Same look as before.** The light theme, sidebar, cards, colors, typography (Inter) and layout are unchanged. Colors were only darkened slightly where text didn't meet WCAG AA contrast (TESTING.md, section 5).
- **Three views:**
  - **Dashboard:** four stat cards, a pipeline breakdown bar and list, upcoming follow-ups and recent applications.
  - **Applications:** search, status filter, sort menu and a table with a status menu, posting link, edit and delete buttons on each row.
  - **Pipeline:** seven columns of cards.
- **Feedback:** every action shows a short notification ("Added Summit Software", "Acme Corp moved to Interview"). Errors are red. Deleting and restoring offer Undo, and a notification stays open while the mouse or keyboard focus is on it.
- **Forms:** required fields are marked, problems are explained under each field, and the first problem gets focus. A link to the posting appears in the dialog once a valid link is entered.
- **Keyboard:** every control can be reached with Tab. Board cards open with Enter or Space and move between columns with ← and →. Escape closes the dialog and asks first if there are unsaved changes.
- **Empty states:** a welcome screen for new users, and a "No matches" message with a "Clear filters" button when a search finds nothing.
- **Responsive:** checked at 320, 375, 768, 1310 and 1440 px wide with no sideways page scrolling (TESTING.md, TC-30).

## 7. Data structures and localStorage

### 7.1 In memory

The app keeps one array, `let jobs: JobApplication[]`, in `state.ts`. The views never change it directly. They call state actions (`saveApplication`, `setStatus`, `moveStatus`, `deleteJob`, `replaceJobs`), and each of those updates the array and then calls `commitChanges()`, which saves and redraws.

Other structures:

- `STATUSES` (fixed ordered list) gives the board column order and the "Pipeline stage" sort.
- `CLOSED_STATUSES` (Offer, Rejected) and `INTERVIEW_STATUSES` (Interview, Passed Interview, Offer) drive the statistics.
- `SORTERS: Record<SortKey, Comparator>` maps each sort option to a comparison function.
- `VIEWS: Record<ViewName, ViewInfo>` holds each page's title and subtitle.
- `CSV_COLUMNS` lists the field and header of each CSV column.
- `MAX_LENGTH` holds each field's length limit (company 100, role 160, notes 5,000 characters, …).

### 7.2 In localStorage

| Key | Contents |
| --- | --- |
| `jobtrack.applications.v2` | `{"version": 2, "jobs": [ … ]}` as JSON text. The same key and format as the earlier version, so existing data keeps working |
| `jobtrack.applications.damaged` | Only created if the main key ever holds unreadable data. A copy is kept here so it isn't lost |

- **Loading** (`loadJobs`) happens once at start-up:
  - It reads the key and parses the JSON.
  - It accepts either the object format or a plain list.
  - It cleans every entry with `normalizeJob`: text is trimmed and cut to its length limit, unknown statuses become "Applied", impossible dates are cleared, unsafe links are removed, entries without a company or job title are dropped, and repeated ids are replaced.
  - If storage is blocked or the data is damaged, the app still opens and explains what happened.
- **Saving** (`saveJobs`) happens after every change. If the browser's storage is full (`QuotaExceededError`) or unavailable, the user is told that the change wasn't saved and is asked to download a backup.
- **Syncing tabs:** the browser fires a `storage` event in other tabs when a value changes, and JobTrack reloads its list when that happens.
- **Why `localStorage` instead of cookies:** cookies are sent to a server with every request and hold only about 4 KB. JobTrack has no server, so `localStorage` (about 5 MB per site, never sent over the network) is the right fit.
- **Limits:**
  - data is tied to one browser profile and one site address
  - it can be erased by clearing site data
  - it isn't encrypted
  - it's limited to text (hence JSON)
  - the README explains these to users and recommends regular backups

## 8. CSV export and JSON backup

| | CSV export | JSON backup |
| --- | --- | --- |
| Purpose | Open the data in Excel or Google Sheets | A complete copy that can be restored into JobTrack |
| File name | `jobtrack-YYYY-MM-DD.csv` | `jobtrack-backup-YYYY-MM-DD.json` |
| Contents | Header and one row per application (newest first), 9 columns | `{"app": "JobTrack", "version": 2, "exportedAt": "…", "jobs": [ … ]}` |
| Details | Every cell is quoted and inner quotes are doubled. Lines end with CRLF. A UTF-8 byte-order mark helps Excel show accents. Cells starting with `=`, `+`, `-`, `@`, a tab or a return get a leading `'` so spreadsheets don't run them as formulas (CSV injection) | Pretty-printed JSON. Ids are kept so a restore gives back exactly the same data |

**Restoring a backup** (`restoreBackup` → `parseBackup`):

1. Refuse files over 5 MB.
2. Parse the JSON. Invalid JSON → "That file isn't valid JSON, so nothing was restored."
3. Accept a backup object or a plain list. Anything else → "That file isn't a JobTrack backup…"
4. Clean every entry with the same `normalizeJob` used for storage, and count the skipped ones.
5. If no valid entries remain → "No valid applications were found in that backup."
6. Ask before replacing existing applications.
7. Replace, save, redraw, and offer **Undo**.

Downloads are made in the browser with a `Blob` and a temporary link, so no server is involved.

## 9. Technical and design decisions

| Decision | Reason | Alternative considered |
| --- | --- | --- |
| TypeScript compiled with `tsc` only, no bundler | Meets the TypeScript requirement with the least tooling. The output is readable JavaScript we can explain line by line | Vite or webpack: more setup and more to explain, and the bundled output is harder to read |
| Classic scripts loaded in order, not ES modules | Opening `index.html` from disk (`file://`) keeps working | ES modules: cleaner imports, but they need a web server |
| Commit the compiled `js/` folder | The app runs right after cloning, with no install or build. The professor can open it directly | Build on install: an extra step for anyone who only wants to run it |
| No framework (React, etc.) | The course focuses on HTML, CSS, JavaScript and TypeScript. The app is small enough to manage by hand | React or Vue: a bigger download, and more than the project needs |
| `localStorage`, no backend | Private by default, works offline, nothing to host, matches the professor's request | A database and server, which the project brief said not to add |
| Keep the storage key and format (`v2`) | Existing users' data and backups keep working with no migration | A new format would need conversion code |
| Redraw all views after each change | Simple and always consistent | Updating single elements: faster in theory but more code and more chances for bugs |
| Show our own error messages (`novalidate`) | Clear messages next to the field, consistent in every browser, easy to test | Browser pop-up validation: wording and look differ between browsers |
| Pure functions for the data rules | Can be unit tested in Node without a browser | Mixing logic with page updates, which is hard to test |
| Node's built-in test runner | No extra dependencies | Jest or Vitest: more packages to install |
| Only small color changes | The professor liked the design. Only contrast problems were fixed | A redesign wasn't wanted |

## 10. Changes from the previous version

### 10.1 Structure and tooling

| Before | After |
| --- | --- |
| One JavaScript file, `app.js` (942 lines) | 14 TypeScript files in `src/` (1,720 lines, including comments), compiled to `js/` |
| No build step, no `package.json` | `package.json` with `build`, `watch`, `typecheck` and `test` scripts, plus `tsconfig.json` |
| No automated tests | 35 unit tests (`tests/`) and a documented browser test plan (`TESTING.md`) |
| `style.css` in the project root | `css/style.css` |
| No sample data | `samples/demo-applications.json` (8 made-up applications) |

### 10.2 Bug fixes

1. The edit dialog closed, losing typed text, when text was selected and the mouse released outside the dialog.
2. Unreadable saved data was overwritten by the next save. It's now kept under a separate key and the user is told.
3. Escape or a backdrop click discarded unsaved changes without asking.
4. A link like "notalink" was accepted. When a link was rejected, the rest of the form still saved without it.
5. Impossible dates (such as February 30) were accepted. A future "date applied" or a follow-up before the date applied were allowed.
6. Sorting by date was inconsistent when dates were blank.
7. "In the last 7 days" counted 8 days.
8. "Follow-up soonest" sorted closed applications by their old follow-up dates.
9. Board columns accepted any dragged content, such as selected text, not just cards, and tried to use it as an application id.
10. Layout problems with long text: the table was too wide on desktop, long titles spilled out of board cards, and a navigation label was cut off on 320 px phones.

### 10.3 Improvements

- **Validation:** messages under each field instead of one notification.
- **Keyboard:** board cards move with the ← → keys, and there is a "Skip to main content" link.
- **Accessibility:**
  - WCAG AA text contrast
  - visible focus outlines
  - screen-reader names kept for icon buttons on phones
  - labelled board columns and cards
  - live result counts
- **Dashboard:** clicking a status in the breakdown opens the matching applications.
- **Edit dialog:** an "Open posting" link for the saved job posting.
- **Safety:** restoring a backup can be undone, backups over 5 MB are refused, and the CSV formula guard also covers cells starting with a tab or return.
- **Sync:** changes made in another tab appear automatically.
- **Notifications:** they pause while hovered or focused, and at most three are shown at once.
- **Clearer messages,** for example "Saved changes to Summit Software" instead of "Changes saved", and restore errors that say nothing was changed.
- **Storage problems:** the user is warned when storage is full or blocked instead of failing silently.

### 10.4 Kept the same

- The light-mode design and layout.
- All seven statuses and every field.
- The storage key and backup format, so existing data still works.
- Every original feature: dashboard, search, filter and sort, the board, follow-up labels, undo delete, CSV export, and JSON backup and restore.

## 11. Testing and evaluation results

Full details are in [TESTING.md](TESTING.md). In summary:

- **TypeScript:** `npm run typecheck` and `npm run build` finish with **0 errors** under strict settings.
- **Unit tests:** **35 of 35 pass**. They cover:
  - cleaning and validation
  - all five sort orders
  - search and filter
  - dashboard statistics
  - follow-up labels
  - CSV output and formula protection
  - backup round trips
  - backups from the earlier version
  - eight kinds of corrupted file
  
  To check that the tests can catch a real bug, the link safety check was broken on purpose: two tests failed, as they should.
- **Browser tests:** **33 test cases**, all passing after fixes. They covered:
  - adding, editing, deleting and undo
  - validation
  - dashboard numbers (checked against values worked out by hand)
  - search, filter and sort
  - status changes by menu, mouse drag and keyboard
  - the unsaved-changes prompt
  - persistence after reload, and syncing across tabs
  - CSV and JSON export and restore
  - 8 corrupted backups and a messy backup
  - damaged storage
  - five screen sizes
  - the skip link
  - opening from `file://`
  - console errors
- **Problems found:** 22 issues were found and corrected (TESTING.md, section 6). Two were confirmed by running the original version. The layout problems with long text and on very small phones only showed up during browser testing.
- **Not yet tested:** other browsers (Safari, Firefox, Edge), real touch devices, screen readers, real file downloads opened in Excel, and full storage. These are listed in TESTING.md, section 7.

## 12. Limitations and future improvements

**Current limitations**

- Data stays in one browser on one device. Moving it requires a backup file.
- Drag-and-drop doesn't work on touch screens (the status menu and edit dialog do).
- Restoring replaces all applications. It can't merge two sets.
- English only, with US date formatting.
- `localStorage` isn't encrypted and can be cleared by the browser or the user.
- Only tested in Chromium-based browsers so far.

**Possible future improvements**

- Merge on restore, with duplicate detection by company, role and link.
- Touch-friendly drag-and-drop on the board.
- A status history for each application, so the dashboard can show how long each stage took.
- Reminders using browser notifications when a follow-up is due.
- Optional cloud sync with an account (this would need a backend, which is outside this project's scope).
- More automated tests for the page itself (for example with Playwright), alongside the existing unit tests.
- Dark mode.

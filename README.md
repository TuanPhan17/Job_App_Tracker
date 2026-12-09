# JobTrack

A clean, private job application tracker that runs entirely in your browser. There's no account and no server: your data stays in your own browser on your own computer.

JobTrack is our final team project for **IS312 Web Design and Programming**. It's written in **TypeScript** and compiled to plain JavaScript, with HTML and CSS for the page and design.

## Features

- **Dashboard**: totals, active applications, interview rate, offers, a pipeline breakdown, upcoming and overdue follow-ups, and your most recent applications. Click a status in the breakdown to see those applications.
- **Applications table**: search across company, role, location, status, next step, and notes. Filter by status, sort five ways, and change a status right from the row.
- **Pipeline board**: a Kanban board with a column for each of the seven stages: *Applied, Heard Back, Assessment, Interview, Passed Interview, Offer,* and *Rejected*. Drag a card to another column to change its status, or select a card and press the **←** and **→** arrow keys.
- **Add, edit, and delete**: one dialog for every field: company, job title, location, status, date applied, follow-up date, next step, job posting link, and notes. Problems are explained next to the field (for example, a follow-up date before the date applied). If you close the dialog with unsaved changes, it asks first.
- **Follow-up reminders**: follow-up dates are labeled *Overdue*, *Today*, *Tomorrow*, or *In N days* so nothing slips.
- **Job posting links**: open a posting from the table or from the edit dialog. `https://` is added if you leave it out.
- **Undo**: deleting an application or restoring a backup shows an **Undo** button for a few seconds. The message stays open while your mouse is over it.
- **CSV export**: open your applications in Excel or Google Sheets.
- **JSON backup and restore**: download every application as one file and restore it later or on another computer. Restored files are checked before anything is replaced.
- **Automatic saving**: every change is saved right away in the browser's `localStorage`. Other open tabs update too.
- **Notifications**: short messages confirm each action and explain any problem.
- **Responsive**: works on desktop, tablet, and phone. On narrow screens the sidebar becomes a compact header with tabs.
- **Accessible**: works with the keyboard, has a "Skip to main content" link, labels for screen readers, and colors that meet WCAG AA contrast.

## Technologies

| Part | Technology |
| --- | --- |
| Structure | HTML5 (including the `<dialog>` element and drag-and-drop) |
| Design | CSS3 (custom properties, Flexbox, Grid, media queries), with the [Inter](https://rsms.me/inter/) font from Google Fonts. The app falls back to the system font if Inter can't load |
| Logic | TypeScript 7, compiled to JavaScript (ES2022) |
| Data storage | The browser's `localStorage` |
| Tests | Node.js's built-in test runner (`node --test`) |

There are no frameworks or runtime libraries. TypeScript is the only development dependency.

## Folder structure

```
index.html              Page structure, icons, and the add/edit dialog
css/style.css           All styling. Design tokens (colors, radius, shadows) are at the top
src/                    TypeScript source code. Edit these files
  types.ts              Interfaces and types shared by every file
  constants.ts          Statuses, storage keys, length limits, CSV columns, page titles
  utils.ts              Small helpers: escaping text, checking links, dates
  applications.ts       Data rules: cleaning, validation, sorting, search, stats, CSV, backups
  dom.ts                Typed references to the page elements the app uses
  toast.ts              Notifications
  state.ts              The list of applications, plus saving and loading from localStorage
  templates.ts          Small pieces of HTML (icons, status labels, avatars)
  dashboard.ts          Dashboard page
  table.ts              Applications table
  board.ts              Pipeline board, drag-and-drop, and keyboard moves
  editor.ts             Add/edit dialog and its error messages
  data-transfer.ts      CSV export, JSON backup, and restore
  main.ts               Starts the app, page navigation, and page-wide events
js/                     JavaScript compiled from src/ by `npm run build`. Don't edit by hand
tests/                  Automated tests
samples/                demo-applications.json: 8 made-up applications for trying the app
package.json            npm scripts and the TypeScript dependency
tsconfig.json           TypeScript compiler settings
TESTING.md              Test cases and results
PROJECT_SUMMARY.md      How the project is built and why
```

Status colors live only in `css/style.css` (the `[data-tone]` rules), so changing a color there updates it everywhere.

## Running the app

The compiled JavaScript is already in `js/`, so you can run JobTrack without installing anything.

**Option 1: open the file.** Double-click `index.html`, or drag it into a browser window.

**Option 2: use a local web server.** This is handier while editing:

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>. In VS Code, the **Live Preview** extension also works (the project's `.vscode/settings.json` already points it at `index.html`).

**Demo data:** click **Restore backup** and choose `samples/demo-applications.json` to load 8 example applications.

> Each way of opening the app has its own separate storage (see [How data is stored](#how-data-is-stored)), so applications saved at `http://localhost:8000` won't appear when you open `index.html` from disk, and the other way around.

## Working on the code (TypeScript)

You'll need [Node.js](https://nodejs.org/) (tested with version 26). Then, in the project folder:

```bash
npm install
```

This installs TypeScript into `node_modules/` (it isn't committed to Git).

| Command | What it does |
| --- | --- |
| `npm run build` | Compiles `src/*.ts` into `js/*.js` |
| `npm run watch` | Recompiles each time you save a `.ts` file |
| `npm run typecheck` | Checks types without writing any files |
| `npm test` | Builds, then runs the automated tests |

Always edit the files in `src/`, then run `npm run build` (or keep `npm run watch` running) and refresh the browser. Commit both `src/` and `js/` so the app still runs for anyone who just opens `index.html`.

**Why the scripts aren't ES modules:** browsers block JavaScript modules on pages opened straight from disk (`file://`). So that double-clicking `index.html` keeps working, each compiled file is a plain script, and `index.html` loads them in order with `defer`. Each file only uses code from files loaded before it, and `main.ts` loads last and starts the app.

## How data is stored

JobTrack saves everything in the browser's **`localStorage`**, not in cookies and not on a server.

**How it works**

- `localStorage` is a small key-value store built into every modern browser. It keeps data after a refresh and after the browser is closed and reopened.
- JobTrack keeps all applications under one key, `jobtrack.applications.v2`, as JSON text:

  ```json
  {
    "version": 2,
    "jobs": [
      {
        "id": "8b266cd6-57d1-4811-a06c-620fbb9932cf",
        "company": "Summit Software",
        "role": "Software Engineer Intern",
        "location": "Seattle, WA",
        "dateApplied": "2026-12-07",
        "status": "Applied",
        "nextStep": "Wait for the recruiter's reply",
        "followUpDate": "2026-12-14",
        "link": "https://careers.example.com/jobs/123",
        "notes": ""
      }
    ]
  }
  ```

- **When it's read:** once, when the page opens. Every entry is checked and cleaned (see `normalizeJob` in `src/applications.ts`). If the saved text can't be read, the app starts empty, keeps the damaged text under `jobtrack.applications.damaged` so nothing is lost, and shows a message.
- **When it's written:** right after every change (add, edit, delete, status change, restore). There's no Save button to forget.
- **Other tabs:** when one tab saves, the browser tells other open tabs (the `storage` event), and they reload the list.
- **Why not cookies?** Cookies are sent to the web server with every request and hold only about 4 KB. JobTrack has no server, so cookies would add size and send personal data over the network for no benefit. `localStorage` stays in the browser.

**Limits to know about**

- **One browser, one device.** Data isn't shared between browsers (Chrome and Safari keep separate copies) or computers. Use **Download backup** and **Restore backup** to move it.
- **One origin.** Storage belongs to the site address, so `file://…/index.html`, `http://localhost:8000` and a hosted copy each have their own data.
- **Can be erased.** Clearing browsing data or site data deletes it, and private or incognito windows forget it when closed. Safari can also remove a site's storage after several days without a visit. **Download a backup now and then.**
- **Size.** Browsers allow about 5 MB per site. That's thousands of applications, but if it ever fills up, JobTrack says the change wasn't saved and asks you to download a backup.
- **Not encrypted.** Anyone using the same computer account and browser can read it. Don't store passwords or other secrets in the notes.
- **Text only.** `localStorage` stores strings, so the list is converted to JSON when saved and parsed when loaded.

**Backups and restores**

- **Download backup** saves `jobtrack-backup-YYYY-MM-DD.json` with `app`, `version`, `exportedAt`, and `jobs`.
- **Restore backup** accepts these files, backups from the earlier JavaScript version (same format), and plain JSON lists of applications. Before replacing anything it checks the file:
  - Files over 5 MB, invalid JSON, or files that aren't JobTrack backups are refused and nothing changes.
  - Entries without a company and job title are skipped and counted.
  - Unknown statuses become *Applied*, impossible dates are cleared, and links that aren't `http`/`https` are removed.
  - Repeated ids are replaced, and you're asked to confirm before your current applications are replaced. Undo is available right after.
- **Export CSV** saves `jobtrack-YYYY-MM-DD.csv` (newest first). Every cell is quoted and the file starts with a UTF-8 marker so Excel shows accented characters correctly. Cells that start with `=`, `+`, `-` or `@` get a leading `'` so spreadsheets don't run them as formulas.

## Testing

```bash
npm test
```

This compiles the TypeScript and runs 35 automated tests of the data rules: validation, cleaning, sorting, search, statistics, follow-up labels, CSV, and backups. [TESTING.md](TESTING.md) lists every test case, including the browser tests, with the expected and actual results, the bugs found and fixed, and what still needs to be checked by hand.

## Known limitations

- Data lives in one browser on one device. There's no sync or account (by design, to keep it private and serverless).
- Dragging cards uses HTML5 drag-and-drop, which touch screens don't support. On phones and tablets, change a status from the table or the edit dialog.
- Restoring a backup replaces your current applications. It doesn't merge them.
- The only interface language is English, and dates use US formatting (for example, "Dec 8, 2026").
- Tested in Chromium-based browsers. Safari, Firefox and Edge, real phones, and screen readers still need to be checked by hand (see [TESTING.md](TESTING.md), section 7).

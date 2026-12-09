# JobTrack: Testing and Evaluation

This document records the tests run on JobTrack 2.0 (the TypeScript version), what was expected, what actually happened, and the problems found and fixed along the way. It only lists tests that were actually run. Section 7 lists what still has to be checked by hand.

## 1. Test environment

| Item | Version or detail |
| --- | --- |
| Date of testing | December 8, 2026 (dates in the results, such as "Overdue · 3 days", are relative to this day) |
| Operating system | macOS (Darwin 25.6) |
| Node.js / npm | v26.7.0 / 11.19.0 |
| TypeScript | 7.0.2 (`tsc`) |
| Main test browser | The browser built into the Claude desktop app (Chromium 156) |
| Second browser | Google Chrome 158 in headless mode (used for the `file://` test) |
| Local web server | `python3 -m http.server 8000` (Python 3.14.2) |

**Who ran the tests.** The automated tests (section 3) can be re-run by anyone with `npm test`. The browser tests (section 4) were run by Claude Code, the AI coding assistant used for this upgrade. It used browser automation to click, type, drag and press keys in the real page, then read the page, the notifications and `localStorage` to check the result. None of these tests were done by hand by a team member, so the team should repeat the key ones by hand (section 7) before presenting.

## 2. Summary

| Area | How it was tested | Result |
| --- | --- | --- |
| TypeScript compilation | `npm run typecheck`, `npm run build`, `npm run watch` | Pass (0 errors) |
| Data rules (validation, sorting, search, stats, CSV, backups) | 35 automated unit tests | 35 of 35 pass |
| Add, edit, delete, undo | Browser tests TC-04 to TC-08, TC-15, TC-16 | Pass |
| Search, filter, sort | TC-11 to TC-13 | Pass |
| Pipeline status changes and drag-and-drop | TC-14, TC-17 to TC-19 | Pass |
| Dashboard statistics and follow-ups | TC-09, TC-11 | Pass |
| localStorage persistence and old data | TC-01 to TC-03, TC-22, TC-23, TC-28 | Pass |
| CSV export | TC-24 and unit tests | Pass |
| JSON backup and restore | TC-25 to TC-27, TC-29 and unit tests | Pass |
| Invalid input and damaged files | TC-04, TC-05, TC-10, TC-26 to TC-28 | Pass |
| Responsive layouts | TC-30 (320 to 1440 px wide) | Pass after 4 layout fixes |
| Keyboard use and accessibility | TC-19 to TC-21, TC-31, contrast check (section 5) | Pass, with one open item (placeholder contrast) |
| Opening `index.html` directly from disk | TC-32 | Pass |
| Browser console errors | TC-33 | No errors from the new version |

## 3. TypeScript compilation and automated tests

### 3.1 Compilation

| ID | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| TS-01 | `npm run typecheck` (`tsc --noEmit`) with `strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noUnusedLocals` and `noUnusedParameters` on | 0 errors | 0 errors | Pass |
| TS-02 | `npm run build` | One `.js` file in `js/` for each `.ts` file in `src/`, with no errors | 14 files written to `js/`, no errors. `js/types.js` has no code because types are removed when compiling | Pass |
| TS-03 | `npm run watch` | Starts and reports 0 errors | "Found 0 errors. Watching for file changes." | Pass |
| TS-04 | Search the source for loose typing | No `any`, no `@ts-ignore`, no `!` non-null assertions, no type casts | None found. The only `as` is `as const` on fixed lists | Pass |

### 3.2 Unit tests (`npm test`)

The tests use Node's built-in test runner, so there is nothing extra to install. `tests/load-app.mjs` loads the compiled `js/constants.js`, `js/utils.js` and `js/applications.js` into a sandbox, so the tests check the same code the browser runs.

Result: **35 tests, 35 passed, 0 failed.**

| File | Tests |
| --- | --- |
| `tests/applications.test.mjs` (28 tests) | normalizeJob keeps a valid application unchanged · trims text, enforces length limits, and fixes bad values · rejects entries without a company or job title · creates an id when one is missing · normalizeJobs drops invalid entries and replaces repeated ids · validateForm accepts a valid form and trims the values · keeps the id when editing · reports every problem with a message · rejects a follow-up date before the date applied · allows blank dates and a blank link · sorting: newest and oldest both put undated applications last · company A-Z ignores capital letters · follow-up soonest ignores closed applications · pipeline stage follows the order of the statuses · search matches any text field, ignoring case · status filter shows only that status · computeStats counts totals, the last 7 days, follow-ups, interviews, and offers · computeStats handles an empty list without dividing by zero · countByStatus lists all seven statuses with counts and percentages · upcomingFollowUps lists active follow-ups, most urgent first · dueInfo labels follow-up dates by urgency · buildCsv writes a header and one quoted row per application, newest first · buildCsv protects spreadsheets from formula injection · a backup restores exactly the same applications · parseBackup reads backups made by the earlier JavaScript version · also accepts a plain list of applications · skips invalid entries and counts them · refuses corrupted or unrelated files (8 kinds of bad file) |
| `tests/utils.test.mjs` (7 tests) | escapeHTML turns HTML characters into harmless text · safeLink keeps web links, adds https://, and blocks other schemes · isWebAddress also requires a real host name · isStatus accepts exactly the seven statuses · isValidDate accepts only real YYYY-MM-DD dates · date helpers count days without time-zone shifts · plural and tone |

**Checking that the tests can fail.** To make sure the tests really check something, the link safety check in the compiled `js/utils.js` was broken on purpose, so it accepted any link. Two tests failed, as they should ("normalizeJob trims text…" and "safeLink keeps web links…"). After rebuilding, all 35 passed again.

## 4. Browser tests

The app was served from `http://localhost:8000`. For most tests the app held 10 test applications covering all seven statuses. One of them had HTML in its name (`<img src=x onerror=…>Evil Corp`) to test that user input can't run code. Every result below was read from the page or from `localStorage` after the action.

### 4.1 Starting up and existing data

| ID | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| TC-01 | Open the app with empty storage, then click Export CSV, Download backup and both Restore buttons | Welcome screen instead of empty stats. Export and backup explain there is nothing to save yet. Restore opens the file picker. No console messages | Welcome screen shown and stats hidden. Toasts: "Nothing to export yet. Add an application first." and "Nothing to back up yet. Add an application first." Both Restore buttons triggered the hidden file input that opens the picker. Console empty | Pass |
| TC-02 | Add an application in the **original** JavaScript version (commit `7b1422e`), then open the new version in the same browser | The new version shows the same application, because it uses the same storage key and format | 1 application shown (Legacy Labs, Heard Back, next step and link intact). Console empty | Pass |
| TC-03 | Restore a backup file downloaded from the original version | Restores with every field unchanged | 1 application restored. Every field (id, dates, status, link, next step) matched the original | Pass |

### 4.2 Adding and editing (validation)

| ID | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| TC-04 | Open "Add application" and submit the empty form | Messages under Company and Job title, focus moves to Company, nothing saved | "Enter the company name." and "Enter the job title." shown, both fields marked `aria-invalid`, focus on Company, still 1 saved application | Pass |
| TC-05 | Company of only spaces, date applied in the future (2027-01-15), follow-up before it (2027-01-10), link "notalink" | Four messages, nothing saved | "Enter the company name.", "The date applied can't be in the future.", "The follow-up date can't be before the date applied.", "Enter a web address, such as https://careers.example.com/job/123." Dialog stayed open and nothing was saved | Pass |
| TC-06 | Fix the company name | Its message disappears as you type | Message hidden and `aria-invalid` removed | Pass |
| TC-07 | Submit a valid application with the link `jobs.northwind.example.com/qa-42` and the notes `Referral from Dana. <b>bold?</b>` | Saved, dialog closes, toast. `https://` is added to the link. The HTML in the notes is kept as text, never shown as bold | Dialog closed, toast "Added Northwind Health", saved link `https://jobs.northwind.example.com/qa-42`, notes saved as typed, and the page never contained a real `<b>` element | Pass |
| TC-08 | Open the application again, change location, status and next step, then save | Dialog says "Edit application" and "Save changes", shows Delete and an "Open posting" link. Changes are saved | All of that shown. The "Open posting" link pointed to the saved posting. Location "Remote", status "Assessment" and next step were saved, still 2 applications, toast "Saved changes to Northwind Health" | Pass |

### 4.3 Dashboard

| ID | Test | Expected (worked out by hand from the test data, today = Dec 8) | Actual | Result |
| --- | --- | --- | --- | --- |
| TC-09 | Dashboard with the 10 test applications | Total 10, 5 applied Dec 2 to Dec 8. Active 8 (not Offer or Rejected), 2 follow-ups due (Dec 5 and Dec 8). Interviews 3 (Interview, Passed Interview, Offer) = 30%. Offers 1, rejected 1. Breakdown 2/2/2/1/1/1/1. Follow-ups ordered by date, with the closed application's follow-up left out | Exactly as expected. The follow-up list read: Initech "Overdue · 3 days", Globex "Today", Wayne Enterprises "Tomorrow", Northwind Health "In 2 days", Acme Corp "In 6 days", hooli "Dec 20, 2026". Recent list showed the 5 newest | Pass |
| TC-10 | The application named `<img src=x onerror=…>Evil Corp` with the job title `<script>…</script>Role` | Shown as plain text. No script runs | Shown as text on the dashboard, table and board. No injected image or script ran | Pass |
| TC-11 | Click "Interview" in the pipeline breakdown | Opens Applications filtered to Interview | Went to `#applications`, filter set to Interview, "1 of 10" shown (Initech) | Pass |

### 4.4 Search, filter and sort

| ID | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| TC-12 | Search "REMOTE" | Not case-sensitive, matches location | "2 of 10": Globex, Northwind Health | Pass |
| | Search "panel" (only appears in notes) | Notes are searched | "1 of 10": Initech | Pass |
| | Search "intern" with the Applied filter on | Both conditions apply | "1 of 10": Acme Corp | Pass |
| | Search "zzz" | Empty-state message with "Clear filters" | "0 of 10", table hidden, "No matches" message with "Nothing matches your search or filter." and a "Clear filters" button | Pass |
| | Click "Clear filters" | Search and filter reset | Search empty, filter "All", "10 applications" | Pass |
| TC-13 | Each of the 5 sort options | Newest/oldest by date applied. Company A to Z ignores capital letters. Follow-up soonest puts the most urgent first and blank or closed ones last. Pipeline stage follows the seven statuses in order | All five orders correct. For example, "hooli" sorted between Globex and Initech, and the follow-up order was Overdue, Today, Tomorrow, In 2 days, In 6 days, Dec 20, then the ones with no follow-up | Pass |

### 4.5 Status changes, delete and undo

| ID | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| TC-14 | Change Acme Corp's status to Interview from its table row | Saved, everything updates | Saved as Interview, toast "Acme Corp moved to Interview", dashboard Interviews went from 3 to 4, Acme appeared in the board's Interview column | Pass |
| TC-15 | Delete Globex with its row's delete button, then click Undo | Removed with an Undo toast. Undo puts it back in the same place | 9 saved and toast "Deleted Globex" with an Undo button. After Undo: 10 saved, same position in storage and in the table, toast "Restored Globex" | Pass |
| TC-16 | Delete Umbrella from inside the edit dialog, keep the mouse over the toast for 7.5 seconds, then click Undo | Dialog closes. The toast stays while the mouse is over it, even past its normal 6.5 seconds. Undo works | Dialog closed, 9 saved, toast still there after 7.5 seconds, Undo brought back 10 | Pass |

### 4.6 Pipeline board

| ID | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| TC-17 | Drag the Legacy Labs card with the mouse into the Assessment column | Status saved as Assessment, drag highlight removed | Saved as Assessment, no highlight classes left behind, edit dialog not opened by mistake | Pass |
| TC-18 | Drop plain text (like selected text) on the Offer column, then drop a real card there (simulated drag events) | Plain text is ignored. A real card is accepted and the column is highlighted | Plain text: drop refused, status unchanged (Interview). Real card: accepted, column highlighted, status saved as Offer | Pass |
| TC-19 | Select the Globex card and press → once, ← three times, then Enter | Moves one stage per key press, stops at Applied, keeps focus on the card. Enter opens it | → moved it to Assessment with focus kept on the card. ← ×3 moved it to Applied and it stopped there. Enter opened the editor for Globex | Pass |

### 4.7 Edit dialog safety

| ID | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| TC-20 | Type a note, press Escape and answer "Cancel" to the question. Click the dimmed backdrop and answer "Cancel". Press Escape and answer "OK" | Asks before throwing away changes. Cancel keeps the dialog open. OK closes it without saving | Asked "Discard the changes you made to this application?" each time. Cancel kept it open (twice), OK closed it, and the note was not saved | Pass |
| TC-21 | Drag-select text in the Company field and release the mouse outside the dialog | Dialog stays open | New version: dialog stayed open and nothing was asked. Clicking the backdrop with no changes closed it without asking. **Original version: the same action closed the dialog and lost the typed text** (bug, fixed) | Pass |

### 4.8 Saving and sharing data

| ID | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| TC-22 | Reload the page after making changes | Applications are still there | After every reload in testing the saved applications came back. For example, a next step changed in storage showed up after reloading | Pass |
| TC-23 | Open the app in a second tab and change a status there | Second tab shows the same data. The first tab updates without a reload | Second tab listed the same 10 applications. After the change, the first tab's board showed hooli in Interview | Pass |
| TC-24 | Export CSV | File `jobtrack-YYYY-MM-DD.csv`. Starts with a UTF-8 byte-order mark so Excel reads accents correctly. Header and one row per application, every cell in quotes | File `jobtrack-2026-12-08.csv`, type `text/csv;charset=utf-8`, first bytes `EF BB BF`, 11 lines (header and 10 rows) ending in CRLF, toast "CSV exported (10 applications)". Read with Python's `csv` module: 11 rows of 9 columns, "Seattle, WA" kept as one cell, quotes inside cells kept correctly | Pass |
| TC-25 | Download a backup, delete 2 applications, restore the backup, then Undo. Restore again but answer "Cancel" | Backup has `app`, `version`, `exportedAt`, `jobs`. Restoring asks first, replaces the data and offers Undo. Cancel changes nothing | File `jobtrack-backup-2026-12-08.json` with those 4 keys and 10 applications. Asked "Replace your 8 applications with the 10 applications in this backup?", then 10 saved, identical to the backup. Undo brought back 8. Cancel left the data unchanged | Pass |
| TC-26 | Restore 8 kinds of bad file: invalid JSON, a CSV file, binary data, an empty file, the wrong JSON shape, `jobs` that isn't a list, an empty `jobs` list, and a file over 5 MB | Each is refused with a clear message. The data isn't touched and the user isn't asked to confirm | All 8 refused with a red message: "That file isn't valid JSON, so nothing was restored." (4 files), "That file isn't a JobTrack backup, so nothing was restored." (2), "No valid applications were found in that backup." (1), "That file is too large to be a JobTrack backup (the limit is 5 MB)." (1). Still 10 saved each time | Pass |
| TC-27 | Restore a messy backup: repeated ids, status "Hired", date "2026-02-30", follow-up "next week", a `javascript:` link, notes as a number, entries missing a company or title, a string and `null` | Usable entries are cleaned up and kept. The rest are skipped and counted | 2 restored and 4 skipped. Bad status became "Applied", bad dates became blank, the `javascript:` link was removed, "fabrikam.example.com/jobs" became `https://fabrikam.example.com/jobs`, the repeated id got a new one. The skip message was reworded after this test (see issue 22) and checked again: "Restored 1 application, skipped 3 invalid entries (each needs a company and job title)". Undo then restored the earlier data exactly | Pass |
| TC-28 | Put half-written JSON in `localStorage`, then reload | App opens, tells the user, and keeps the damaged data instead of overwriting it | Opened empty with the red message "Your saved data couldn't be read, so JobTrack started empty. The original was kept in browser storage under "jobtrack.applications.damaged"." The damaged text was copied to that key. One console warning explains the cause. **Original version: logged an error, then the next save overwrote the damaged data and no copy was kept** (bug, fixed) | Pass |
| TC-29 | Restore `samples/demo-applications.json` | 8 demo applications load | "Restored 8 applications". All 7 statuses present. A separate Node check also parsed the file with 0 skipped | Pass |

### 4.9 Layout, keyboard and loading

| ID | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| TC-30 | Check each view at 1440×900, 1310×900 (desktop), 768×1024 (tablet), 375×812 (phone) and 320×640 (small phone), with very long names and next steps | No sideways scrolling of the page or table. Only the board scrolls sideways on phones. The dialog fits the screen | **Problems found and fixed:** (1) the table was 57 px too wide at 1440 px, and (2) 18 px too wide at 1310 px, because of long unbroken text. (3) Long job titles spilled out of board cards. (4) "Applications" in the phone navigation was cut off by 2 px at 320 px. **After the fixes:** no page or table overflow at any size. The board scrolls inside itself (7 columns). The dialog fits on a phone (20 px margins, one column). The icon-only sidebar buttons on phones still have names for screen readers. 0 of 10 board cards overflow | Pass after fixes |
| TC-31 | Press Tab once on page load, then Enter | A "Skip to main content" link appears and moves focus to the main area without changing the page | Link appeared on the first Tab. Enter moved focus to `main` and stayed on Applications | Pass |
| TC-32 | Open `index.html` straight from disk (`file://`, no server) in headless Chrome | The app loads and works, because it doesn't use ES modules | Title "Applications · JobTrack", both status lists filled (14 options), result count shown, 7 board columns drawn, no console messages | Pass |
| TC-33 | Watch the console during all the tests above | No errors from the new version | No errors. The only warning was the intended one in TC-28. The only error came from the original version, which was loaded on purpose for the comparison in TC-28 | Pass |

## 5. Color contrast check

Contrast ratios were calculated with the WCAG formula. Normal text needs at least 4.5:1 (WCAG AA). The design keeps the same colors, just slightly darker where they failed.

| Text | Before | After |
| --- | --- | --- |
| Muted text on the page background | `#8a93a6`, 2.86:1 (fail) | `#687082`, 4.60:1 |
| Muted text on white | 3.09:1 (fail) | 4.97:1 |
| "Heard Back" label | `#0b7ea8`, 4.07:1 (fail) | `#0a6f94`, 5.00:1 |
| "Assessment" label | `#b4630b`, 4.05:1 (fail) | `#a85a0a`, 4.64:1 |
| "Passed Interview" label | `#0b8775`, 3.91:1 (fail) | `#0a7a6a`, 4.63:1 |
| "Offer" label | `#23893f`, 3.93:1 (fail) | `#1f7a38`, 4.76:1 |
| "Rejected" label and error text | `#c93552`, 4.48:1 (fail) | `#c0304d`, 4.88:1 |
| Placeholder hints in form fields | `#aab1c0`, 2.15:1 | `#7a8294`, 3.85:1 (better, still under 4.5:1. Every field has a visible label, so no information depends on the hint) |

## 6. Issues found and corrections

"Code review" means the problem was found by reading the original code. "Browser test" means it showed up while running the app. Where the table says "confirmed in the original", the original version was run to show the bug before fixing it.

| # | Issue | Found by | Correction | Checked by |
| --- | --- | --- | --- | --- |
| 1 | Selecting text in the dialog and releasing the mouse outside it closed the dialog and lost the typed text | Code review, confirmed in the original | The dialog only closes when the press **and** the release both happen outside it | TC-21 |
| 2 | Damaged saved data was silently overwritten by the next save | Code review, confirmed in the original | Damaged data is copied to `jobtrack.applications.damaged` and the user is told | TC-28 |
| 3 | Escape or a backdrop click threw away unsaved changes without asking | Code review | Asks "Discard the changes…?" first | TC-20 |
| 4 | A link like "notalink" was accepted as `https://notalink/`. A rejected link was dropped while the rest still saved | Code review | Links need a real host name. An invalid link stops the save with a message under the field | TC-05, unit tests |
| 5 | Impossible dates such as 2026-02-30 were accepted | Code review | Dates are checked against the real calendar | TC-27, unit tests |
| 6 | A future "date applied" or a follow-up before the date applied were allowed | Code review | Clear messages under each field | TC-05 |
| 7 | Sorting with blank dates was inconsistent (two blank dates compared differently depending on order) | Code review | One shared date comparison that always puts blanks last | Unit tests |
| 8 | "In the last 7 days" counted 8 days | Code review | Counts today and the 6 days before it | TC-09, unit tests |
| 9 | "Follow-up soonest" sorted closed (Offer or Rejected) applications by their old follow-up dates | Code review | Closed applications go last | TC-13, unit tests |
| 10 | Board columns accepted any dragged content, such as selected text, not just cards, and tried to use it as an application id | Code review | Board drags use their own data type, so other drops are ignored | TC-18 |
| 11 | Statuses could only be changed on the board with a mouse | Code review | ← and → keys move the selected card | TC-19 |
| 12 | On phones the icon-only sidebar buttons had no name for screen readers (`display: none` text) | Code review | The text is visually hidden instead, plus a tooltip | TC-30 |
| 13 | Several text colors were below WCAG AA contrast | Code review | Darkened slightly (section 5) | Section 5 |
| 14 | Table too wide at 1440 px and 1310 px with long text | Browser test | Long words wrap, and the "Next:" line is cut off after 2 lines | TC-30 |
| 15 | Long job titles spilled out of board cards | Browser test | Long words wrap inside the card | TC-30 |
| 16 | "Applications" cut off in the phone navigation at 320 px | Browser test | Navigation icons are hidden below 400 px wide | TC-30 |
| 17 | Changes made in one tab didn't show in another open tab | Code review | Listens for the browser's `storage` event and reloads the data | TC-23 |
| 18 | Restoring a backup couldn't be undone | Code review | The restore message has an Undo button | TC-25 |
| 19 | Very large files could be read as backups | Code review | Files over 5 MB are refused | TC-26 |
| 20 | The CSV formula-injection guard missed cells starting with a tab or carriage return | Code review | Those cells are protected too | Unit tests |
| 21 | The new skip link (`href="#main"`) would have triggered the page's hash routing and jumped to the dashboard | Code review during the upgrade | Handled in code: it moves focus without changing the page | TC-31 |
| 22 | The "skipped N" restore message said entries had no company or title, even when they weren't applications at all | Browser test (TC-27) | Reworded: "skipped N invalid entries (each needs a company and job title)" | TC-27 re-check |

## 7. Still needs to be tested by hand

These were **not** tested and should be checked by the team before the final submission.

1. **Other browsers:** Safari, Firefox and Microsoft Edge. Only Chromium-based browsers were used.
2. **Real phones and tablets:** layouts were checked with emulated screen sizes only. On a real touch screen, check that the board scrolls sideways and that statuses can be changed from the table (touch screens can't drag cards with HTML5 drag-and-drop).
3. **Real downloads:** CSV and backup files were captured in the page instead of being saved to disk. Click each button, open the CSV in Excel or Google Sheets, and restore a downloaded backup file through the normal file picker.
4. **Closing and reopening the browser:** reloading and opening new tabs were tested. Fully quitting and reopening the browser was not.
5. **Screen readers:** labels and live messages were checked in the page's accessibility tree, not with VoiceOver or NVDA.
6. **Storage problems:** a full `localStorage` (about 5 MB) and a browser that blocks storage were not simulated. The messages for those cases exist in the code but weren't seen running.
7. **`file://` in other browsers:** opening `index.html` from disk was only tested in Chrome.
8. **Physical mouse drag:** TC-17 used an automated mouse drag. Try dragging a few cards by hand.

## 8. How to repeat the tests

```bash
npm install
npm run typecheck
npm test
```

For the browser tests, start a local server (`python3 -m http.server 8000`), open <http://localhost:8000>, and restore `samples/demo-applications.json` with **Restore backup** to load demo data. Then follow the steps in section 4.

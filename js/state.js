"use strict";
// ---------- APPLICATION STATE AND STORAGE ----------
// The list of applications lives in memory in `jobs`. Every change goes
// through the functions below, which save the list to localStorage right
// away and redraw the page, so nothing is lost on refresh.
/** Every application. Filled from localStorage when the page starts (see main.ts). */
let jobs = [];
// ---------- LOCALSTORAGE ----------
/** Reads the saved applications. Damaged data is copied aside instead of being thrown away. */
function loadJobs() {
    let saved;
    try {
        saved = localStorage.getItem(STORAGE_KEY);
    }
    catch {
        // Some browsers block storage entirely (for example when site data is disabled).
        return {
            jobs: [],
            warning: "This browser is blocking storage, so changes won't be saved. Download a backup before closing the page."
        };
    }
    if (saved === null)
        return { jobs: [] };
    try {
        const data = JSON.parse(saved);
        const list = isList(data) ? data : isRecord(data) ? data.jobs : undefined;
        if (!isList(list))
            throw new Error("Saved data has no list of applications.");
        return { jobs: normalizeJobs(list) };
    }
    catch (error) {
        console.warn("JobTrack: saved applications couldn't be read.", error);
        keepDamagedCopy(saved);
        return {
            jobs: [],
            warning: `Your saved data couldn't be read, so JobTrack started empty. The original was kept in browser storage under "${DAMAGED_DATA_KEY}".`
        };
    }
}
/** Saves a copy of unreadable data under another key, so the next save doesn't erase it. */
function keepDamagedCopy(text) {
    try {
        localStorage.setItem(DAMAGED_DATA_KEY, text);
    }
    catch {
        // Nothing more we can do; the warning toast still tells the user.
    }
}
/** Writes every application to localStorage. Returns false (and tells the user) if that fails. */
function saveJobs() {
    const data = { version: DATA_VERSION, jobs };
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return true;
    }
    catch (error) {
        const storageFull = error instanceof DOMException && error.name === "QuotaExceededError";
        showToast(storageFull
            ? "Browser storage is full, so this change wasn't saved. Download a backup to keep it."
            : "Couldn't save. Browser storage is unavailable, so download a backup to keep your work.", { error: true });
        return false;
    }
}
/** Saves, then redraws every page. Called after each change. */
function commitChanges() {
    saveJobs();
    renderAll();
}
// ---------- CHANGING APPLICATIONS ----------
function findJob(id) {
    return jobs.find(job => job.id === id);
}
/** Adds a new application or replaces the one with the same id. */
function saveApplication(job) {
    const index = jobs.findIndex(item => item.id === job.id);
    if (index === -1) {
        jobs.unshift(job);
        showToast(`Added ${job.company}`);
    }
    else {
        jobs[index] = job;
        showToast(`Saved changes to ${job.company}`);
    }
    commitChanges();
}
function setStatus(id, status) {
    const job = findJob(id);
    if (!job || job.status === status)
        return;
    job.status = status;
    commitChanges();
    showToast(`${job.company} moved to ${status}`);
}
/** Moves an application one stage forward (+1) or back (-1) in the pipeline. */
function moveStatus(id, step) {
    const job = findJob(id);
    if (!job)
        return;
    const next = STATUSES[STATUSES.indexOf(job.status) + step];
    if (next)
        setStatus(id, next);
}
/** Deletes an application and offers Undo, which puts it back in the same place. */
function deleteJob(id) {
    const index = jobs.findIndex(job => job.id === id);
    const removed = jobs[index];
    if (!removed)
        return;
    jobs.splice(index, 1);
    commitChanges();
    showToast(`Deleted ${removed.company}`, {
        action: {
            label: "Undo",
            onClick() {
                // Skip if it came back another way (for example, a restored backup).
                if (findJob(removed.id))
                    return;
                jobs.splice(Math.min(index, jobs.length), 0, removed);
                commitChanges();
                showToast(`Restored ${removed.company}`);
            }
        }
    });
}
/** Replaces every application at once (used by Restore backup and its Undo). */
function replaceJobs(newJobs) {
    jobs = newJobs;
    commitChanges();
}

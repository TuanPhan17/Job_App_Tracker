"use strict";
// ---------- CSV EXPORT, BACKUP, AND RESTORE ----------
// Files are created in the browser and downloaded directly; nothing is uploaded anywhere.
/** Starts a download of text content as a file. */
function downloadFile(filename, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    // Give the browser a moment to start the download before freeing the file.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportCsv() {
    if (jobs.length === 0) {
        showToast("Nothing to export yet. Add an application first.");
        return;
    }
    downloadFile(`jobtrack-${today()}.csv`, buildCsv(jobs), "text/csv;charset=utf-8");
    showToast(`CSV exported (${plural(jobs.length, "application")})`);
}
function downloadBackup() {
    if (jobs.length === 0) {
        showToast("Nothing to back up yet. Add an application first.");
        return;
    }
    const backup = createBackup(jobs);
    downloadFile(`jobtrack-backup-${today()}.json`, JSON.stringify(backup, null, 2), "application/json");
    showToast(`Backup downloaded (${plural(jobs.length, "application")})`);
}
/** Opens the file picker for Restore backup. */
function chooseBackupFile() {
    dom.restoreInput.click();
}
/** Checks a chosen backup file and, if it is valid, replaces the current applications with it. */
async function restoreBackup(file) {
    if (file.size > MAX_BACKUP_BYTES) {
        showToast("That file is too large to be a JobTrack backup (the limit is 5 MB).", { error: true });
        return;
    }
    let text;
    try {
        text = await file.text();
    }
    catch {
        showToast("That file couldn't be read. Try choosing it again.", { error: true });
        return;
    }
    const result = parseBackup(text);
    if (!result.ok) {
        showToast(result.message, { error: true });
        return;
    }
    const replacing = jobs.length > 0;
    if (replacing &&
        !confirm(`Replace your ${plural(jobs.length, "application")} with the ${plural(result.jobs.length, "application")} in this backup?`)) {
        return;
    }
    const previousJobs = jobs;
    replaceJobs(result.jobs);
    const skippedNote = result.skipped
        ? `, skipped ${result.skipped} invalid ${result.skipped === 1 ? "entry" : "entries"} (each needs a company and job title)`
        : "";
    showToast(`Restored ${plural(result.jobs.length, "application")}${skippedNote}`, replacing
        ? {
            action: {
                label: "Undo",
                onClick() {
                    replaceJobs(previousJobs);
                    showToast("Restore undone");
                }
            }
        }
        : {});
}
function setUpDataButtons() {
    dom.exportCsvButton.addEventListener("click", exportCsv);
    dom.backupButton.addEventListener("click", downloadBackup);
    dom.restoreButton.addEventListener("click", chooseBackupFile);
    dom.restoreInput.addEventListener("change", () => {
        const file = dom.restoreInput.files?.[0];
        if (file)
            void restoreBackup(file);
        // Reset so choosing the same file again still triggers a change.
        dom.restoreInput.value = "";
    });
}

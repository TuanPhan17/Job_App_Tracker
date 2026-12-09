"use strict";
// ---------- START THE APP ----------
// This file loads last (see the script tags in index.html), so every function
// from the other files exists by the time the code below runs.
// ---------- PAGES ----------
function isViewName(value) {
    return Object.hasOwn(VIEWS, value);
}
/** The page named in the URL hash ("#board" -> "board"), or the dashboard for anything else. */
function currentView() {
    const view = location.hash.slice(1);
    return isViewName(view) ? view : "dashboard";
}
/** Shows the page named in the URL hash and hides the others. */
function showView() {
    const view = currentView();
    const info = VIEWS[view];
    document.querySelectorAll("[data-section]").forEach(section => {
        section.hidden = section.dataset.section !== view;
    });
    document.querySelectorAll("[data-nav]").forEach(link => {
        if (link.dataset.nav === view) {
            link.setAttribute("aria-current", "page");
        }
        else {
            link.removeAttribute("aria-current");
        }
    });
    dom.pageTitle.textContent = info.title;
    dom.pageSubtitle.textContent = info.subtitle;
    document.title = `${info.title} · JobTrack`;
}
/** Redraws everything that shows application data. */
function renderAll() {
    dom.navCount.textContent = String(jobs.length);
    renderDashboard();
    renderTable();
    renderBoard();
}
// ---------- PAGE-WIDE EVENTS ----------
// One listener on the document handles clicks for every button, including
// buttons that are re-created each time a list is redrawn.
function handleClick(event) {
    const target = event.target;
    const action = closestElement(target, "[data-action]")?.dataset.action;
    // The skip link moves focus without changing the URL hash (which picks the page).
    if (action === "skip-to-main") {
        event.preventDefault();
        dom.main.focus();
    }
    if (action === "add")
        openEditor();
    if (action === "close-editor")
        closeEditor();
    if (action === "restore")
        chooseBackupFile();
    if (action === "delete-from-editor")
        deleteFromEditor();
    if (action === "clear-filters")
        clearFilters();
    const editId = closestElement(target, "[data-edit]")?.dataset.edit;
    if (editId)
        openEditor(editId);
    const deleteId = closestElement(target, "[data-delete]")?.dataset.delete;
    if (deleteId)
        deleteJob(deleteId);
    const status = closestElement(target, "[data-show-status]")?.dataset.showStatus;
    if (isStatus(status))
        showStatusInTable(status);
}
/** The status dropdown in each table row. */
function handleChange(event) {
    const select = closestElement(event.target, "[data-status-for]");
    const id = select?.dataset.statusFor;
    if (select instanceof HTMLSelectElement && id && isStatus(select.value)) {
        setStatus(id, select.value);
    }
}
/** Another tab changed the saved data: load it so this tab doesn't overwrite it with old data. */
function handleStorageChange(event) {
    if (event.key !== STORAGE_KEY && event.key !== null)
        return;
    jobs = loadJobs().jobs;
    renderAll();
}
function start() {
    const loaded = loadJobs();
    jobs = loaded.jobs;
    dom.statusFilter.insertAdjacentHTML("beforeend", statusOptions());
    setUpEditor();
    setUpDataButtons();
    setUpDragAndDrop();
    document.addEventListener("click", handleClick);
    document.addEventListener("change", handleChange);
    document.addEventListener("keydown", handleBoardKeys);
    dom.searchInput.addEventListener("input", renderTable);
    dom.statusFilter.addEventListener("change", renderTable);
    dom.sortSelect.addEventListener("change", renderTable);
    window.addEventListener("hashchange", showView);
    window.addEventListener("storage", handleStorageChange);
    renderAll();
    showView();
    if (loaded.warning)
        showToast(loaded.warning, { error: true });
}
start();

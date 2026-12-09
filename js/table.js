"use strict";
// ---------- APPLICATIONS PAGE (TABLE) ----------
/** Reads the search box and dropdowns. Unexpected values fall back to the defaults. */
function getListOptions() {
    const status = dom.statusFilter.value;
    const sort = dom.sortSelect.value;
    return {
        search: dom.searchInput.value,
        status: isStatus(status) ? status : "All",
        sort: isSortKey(sort) ? sort : "newest"
    };
}
function clearFilters() {
    dom.searchInput.value = "";
    dom.statusFilter.value = "All";
    renderTable();
}
/** Opens the Applications page showing only one status (used by the dashboard breakdown). */
function showStatusInTable(status) {
    dom.searchInput.value = "";
    dom.statusFilter.value = status;
    renderTable();
    location.hash = "#applications";
}
function createTableRow(job) {
    const company = escapeHTML(job.company);
    const id = escapeHTML(job.id);
    const followUp = activeFollowUp(job);
    return `
    <tr>
      <td class="col-company">
        <div class="company-cell">
          ${avatar(job.company)}
          <div>
            <div class="company-name">${company}</div>
            ${job.location ? `<div class="cell-sub">${escapeHTML(job.location)}</div>` : ""}
          </div>
        </div>
      </td>

      <td class="col-role">
        <div>${escapeHTML(job.role)}</div>
        ${job.nextStep ? `<div class="cell-sub">Next: ${escapeHTML(job.nextStep)}</div>` : ""}
      </td>

      <td class="col-status">${statusSelect(job)}</td>

      <td class="col-applied">${formatDate(job.dateApplied)}</td>

      ${followUp
        ? `<td class="col-follow">${dueBadge(followUp)}</td>`
        : `<td class="col-follow is-empty"><span class="cell-sub">—</span></td>`}

      <td class="col-actions">
        <div class="row-actions">
          ${job.link ? `
            <a class="icon-btn" href="${escapeHTML(job.link)}" target="_blank" rel="noopener noreferrer"
              title="Open job posting" aria-label="Open job posting for ${company} (opens in a new tab)">
              ${icon("external")}
            </a>` : ""}

          <button class="icon-btn" type="button" data-edit="${id}"
            title="Edit" aria-label="Edit ${company}">
            ${icon("edit")}
          </button>

          <button class="icon-btn danger" type="button" data-delete="${id}"
            title="Delete" aria-label="Delete ${company}">
            ${icon("trash")}
          </button>
        </div>
      </td>
    </tr>
  `;
}
function renderTable() {
    const shown = filterAndSort(jobs, getListOptions());
    dom.resultCount.textContent = shown.length === jobs.length
        ? plural(jobs.length, "application")
        : `${shown.length} of ${jobs.length}`;
    dom.tableBody.innerHTML = shown.map(createTableRow).join("");
    dom.tableWrap.hidden = shown.length === 0;
    dom.tableEmpty.hidden = shown.length > 0;
    if (jobs.length === 0) {
        dom.tableEmpty.innerHTML = `
      <h3>No applications yet</h3>
      <p>Add your first one to get started.</p>
      <button class="btn btn-primary" type="button" data-action="add">${icon("plus")} Add application</button>
    `;
    }
    else if (shown.length === 0) {
        dom.tableEmpty.innerHTML = `
      <h3>No matches</h3>
      <p>Nothing matches your search or filter.</p>
      <button class="btn btn-ghost" type="button" data-action="clear-filters">Clear filters</button>
    `;
    }
}

"use strict";
// ---------- DASHBOARD PAGE ----------
function renderStats() {
    const stats = computeStats(jobs);
    dom.statTotal.textContent = String(stats.total);
    dom.statTotalNote.textContent = `${stats.addedThisWeek} in the last 7 days`;
    dom.statActive.textContent = String(stats.active);
    dom.statActiveNote.textContent = stats.followUpsDue
        ? `${plural(stats.followUpsDue, "follow-up")} due`
        : "Nothing due right now";
    dom.statInterviews.textContent = String(stats.interviews);
    dom.statInterviewsNote.textContent = `${stats.interviewRate}% of applications`;
    dom.statOffers.textContent = String(stats.offers);
    dom.statOffersNote.textContent = `${stats.rejected} rejected`;
}
/** The stacked bar and the list of statuses. Each list row opens the Applications page filtered to that status. */
function renderBreakdown() {
    const counts = countByStatus(jobs);
    dom.breakdownBar.innerHTML = counts
        .filter(item => item.count > 0)
        .map(item => `
      <span data-tone="${tone(item.status)}"
        style="flex-grow:${item.count}"
        title="${item.status}: ${item.count}"></span>
    `).join("");
    dom.breakdownList.innerHTML = counts.map(item => `
    <li data-tone="${tone(item.status)}">
      <button class="breakdown-item" type="button" data-show-status="${item.status}"
        aria-label="${item.status}: ${plural(item.count, "application")}, ${item.percent}%. Show in Applications.">
        <span class="dot"></span>
        <span class="name">${item.status}</span>
        <span class="count">${item.count}</span>
        <span class="percent">${item.percent}%</span>
      </button>
    </li>
  `).join("");
}
/** Past-due follow-ups stay in the list, flagged so they stand out. */
function renderFollowUps() {
    const upcoming = upcomingFollowUps(jobs, 6);
    dom.followUpList.innerHTML = upcoming.length
        ? upcoming.map(job => `
        <button class="row-button" type="button" data-edit="${escapeHTML(job.id)}">
          ${avatar(job.company)}
          <span class="row-main">
            <span class="row-title">${escapeHTML(job.company)}</span>
            <span class="row-sub">${escapeHTML(job.nextStep || job.role)}</span>
          </span>
          ${dueBadge(job.followUpDate)}
        </button>
      `).join("")
        : `<p class="panel-empty">No follow-ups scheduled. Add a follow-up date to an application and it will show up here.</p>`;
}
function renderRecent() {
    dom.recentList.innerHTML = recentJobs(jobs, 5).map(job => `
    <button class="row-button" type="button" data-edit="${escapeHTML(job.id)}">
      ${avatar(job.company)}
      <span class="row-main">
        <span class="row-title">${escapeHTML(job.company)}</span>
        <span class="row-sub">${escapeHTML(job.role)}</span>
      </span>
      <span class="row-end">
        ${statusPill(job.status)}
        <span class="row-date">${formatDate(job.dateApplied)}</span>
      </span>
    </button>
  `).join("");
}
function renderDashboard() {
    const empty = jobs.length === 0;
    dom.dashboardEmpty.hidden = !empty;
    dom.dashboardContent.hidden = empty;
    if (empty)
        return;
    renderStats();
    renderBreakdown();
    renderFollowUps();
    renderRecent();
}

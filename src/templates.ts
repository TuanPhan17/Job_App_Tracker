// ---------- SHARED HTML PIECES ----------
// Small HTML snippets used on more than one page. Any text that came from the
// user goes through escapeHTML() before it is placed in the HTML.

function icon(name: IconName): string {
  return `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

/** The same company always gets the same avatar color (one of six in style.css). */
function avatarColor(name: string): number {
  let hash = 0;
  for (const character of name) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return hash % 6;
}

/** A colored square with the company's first letter. */
function avatar(company: string): string {
  const letter = company.trim().charAt(0).toUpperCase() || "?";
  return `<span class="avatar" data-avatar="${avatarColor(company)}" aria-hidden="true">${escapeHTML(letter)}</span>`;
}

function statusPill(status: Status): string {
  return `<span class="pill" data-tone="${tone(status)}">${escapeHTML(status)}</span>`;
}

/** A colored label such as "Overdue · 2 days" or "Tomorrow" for a follow-up date. */
function dueBadge(value: DateText): string {
  const due = dueInfo(value);
  return `<span class="due" data-due="${due.state}" title="Follow up on ${formatDate(value)}">${icon("clock")}${escapeHTML(due.label)}</span>`;
}

/** <option> tags for all seven statuses, with one of them selected. */
function statusOptions(selected?: Status): string {
  return STATUSES.map(status =>
    `<option value="${status}"${status === selected ? " selected" : ""}>${status}</option>`
  ).join("");
}

/** The status dropdown shown in each table row, styled to look like a status pill. */
function statusSelect(job: JobApplication): string {
  return `
    <select class="status-select"
      data-tone="${tone(job.status)}"
      data-status-for="${escapeHTML(job.id)}"
      aria-label="Status for ${escapeHTML(job.company)}">
      ${statusOptions(job.status)}
    </select>
  `;
}

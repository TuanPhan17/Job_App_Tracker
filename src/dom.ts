// ---------- PAGE ELEMENTS ----------
// Every element the app reads or updates, looked up once when the page loads.
// byId() checks each element's type, so a typo in an id or a changed tag in
// index.html shows a clear error instead of failing silently later.

/** Finds an element by id and checks it is the expected kind, e.g. byId("searchInput", HTMLInputElement). */
function byId<T extends HTMLElement>(id: string, type: { new (): T }): T {
  const element = document.getElementById(id);

  if (!(element instanceof type)) {
    throw new Error(`JobTrack: the element #${id} is missing or has the wrong type.`);
  }

  return element;
}

/** Returns the nearest element (the target itself or a parent) that matches the selector. */
function closestElement(target: EventTarget | null, selector: string): HTMLElement | null {
  if (!(target instanceof Element)) return null;

  const match = target.closest(selector);
  return match instanceof HTMLElement ? match : null;
}

/** True for the inputs, dropdowns, and text areas whose `.value` the app reads. */
function isFormControl(value: unknown): value is FormControl {
  return (
    value instanceof HTMLInputElement ||
    value instanceof HTMLSelectElement ||
    value instanceof HTMLTextAreaElement
  );
}

const dom = {
  // Layout and navigation
  main: byId("main", HTMLElement),
  pageTitle: byId("pageTitle", HTMLHeadingElement),
  pageSubtitle: byId("pageSubtitle", HTMLParagraphElement),
  navCount: byId("navCount", HTMLSpanElement),

  // Dashboard
  dashboardEmpty: byId("dashboardEmpty", HTMLDivElement),
  dashboardContent: byId("dashboardContent", HTMLDivElement),
  statTotal: byId("statTotal", HTMLDivElement),
  statTotalNote: byId("statTotalNote", HTMLDivElement),
  statActive: byId("statActive", HTMLDivElement),
  statActiveNote: byId("statActiveNote", HTMLDivElement),
  statInterviews: byId("statInterviews", HTMLDivElement),
  statInterviewsNote: byId("statInterviewsNote", HTMLDivElement),
  statOffers: byId("statOffers", HTMLDivElement),
  statOffersNote: byId("statOffersNote", HTMLDivElement),
  breakdownBar: byId("breakdownBar", HTMLDivElement),
  breakdownList: byId("breakdownList", HTMLUListElement),
  followUpList: byId("followUpList", HTMLDivElement),
  recentList: byId("recentList", HTMLDivElement),

  // Applications table
  searchInput: byId("searchInput", HTMLInputElement),
  statusFilter: byId("statusFilter", HTMLSelectElement),
  sortSelect: byId("sortSelect", HTMLSelectElement),
  resultCount: byId("resultCount", HTMLSpanElement),
  tableWrap: byId("tableWrap", HTMLDivElement),
  tableBody: byId("tableBody", HTMLTableSectionElement),
  tableEmpty: byId("tableEmpty", HTMLDivElement),

  // Pipeline board
  board: byId("board", HTMLDivElement),

  // Add/edit dialog
  editor: byId("editor", HTMLDialogElement),
  editorForm: byId("editorForm", HTMLFormElement),
  editorTitle: byId("editorTitle", HTMLHeadingElement),
  editorSubmit: byId("editorSubmit", HTMLButtonElement),
  editorDelete: byId("editorDelete", HTMLButtonElement),
  editorLinkOpen: byId("editorLinkOpen", HTMLAnchorElement),
  statusInput: byId("statusInput", HTMLSelectElement),

  // Data buttons and notifications
  exportCsvButton: byId("exportCsvBtn", HTMLButtonElement),
  backupButton: byId("backupBtn", HTMLButtonElement),
  restoreButton: byId("restoreBtn", HTMLButtonElement),
  restoreInput: byId("restoreInput", HTMLInputElement),
  toasts: byId("toasts", HTMLDivElement)
};

"use strict";
// ---------- PIPELINE PAGE (BOARD) ----------
// One column per status. Cards can be moved by dragging them with the mouse,
// or with the keyboard: select a card and press the left or right arrow key.
function createBoardCard(job) {
    const id = escapeHTML(job.id);
    const followUp = activeFollowUp(job);
    return `
    <article class="job-card" draggable="true" tabindex="0" role="button"
      data-edit="${id}" data-drag="${id}"
      aria-label="${escapeHTML(job.company)}, ${escapeHTML(job.role)}, ${job.status}. Press Enter to edit, or the left and right arrow keys to change the stage.">

      <div class="job-card-top">
        ${avatar(job.company)}
        <span class="job-card-company">${escapeHTML(job.company)}</span>
      </div>

      <div class="job-card-role">${escapeHTML(job.role)}</div>

      <div class="job-card-meta">
        <span>${formatDate(job.dateApplied)}</span>
        ${followUp ? dueBadge(followUp) : ""}
      </div>
    </article>
  `;
}
function renderBoard() {
    dom.board.innerHTML = STATUSES.map(status => {
        const stageJobs = jobs.filter(job => job.status === status).sort(SORTERS.newest);
        return `
      <section class="lane" data-stage="${status}" data-tone="${tone(status)}" aria-label="${status}, ${plural(stageJobs.length, "application")}">
        <header class="lane-header">
          <h3>${status}</h3>
          <span class="lane-count" aria-hidden="true">${stageJobs.length}</span>
        </header>

        <div class="lane-body">
          ${stageJobs.length
            ? stageJobs.map(createBoardCard).join("")
            : `<div class="lane-empty">Drop here</div>`}
        </div>
      </section>
    `;
    }).join("");
}
/** Puts keyboard focus back on a card after the board is redrawn. */
function focusBoardCard(id) {
    const card = dom.board.querySelector(`[data-drag="${CSS.escape(id)}"]`);
    card?.focus();
}
// ---------- KEYBOARD ----------
/** Board cards act like buttons: Enter or Space opens them, and the arrow keys move them between stages. */
function handleBoardKeys(event) {
    const card = closestElement(event.target, ".job-card");
    const id = card?.dataset.edit;
    // Only react when the card itself has focus.
    if (!card || !id || event.target !== card)
        return;
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openEditor(id);
    }
    else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        moveStatus(id, event.key === "ArrowRight" ? 1 : -1);
        focusBoardCard(id);
    }
}
// ---------- DRAG AND DROP ----------
/** True when the thing being dragged is one of our cards (not a file or a text selection). */
function isDraggingCard(event) {
    return event.dataTransfer?.types.includes(DRAG_TYPE) ?? false;
}
function clearDragStyles() {
    document.querySelectorAll(".dragging, .drag-over").forEach(element => {
        element.classList.remove("dragging", "drag-over");
    });
}
function setUpDragAndDrop() {
    document.addEventListener("dragstart", event => {
        const card = closestElement(event.target, "[data-drag]");
        const id = card?.dataset.drag;
        if (!card || !id || !event.dataTransfer)
            return;
        event.dataTransfer.setData(DRAG_TYPE, id);
        event.dataTransfer.effectAllowed = "move";
        card.classList.add("dragging");
    });
    document.addEventListener("dragend", clearDragStyles);
    document.addEventListener("dragover", event => {
        const lane = closestElement(event.target, ".lane");
        if (!lane || !isDraggingCard(event) || !event.dataTransfer)
            return;
        // Calling preventDefault is what tells the browser a drop is allowed here.
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        document.querySelectorAll(".lane.drag-over").forEach(other => {
            if (other !== lane)
                other.classList.remove("drag-over");
        });
        lane.classList.add("drag-over");
    });
    document.addEventListener("dragleave", event => {
        const lane = closestElement(event.target, ".lane");
        const enteredNode = event.relatedTarget instanceof Node ? event.relatedTarget : null;
        if (lane && !lane.contains(enteredNode)) {
            lane.classList.remove("drag-over");
        }
    });
    document.addEventListener("drop", event => {
        const lane = closestElement(event.target, ".lane");
        const stage = lane?.dataset.stage;
        if (!lane || !isDraggingCard(event) || !event.dataTransfer)
            return;
        event.preventDefault();
        clearDragStyles();
        const id = event.dataTransfer.getData(DRAG_TYPE);
        if (isStatus(stage))
            setStatus(id, stage);
    });
}

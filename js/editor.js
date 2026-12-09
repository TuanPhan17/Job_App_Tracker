"use strict";
// ---------- ADD / EDIT DIALOG ----------
/** Finds a form control by its name attribute and checks that it is an input, select, or textarea. */
function formField(name) {
    const field = dom.editorForm.elements.namedItem(name);
    if (isFormControl(field))
        return field;
    throw new Error(`JobTrack: the form field "${name}" is missing.`);
}
/** Every control in the form, keyed by the application field it edits. The Record type makes sure none is forgotten. */
const editorFields = {
    id: formField("id"),
    company: formField("company"),
    role: formField("role"),
    location: formField("location"),
    status: formField("status"),
    dateApplied: formField("dateApplied"),
    followUpDate: formField("followUpDate"),
    nextStep: formField("nextStep"),
    link: formField("link"),
    notes: formField("notes")
};
/** The form's values when the dialog opened, used to notice unsaved changes. */
let formSnapshot = "";
/** Remembers whether the current click started on the dimmed backdrop. */
let pressStartedOutside = false;
function isJobField(value) {
    return JOB_FIELDS.some(field => field === value);
}
function readForm() {
    return {
        id: editorFields.id.value,
        company: editorFields.company.value,
        role: editorFields.role.value,
        location: editorFields.location.value,
        status: editorFields.status.value,
        dateApplied: editorFields.dateApplied.value,
        followUpDate: editorFields.followUpDate.value,
        nextStep: editorFields.nextStep.value,
        link: editorFields.link.value,
        notes: editorFields.notes.value
    };
}
function hasUnsavedChanges() {
    return JSON.stringify(readForm()) !== formSnapshot;
}
// ---------- ERROR MESSAGES ----------
/** Shows (or clears, when message is "") the error under one field. */
function setFieldError(name, message) {
    const field = editorFields[name];
    const errorText = document.getElementById(`${name}Error`);
    if (message) {
        field.setAttribute("aria-invalid", "true");
    }
    else {
        field.removeAttribute("aria-invalid");
    }
    if (errorText) {
        errorText.textContent = message;
        errorText.hidden = !message;
    }
}
/** Shows every error and moves focus to the first field that needs fixing. */
function showFieldErrors(errors) {
    for (const name of JOB_FIELDS)
        setFieldError(name, errors[name] ?? "");
    const firstProblem = JOB_FIELDS.find(name => errors[name]);
    if (firstProblem)
        editorFields[firstProblem].focus();
}
/** Shows an "Open posting" link next to the field once the link looks valid. */
function updateLinkPreview() {
    const value = editorFields.link.value;
    const link = isWebAddress(value) ? safeLink(value) : "";
    dom.editorLinkOpen.hidden = !link;
    dom.editorLinkOpen.href = link || "#";
}
// ---------- OPENING AND CLOSING ----------
/** Opens the dialog to edit an application, or to add a new one when no id is given. */
function openEditor(id) {
    const job = id ? findJob(id) : undefined;
    if (id && !job)
        return;
    dom.editorForm.reset();
    showFieldErrors({});
    if (job) {
        for (const name of JOB_FIELDS)
            editorFields[name].value = job[name];
    }
    else {
        editorFields.id.value = "";
        editorFields.dateApplied.value = today();
        editorFields.status.value = "Applied";
    }
    dom.editorTitle.textContent = job ? "Edit application" : "Add application";
    dom.editorSubmit.textContent = job ? "Save changes" : "Add application";
    dom.editorDelete.hidden = !job;
    updateLinkPreview();
    formSnapshot = JSON.stringify(readForm());
    dom.editor.showModal();
    editorFields.company.focus();
}
function closeEditor() {
    dom.editor.close();
}
/** For accidental closes (Escape or a click outside): ask first if something was typed. */
function closeEditorSafely() {
    if (!hasUnsavedChanges() || confirm("Discard the changes you made to this application?")) {
        closeEditor();
    }
}
function deleteFromEditor() {
    const id = editorFields.id.value;
    closeEditor();
    if (id)
        deleteJob(id);
}
/** True when the mouse is outside the dialog box, i.e. on the dimmed backdrop. */
function isOutsideEditor(event) {
    const box = dom.editor.getBoundingClientRect();
    return (event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom);
}
// ---------- EVENTS ----------
function setUpEditor() {
    dom.statusInput.innerHTML = statusOptions("Applied");
    dom.editorForm.addEventListener("submit", event => {
        event.preventDefault();
        const result = validateForm(readForm());
        if (!result.ok) {
            showFieldErrors(result.errors);
            return;
        }
        closeEditor();
        saveApplication(result.job);
    });
    // Clear a field's error as soon as the user starts fixing it.
    dom.editorForm.addEventListener("input", event => {
        const target = event.target;
        if (!isFormControl(target))
            return;
        if (isJobField(target.name))
            setFieldError(target.name, "");
        if (target.name === "link")
            updateLinkPreview();
    });
    // Escape key: the browser fires "cancel" before closing the dialog.
    dom.editor.addEventListener("cancel", event => {
        event.preventDefault();
        closeEditorSafely();
    });
    // Clicking the backdrop closes the dialog, but only when the click both
    // starts and ends outside it. Without this check, dragging to select text
    // in a field and releasing the mouse outside the dialog would close it.
    dom.editor.addEventListener("mousedown", event => {
        pressStartedOutside = event.target === dom.editor && isOutsideEditor(event);
    });
    dom.editor.addEventListener("click", event => {
        if (pressStartedOutside && event.target === dom.editor && isOutsideEditor(event)) {
            closeEditorSafely();
        }
        pressStartedOutside = false;
    });
}

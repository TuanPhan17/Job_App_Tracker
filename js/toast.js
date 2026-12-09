"use strict";
// ---------- NOTIFICATIONS ----------
// Short messages ("toasts") in the corner of the screen. The container in
// index.html is an aria-live region, so screen readers announce them too.
/** The most notifications shown at once; older ones are removed first. */
const MAX_TOASTS = 3;
function showToast(message, options = {}) {
    const { error = false, action } = options;
    const toast = document.createElement("div");
    toast.className = error ? "toast error" : "toast";
    const text = document.createElement("span");
    text.textContent = message;
    toast.append(text);
    const duration = action ? TOAST_WITH_ACTION_DURATION : TOAST_DURATION;
    let timer = setTimeout(dismiss, duration);
    // Pause while the mouse or keyboard focus is on the toast, so there's time to click Undo.
    const pause = () => clearTimeout(timer);
    const resume = () => {
        clearTimeout(timer);
        timer = setTimeout(dismiss, duration);
    };
    toast.addEventListener("mouseenter", pause);
    toast.addEventListener("mouseleave", resume);
    toast.addEventListener("focusin", pause);
    toast.addEventListener("focusout", resume);
    if (action) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "toast-action";
        button.textContent = action.label;
        button.addEventListener("click", () => {
            dismiss();
            action.onClick();
        });
        toast.append(button);
    }
    while (dom.toasts.children.length >= MAX_TOASTS) {
        dom.toasts.firstElementChild?.remove();
    }
    dom.toasts.append(toast);
    function dismiss() {
        clearTimeout(timer);
        toast.classList.add("leaving");
        setTimeout(() => toast.remove(), 200);
    }
}

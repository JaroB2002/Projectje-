// =========================================================
// Eigen bevestigingsdialoog — vervangt de lelijke browser-native
// confirm()/alert() door iets dat bij de rest van de app past.
//
// Gebruik: await showConfirm({ title, message, confirmText, cancelText, danger })
// Geeft true terug bij bevestigen, false bij annuleren/wegklikken/Escape.
// =========================================================
import { esc } from "./helpers.js";

export function showConfirm(opts) {
  opts = opts || {};
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "fixed inset-0 z-[60] flex items-center justify-center p-4";
    overlay.innerHTML = `
      <div class="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" data-modal-backdrop></div>
      <div class="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 fade-in" role="alertdialog" aria-modal="true">
        ${opts.title ? `<h3 class="heading text-lg text-ink mb-2">${esc(opts.title)}</h3>` : ""}
        <p class="text-sm text-ink/70 leading-relaxed whitespace-pre-line">${esc(opts.message || "")}</p>
        <div class="mt-6 flex items-center justify-end gap-2">
          ${opts.cancelText !== null ? `<button data-modal-cancel class="text-sm font-semibold text-ink/50 hover:text-ink px-4 py-2.5 rounded-full hover:bg-ink/5">${esc(opts.cancelText || "Annuleren")}</button>` : ""}
          <button data-modal-confirm class="text-sm font-semibold text-white px-5 py-2.5 rounded-full ${opts.danger ? "bg-coral hover:bg-hovercoral" : "bg-teal hover:bg-hoverteal"}">${esc(opts.confirmText || "Bevestigen")}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    const confirmBtn = overlay.querySelector("[data-modal-confirm]");
    confirmBtn.focus();

    function cleanup(result) {
      document.removeEventListener("keydown", onKeydown);
      overlay.remove();
      resolve(result);
    }
    function onKeydown(e) {
      if (e.key === "Escape") cleanup(false);
      if (e.key === "Enter") cleanup(true);
    }
    const cancelBtn = overlay.querySelector("[data-modal-cancel]");
    if (cancelBtn) cancelBtn.addEventListener("click", () => cleanup(false));
    confirmBtn.addEventListener("click", () => cleanup(true));
    overlay.querySelector("[data-modal-backdrop]").addEventListener("click", () => cleanup(false));
    document.addEventListener("keydown", onKeydown);
  });
}

// Simpele mededeling met enkel een "OK"-knop, voor waar een alert() zou passen.
export function showAlert(opts) {
  opts = typeof opts === "string" ? { message: opts } : opts || {};
  return showConfirm({ ...opts, cancelText: null, confirmText: opts.confirmText || "OK" }).then(() => {});
}

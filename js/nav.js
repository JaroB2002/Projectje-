// =========================================================
// Navigatie-helper (los bestand zodat pages.js en router.js
// elkaar niet circulair moeten importeren)
// =========================================================
export function parsePath() {
  return location.hash.slice(1) || "/";
}

export function navigate(path) {
  if (location.hash.slice(1) === path) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    location.hash = path;
  }
}

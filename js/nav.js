// =========================================================
// Navigatie-helper (los bestand zodat pages.js en router.js
// elkaar niet circulair moeten importeren)
//
// Gebruikt de History API (pushState) i.p.v. hash-routing (#/...).
// Belangrijk voor SEO: Google negeert alles na een "#" in een URL, dus
// hash-routes zoals "#/contact" tellen voor zoekmachines allemaal als
// dezelfde ene pagina. Met pushState krijgt elke "pagina" een echte,
// eigen URL (bv. /contact) die apart geïndexeerd kan worden.
//
// LET OP bij deployen: de server moet ELKE route terugvallen op
// index.html (een "SPA-fallback"), anders krijg je een 404 bij een
// harde refresh op bv. /dashboard. Zie README.md voor de instellingen
// per hosting-provider (Netlify/Vercel/lokaal).
// =========================================================
export function parsePath() {
  return location.pathname || "/";
}

export function navigate(path) {
  if (location.pathname === path) {
    dispatchRouteChange();
  } else {
    history.pushState({}, "", path);
    dispatchRouteChange();
  }
}

function dispatchRouteChange() {
  window.dispatchEvent(new Event("routechange"));
}

// Onderschept klikken op interne links (href="/...") zodat de router ze
// afhandelt i.p.v. de browser een volledige pagina-herlading te laten doen.
// Mag maar 1x geregistreerd worden. Externe links, mailto:, target="_blank",
// downloads, en anchor-only links (href="#sectie") blijven gewoon normaal
// werken.
let linkInterceptAttached = false;
export function interceptInternalLinks() {
  if (linkInterceptAttached) return;
  linkInterceptAttached = true;

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const link = e.target.closest("a");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || !href.startsWith("/")) return;
    if (link.target === "_blank" || link.hasAttribute("download")) return;

    e.preventDefault();
    navigate(href);
  });
}

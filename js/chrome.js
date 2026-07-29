// =========================================================
// Gedeelde UI-onderdelen: logo, topbanner, navbar, footer, paginaschil
// =========================================================
import { esc } from "./helpers.js";
import { state } from "./state.js";
import { BUY_ME_A_COFFEE_URL } from "./config.js";

// Klein ticket-badge-icoon: sluit aan bij het geperforeerde ticket-motief
// dat verder in de app gebruikt wordt. Gaat ervan uit dat de achtergrond
// steeds de papertint (#FBF6EC) is, zoals overal in de navbar/footer.
export function logoSvg(size) {
  size = size || 30;
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" class="shrink-0">
    <rect x="3" y="6" width="26" height="20" rx="7" fill="#0E3F3A"/>
    <circle cx="3" cy="16" r="3.2" fill="#FBF6EC"/>
    <circle cx="29" cy="16" r="3.2" fill="#FBF6EC"/>
    <circle cx="23" cy="10.5" r="2.4" fill="#F2A73B"/>
    <path d="M10 16.8l3 3 7.2-7.4" stroke="#FBF6EC" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

export const ICONS = {
  clock: '<svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v4.59l-2.72 2.72a.75.75 0 101.06 1.06l3-3a.75.75 0 00.22-.53V5z" clip-rule="evenodd"/></svg>',
  calendar: '<svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zM3.5 8.5v6.75c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25V8.5h-13z" clip-rule="evenodd"/></svg>',
  home: '<svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M9.293 2.293a1 1 0 011.414 0l7 7A1 1 0 0117 11h-1v6a1 1 0 01-1 1h-3a1 1 0 01-1-1v-3H9v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-6H3a1 1 0 01-.707-1.707l7-7z"/></svg>',
  chat: '<svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.84 8.84 0 01-4.083-.98L2 17l1.06-3.19A6.987 6.987 0 012 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" clip-rule="evenodd"/></svg>',
  share: '<svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z"/></svg>',
};

export function navbar() {
  if (state.user) {
    const initial = esc((state.profile?.name || "?").slice(0, 1).toUpperCase());
    return `
    <header class="border-b border-ink/10">
      <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between">
        <a href="#/dashboard" class="flex items-center gap-2">${logoSvg(30)}</a>
        <nav class="flex items-center gap-6">
          <a href="#/dashboard" class="text-sm font-medium text-ink/70 hover:text-teal">Overzicht</a>
          <a href="#/contact" class="text-sm font-medium text-ink/70 hover:text-teal">Help</a>
          <div class="relative">
            <button id="avatarBtn" class="flex items-center gap-1 rounded-full">
              <span class="h-9 w-9 rounded-full bg-red/10 flex items-center justify-center text-red font-semibold">${initial}</span>
              <svg class="w-4 h-4 text-ink/50" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd"/></svg>
            </button>
            <div id="avatarMenu" class="hidden absolute right-0 mt-2 w-48 rounded-xl border border-ink/10 bg-white shadow-lg py-1 z-30">
              <a href="#/dashboard/profiel" class="block px-4 py-2 text-sm text-ink/70 hover:bg-cream">Mijn profiel</a>
              <button id="logoutBtn" class="w-full text-left px-4 py-2 text-sm text-red hover:bg-cream">Uitloggen</button>
            </div>
          </div>
        </nav>
      </div>
    </header>`;
  }
  return `
  <header>
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between">
      <a href="#/" class="flex items-center gap-2">${logoSvg(30)}</a>
      <nav class="flex items-center gap-4">
        <a href="#/login" class="text-sm font-medium text-ink/70 hover:text-teal">Log in</a>
        <a href="#/register" class="btn bg-coral hover:bg-hovercoral text-white text-sm font-semibold px-4 py-2.5 rounded-full inline-flex items-center gap-1.5">Registreer <span aria-hidden="true">&rarr;</span></a>
      </nav>
    </div>
  </header>`;
}

export function footer() {
  const bmc = BUY_ME_A_COFFEE_URL
    ? `<a href="${esc(BUY_ME_A_COFFEE_URL)}" target="_blank" rel="noopener" class="inline-flex items-center gap-1.5 text-sm font-medium text-teal hover:text-hoverteal">☕ Trakteer ons op een koffie</a>`
    : "";
  return `
  <footer class="mt-auto border-t border-ink/10 pt-10 pb-8 px-4 sm:px-6 lg:px-8">
    <div class="mx-auto max-w-screen-xl flex flex-col sm:flex-row items-center justify-between gap-4">
      <a href="#/" class="flex items-center gap-2 font-heading font-bold text-teal">${logoSvg(24)} aanwezig.be</a>
      <ul class="flex flex-wrap items-center justify-center gap-6 text-sm text-ink/50">
        <li><a href="#/privacy" class="hover:text-teal">Privacybeleid</a></li>
        <li><a href="#/voorwaarden" class="hover:text-teal">Gebruiksvoorwaarden</a></li>
        <li><a href="#/contact" class="hover:text-teal">Contact</a></li>
        ${bmc ? `<li>${bmc}</li>` : ""}
      </ul>
    </div>
    <hr class="my-6 border-ink/10 max-w-screen-xl mx-auto" />
    <p class="text-center text-sm text-ink/40">&copy; ${new Date().getFullYear()} aanwezig.be&trade;. Alle rechten voorbehouden.</p>
  </footer>`;
}

export function shell(innerHtml, opts) {
  opts = opts || {};
  const bg = opts.bg || "bg-paper";
  return `
  <div class="min-h-screen flex flex-col ${bg}">
    ${opts.hideNav ? "" : navbar()}
    <main class="flex-1 fade-in">${innerHtml}</main>
    ${opts.hideFooter ? "" : footer()}
  </div>`;
}

// Belangrijk: dit mag maar 1x aangeroepen worden (bv. bij het opstarten van de app),
// niet bij elke paginawissel — anders stapelen de click-listeners zich op en lijkt
// het menu "niets te doen" (elke extra listener toggled het weer terug dicht).
let chromeListenersAttached = false;

export function attachChromeListeners(onLogout) {
  if (chromeListenersAttached) return;
  chromeListenersAttached = true;

  document.addEventListener("click", (e) => {
    const btn = document.getElementById("avatarBtn");
    const menu = document.getElementById("avatarMenu");
    if (btn && menu) {
      if (btn.contains(e.target)) { menu.classList.toggle("hidden"); return; }
      if (!menu.contains(e.target)) menu.classList.add("hidden");
    }
    // Delegatie i.p.v. rechtstreeks binden: de knop wordt bij elke navigatie
    // opnieuw aangemaakt, dus een losse addEventListener op het element zelf
    // zou na de eerste paginawissel al niet meer werken.
    if (e.target.closest("#logoutBtn")) onLogout();
  });
}

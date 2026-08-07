// =========================================================
// Gedeelde UI-onderdelen: logo, topbanner, navbar, footer, paginaschil
// =========================================================
import { esc, toast, isLikelySpam, checkCooldown, setCooldown } from "./helpers.js";
import { state } from "./state.js";
import { BUY_ME_A_COFFEE_URL } from "./config.js";
import * as db from "./db.js";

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
  clock: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v4.59l-2.72 2.72a.75.75 0 101.06 1.06l3-3a.75.75 0 00.22-.53V5z" clip-rule="evenodd"/></svg>',
  calendar: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zM3.5 8.5v6.75c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25V8.5h-13z" clip-rule="evenodd"/></svg>',
  home: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M9.293 2.293a1 1 0 011.414 0l7 7A1 1 0 0117 11h-1v6a1 1 0 01-1 1h-3a1 1 0 01-1-1v-3H9v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-6H3a1 1 0 01-.707-1.707l7-7z"/></svg>',
  chat: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.84 8.84 0 01-4.083-.98L2 17l1.06-3.19A6.987 6.987 0 012 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" clip-rule="evenodd"/></svg>',
  share: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z"/></svg>',
  check: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd"/></svg>',
  cross: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z"/></svg>',
  question: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM8.94 6.94a.75.75 0 11-1.061-1.061 3 3 0 112.871 5.026v.345a.75.75 0 01-1.5 0v-.5c0-.72.57-1.172 1.081-1.287a1.5 1.5 0 10-1.391-2.523zM10 15a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd"/></svg>',
  people: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zM6 8a2 2 0 11-4 0 2 2 0 014 0zM1.49 15.326a.78.78 0 01-.358-.442 3 3 0 014.308-3.516 6.484 6.484 0 00-1.905 3.959c-.023.222-.014.442.025.654a4.97 4.97 0 01-2.07-.655zM16.44 15.98a4.97 4.97 0 002.07-.654.78.78 0 00.357-.442 3 3 0 00-4.308-3.517 6.484 6.484 0 011.907 3.96 2.32 2.32 0 01-.026.654zM18 8a2 2 0 11-4 0 2 2 0 014 0zM5.304 16.19a.844.844 0 01-.277-.71 5 5 0 019.947 0 .843.843 0 01-.277.71A6.975 6.975 0 0110 18a6.974 6.974 0 01-4.696-1.81z"/></svg>',
  duplicate: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z"/><path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z"/></svg>',
  mail: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M3 4a2 2 0 00-2 2v1.161l8.441 4.221a1.25 1.25 0 001.118 0L19 7.162V6a2 2 0 00-2-2H3z"/><path d="M19 8.839l-7.77 3.885a2.75 2.75 0 01-2.46 0L1 8.839V14a2 2 0 002 2h14a2 2 0 002-2V8.839z"/></svg>',
  pencil: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/></svg>',
  route: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" clip-rule="evenodd"/></svg>',
  download: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 3a.75.75 0 01.75.75v6.638l1.96-2.158a.75.75 0 111.08 1.04l-3.25 3.5a.75.75 0 01-1.08 0l-3.25-3.5a.75.75 0 111.08-1.04l1.96 2.158V3.75A.75.75 0 0110 3zM3.5 12.75a.75.75 0 01.75.75v2.5c0 .414.336.75.75.75h10a.75.75 0 00.75-.75v-2.5a.75.75 0 011.5 0v2.5A2.25 2.25 0 0115 18.25H5A2.25 2.25 0 012.75 16v-2.5a.75.75 0 01.75-.75z" clip-rule="evenodd"/></svg>',
  cake: '<svg width="24" height="24" class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3v3M9 3.5c0 .8.6 1.5 1.5 1.5S12 4.3 12 3.5 11.4 2 10.5 2 9 2.7 9 3.5zM15 3.5c0 .8-.6 1.5-1.5 1.5S12 4.3 12 3.5s.6-1.5 1.5-1.5S15 2.7 15 3.5z"/><rect x="4" y="11" width="16" height="8" rx="1.5"/><path d="M4 15c1.2.7 2.3.7 3.5 0s2.3-.7 3.5 0 2.3.7 3.5 0 2.3-.7 3.5 0M8 11V8a2 2 0 012-2h4a2 2 0 012 2v3"/></svg>',
  flame: '<svg width="24" height="24" class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1 3-3 4-3 7.5A3.5 3.5 0 0012.5 13c1.5 0 2.5-1 2.3-2.4 1.4 1 2.2 2.7 2.2 4.4a5 5 0 01-10 0c0-4 3-5 3-8.5C10 4.5 11 3 12 2z"/></svg>',
  rings: '<svg width="24" height="24" class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="14" r="4.5"/><circle cx="15" cy="14" r="4.5"/></svg>',
  briefcase: '<svg width="24" height="24" class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="11" rx="2"/><path d="M8 8V6a2 2 0 012-2h4a2 2 0 012 2v2M3 13h18"/></svg>',
  confetti: '<svg width="24" height="24" class="w-6 h-6" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="6" r="1.6"/><circle cx="18" cy="5" r="1.2"/><circle cx="14" cy="4" r="1"/><rect x="4" y="14" width="3" height="3" rx="0.6" transform="rotate(20 5.5 15.5)"/><rect x="16" y="15" width="3" height="3" rx="0.6" transform="rotate(-15 17.5 16.5)"/><circle cx="11" cy="19" r="1.4"/><circle cx="10" cy="10" r="1"/></svg>',
  flask: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.5 2.75A.75.75 0 019.25 2h1.5a.75.75 0 010 1.5v3.19l3.788 6.622A1.75 1.75 0 0113 16H7a1.75 1.75 0 01-1.538-2.688L9.25 6.69V3.5a.75.75 0 01-.75-.75z" clip-rule="evenodd"/></svg>',
  wave: '<svg width="16" height="16" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M6.28 11.03a.75.75 0 00-1.06-1.06l-2 2a.75.75 0 000 1.06l2 2a.75.75 0 001.06-1.06L4.81 12.5h9.44a.75.75 0 000-1.5H4.81l1.47-1.47z"/></svg>',
};

const BANNER_DISMISS_KEY = "aanwezig_testbanner_dismissed";

export function testBanner() {
  if (typeof localStorage !== "undefined" && localStorage.getItem(BANNER_DISMISS_KEY)) return "";
  return `
  <div id="testBanner" class="bg-amber/15 border-b border-amber/30 px-4 sm:px-6 py-2.5 text-center text-sm text-ink/70 relative">
    <span class="inline-flex items-center gap-1.5"><span class="inline-block w-3.5 h-3.5 align-[-2px]">${ICONS.flask}</span><strong>aanwezig.be zit nog in testfase</strong> — loop je tegen iets vreemds aan, of heb je een idee? Laat het weten via het feedback-knopje rechtsonder, of <a href="/contact" class="underline font-medium text-teal">stuur ons een bericht</a>.</span>
    <button id="dismissTestBanner" aria-label="Sluiten" class="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 text-ink/40 hover:text-ink/70 text-lg leading-none">&times;</button>
  </div>`;
}

export function navbar() {
  if (state.user) {
    const initial = esc((state.profile?.name || "?").slice(0, 1).toUpperCase());
    return `
    <header class="border-b border-ink/10">
      <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between">
        <a href="/dashboard" class="flex items-center gap-2">${logoSvg(30)}</a>
        <nav class="flex items-center gap-6">
          <a href="/dashboard" class="text-sm font-medium text-ink/70 hover:text-teal">Overzicht</a>
          <a href="/contact" class="text-sm font-medium text-ink/70 hover:text-teal">Help</a>
          <div class="relative">
            <button id="avatarBtn" class="flex items-center gap-1 rounded-full">
              <span class="h-9 w-9 rounded-full bg-red/10 flex items-center justify-center text-red font-semibold">${initial}</span>
              <svg class="w-4 h-4 text-ink/50" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd"/></svg>
            </button>
            <div id="avatarMenu" class="hidden absolute right-0 mt-2 w-48 rounded-xl border border-ink/10 bg-white shadow-lg py-1 z-30">
              <a href="/dashboard/profiel" class="block px-4 py-2 text-sm text-ink/70 hover:bg-cream">Mijn profiel</a>
              ${state.profile?.is_admin ? `<a href="/dashboard/admin" class="block px-4 py-2 text-sm text-ink/70 hover:bg-cream">Admin</a>` : ""}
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
      <a href="/" class="flex items-center gap-2">${logoSvg(30)}</a>
      <nav class="flex items-center gap-4">
        <a href="/login" class="text-sm font-medium text-ink/70 hover:text-teal">Log in</a>
        <a href="/register" class="btn bg-coral hover:bg-hovercoral text-white text-sm font-semibold px-4 py-2.5 rounded-full inline-flex items-center gap-1.5">Registreer <span aria-hidden="true">&rarr;</span></a>
      </nav>
    </div>
  </header>`;
}

export function footer() {
  const bmc = BUY_ME_A_COFFEE_URL
    ? `<a href="${esc(BUY_ME_A_COFFEE_URL)}" target="_blank" rel="noopener" class="inline-flex items-center gap-1.5 text-sm font-medium text-teal hover:text-hoverteal">Trakteer ons op een koffie</a>`
    : "";
  return `
  <footer class="mt-auto border-t border-ink/10 pt-10 pb-8 px-4 sm:px-6 lg:px-8">
    <div class="mx-auto max-w-screen-xl flex flex-col sm:flex-row items-center justify-between gap-4">
      <a href="/" class="flex items-center gap-2 font-heading font-bold text-teal">${logoSvg(24)} aanwezig.be</a>
      <ul class="flex flex-wrap items-center justify-center gap-6 text-sm text-ink/50">
        <li><a href="/privacy" class="hover:text-teal">Privacybeleid</a></li>
        <li><a href="/voorwaarden" class="hover:text-teal">Gebruiksvoorwaarden</a></li>
        <li><a href="/contact" class="hover:text-teal">Contact</a></li>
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
    ${opts.hideBanner ? "" : testBanner()}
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

    if (e.target.closest("#dismissTestBanner")) {
      try { localStorage.setItem(BANNER_DISMISS_KEY, "1"); } catch (err) { /* privénavigatie o.i.d. — niet fataal */ }
      document.getElementById("testBanner")?.remove();
    }
  });
}

// =========================================================
// Los feedback-knopje (rechtsonder), buiten #app geplaatst zodat het
// blijft staan tijdens het navigeren tussen pagina's — anders zou het bij
// elke innerHTML-vervanging van #app verdwijnen en opnieuw moeten worden
// aangemaakt. Mag maar 1x aangeroepen worden, bv. bij het opstarten.
let feedbackWidgetInjected = false;

export function injectFeedbackWidget() {
  if (feedbackWidgetInjected) return;
  feedbackWidgetInjected = true;

  const wrap = document.createElement("div");
  wrap.id = "feedbackWidget";
  wrap.className = "fixed bottom-5 right-5 z-40";
  wrap.innerHTML = `
    <div id="feedbackPanel" class="hidden mb-3 w-[300px] bg-white rounded-2xl shadow-xl border border-ink/10 p-5">
      <div class="flex items-center justify-between mb-2">
        <h3 class="heading text-base text-ink">Feedback geven</h3>
        <button id="feedbackClose" class="text-ink/30 hover:text-ink/60 text-lg leading-none">&times;</button>
      </div>
      <p class="text-xs text-ink/50 mb-3">We zitten in testfase — elke opmerking helpt. Anoniem is prima.</p>
      <textarea id="feedbackMessage" rows="3" maxlength="5000" placeholder="Wat vind je? Wat kan beter?" class="w-full rounded-lg border border-ink/10 px-3 py-2 text-sm"></textarea>
      <input id="feedbackEmail" type="email" placeholder="E-mail (optioneel, voor een reactie)" class="mt-2 w-full rounded-lg border border-ink/10 px-3 py-2 text-sm" />
      <div style="position:absolute; left:-9999px;" aria-hidden="true">
        <label>Website</label>
        <input id="feedbackWebsite" type="text" tabindex="-1" autocomplete="off" />
      </div>
      <button id="feedbackSubmit" class="mt-3 w-full btn bg-coral hover:bg-hovercoral text-white font-semibold py-2.5 rounded-full text-sm">Versturen</button>
    </div>
    <button id="feedbackToggle" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-4 py-3 rounded-full shadow-lg inline-flex items-center gap-2 text-sm">
      <span class="w-4 h-4 inline-block">${ICONS.chat}</span> Feedback
    </button>`;
  document.body.appendChild(wrap);

  const panel = wrap.querySelector("#feedbackPanel");
  wrap.querySelector("#feedbackToggle").addEventListener("click", () => panel.classList.toggle("hidden"));
  wrap.querySelector("#feedbackClose").addEventListener("click", () => panel.classList.add("hidden"));

  wrap.querySelector("#feedbackSubmit").addEventListener("click", async () => {
    const messageEl = wrap.querySelector("#feedbackMessage");
    const emailEl = wrap.querySelector("#feedbackEmail");
    const message = messageEl.value.trim();
    if (isLikelySpam(wrap.querySelector("#feedbackWebsite").value)) {
      toast("Bedankt voor je feedback!");
      messageEl.value = ""; emailEl.value = ""; panel.classList.add("hidden");
      return;
    }
    if (!message) { toast("Schrijf even iets voor je verstuurt.", "error"); return; }
    const cd = checkCooldown("feedback", 30);
    if (cd.blocked) { toast(`Even geduld — je kan over ${cd.wait} seconden opnieuw feedback sturen.`, "error"); return; }

    const btn = wrap.querySelector("#feedbackSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.sendFeedback(message, emailEl.value.trim());
      setCooldown("feedback");
      toast("Bedankt voor je feedback!");
      messageEl.value = "";
      emailEl.value = "";
      panel.classList.add("hidden");
    } catch (err) {
      toast(err.message || "Versturen is niet gelukt.", "error");
    } finally {
      btn.disabled = false; btn.textContent = "Versturen";
    }
  });
}

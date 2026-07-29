// =========================================================
// Alle pagina's van de app
// =========================================================
import { esc, fmtDate, fmtTime, copyToClipboard, shareUrl, toast, passwordIssue, statusLabel, mapsUrl, downloadIcs, downloadAttendeesCsv } from "./helpers.js";
import { shell, logoSvg, ICONS } from "./chrome.js";
import { navigate } from "./nav.js";
import { state, isLoggedIn } from "./state.js";
import * as db from "./db.js";

const app = () => document.getElementById("app");

const GOOGLE_ICON = `<svg class="w-4 h-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 01-2.4 3.63v3h3.87c2.27-2.09 3.58-5.17 3.58-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0012 24z"/><path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 014.9 12c0-.79.14-1.56.37-2.28V6.61H1.27A12 12 0 000 12c0 1.94.46 3.77 1.27 5.39l4-3.11z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 001.27 6.61l4 3.11C6.22 6.86 8.87 4.75 12 4.75z"/></svg>`;

function attachGoogleButton() {
  const btn = document.getElementById("googleAuthBtn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    try {
      await db.signInWithGoogle();
      // De pagina navigeert weg naar Google; niets meer te doen hier.
    } catch (err) {
      toast(err.message || "Inloggen met Google is niet gelukt.", "error");
      btn.disabled = false;
    }
  });
}

/* =========================================================
   LANDING
   ========================================================= */
export function pageLanding() {
  const html = `
  <section class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 grid lg:grid-cols-2 gap-14 items-center">
    <div>
      <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-4">Nr. 001 &middot; Aanwezigheidslijst</p>
      <h1 class="heading text-5xl sm:text-6xl font-semibold text-ink leading-[1.05]">
        Wie komt er<br/><span class="italic text-coral">écht</span> opdagen?
      </h1>
      <p class="mt-6 max-w-lg text-ink/60 text-lg leading-relaxed">
        Een evenement organiseren kost al genoeg werk. Met aanwezig.be stuur je één link rond, en je gasten duiden zelf aan of ze komen. Jij weet meteen hoeveel stoelen en drank je nodig hebt.
      </p>
      <div class="mt-9 flex flex-col items-start gap-4">
        <div class="flex items-center gap-3">
          <a href="#/register" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3.5 rounded-full">Maak een account</a>
          <a href="#waarom" class="btn text-ink font-semibold px-6 py-3.5 rounded-full border-2 border-ink/10 hover:border-ink/30">Lees meer</a>
        </div>
        <button id="tryDemoBtn" class="text-sm font-semibold text-ink/50 hover:text-teal underline decoration-dotted underline-offset-4">Probeer eerst gratis een demo-evenement — geen account nodig</button>
      </div>
    </div>

    <div class="relative flex justify-center lg:justify-end">
      <div class="hero-card ticket w-full max-w-sm p-7" style="--ticket-bg:#FBF6EC; --notch-top:64%;">
        <div class="flex items-center justify-between">
          <span class="font-mono-tix text-[11px] tracking-widest uppercase text-ink/40">Uitnodiging</span>
          <span class="wax-seal h-9 w-9 rounded-full flex items-center justify-center text-white text-sm">✓</span>
        </div>
        <h3 class="heading text-2xl text-ink mt-4">Housewarming bij Sofie</h3>
        <p class="text-sm text-ink/50 mt-1">Zaterdag 12 september &middot; 19:00</p>

        <div class="mt-6">
          <p class="text-xs font-semibold text-ink/40 uppercase tracking-wide mb-2">Jouw naam</p>
          <div class="border-b-2 border-ink/15 pb-2 font-heading italic text-ink/70">Marie Van Dijck</div>
        </div>

        <div class="mt-6 ticket-stub-divider pt-5 flex items-center gap-3">
          <span class="flex-1 text-center text-sm font-semibold py-2.5 rounded-full bg-teal text-white">Ja, ik kom!</span>
          <span class="flex-1 text-center text-sm font-semibold py-2.5 rounded-full border-2 border-ink/10 text-ink/40">Kan niet</span>
        </div>
      </div>
    </div>
  </section>

  <section id="waarom" class="bg-mist py-20 mt-2">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">
      <div class="max-w-lg">
        <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-3">Waarom dit bestaat</p>
        <h2 class="heading text-3xl sm:text-4xl font-semibold text-ink">Jij hoeft niemand meer te bellen.</h2>
        <p class="mt-3 text-ink/60">Wij zorgen ervoor dat je de aanwezigen zelf niet moet beheren. Wij doen dit voor jou.</p>
      </div>
      <div class="mt-10 grid sm:grid-cols-2 gap-5">
        <div class="ticket p-6" style="--ticket-bg:#E4EFEA;">
          <span class="font-mono-tix text-xs text-coral">01</span>
          <h3 class="heading text-xl text-ink mt-2">Eén unieke link</h3>
          <p class="text-sm text-ink/60 mt-2 leading-relaxed">Maak je evenement aan, en je krijgt een eigen link om te delen met vrienden en familie. <a href="#/register" class="text-coral font-semibold">Bekijk een voorbeeld &rarr;</a></p>
        </div>
        <div class="ticket p-6" style="--ticket-bg:#E4EFEA;">
          <span class="font-mono-tix text-xs text-coral">02</span>
          <h3 class="heading text-xl text-ink mt-2">Gasten doen het zelf</h3>
          <p class="text-sm text-ink/60 mt-2 leading-relaxed">Iedereen duidt via de link zelf aan of ze wel of niet komen. Jij ziet alles live binnenkomen op je dashboard.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="py-20">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">
      <div class="max-w-lg">
        <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-3">In drie stappen</p>
        <h2 class="heading text-3xl sm:text-4xl font-semibold text-ink">Hoe het werkt</h2>
      </div>
      <div class="mt-10 grid sm:grid-cols-3 gap-5">
        <div class="border-t-2 border-ink/10 pt-5">
          <span class="font-mono-tix text-sm text-ink/30">01</span>
          <h3 class="heading text-lg text-ink mt-2">Maak een account</h3>
          <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Binnen een paar minuten aangemaakt en klaar om te starten.</p>
        </div>
        <div class="border-t-2 border-ink/10 pt-5">
          <span class="font-mono-tix text-sm text-ink/30">02</span>
          <h3 class="heading text-lg text-ink mt-2">Creëer je evenement</h3>
          <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Voeg een beschrijving, datum &amp; plaats toe op het dashboard.</p>
        </div>
        <div class="border-t-2 border-ink/10 pt-5">
          <span class="font-mono-tix text-sm text-ink/30">03</span>
          <h3 class="heading text-lg text-ink mt-2">Delen maar!</h3>
          <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Stuur de link naar iedereen die je uitgenodigd hebt.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="bg-teal">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-14 flex flex-col sm:flex-row items-center justify-between gap-6">
      <div>
        <h3 class="heading text-2xl sm:text-3xl font-semibold text-white">Aanwezigheden beheren was nooit zo makkelijk.</h3>
        <p class="text-white/60 mt-1.5">Klaar om te verzamelen wie er komt?</p>
      </div>
      <a href="#/register" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-7 py-3.5 rounded-full whitespace-nowrap">Maak een account</a>
    </div>
  </section>`;
  app().innerHTML = shell(html);

  const demoBtn = document.getElementById("tryDemoBtn");
  if (demoBtn) demoBtn.addEventListener("click", async () => {
    demoBtn.disabled = true; demoBtn.textContent = "Bezig…";
    try {
      await db.signInAnonymously();
      navigate("/dashboard/nieuw");
      toast("Je probeert nu een gast-demo uit — maak later gerust een echt account aan.");
    } catch (err) {
      toast(err.message || "Kon geen demo starten. Is 'Anonymous sign-ins' aangezet in Supabase?", "error");
      demoBtn.disabled = false; demoBtn.textContent = "Probeer eerst gratis een demo-evenement — geen account nodig";
    }
  });
}

/* =========================================================
   REGISTER
   ========================================================= */
export function pageRegister(errorMsg) {
  const html = `
  <div class="min-h-[calc(100vh-72px)] flex items-center justify-center bg-cream px-4 py-12">
    <div class="w-full max-w-md bg-white rounded-3xl shadow-xl px-6 sm:px-10 py-8">
      <h1 class="heading text-2xl font-bold text-ink text-center">Registreren</h1>
      <p class="text-center text-ink/50 mt-1">Fijn dat je voor aanwezig.be kiest! 👋</p>
      ${errorMsg ? `<p class="mt-4 text-sm text-coral text-center font-medium">${esc(errorMsg)}</p>` : ""}
      <form id="registerForm" class="mt-6 space-y-4">
        <div>
          <label class="text-sm font-semibold text-ink/70">Naam</label>
          <input id="regName" type="text" placeholder="Naam" required class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Email</label>
          <input id="regEmail" type="email" placeholder="Email" required class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Wachtwoord</label>
          <input id="regPassword" type="password" placeholder="••••••••••" required minlength="8" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          <p class="text-xs text-ink/40 mt-1">Minstens 8 tekens, niet te voorspelbaar.</p>
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Bevestig wachtwoord</label>
          <input id="regPassword2" type="password" placeholder="••••••••••" required minlength="8" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <label class="flex items-start gap-2 text-sm text-ink/60">
          <input id="regAgree" type="checkbox" required class="mt-1" />
          Ik ga akkoord met de <a href="#/voorwaarden" class="text-coral">gebruiksvoorwaarden</a> &amp; <a href="#/privacy" class="text-coral">privacybeleid</a>
        </label>
        <button id="registerSubmit" type="submit" class="btn w-full bg-coral hover:bg-hovercoral text-white font-semibold py-3.5 rounded-full">Registreren</button>
      </form>
      <div class="flex items-center gap-3 my-5"><span class="flex-1 border-t border-ink/10"></span><span class="text-xs text-ink/40 uppercase tracking-wide">of</span><span class="flex-1 border-t border-ink/10"></span></div>
      <button id="googleAuthBtn" class="w-full flex items-center justify-center gap-2 border-2 border-ink/10 hover:bg-ink/5 rounded-full py-3 font-semibold text-ink text-sm">
        ${GOOGLE_ICON} Verder met Google
      </button>
      <p class="text-center text-sm text-ink/50 mt-5">Al een account? <a href="#/login" class="text-coral font-medium">Inloggen</a></p>
    </div>
  </div>`;
  app().innerHTML = shell(html, { hideFooter: true });
  attachGoogleButton();

  document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = document.getElementById("regPassword").value;
    const password2 = document.getElementById("regPassword2").value;
    if (!name || !email || !password) { pageRegister("Vul alle velden in."); return; }
    if (password !== password2) { pageRegister("De twee wachtwoorden komen niet overeen."); return; }
    const issue = passwordIssue(password);
    if (issue) { pageRegister(issue); return; }

    const btn = document.getElementById("registerSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.signUp(name, email, password);
      toast("Account aangemaakt! Bevestig je e-mail als daarom gevraagd wordt, en log dan in.");
      navigate("/login");
    } catch (err) {
      pageRegister(err.message || "Registreren is niet gelukt.");
    }
  });
}

/* =========================================================
   LOGIN
   ========================================================= */
export function pageLogin(errorMsg) {
  const html = `
  <div class="min-h-[calc(100vh-72px)] flex items-center justify-center bg-cream px-4 py-12">
    <div class="w-full max-w-md bg-white rounded-3xl shadow-xl px-6 sm:px-10 py-8">
      <h1 class="heading text-2xl font-bold text-ink text-center">Log in</h1>
      <p class="text-center text-ink/50 mt-1">Fijn om je terug te zien! 👋</p>
      ${errorMsg ? `<p class="mt-4 text-sm text-red text-center font-medium">${esc(errorMsg)}</p>` : ""}
      <form id="loginForm" class="mt-6 space-y-4">
        <div>
          <label class="text-sm font-semibold text-ink/70">Email</label>
          <input id="logEmail" type="email" placeholder="Email" required class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Wachtwoord</label>
          <input id="logPassword" type="password" placeholder="••••••••••" required class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <button id="loginSubmit" type="submit" class="btn w-full bg-coral hover:bg-hovercoral text-white font-semibold py-3.5 rounded-full">Log in</button>
      </form>
      <div class="flex items-center gap-3 my-5"><span class="flex-1 border-t border-ink/10"></span><span class="text-xs text-ink/40 uppercase tracking-wide">of</span><span class="flex-1 border-t border-ink/10"></span></div>
      <button id="googleAuthBtn" class="w-full flex items-center justify-center gap-2 border-2 border-ink/10 hover:bg-ink/5 rounded-full py-3 font-semibold text-ink text-sm">
        ${GOOGLE_ICON} Verder met Google
      </button>
      <p class="text-center text-sm text-ink/50 mt-5">Nog geen account? <a href="#/register" class="text-red font-medium">Registreer</a></p>
    </div>
  </div>`;
  app().innerHTML = shell(html, { hideFooter: true });
  attachGoogleButton();

  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("logEmail").value.trim().toLowerCase();
    const password = document.getElementById("logPassword").value;

    const btn = document.getElementById("loginSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.signIn(email, password);
      navigate("/dashboard");
    } catch (err) {
      pageLogin(err.message === "Invalid login credentials"
        ? "E-mailadres of wachtwoord is onjuist."
        : (err.message || "Inloggen is niet gelukt."));
    }
  });
}

/* =========================================================
   DASHBOARD (overzicht)
   ========================================================= */
function eventCard(ev, counts) {
  const c = counts[ev.id] || { aanwezig: 0, kanniet: 0, afwachting: 0 };
  return `
  <div class="ticket p-5 hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer" style="--ticket-bg:#E4EFEA; --notch-top:62%;" data-event-open="${ev.id}">
    <div class="flex items-start justify-between gap-2">
      <h3 class="heading text-lg text-ink">${esc(ev.title)}</h3>
      <span class="font-mono-tix text-[11px] text-ink/40 whitespace-nowrap mt-1">${fmtDate(ev.event_datetime) || "Geen datum"}</span>
    </div>
    <p class="text-sm text-ink/50 mt-1">${ev.place ? esc(ev.place) : "Geen locatie opgegeven"}</p>
    ${ev.isOwner === false ? `<span class="inline-block mt-2 text-[11px] font-semibold bg-teal/10 text-teal px-2 py-0.5 rounded-full">Mede-organisator</span>` : ""}
    <div class="mt-5 ticket-stub-divider pt-4 flex items-center gap-4 text-xs">
      <span class="flex items-center gap-1.5 text-teal font-semibold">● ${c.aanwezig} aanwezig</span>
      <span class="flex items-center gap-1.5 text-coral font-semibold">● ${c.kanniet} kan niet</span>
      <span class="flex items-center gap-1.5 text-amber font-semibold">● ${c.afwachting} in afwachting</span>
    </div>
  </div>`;
}

export async function pageDashboard() {
  if (!isLoggedIn()) { navigate("/login"); return; }

  app().innerHTML = shell(`
    <div class="bg-mist">
      <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
        <div class="bg-teal rounded-2xl p-6 sm:p-8">
          <p class="font-mono-tix text-xs tracking-widest uppercase text-white/50">Dashboard</p>
          <h1 class="heading text-2xl sm:text-3xl text-white mt-1">Welkom terug, ${esc(state.profile?.name || "")}</h1>
          <p class="text-white/60 mt-1.5">Hier heb je een overzicht van al je evenementen.</p>
        </div>
        <div class="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h2 class="heading text-lg text-ink">Jouw evenementen</h2>
          <div class="flex items-center gap-3 w-full sm:w-auto">
            <input id="eventSearch" type="text" placeholder="Zoeken" class="w-full sm:w-64 rounded-full border border-ink/10 px-4 py-2.5 text-sm bg-white" />
            <a href="#/dashboard/nieuw" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-4 py-2.5 rounded-full whitespace-nowrap inline-flex items-center gap-1">Nieuw +</a>
          </div>
        </div>
        <div id="eventListWrap" class="mt-6 pb-10">
          <div class="animate-pulse text-ink/40 text-center py-16">Evenementen laden…</div>
        </div>
      </div>
    </div>`);

  let allEvents = [];
  let counts = {};
  try {
    allEvents = await db.listEventsForOwner(state.user.id);
    counts = await db.countsForEvents(allEvents.map((e) => e.id));
  } catch (err) {
    document.getElementById("eventListWrap").innerHTML =
      `<p class="text-coral text-center py-10">Kon evenementen niet laden: ${esc(err.message)}</p>`;
    return;
  }

  function renderList(query) {
    const q = (query || "").trim().toLowerCase();
    const filtered = q ? allEvents.filter((e) => e.title.toLowerCase().includes(q)) : allEvents;
    const container = document.getElementById("eventListWrap");
    if (filtered.length === 0) {
      container.innerHTML = `
      <div class="ticket py-16 text-center px-6" style="--ticket-bg:#E4EFEA;">
        <p class="text-ink/60">${q ? "Geen evenementen gevonden voor die zoekopdracht." : "Nog geen evenementen — maak je eerste aan en verzamel wie er komt."}</p>
        <a href="#/dashboard/nieuw" class="mt-5 inline-block btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Nieuw evenement aanmaken</a>
      </div>`;
    } else {
      container.innerHTML = `<div class="grid sm:grid-cols-2 gap-5">${filtered.map((e) => eventCard(e, counts)).join("")}</div>`;
      container.querySelectorAll("[data-event-open]").forEach((el) => {
        el.addEventListener("click", () => navigate("/dashboard/event/" + el.getAttribute("data-event-open")));
      });
    }
  }
  renderList("");
  document.getElementById("eventSearch").addEventListener("input", (e) => renderList(e.target.value));
}

/* =========================================================
   NIEUW / BEWERK EVENT
   ========================================================= */
export async function pageEventForm(editId) {
  if (!isLoggedIn()) { navigate("/login"); return; }

  let editing = null;
  if (editId) {
    try { editing = await db.getEventById(editId, state.user.id); }
    catch (err) { toast(err.message, "error"); }
    if (!editing) { navigate("/dashboard"); return; }
  }

  const title = editing ? "Evenement bewerken" : "Nieuw evenement toevoegen";
  const sub = editing ? "Pas hier de gegevens van je evenement aan:" : "Vul hier de gegevens van je evenement in:";
  const dtVal = editing && editing.event_datetime ? editing.event_datetime.slice(0, 16) : "";

  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
      <p class="text-sm text-ink/40 mb-4"><a href="#/dashboard" class="hover:text-teal">Overzicht</a> &rsaquo; ${editing ? "Bewerken" : "Toevoegen"}</p>
      <div class="bg-teal rounded-2xl p-6 sm:p-8">
        <h1 class="heading text-2xl font-bold text-white">${title} 🎉</h1>
        <p class="text-white/90 mt-1">${sub}</p>
      </div>
      <form id="eventForm" class="mt-8 max-w-xl space-y-6">
        <div>
          <label class="block font-semibold text-gray-800">Titel <span class="text-red">*</span></label>
          <p class="text-sm text-ink/40 mb-1">Geef je evenement een naam</p>
          <input id="evTitle" required type="text" value="${editing ? esc(editing.title) : ""}" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="block font-semibold text-gray-800">Plaats</label>
          <p class="text-sm text-ink/40 mb-1">Waar moeten de uitgenodigden zijn?</p>
          <input id="evPlace" type="text" value="${editing ? esc(editing.place || "") : ""}" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="block font-semibold text-gray-800">Datum &amp; tijd</label>
          <p class="text-sm text-ink/40 mb-1">Wanneer en hoelaat moeten ze aanwezig zijn?</p>
          <input id="evDatetime" type="datetime-local" value="${dtVal}" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="block font-semibold text-gray-800">Beschrijving</label>
          <textarea id="evDesc" rows="4" placeholder="Voeg hier een beschrijving toe voor je evenement" class="w-full rounded-lg border border-ink/10 px-3 py-2.5">${editing ? esc(editing.description || "") : ""}</textarea>
        </div>
        <button id="evSubmit" type="submit" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">${editing ? "Wijzigingen opslaan" : "Evenement Aanmaken"}</button>
      </form>
    </div>`);

  document.getElementById("eventForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      title: document.getElementById("evTitle").value.trim(),
      place: document.getElementById("evPlace").value.trim(),
      datetime: document.getElementById("evDatetime").value || null,
      description: document.getElementById("evDesc").value.trim(),
    };
    if (!payload.title) { toast("Geef je evenement een titel.", "error"); return; }

    const btn = document.getElementById("evSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      if (editing) {
        await db.updateEvent(editing.id, payload);
        navigate("/dashboard/event/" + editing.id);
        toast("Evenement bijgewerkt.");
      } else {
        const created = await db.createEvent(state.user.id, payload);
        navigate("/dashboard/event/" + created.id);
        toast("Evenement aangemaakt!");
      }
    } catch (err) {
      toast(err.message || "Opslaan is niet gelukt.", "error");
      btn.disabled = false; btn.textContent = editing ? "Wijzigingen opslaan" : "Evenement Aanmaken";
    }
  });
}

/* =========================================================
   EVENT DETAIL
   ========================================================= */
function metaRow(icon, label) {
  return `<div class="flex items-center gap-3 py-2.5">
    <span class="h-9 w-9 rounded-lg bg-coral/10 text-coral flex items-center justify-center">${icon}</span>
    <span class="${label === "Niet aangeduid" ? "text-coral/60 italic" : "text-ink/70"} text-sm">${esc(label)}</span>
  </div>`;
}

export async function pageEventDetail(id) {
  if (!isLoggedIn()) { navigate("/login"); return; }

  app().innerHTML = shell(`<div class="py-24 text-center text-ink/40">Evenement laden…</div>`);

  let ev;
  try { ev = await db.getEventById(id, state.user.id); }
  catch (err) { toast(err.message, "error"); navigate("/dashboard"); return; }
  if (!ev) { navigate("/dashboard"); return; }

  let counts = { aanwezig: 0, kanniet: 0, afwachting: 0 };
  try { counts = (await db.countsForEvents([ev.id]))[ev.id]; } catch (err) { /* toon 0's bij fout */ }

  let collaborators = [];
  if (ev.isOwner) {
    try { collaborators = await db.listCollaborators(ev.id); } catch (err) { /* niet fataal */ }
  }

  const url = shareUrl(ev.code);
  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
      <p class="font-mono-tix text-xs text-ink/40 mb-4"><a href="#/dashboard" class="hover:text-teal">Overzicht</a> &rsaquo; ${esc(ev.title)}</p>
      <div class="grid lg:grid-cols-3 gap-6">
        <div class="lg:col-span-1">
          <div class="bg-teal rounded-2xl p-6">
            <h1 class="heading text-2xl text-white">${esc(ev.title)}</h1>
            <p class="text-white/60 mt-2 text-sm">Beheer aanwezigheden &amp; bewerk je event waar nodig.</p>
            ${!ev.isOwner ? `<span class="inline-block mt-2 text-xs font-semibold bg-white/15 text-white px-2.5 py-1 rounded-full">Je bent mede-organisator</span>` : ""}
          </div>
          <button id="viewAttendeesBtn" class="mt-4 w-full border-2 border-ink/10 rounded-2xl py-3.5 font-semibold text-ink hover:bg-white inline-flex items-center justify-center gap-2">
            👥 Bekijk aanwezigheden
          </button>
          <button id="duplicateEventBtn" class="mt-3 w-full border-2 border-ink/10 rounded-2xl py-3.5 font-semibold text-ink hover:bg-white inline-flex items-center justify-center gap-2">
            🗐 Dupliceer dit evenement
          </button>
        </div>
        <div class="lg:col-span-2 space-y-5">
          <div class="grid grid-cols-3 gap-4">
            <div class="bg-white rounded-2xl p-4 flex items-center gap-3">
              <span class="h-10 w-10 rounded-full bg-teal text-white flex items-center justify-center">✓</span>
              <div><p class="text-xl heading text-ink">${counts.aanwezig}</p><p class="text-xs text-ink/40">Aanwezig</p></div>
            </div>
            <div class="bg-white rounded-2xl p-4 flex items-center gap-3">
              <span class="h-10 w-10 rounded-full bg-coral text-white flex items-center justify-center">✕</span>
              <div><p class="text-xl heading text-ink">${counts.kanniet}</p><p class="text-xs text-ink/40">Kan niet</p></div>
            </div>
            <div class="bg-white rounded-2xl p-4 flex items-center gap-3">
              <span class="h-10 w-10 rounded-full bg-amber text-white flex items-center justify-center">?</span>
              <div><p class="text-xl heading text-ink">${counts.afwachting}</p><p class="text-xs text-ink/40">In afwachting</p></div>
            </div>
          </div>
          <div class="ticket p-6" style="--ticket-bg:#FBF6EC; --notch-top:26%;">
            <div class="flex items-center gap-3 flex-wrap">
              <span class="h-9 w-9 rounded-lg bg-coral/10 text-coral flex items-center justify-center">${ICONS.share}</span>
              <a href="#/uitnodiging/${ev.code}" class="font-mono-tix text-sm text-teal font-medium underline break-all">${esc(ev.slug)}/${ev.code}</a>
              <button id="copyLinkBtn" class="ml-auto text-sm font-semibold text-coral border border-coral/30 rounded-full px-3.5 py-1.5 hover:bg-coral/5">Kopiëren</button>
            </div>
            <div class="mt-3 ticket-stub-divider pt-1 divide-y divide-ink/5">
              ${metaRow(ICONS.clock, ev.event_datetime ? fmtTime(ev.event_datetime) : "Niet aangeduid")}
              ${metaRow(ICONS.calendar, ev.event_datetime ? fmtDate(ev.event_datetime) : "Niet aangeduid")}
              <div class="flex items-center gap-3 py-2.5">
                <span class="h-9 w-9 rounded-lg bg-coral/10 text-coral flex items-center justify-center">${ICONS.home}</span>
                <span class="${ev.place ? "text-ink/70" : "text-coral/60 italic"} text-sm">${ev.place ? esc(ev.place) : "Niet aangeduid"}</span>
                ${ev.place ? `<a href="${mapsUrl(ev.place)}" target="_blank" rel="noopener" class="text-xs font-semibold text-teal underline ml-auto">Route</a>` : ""}
              </div>
              ${metaRow(ICONS.chat, ev.description || "Niet aangeduid")}
            </div>
            <div class="mt-3 pt-4 border-t border-ink/5 flex items-center justify-end gap-3">
              ${ev.isOwner ? `<button id="deleteEventBtn" class="text-coral bg-coral/10 hover:bg-coral/20 font-semibold px-4 py-2.5 rounded-full">Verwijderen</button>` : ""}
              <a href="#/dashboard/event/${ev.id}/bewerken" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-4 py-2.5 rounded-full">Bewerken</a>
            </div>
          </div>

          ${ev.isOwner ? `
          <div class="ticket p-6" style="--ticket-bg:#FBF6EC;">
            <h2 class="heading text-lg text-ink">Mede-organisators</h2>
            <p class="text-sm text-ink/50 mt-1">Voeg iemand toe die dit evenement mee mag beheren — bv. je partner of een collega. Diegene moet al een account hebben op aanwezig.be.</p>
            <div id="collabListWrap" class="mt-4 space-y-2">
              ${collaborators.length === 0
                ? `<p class="text-sm text-ink/40 italic">Nog geen mede-organisators toegevoegd.</p>`
                : collaborators.map((c) => `
                  <div class="flex items-center justify-between bg-white rounded-lg px-3.5 py-2.5" data-collab-row="${c.id}">
                    <span class="text-sm text-ink">${esc(c.name)}</span>
                    <button data-remove-collab="${c.id}" class="text-xs font-semibold text-coral hover:underline">Verwijderen</button>
                  </div>`).join("")}
            </div>
            <form id="collabForm" class="mt-4 flex gap-2">
              <input id="collabEmail" type="email" required placeholder="E-mailadres" class="flex-1 rounded-lg border border-ink/10 px-3 py-2.5 text-sm" />
              <button id="collabSubmit" type="submit" class="btn bg-teal hover:bg-hoverteal text-white font-semibold px-4 py-2.5 rounded-full text-sm whitespace-nowrap">Toevoegen</button>
            </form>
          </div>` : ""}
        </div>
      </div>
    </div>`);

  document.getElementById("viewAttendeesBtn").addEventListener("click", () => navigate("/dashboard/event/" + ev.id + "/aanwezigheden"));
  document.getElementById("copyLinkBtn").addEventListener("click", (e) => {
    copyToClipboard(url);
    e.target.textContent = "Gekopieerd";
    setTimeout(() => { e.target.textContent = "Kopiëren"; }, 1500);
  });
  document.getElementById("duplicateEventBtn").addEventListener("click", async (e) => {
    e.target.disabled = true; e.target.textContent = "Bezig…";
    try {
      const copy = await db.duplicateEvent(ev.id, state.user.id);
      navigate("/dashboard/event/" + copy.id);
      toast("Kopie aangemaakt — pas gerust de datum aan.");
    } catch (err) {
      toast(err.message || "Dupliceren is niet gelukt.", "error");
      e.target.disabled = false; e.target.textContent = "🗐 Dupliceer dit evenement";
    }
  });
  const deleteBtn = document.getElementById("deleteEventBtn");
  if (deleteBtn) deleteBtn.addEventListener("click", async () => {
    if (!confirm(`Weet je zeker dat je "${ev.title}" wil verwijderen? Dit verwijdert ook alle aanwezigheden.`)) return;
    try {
      await db.deleteEvent(ev.id, state.user.id);
      navigate("/dashboard");
      toast("Evenement verwijderd.");
    } catch (err) { toast(err.message, "error"); }
  });

  const collabForm = document.getElementById("collabForm");
  if (collabForm) collabForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("collabEmail").value.trim();
    const btn = document.getElementById("collabSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.addCollaboratorByEmail(ev.id, email);
      toast("Mede-organisator toegevoegd.");
      pageEventDetail(ev.id);
    } catch (err) {
      toast(err.message || "Toevoegen is niet gelukt.", "error");
      btn.disabled = false; btn.textContent = "Toevoegen";
    }
  });
  document.querySelectorAll("[data-remove-collab]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("Deze mede-organisator verwijderen?")) return;
      try {
        await db.removeCollaborator(btn.getAttribute("data-remove-collab"));
        pageEventDetail(ev.id);
      } catch (err) { toast(err.message, "error"); }
    });
  });
}

/* =========================================================
   AANWEZIGHEDEN
   ========================================================= */
function statusBadge(status) {
  if (status === "aanwezig") return `<span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-teal/10 text-teal">Aanwezig</span>`;
  if (status === "kan_niet") return `<span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-coral/10 text-coral">Kan niet</span>`;
  return `<span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber/20 text-amber">In afwachting</span>`;
}

export async function pageAttendees(eventId) {
  if (!isLoggedIn()) { navigate("/login"); return; }

  app().innerHTML = shell(`<div class="py-24 text-center text-ink/40">Laden…</div>`);

  let ev;
  try { ev = await db.getEventById(eventId, state.user.id); }
  catch (err) { toast(err.message, "error"); navigate("/dashboard"); return; }
  if (!ev) { navigate("/dashboard"); return; }

  let list = [];
  try { list = await db.listAttendees(ev.id); }
  catch (err) { toast(err.message, "error"); }

  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
      <p class="font-mono-tix text-xs text-ink/40 mb-4"><a href="#/dashboard/event/${ev.id}" class="hover:text-teal">${esc(ev.title)}</a> &rsaquo; Aanwezigheden</p>
      <div class="bg-teal rounded-2xl p-6 sm:p-8">
        <h1 class="heading text-2xl text-white">Je aanwezigen</h1>
        <p class="text-white/60 mt-1">Hier heb je een overzicht van al je aanwezigen.</p>
      </div>
      <div class="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p class="text-sm text-ink/40">Gesorteerd op nieuwste eerst.</p>
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <input id="attendeeSearch" type="text" placeholder="Naam of opmerking" class="w-full sm:w-72 rounded-full border border-ink/10 px-4 py-2.5 text-sm bg-white" />
          <button id="exportCsvBtn" class="btn border-2 border-ink/10 hover:bg-white text-ink font-semibold px-4 py-2.5 rounded-full text-sm whitespace-nowrap">⬇ Exporteren</button>
        </div>
      </div>
      <div id="attendeeListWrap" class="mt-6"></div>
    </div>`);

  document.getElementById("exportCsvBtn").addEventListener("click", () => {
    if (list.length === 0) { toast("Nog geen aanwezigen om te exporteren.", "error"); return; }
    downloadAttendeesCsv(ev.title, list);
  });

  function changeHistoryLine(a) {
    const confirmedOn = a.created_at ? fmtDate(a.created_at) : null;
    if (!confirmedOn) return "";
    let line = `Bevestigd op ${confirmedOn}`;
    if (a.updated_at) {
      line += ` · gewijzigd op ${fmtDate(a.updated_at)}`;
      if (a.previous_status) line += ` (was: ${statusLabel(a.previous_status)})`;
    }
    return `<p class="text-xs text-ink/35 mt-1">${line}</p>`;
  }

  function renderRows(query) {
    const q = (query || "").trim().toLowerCase();
    const filtered = q ? list.filter((a) => a.name.toLowerCase().includes(q) || (a.opmerking || "").toLowerCase().includes(q)) : list;
    const container = document.getElementById("attendeeListWrap");
    if (filtered.length === 0) {
      container.innerHTML = `
      <div class="ticket py-16 text-center px-6" style="--ticket-bg:#FBF6EC;">
        <p class="text-ink/60">${q ? "Geen aanwezigen gevonden voor die zoekopdracht." : "Nog niemand heeft gereageerd — deel je link met je genodigden:"}</p>
        ${q ? "" : `<a href="#/uitnodiging/${ev.code}" class="font-mono-tix text-sm text-coral font-medium underline break-all mt-2 inline-block">${esc(shareUrl(ev.code))}</a>`}
      </div>`;
    } else {
      container.innerHTML = `<div class="ticket divide-y divide-ink/5" style="--ticket-bg:#FBF6EC;">
        ${filtered.map((a) => `
        <div class="p-4" data-row="${a.id}">
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="font-medium text-ink truncate">${esc(a.name)}</p>
              ${a.opmerking ? `<p class="text-sm text-ink/50 mt-0.5">${esc(a.opmerking)}</p>` : ""}
              ${changeHistoryLine(a)}
              ${a.host_note ? `<p class="text-xs text-teal mt-1">📌 ${esc(a.host_note)}</p>` : ""}
            </div>
            <div class="flex items-center gap-2 shrink-0">
              ${statusBadge(a.status)}
              <button data-note="${a.id}" class="text-ink/30 hover:text-teal text-sm" title="Notitie toevoegen">🖊</button>
              <button data-remove-start="${a.id}" class="text-ink/20 hover:text-coral text-sm" title="Verwijderen">✕</button>
            </div>
          </div>
          <div data-confirm-wrap="${a.id}" class="hidden mt-3 bg-coral/5 border border-coral/20 rounded-lg p-3 flex items-center justify-between gap-3">
            <p class="text-sm text-coral">Deze aanwezige definitief verwijderen? Dit kan niet ongedaan gemaakt worden.</p>
            <div class="flex items-center gap-2 shrink-0">
              <button data-remove-cancel="${a.id}" class="text-sm font-semibold text-ink/50 px-3 py-1.5 rounded-full hover:bg-white">Annuleren</button>
              <button data-remove-confirm="${a.id}" class="text-sm font-semibold text-white bg-coral hover:bg-hovercoral px-3.5 py-1.5 rounded-full">Ja, verwijderen</button>
            </div>
          </div>
          <div data-note-wrap="${a.id}" class="hidden mt-3 flex items-center gap-2">
            <input data-note-input="${a.id}" type="text" value="${esc(a.host_note || "")}" placeholder="Privé-notitie, enkel voor jou zichtbaar" class="flex-1 rounded-lg border border-ink/10 px-3 py-2 text-sm" />
            <button data-note-save="${a.id}" class="text-sm font-semibold text-white bg-teal hover:bg-hoverteal px-3.5 py-2 rounded-full">Opslaan</button>
          </div>
        </div>`).join("")}
      </div>`;

      // Verwijderen vraagt nu een expliciete tweede bevestiging in de rij zelf
      // (geen instant-delete meer op 1 klik).
      container.querySelectorAll("[data-remove-start]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelector(`[data-confirm-wrap="${btn.getAttribute("data-remove-start")}"]`)?.classList.remove("hidden");
        });
      });
      container.querySelectorAll("[data-remove-cancel]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelector(`[data-confirm-wrap="${btn.getAttribute("data-remove-cancel")}"]`)?.classList.add("hidden");
        });
      });
      container.querySelectorAll("[data-remove-confirm]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const attId = btn.getAttribute("data-remove-confirm");
          btn.disabled = true; btn.textContent = "Bezig…";
          try {
            await db.removeAttendee(attId);
            list = list.filter((a) => a.id !== attId);
            renderRows(document.getElementById("attendeeSearch").value);
            toast("Aanwezige verwijderd.");
          } catch (err) { toast(err.message, "error"); }
        });
      });

      container.querySelectorAll("[data-note]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelector(`[data-note-wrap="${btn.getAttribute("data-note")}"]`)?.classList.toggle("hidden");
        });
      });
      container.querySelectorAll("[data-note-save]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const attId = btn.getAttribute("data-note-save");
          const input = document.querySelector(`[data-note-input="${attId}"]`);
          btn.disabled = true; btn.textContent = "Bezig…";
          try {
            await db.updateAttendeeHostNote(attId, input.value.trim());
            const row = list.find((a) => a.id === attId);
            if (row) row.host_note = input.value.trim();
            renderRows(document.getElementById("attendeeSearch").value);
            toast("Notitie opgeslagen.");
          } catch (err) {
            toast(err.message, "error");
            btn.disabled = false; btn.textContent = "Opslaan";
          }
        });
      });
    }
  }
  renderRows("");
  document.getElementById("attendeeSearch").addEventListener("input", (e) => renderRows(e.target.value));
}

/* =========================================================
   PROFIEL
   ========================================================= */
export function pageProfile() {
  if (!isLoggedIn()) { navigate("/login"); return; }

  const isGuest = !!state.user.is_anonymous;

  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
      <p class="text-sm text-ink/40 mb-4"><a href="#/dashboard" class="hover:text-teal">Overzicht</a> &rsaquo; Mijn profiel</p>
      <div class="grid lg:grid-cols-3 gap-6">
        <div class="bg-teal rounded-2xl p-6 sm:p-8 lg:col-span-1">
          <h1 class="heading text-2xl font-bold text-white">Jouw gegevens ✏️</h1>
          <p class="text-white/90 mt-1 text-sm">Pas hier jouw eigen gegevens aan:</p>
        </div>
        <div class="border border-ink/10 rounded-xl p-6 lg:col-span-2">
          <label class="text-sm font-semibold text-ink/70">Naam</label>
          <input id="profName" type="text" value="${esc(state.profile?.name || "")}" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          <div class="mt-6 flex justify-end">
            <button id="profSaveBtn" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Opslaan</button>
          </div>
        </div>
      </div>

      ${isGuest ? `
      <div class="mt-8 border-2 border-dashed border-amber rounded-xl p-6 max-w-2xl">
        <h2 class="heading text-lg font-bold text-ink">Je gebruikt een gast-demo 👋</h2>
        <p class="text-sm text-ink/50 mt-1">Maak er een echt account van met e-mail en wachtwoord. Al je evenementen en aanwezigen blijven gewoon behouden.</p>
        <form id="upgradeForm" class="mt-4 grid sm:grid-cols-2 gap-4">
          <div>
            <label class="text-sm font-semibold text-ink/70">Email</label>
            <input id="upgEmail" required type="email" placeholder="Email" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          </div>
          <div></div>
          <div>
            <label class="text-sm font-semibold text-ink/70">Wachtwoord</label>
            <input id="upgPassword" required type="password" minlength="8" placeholder="••••••••••" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          </div>
          <div>
            <label class="text-sm font-semibold text-ink/70">Bevestig wachtwoord</label>
            <input id="upgPassword2" required type="password" minlength="8" placeholder="••••••••••" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          </div>
          <button id="upgSubmit" type="submit" class="sm:col-span-2 btn bg-teal hover:bg-hoverteal text-white font-semibold px-6 py-3 rounded-full">Account activeren</button>
        </form>
      </div>` : `
      <div class="mt-8 grid sm:grid-cols-2 gap-6 max-w-3xl">
        <div class="border border-ink/10 rounded-xl p-6">
          <h2 class="heading text-lg text-ink">E-mailadres</h2>
          <p class="text-sm text-ink/50 mt-1 mb-3">Huidig: ${esc(state.user.email || "onbekend")}</p>
          <form id="emailForm" class="space-y-3">
            <input id="newEmail" type="email" required placeholder="Nieuw e-mailadres" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
            <button id="emailSubmit" type="submit" class="btn bg-teal hover:bg-hoverteal text-white font-semibold px-5 py-2.5 rounded-full text-sm">E-mailadres wijzigen</button>
          </form>
        </div>
        <div class="border border-ink/10 rounded-xl p-6">
          <h2 class="heading text-lg text-ink">Wachtwoord</h2>
          <p class="text-sm text-ink/50 mt-1 mb-3">Minstens 8 tekens, niet te voorspelbaar.</p>
          <form id="passwordForm" class="space-y-3">
            <input id="newPassword" type="password" required minlength="8" placeholder="Nieuw wachtwoord" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
            <input id="newPassword2" type="password" required minlength="8" placeholder="Bevestig nieuw wachtwoord" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
            <button id="passwordSubmit" type="submit" class="btn bg-teal hover:bg-hoverteal text-white font-semibold px-5 py-2.5 rounded-full text-sm">Wachtwoord wijzigen</button>
          </form>
        </div>
      </div>`}

      <div class="mt-8 border-2 border-coral/20 rounded-xl p-6 max-w-2xl">
        <h2 class="heading text-lg text-coral">Account verwijderen</h2>
        <p class="text-sm text-ink/50 mt-1">Dit verwijdert je account en al je evenementen en aanwezigen definitief. Dit kan niet ongedaan gemaakt worden.</p>
        <button id="deleteAccountBtn" class="mt-4 btn bg-coral/10 hover:bg-coral/20 text-coral font-semibold px-5 py-2.5 rounded-full text-sm">Mijn account verwijderen</button>
      </div>
    </div>`);

  document.getElementById("profSaveBtn").addEventListener("click", async () => {
    const newName = document.getElementById("profName").value.trim();
    if (!newName) { toast("Naam mag niet leeg zijn.", "error"); return; }
    try {
      await db.updateProfileName(state.user.id, newName);
      state.profile.name = newName;
      toast("Gegevens opgeslagen.");
      pageProfile();
    } catch (err) { toast(err.message, "error"); }
  });

  const upgradeForm = document.getElementById("upgradeForm");
  if (upgradeForm) upgradeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("upgEmail").value.trim().toLowerCase();
    const password = document.getElementById("upgPassword").value;
    const password2 = document.getElementById("upgPassword2").value;
    if (password !== password2) { toast("De twee wachtwoorden komen niet overeen.", "error"); return; }
    const issue = passwordIssue(password);
    if (issue) { toast(issue, "error"); return; }

    const btn = document.getElementById("upgSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.upgradeAnonymousAccount(email, password, state.profile?.name || "");
      toast("Account geactiveerd! Check je mailbox als er een bevestiging gevraagd wordt.");
      pageProfile();
    } catch (err) {
      toast(err.message || "Activeren is niet gelukt.", "error");
      btn.disabled = false; btn.textContent = "Account activeren";
    }
  });

  const emailForm = document.getElementById("emailForm");
  if (emailForm) emailForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const newEmail = document.getElementById("newEmail").value.trim().toLowerCase();
    const btn = document.getElementById("emailSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.updateEmail(newEmail);
      toast("Check je mailbox om het nieuwe e-mailadres te bevestigen.");
    } catch (err) {
      toast(err.message || "Wijzigen is niet gelukt.", "error");
    } finally {
      btn.disabled = false; btn.textContent = "E-mailadres wijzigen";
    }
  });

  const passwordForm = document.getElementById("passwordForm");
  if (passwordForm) passwordForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw1 = document.getElementById("newPassword").value;
    const pw2 = document.getElementById("newPassword2").value;
    if (pw1 !== pw2) { toast("De twee wachtwoorden komen niet overeen.", "error"); return; }
    const issue = passwordIssue(pw1);
    if (issue) { toast(issue, "error"); return; }

    const btn = document.getElementById("passwordSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.updatePassword(pw1);
      toast("Wachtwoord gewijzigd.");
      passwordForm.reset();
    } catch (err) {
      toast(err.message || "Wijzigen is niet gelukt.", "error");
    } finally {
      btn.disabled = false; btn.textContent = "Wachtwoord wijzigen";
    }
  });

  document.getElementById("deleteAccountBtn").addEventListener("click", async () => {
    if (!confirm("Weet je zeker dat je je account wil verwijderen? Al je evenementen en aanwezigen gaan definitief verloren.")) return;
    if (!confirm("Dit kan echt niet ongedaan gemaakt worden. Doorgaan?")) return;

    const btn = document.getElementById("deleteAccountBtn");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.deleteMyAccount();
      toast("Je account is verwijderd.");
      navigate("/");
    } catch (err) {
      toast(err.message || "Verwijderen is niet gelukt. Probeer het later opnieuw.", "error");
      btn.disabled = false; btn.textContent = "Mijn account verwijderen";
    }
  });
}

/* =========================================================
   CONTACT / STATISCHE PAGINA'S
   ========================================================= */
export function pageContact() {
  app().innerHTML = shell(`
    <div class="bg-cream">
      <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-16">
        <h1 class="heading text-4xl sm:text-5xl font-extrabold text-red">Contact.</h1>
      </div>
    </div>
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-2 gap-10">
      <div>
        <p class="text-sm text-ink/40 mb-3"><a href="#/" class="hover:text-teal">Home</a> &rsaquo; Contact</p>
        <h2 class="heading text-2xl font-bold text-ink">We staan klaar voor u.</h2>
        <p class="text-ink/50 mt-3">Via het formulier kan je ons je vraag sturen. Als er iets niet duidelijk is, hoor ik het graag! 🤝</p>
        <div class="mt-6 flex items-center gap-3">
          <span class="h-9 w-9 rounded-full bg-yellow text-white flex items-center justify-center">✉</span>
          <span class="text-ink/70">hallo@aanwezig.be</span>
        </div>
      </div>
      <form id="contactForm" class="space-y-4">
        <div>
          <label class="text-sm font-semibold text-ink/70">Naam</label>
          <input id="ctName" required type="text" placeholder="Naam *" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5 bg-ink/5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Email</label>
          <input id="ctEmail" required type="email" placeholder="Email *" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5 bg-ink/5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Jouw bericht</label>
          <textarea id="ctMessage" required rows="5" placeholder="Jouw bericht *" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5 bg-ink/5"></textarea>
        </div>
        <button id="ctSubmit" type="submit" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Verzenden</button>
      </form>
    </div>`);
  const f = document.getElementById("contactForm");
  if (f) f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("ctName").value.trim();
    const email = document.getElementById("ctEmail").value.trim();
    const message = document.getElementById("ctMessage").value.trim();
    if (!name || !email || !message) { toast("Vul alle velden in.", "error"); return; }

    const btn = document.getElementById("ctSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.sendContactMessage(name, email, message);
      toast("Bericht verzonden, bedankt!");
      f.reset();
    } catch (err) {
      toast(err.message || "Versturen is niet gelukt.", "error");
    } finally {
      btn.disabled = false; btn.textContent = "Verzenden";
    }
  });
}

export function pageStatic(title, paragraphs) {
  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-md px-4 sm:px-6 lg:px-8 py-16">
      <h1 class="heading text-3xl font-bold text-ink">${esc(title)}</h1>
      <div class="mt-6 space-y-4 text-gray-600 leading-relaxed">
        ${paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
      </div>
    </div>`);
}

/* =========================================================
   PUBLIEKE UITNODIGING (gast RSVP, geen login nodig)
   ========================================================= */
export async function pageInvite(code, editToken) {
  app().innerHTML = shellPublic(`<div class="py-24 text-center text-ink/40 bg-mist min-h-screen">Laden…</div>`);

  let ev;
  try { ev = await db.getEventByCode(code); }
  catch (err) { ev = null; }

  if (!ev) {
    app().innerHTML = shellPublic(`
      <div class="min-h-screen bg-mist flex items-center justify-center px-4">
        <div class="mx-auto max-w-md py-16 text-center">
          <h1 class="heading text-2xl text-ink">Deze uitnodiging bestaat niet meer</h1>
          <p class="text-ink/60 mt-2">Vraag de organisator om een nieuwe link.</p>
          <a href="#/" class="mt-6 inline-block btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Terug naar de homepage</a>
        </div>
      </div>`);
    return;
  }

  // Wijzig-modus: iemand komt terug via zijn persoonlijke edit-link.
  let existing = null;
  if (editToken) {
    try { existing = await db.getAttendeeByToken(editToken); }
    catch (err) { existing = null; }
    if (!existing || existing.event_id !== ev.id) {
      app().innerHTML = shellPublic(`
        <div class="min-h-screen bg-mist flex items-center justify-center px-4">
          <div class="mx-auto max-w-md py-16 text-center">
            <h1 class="heading text-2xl text-ink">Deze wijzig-link is ongeldig</h1>
            <p class="text-ink/60 mt-2">Gebruik de link uit je oorspronkelijke bevestiging, of vul hieronder opnieuw in.</p>
            <a href="#/uitnodiging/${code}" class="mt-6 inline-block btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Nieuw antwoord invullen</a>
          </div>
        </div>`);
      return;
    }
  }

  let ownerName = "Onbekend";
  try { ownerName = (await db.getProfile(ev.owner_id)).name; } catch (err) { /* toon fallback */ }

  app().innerHTML = shellPublic(`
    <div class="min-h-screen bg-teal flex items-center justify-center px-4 py-12">
      <div class="ticket w-full max-w-lg p-8 sm:p-10" style="--ticket-bg:#0E3F3A; --notch-top:38%;">
        <div class="flex items-center justify-between">
          <a href="#/" class="flex items-center gap-2">${logoSvg(24)}</a>
          <span class="font-mono-tix text-[11px] tracking-widest uppercase text-ink/40">Ticket &middot; ${esc(code.slice(0, 6))}</span>
        </div>

        <h1 class="heading text-3xl sm:text-4xl text-ink mt-5">${esc(ev.title)}</h1>
        <p class="mt-1.5 text-ink/50">Georganiseerd door <span class="text-coral font-semibold">${esc(ownerName)}</span></p>

        <div class="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink/60 font-mono-tix">
          ${ev.event_datetime ? `<span>📅 ${fmtDate(ev.event_datetime)}</span><span>🕐 ${fmtTime(ev.event_datetime)}</span>` : ""}
          ${ev.place ? `<span>📍 ${esc(ev.place)}</span>` : ""}
        </div>
        ${ev.description ? `<p class="mt-4 text-ink/70 leading-relaxed">${esc(ev.description)}</p>` : ""}
        <div class="mt-4 flex flex-wrap gap-3">
          ${ev.event_datetime ? `<button id="addToCalBtn" class="text-xs font-semibold text-teal border border-teal/30 rounded-full px-3.5 py-1.5 hover:bg-teal/5">📅 Toevoegen aan agenda</button>` : ""}
          ${ev.place ? `<a href="${mapsUrl(ev.place)}" target="_blank" rel="noopener" class="text-xs font-semibold text-teal border border-teal/30 rounded-full px-3.5 py-1.5 hover:bg-teal/5">📍 Route</a>` : ""}
        </div>

        <div class="mt-8 ticket-stub-divider pt-7">
          <p class="font-mono-tix text-xs uppercase tracking-widest text-ink/40 mb-4">${existing ? "Wijzig je reactie" : "Jouw reactie"}</p>
          <form id="inviteForm" class="space-y-4">
            <div>
              <label class="text-sm font-semibold text-ink/70">Jouw naam</label>
              <input id="gName" required type="text" placeholder="Naam" value="${existing ? esc(existing.name) : ""}" class="mt-1 w-full rounded-xl border border-ink/10 px-3.5 py-3" />
            </div>
            <div>
              <label class="text-sm font-semibold text-ink/70 block mb-2">Ben je aanwezig?</label>
              <div class="flex gap-3">
                <button type="button" data-status="aanwezig" class="statusBtn flex-1 border-2 border-teal text-teal font-semibold rounded-full py-3">Ja, ik kom!</button>
                <button type="button" data-status="kan_niet" class="statusBtn flex-1 border-2 border-coral text-coral font-semibold rounded-full py-3">Kan niet</button>
              </div>
            </div>
            <div>
              <label class="text-sm font-semibold text-ink/70">Opmerking (optioneel)</label>
              <textarea id="gOpmerking" rows="3" placeholder="Bv. allergieën, plus-one, ...">${existing ? esc(existing.opmerking || "") : ""}</textarea>
            </div>
            <button id="inviteSubmit" type="submit" class="btn w-full bg-coral hover:bg-hovercoral text-white font-semibold py-3.5 rounded-full">${existing ? "Antwoord bijwerken" : "Aanwezigheid invullen"}</button>
          </form>
        </div>
      </div>
    </div>`);

  // textarea kreeg zonet zijn waarde via innerHTML hierboven; class alsnog toevoegen
  const opmerkingEl = document.getElementById("gOpmerking");
  if (opmerkingEl) opmerkingEl.className = "mt-1 w-full rounded-xl border border-ink/10 px-3.5 py-3";

  const addToCalBtn = document.getElementById("addToCalBtn");
  if (addToCalBtn) addToCalBtn.addEventListener("click", () => {
    downloadIcs({
      title: ev.title,
      description: ev.description,
      place: ev.place,
      startIso: ev.event_datetime,
    });
  });

  let chosenStatus = existing ? existing.status : null;
  function paintStatusButtons() {
    document.querySelectorAll(".statusBtn").forEach((b) => {
      b.classList.remove("bg-teal", "bg-coral", "text-white");
      if (b.getAttribute("data-status") === chosenStatus) {
        b.classList.add(chosenStatus === "aanwezig" ? "bg-teal" : "bg-coral", "text-white");
      }
    });
  }
  if (chosenStatus) paintStatusButtons();

  document.querySelectorAll(".statusBtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      chosenStatus = btn.getAttribute("data-status");
      paintStatusButtons();
    });
  });
  document.getElementById("inviteForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("gName").value.trim();
    const opmerking = document.getElementById("gOpmerking").value.trim();
    if (!name) { toast("Vul je naam in.", "error"); return; }
    if (!chosenStatus) { toast("Laat ons weten of je aanwezig bent.", "error"); return; }

    const btn = document.getElementById("inviteSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      if (existing) {
        await db.updateAttendeeStatus(editToken, { name, status: chosenStatus, opmerking });
        navigate("/uitnodiging/" + code + "/bedankt/" + editToken);
      } else {
        const row = await db.addAttendee(ev.id, { name, status: chosenStatus, opmerking });
        navigate("/uitnodiging/" + code + "/bedankt/" + row.edit_token);
      }
    } catch (err) {
      toast(err.message || "Versturen is niet gelukt.", "error");
      btn.disabled = false; btn.textContent = existing ? "Antwoord bijwerken" : "Aanwezigheid invullen";
    }
  });
}

export async function pageInviteThanks(code, editToken) {
  let ev = null;
  try { ev = await db.getEventByCode(code); } catch (err) { /* toon generieke tekst */ }
  const editLink = editToken ? `#/uitnodiging/${code}/wijzig/${editToken}` : null;
  app().innerHTML = shellPublic(`
    <div class="min-h-[calc(100vh-56px)] flex items-center justify-center px-6 text-center py-16">
      <div>
        <div class="text-5xl mb-4">🎉</div>
        <h1 class="heading text-3xl font-bold text-ink">Bedankt voor je reactie!</h1>
        <p class="text-ink/50 mt-2">${ev ? `Je aanwezigheid voor "${esc(ev.title)}" is doorgegeven.` : "Je aanwezigheid is doorgegeven."}</p>
        <div class="flex items-center justify-center gap-4 mt-4 flex-wrap">
          ${ev && ev.event_datetime ? `<button id="thanksAddCalBtn" class="text-sm font-semibold text-teal underline">📅 Toevoegen aan agenda</button>` : ""}
          ${editLink ? `<a href="${editLink}" class="text-sm font-semibold text-coral underline">Antwoord aanpassen</a>` : ""}
        </div>
        <a href="#/" class="mt-6 inline-block btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Naar aanwezig.be</a>

        <div class="mt-10 pt-8 border-t border-ink/10 max-w-sm mx-auto">
          <p class="text-sm text-ink/60">Zelf ook een feestje of evenement organiseren?</p>
          <a href="#/register" class="mt-3 inline-block text-sm font-semibold text-teal underline">Maak gratis je eigen evenement op aanwezig.be →</a>
        </div>
      </div>
    </div>`);

  const calBtn = document.getElementById("thanksAddCalBtn");
  if (calBtn && ev) calBtn.addEventListener("click", () => {
    downloadIcs({ title: ev.title, description: ev.description, place: ev.place, startIso: ev.event_datetime });
  });
}

function shellPublic(inner) {
  return inner;
}

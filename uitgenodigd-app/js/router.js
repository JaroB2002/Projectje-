// =========================================================
// Router — leest de URL-hash, roept de juiste pagina op,
// en houdt de sessie (Supabase Auth) gesynchroniseerd.
// =========================================================
import { supabase } from "./supabaseClient.js";
import { state } from "./state.js";
import { parsePath, navigate } from "./nav.js";
import { attachChromeListeners } from "./chrome.js";
import { toast } from "./helpers.js";
import * as db from "./db.js";
import {
  pageLanding, pageRegister, pageLogin, pageDashboard, pageEventForm,
  pageEventDetail, pageAttendees, pageProfile, pageContact, pageStatic,
  pageInvite, pageInviteThanks,
} from "./pages.js";

let booted = false;

async function syncSessionFromSupabase(session) {
  if (session?.user) {
    state.user = session.user;
    try {
      state.profile = await db.getProfile(session.user.id);
    } catch (err) {
      // Profiel-rij bestaat nog niet (bv. net na registratie, trigger nog bezig) — val terug op e-mail.
      state.profile = { id: session.user.id, name: session.user.email };
    }
  } else {
    state.user = null;
    state.profile = null;
  }
}

async function dispatch() {
  if (!booted) {
    document.getElementById("app").innerHTML = `
      <div class="min-h-screen flex items-center justify-center">
        <div class="animate-pulse text-gray-400">Laden…</div>
      </div>`;
    return;
  }

  const path = parsePath();
  const parts = path.split("/").filter(Boolean);

  if (parts.length === 0) { pageLanding(); }
  else if (parts[0] === "register") { pageRegister(); }
  else if (parts[0] === "login") { pageLogin(); }
  else if (parts[0] === "contact") { pageContact(); }
  else if (parts[0] === "privacy") {
    pageStatic("Privacybeleid", [
      "We bewaren enkel de gegevens die nodig zijn om aanwezig.be te laten werken: je naam en e-mailadres, de evenementen die je aanmaakt, en de reacties van je gasten (naam, of ze komen, en een eventuele opmerking).",
      "Je gegevens worden veilig bewaard en zijn nooit zomaar voor iedereen zichtbaar. Enkel jij kan de lijst van aanwezigen van jouw eigen evenementen inzien — niemand anders krijgt daar toegang toe.",
      "De deel-link van een evenement werkt als een sleutel: wie de link heeft, kan een reactie achterlaten. Deel je link dus enkel met wie je effectief wil uitnodigen.",
      "We verkopen jouw gegevens nooit door aan derden. Wil je je gegevens laten verwijderen? Dat kan via je profielpagina, of stuur ons een bericht via het contactformulier.",
    ]);
  }
  else if (parts[0] === "voorwaarden") {
    pageStatic("Gebruiksvoorwaarden", [
      "Door aanwezig.be te gebruiken ga je akkoord met een normaal, verantwoord gebruik van het platform.",
      "Gebruik geen gegevens van anderen zonder hun toestemming, en gebruik het platform niet om ongewenste berichten te versturen of om schade te berokkenen aan anderen.",
      "Je bent zelf verantwoordelijk voor wat je in je evenementen en berichten deelt. We behouden ons het recht voor om accounts die misbruik maken van het platform te verwijderen.",
      "We doen ons best om aanwezig.be steeds beschikbaar en correct te laten werken, maar kunnen geen volledige garantie geven op ononderbroken beschikbaarheid.",
    ]);
  }
  else if (parts[0] === "uitnodiging" && parts[1] && parts[2] === "bedankt" && parts[3]) { pageInviteThanks(parts[1], parts[3]); }
  else if (parts[0] === "uitnodiging" && parts[1] && parts[2] === "bedankt") { pageInviteThanks(parts[1]); }
  else if (parts[0] === "uitnodiging" && parts[1] && parts[2] === "wijzig" && parts[3]) { pageInvite(parts[1], parts[3]); }
  else if (parts[0] === "uitnodiging" && parts[1]) { pageInvite(parts[1]); }
  else if (parts[0] === "dashboard") {
    if (parts.length === 1) pageDashboard();
    else if (parts[1] === "nieuw") pageEventForm(null);
    else if (parts[1] === "profiel") pageProfile();
    else if (parts[1] === "event" && parts[2] && parts[3] === "bewerken") pageEventForm(parts[2]);
    else if (parts[1] === "event" && parts[2] && parts[3] === "aanwezigheden") pageAttendees(parts[2]);
    else if (parts[1] === "event" && parts[2]) pageEventDetail(parts[2]);
    else pageDashboard();
  }
  else { pageLanding(); }

  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", dispatch);

(async function boot() {
  try {
    const session = await db.getSession();
    await syncSessionFromSupabase(session);
  } catch (err) {
    console.error("Kon sessie niet ophalen:", err);
  }
  booted = true;

  // Deze mag maar 1x geregistreerd worden, dus buiten dispatch() houden.
  attachChromeListeners(async () => {
    try { await db.signOut(); } catch (err) { /* sessie wordt hoe dan ook lokaal gewist */ }
    navigate("/");
    toast("Je bent uitgelogd.");
  });

  // Blijf de sessie live volgen (bv. na login/logout in een ander tabblad)
  supabase.auth.onAuthStateChange(async (_event, session) => {
    await syncSessionFromSupabase(session);
    dispatch();
  });

  dispatch();
})();
